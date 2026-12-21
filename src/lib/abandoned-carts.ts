import { runReviewRequests } from '@/lib/review-requests'
import { runBackupIfDue } from '@/lib/backup'
import 'server-only'
import { createHash, randomUUID } from 'crypto'
import { prisma } from './prisma'
import { ensureAdminTables } from './admin-tables'
import { sendCartReminderEmail } from './email'
import { runDailyReportIfDue } from './daily-report'

/**
 * Abandoned checkouts. The checkout saves what is in the cart once the customer
 * has typed an e-mail or phone number; an order marks it as recovered. Carts left
 * for a while get one reminder e-mail with a link that puts the cart back.
 * Rows are deleted after 30 days.
 */

export type CartConfig = { enabled: boolean; delayHours: number; discountCode: string }
export const CART_CONFIG_KEY = 'cartReminders:config'
export const DEFAULT_CART_CONFIG: CartConfig = { enabled: true, delayHours: 2, discountCode: '' }
const OPT_OUT_PREFIX = 'cartOptOut:'
const JOB_KEY = 'cartReminders:lastRun'
const HOUR = 3600_000
/** A cart counts as abandoned once nobody touched it for this long. */
export const ABANDONED_AFTER_MIN = 60
const SITE = 'https://www.cellavivalab.com'

export type CartLine = { productId: string; quantity: number; title: string; price: number; image: string | null }

export async function getCartConfig(): Promise<CartConfig> {
  const row = await prisma.storeSettings.findUnique({ where: { key: CART_CONFIG_KEY } })
  if (!row) return DEFAULT_CART_CONFIG
  try {
    const v = JSON.parse(row.value) as Partial<CartConfig>
    return {
      enabled: v.enabled ?? DEFAULT_CART_CONFIG.enabled,
      delayHours: Number.isFinite(v.delayHours) ? Number(v.delayHours) : DEFAULT_CART_CONFIG.delayHours,
      discountCode: typeof v.discountCode === 'string' ? v.discountCode : '',
    }
  } catch {
    return DEFAULT_CART_CONFIG
  }
}

const emailKey = (email: string) => OPT_OUT_PREFIX + createHash('sha256').update(email.trim().toLowerCase()).digest('hex').slice(0, 32)
export async function isOptedOut(email: string) {
  return Boolean(await prisma.storeSettings.findUnique({ where: { key: emailKey(email) } }))
}

/** Price the lines from the database; unknown or inactive products are dropped. */
export async function priceLines(items: { productId: string; quantity: number }[]): Promise<{ lines: CartLine[]; value: number }> {
  const products = await prisma.product.findMany({
    where: { id: { in: items.map((i) => i.productId) }, active: true },
    select: { id: true, title: true, price: true, salePrice: true, images: true },
  })
  const byId = new Map(products.map((p) => [p.id, p]))
  const lines: CartLine[] = []
  for (const it of items) {
    const p = byId.get(it.productId)
    if (!p) continue
    lines.push({ productId: p.id, quantity: it.quantity, title: p.title, price: p.salePrice ?? p.price, image: p.images[0] ?? null })
  }
  return { lines, value: Math.round(lines.reduce((s, l) => s + l.price * l.quantity, 0) * 100) / 100 }
}

/** Create or update the saved checkout. Returns its id (the browser keeps it). */
export async function saveCart(input: {
  id?: string | null; email?: string | null; phone?: string | null; name?: string | null
  lang: 'en' | 'ar'; items: { productId: string; quantity: number }[]
}): Promise<string | null> {
  if (!(await ensureAdminTables())) return null
  const { lines, value } = await priceLines(input.items)
  const existing = input.id ? await prisma.abandonedCart.findUnique({ where: { id: input.id }, select: { id: true, status: true } }) : null
  const stopped = input.email ? await isOptedOut(input.email) : false
  const data = {
    email: input.email || null, phone: input.phone || null, name: input.name || null, lang: input.lang,
    items: lines, value, updatedAt: new Date(),
  }
  // A finished or unsubscribed cart is never reopened: start a new one instead.
  if (existing && (existing.status === 'open' || existing.status === 'reminded' || existing.status === 'handled')) {
    await prisma.abandonedCart.update({ where: { id: existing.id }, data: { ...data, ...(stopped ? { status: 'stopped' } : {}) } })
    return existing.id
  }
  const id = randomUUID()
  await prisma.abandonedCart.create({ data: { id, ...data, status: stopped ? 'stopped' : 'open' } })
  return id
}

/** Items of a saved cart, for the "complete your order" link. No personal data. */
export async function cartForRestore(id: string) {
  if (!(await ensureAdminTables())) return null
  const cart = await prisma.abandonedCart.findUnique({ where: { id }, select: { items: true, status: true } })
  if (!cart || cart.status === 'recovered') return null
  const saved = (cart.items as CartLine[]).map((l) => ({ productId: l.productId, quantity: l.quantity }))
  const products = await prisma.product.findMany({ where: { id: { in: saved.map((s) => s.productId) }, active: true } })
  const byId = new Map(products.map((p) => [p.id, p]))
  return saved.flatMap((s) => {
    const p = byId.get(s.productId)
    if (!p) return []
    return [{ quantity: s.quantity, product: { ...p, createdAt: p.createdAt.toISOString(), updatedAt: p.updatedAt.toISOString() } }]
  })
}

/** An order came in: close its cart and any open cart of the same customer. */
export async function markRecovered(orderId: string, opts: { cartId?: string | null; email?: string | null; phone?: string | null }) {
  if (!(await ensureAdminTables())) return
  const since = new Date(Date.now() - 7 * 24 * HOUR)
  const or: object[] = []
  if (opts.cartId) or.push({ id: opts.cartId })
  if (opts.email) or.push({ email: { equals: opts.email, mode: 'insensitive' } })
  if (opts.phone) or.push({ phone: opts.phone })
  if (!or.length) return
  await prisma.abandonedCart.updateMany({
    where: { OR: or, status: { in: ['open', 'reminded', 'handled'] }, updatedAt: { gte: since } },
    data: { status: 'recovered', recoveredOrderId: orderId, recoveredAt: new Date() },
  })
}

/** Unsubscribe link in the reminder: stop this cart and never remind this e-mail again. */
export async function unsubscribeCart(id: string): Promise<boolean> {
  if (!(await ensureAdminTables())) return false
  const cart = await prisma.abandonedCart.findUnique({ where: { id }, select: { email: true } })
  if (!cart) return false
  await prisma.abandonedCart.update({ where: { id }, data: { status: 'stopped' } })
  if (cart.email) {
    const key = emailKey(cart.email)
    await prisma.storeSettings.upsert({ where: { key }, create: { key, value: new Date().toISOString() }, update: {} })
    await prisma.abandonedCart.updateMany({ where: { email: { equals: cart.email, mode: 'insensitive' }, status: { in: ['open', 'reminded'] } }, data: { status: 'stopped' } })
  }
  return true
}

/** Send the reminder for one cart, at most once. */
export async function sendReminder(id: string, cfg?: CartConfig): Promise<{ ok: boolean; error?: string }> {
  const config = cfg ?? (await getCartConfig())
  // Claim first, so the reminder can never go out twice.
  const claimed = await prisma.abandonedCart.updateMany({
    where: { id, reminderSentAt: null, status: { in: ['open', 'handled'] }, email: { not: null } },
    data: { reminderSentAt: new Date(), status: 'reminded' },
  })
  if (!claimed.count) return { ok: false, error: 'Already reminded, ordered or unsubscribed' }
  const cart = await prisma.abandonedCart.findUnique({ where: { id } })
  if (!cart?.email) return { ok: false, error: 'No e-mail address' }
  if (await isOptedOut(cart.email)) {
    await prisma.abandonedCart.update({ where: { id }, data: { status: 'stopped', reminderSentAt: null } })
    return { ok: false, error: 'This e-mail unsubscribed from reminders' }
  }
  try {
    await sendCartReminderEmail(cart.email, {
      name: (cart.name ?? '').split(/\s+/)[0] || '',
      lang: cart.lang === 'ar' ? 'ar' : 'en',
      lines: cart.items as CartLine[],
      total: cart.value,
      restoreUrl: `${SITE}/checkout?restore=${cart.id}`,
      unsubscribeUrl: `${SITE}/api/cart/unsubscribe?c=${cart.id}`,
      discountCode: config.discountCode || null,
    })
    return { ok: true }
  } catch (err) {
    await prisma.abandonedCart.update({ where: { id }, data: { reminderSentAt: null, status: 'open' } })
    console.error('[carts] reminder failed', err instanceof Error ? err.message : err)
    return { ok: false, error: 'The e-mail could not be sent' }
  }
}

/**
 * Send due reminders and delete old carts. Runs at most every 10 minutes,
 * started by shop traffic (no scheduler needed).
 */
export async function runCartJob(force = false): Promise<{ sent: number }> {
  if (!(await ensureAdminTables())) return { sent: 0 }
  const now = Date.now()
  if (!force) {
    const last = await prisma.storeSettings.findUnique({ where: { key: JOB_KEY } })
    if (last && now - Number(last.value) < 10 * 60_000) return { sent: 0 }
  }
  await prisma.storeSettings.upsert({ where: { key: JOB_KEY }, create: { key: JOB_KEY, value: String(now) }, update: { value: String(now) } })

  // The morning report rides on the same traffic trigger (it sends once a day at most).
  await runDailyReportIfDue().catch((e) => console.error('[daily-report]', e))
  await runReviewRequests().catch((e) => console.error('[review-requests]', e))
  await runBackupIfDue().catch((e) => console.error('[backup]', e))
  await prisma.abandonedCart.deleteMany({ where: { updatedAt: { lt: new Date(now - 30 * 24 * HOUR) } } })
  const cfg = await getCartConfig()
  if (!cfg.enabled) return { sent: 0 }
  const due = await prisma.abandonedCart.findMany({
    where: {
      status: 'open', reminderSentAt: null, email: { not: null }, value: { gt: 0 },
      updatedAt: { lt: new Date(now - Math.max(cfg.delayHours, 0.5) * HOUR), gt: new Date(now - 72 * HOUR) },
    },
    select: { id: true },
    take: 20,
  })
  let sent = 0
  for (const c of due) if ((await sendReminder(c.id, cfg)).ok) sent++
  return { sent }
}

/** Start the job after the response, so visitors never wait for it. */
export async function runCartJobLater() {
  const run = () => runCartJob().then(() => undefined).catch((e) => console.error('[carts] job', e))
  try {
    const { after } = await import('next/server')
    after(run)
  } catch {
    void run()
  }
}
