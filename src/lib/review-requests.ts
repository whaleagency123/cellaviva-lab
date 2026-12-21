import { createHash } from 'node:crypto'
import { prisma } from '@/lib/prisma'
import { ensureAdminTables } from '@/lib/admin-tables'
import { orderLink } from '@/lib/order-links'
import { sendReviewRequestEmail } from '@/lib/email'
import { notifyCustomer } from '@/lib/whatsapp'

/**
 * A few days after an order is delivered, the customer is asked once for a review
 * (e-mail and, when connected, WhatsApp). Reviews written from the link are
 * marked "verified purchase" and wait for approval like any other review.
 */
export type ReviewConfig = { enabled: boolean; days: number; email: boolean; whatsapp: boolean; since: string }
export const REVIEW_CONFIG_KEY = 'reviewRequest:config'
const DAY = 24 * 3600_000

export async function getReviewConfig(): Promise<ReviewConfig> {
  const row = await prisma.storeSettings.findUnique({ where: { key: REVIEW_CONFIG_KEY } })
  if (row) {
    try {
      const s = JSON.parse(row.value) as Partial<ReviewConfig>
      return {
        enabled: s.enabled !== false,
        days: Math.min(30, Math.max(1, Number(s.days) || 5)),
        email: s.email !== false,
        whatsapp: s.whatsapp !== false,
        since: s.since || new Date().toISOString(),
      }
    } catch { /* fall through to a fresh config */ }
  }
  // First use: only orders delivered from now on are asked, never old ones all at once.
  const cfg: ReviewConfig = { enabled: true, days: 5, email: true, whatsapp: true, since: new Date().toISOString() }
  await prisma.storeSettings.upsert({ where: { key: REVIEW_CONFIG_KEY }, create: { key: REVIEW_CONFIG_KEY, value: JSON.stringify(cfg) }, update: {} })
  return cfg
}

export async function saveReviewConfig(patch: Partial<Omit<ReviewConfig, 'since'>>) {
  const cfg = { ...(await getReviewConfig()), ...patch }
  await prisma.storeSettings.upsert({ where: { key: REVIEW_CONFIG_KEY }, create: { key: REVIEW_CONFIG_KEY, value: JSON.stringify(cfg) }, update: { value: JSON.stringify(cfg) } })
  return cfg
}

const optOutKey = (email: string) => `reviewOptOut:${createHash('sha256').update(email.trim().toLowerCase()).digest('hex').slice(0, 32)}`

export async function reviewOptedOut(email: string) {
  return Boolean(await prisma.storeSettings.findUnique({ where: { key: optOutKey(email) } }))
}

export async function optOutOfReviews(email: string) {
  const key = optOutKey(email)
  await prisma.storeSettings.upsert({ where: { key }, create: { key, value: new Date().toISOString() }, update: {} })
}

type Status = 'sent' | 'failed' | 'skipped' | 'off'

/** Ask one order's customer. Each order is asked once; force sends again after a failure or skip. */
export async function sendReviewRequest(orderId: string, opts: { force?: boolean } = {}): Promise<{ status: Status | 'duplicate'; error?: string }> {
  if (!(await ensureAdminTables())) return { status: 'failed', error: 'Database not ready' }
  const cfg = await getReviewConfig()
  const claimed = opts.force
    ? await prisma.$queryRaw<{ order_id: string }[]>`
        INSERT INTO "review_requests" ("order_id", "status") VALUES (${orderId}, 'sending')
        ON CONFLICT ("order_id") DO UPDATE SET "status" = 'sending', "error" = NULL, "created_at" = CURRENT_TIMESTAMP
          WHERE "review_requests"."status" <> 'sending' AND "review_requests"."reviewed_at" IS NULL
        RETURNING "order_id"`
    : await prisma.$queryRaw<{ order_id: string }[]>`
        INSERT INTO "review_requests" ("order_id", "status") VALUES (${orderId}, 'sending')
        ON CONFLICT ("order_id") DO NOTHING RETURNING "order_id"`
  if (!claimed.length) return { status: 'duplicate' }

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { customerName: true, customerEmail: true, lineItems: { select: { product: { select: { title: true, images: true } } } } },
  })
  const finish = async (status: Status, email: string | null, wa: string | null, error?: string) => {
    await prisma.$executeRaw`UPDATE "review_requests" SET "status" = ${status}, "email_status" = ${email}, "whatsapp_status" = ${wa}, "error" = ${error ?? null} WHERE "order_id" = ${orderId}`
    return { status, error }
  }
  if (!order) return finish('skipped', null, null, 'Order not found')

  const delivery = await prisma.orderDelivery.findUnique({ where: { orderId }, select: { lang: true } })
  const lang: 'en' | 'ar' = delivery?.lang === 'ar' ? 'ar' : 'en'
  const errors: string[] = []

  let email: Status = 'off'
  if (cfg.email) {
    const to = order.customerEmail?.trim()
    if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) email = 'skipped'
    else if (await reviewOptedOut(to)) { email = 'skipped'; errors.push('Customer asked for no review e-mails') }
    else {
      try {
        const seen = new Set<string>()
        const products = order.lineItems.map((l) => l.product).filter((p) => !seen.has(p.title) && seen.add(p.title))
          .map((p) => ({ title: p.title, image: p.images?.[0] ?? null }))
        await sendReviewRequestEmail(to, { name: order.customerName, lang, products, link: await orderLink('review', orderId) })
        email = 'sent'
      } catch (e) {
        email = 'failed'
        errors.push(`E-mail: ${e instanceof Error ? e.message.slice(0, 120) : 'failed'}`)
      }
    }
  }

  let wa: Status = 'off'
  if (cfg.whatsapp) {
    const r = await notifyCustomer(orderId, 'review', { force: opts.force })
    wa = r.status === 'duplicate' ? 'sent' : r.status
    if (r.status === 'failed' && r.error) errors.push(`WhatsApp: ${r.error}`)
  }

  const status: Status = email === 'sent' || wa === 'sent' ? 'sent' : email === 'failed' || wa === 'failed' ? 'failed' : 'skipped'
  return finish(status, email, wa, errors.join(' · ') || undefined)
}

/** Ask every customer whose order was delivered `days` ago. Runs with the shop's background job. */
export async function runReviewRequests(now = Date.now()): Promise<{ sent: number }> {
  if (!(await ensureAdminTables())) return { sent: 0 }
  const cfg = await getReviewConfig()
  if (!cfg.enabled || (!cfg.email && !cfg.whatsapp)) return { sent: 0 }
  const until = new Date(now - cfg.days * DAY)
  const from = new Date(Math.max(Date.parse(cfg.since) || now, now - 30 * DAY))
  const due = await prisma.$queryRaw<{ id: string }[]>`
    SELECT o."id" FROM "Order" o
    LEFT JOIN "order_delivery" d ON d."order_id" = o."id"
    LEFT JOIN "review_requests" r ON r."order_id" = o."id"
    WHERE o."status" = 'DELIVERED' AND o."paymentStatus" NOT IN ('REFUNDED', 'FAILED') AND r."order_id" IS NULL
      AND COALESCE(d."delivered_at", o."updatedAt") <= ${until}
      AND COALESCE(d."delivered_at", o."updatedAt") >= ${from}
    ORDER BY COALESCE(d."delivered_at", o."updatedAt") LIMIT 20`
  let sent = 0
  for (const o of due) if ((await sendReviewRequest(o.id)).status === 'sent') sent++
  return { sent }
}

/** Called when a review is written from the link. */
export async function markReviewed(orderId: string) {
  if (!(await ensureAdminTables())) return
  await prisma.$executeRaw`
    INSERT INTO "review_requests" ("order_id", "status", "reviewed_at") VALUES (${orderId}, 'reviewed', CURRENT_TIMESTAMP)
    ON CONFLICT ("order_id") DO UPDATE SET "reviewed_at" = COALESCE("review_requests"."reviewed_at", CURRENT_TIMESTAMP)`
}
