import 'server-only'
import { prisma } from './prisma'
import { DEFAULT_SETTINGS } from './defaults'
import { sendLowStockEmail } from './email'

/**
 * Low-stock warnings. A product counts as "low" when it has fewer units than the
 * alert level, or when it will run out within the restock lead time at the pace
 * of the last 30 days. The team gets one e-mail per product and level; once the
 * product is restocked above the level, the next drop warns again.
 */

export type StockConfig = { enabled: boolean; threshold: number; leadDays: number; emails: string[] }
export const STOCK_CONFIG_KEY = 'stockAlerts:config'
const STATE_PREFIX = 'stockAlert:'
export const DEFAULT_STOCK_CONFIG: StockConfig = { enabled: true, threshold: 20, leadDays: 14, emails: [] }

export type StockLevel = 'out' | 'low' | 'ok' | 'preorder'
export type StockRow = {
  id: string; title: string; slug: string; stock: number
  sold30: number; perDay: number; daysLeft: number | null; runsOutOn: string | null
  level: StockLevel; reason: string | null
}

const DAY = 86400_000

export async function getStockConfig(): Promise<StockConfig> {
  const row = await prisma.storeSettings.findUnique({ where: { key: STOCK_CONFIG_KEY } })
  if (!row) return DEFAULT_STOCK_CONFIG
  try {
    const v = JSON.parse(row.value) as Partial<StockConfig>
    return {
      enabled: v.enabled ?? DEFAULT_STOCK_CONFIG.enabled,
      threshold: Number.isFinite(v.threshold) ? Number(v.threshold) : DEFAULT_STOCK_CONFIG.threshold,
      leadDays: Number.isFinite(v.leadDays) ? Number(v.leadDays) : DEFAULT_STOCK_CONFIG.leadDays,
      emails: Array.isArray(v.emails) ? v.emails.filter((e) => typeof e === 'string') : [],
    }
  } catch {
    return DEFAULT_STOCK_CONFIG
  }
}

/** Every sellable product with its stock, sales pace and warning level. */
export async function getStockOverview(cfg?: StockConfig): Promise<StockRow[]> {
  const config = cfg ?? (await getStockConfig())
  const products = await prisma.product.findMany({
    where: { active: true },
    select: { id: true, title: true, slug: true, stock: true, comingSoon: true, isBundle: true, bundleProductIds: true },
    orderBy: { title: 'asc' },
  })
  const byId = new Map(products.map((p) => [p.id, p]))

  // Units sold in the last 30 days; a bundle counts for the products inside it.
  const since = new Date(Date.now() - 30 * DAY)
  const items = await prisma.orderItem.findMany({
    where: { order: { createdAt: { gte: since }, status: { not: 'CANCELLED' } } },
    select: { productId: true, quantity: true },
  })
  const sold = new Map<string, number>()
  for (const it of items) {
    const p = byId.get(it.productId)
    const targets = p?.isBundle && p.bundleProductIds.length ? p.bundleProductIds : [it.productId]
    for (const id of targets) sold.set(id, (sold.get(id) ?? 0) + it.quantity)
  }

  const now = Date.now()
  return products
    .filter((p) => !p.isBundle)
    .map((p) => {
      const sold30 = sold.get(p.id) ?? 0
      const perDay = sold30 / 30
      const daysLeft = perDay > 0 ? Math.floor(Math.max(p.stock, 0) / perDay) : null
      let level: StockLevel = 'ok'
      let reason: string | null = null
      if (p.comingSoon) {
        level = 'preorder'
      } else if (p.stock <= 0) {
        level = 'out'; reason = 'Sold out'
      } else if (p.stock < config.threshold) {
        level = 'low'; reason = `Below ${config.threshold} units`
      } else if (daysLeft != null && daysLeft < config.leadDays) {
        level = 'low'; reason = `Runs out in about ${daysLeft} days`
      }
      return {
        id: p.id, title: p.title, slug: p.slug, stock: p.stock,
        sold30, perDay: Math.round(perDay * 10) / 10, daysLeft,
        runsOutOn: daysLeft != null ? new Date(now + daysLeft * DAY).toISOString() : null,
        level, reason,
      }
    })
}

/** Who gets the alert e-mail: the saved list, else the shop's contact address. */
async function recipients(cfg: StockConfig): Promise<string[]> {
  if (cfg.emails.length) return cfg.emails
  const row = await prisma.storeSettings.findUnique({ where: { key: 'storeEmail' } })
  return [row?.value || DEFAULT_SETTINGS.storeEmail]
}

/**
 * Compare stock with the alert level and e-mail what newly became low or sold out.
 * Products back above the level are re-armed for the next warning.
 */
export async function checkStockAlerts(): Promise<{ sent: string[] }> {
  const cfg = await getStockConfig()
  const rows = await getStockOverview(cfg)
  const states = await prisma.storeSettings.findMany({ where: { key: { startsWith: STATE_PREFIX } } })
  const stateOf = new Map(states.map((s) => [s.key.slice(STATE_PREFIX.length), s.value]))

  const fresh: StockRow[] = []
  for (const r of rows) {
    const prev = stateOf.get(r.id)
    if (r.level === 'low' || r.level === 'out') {
      if (prev !== r.level) fresh.push(r)
    } else if (prev) {
      await prisma.storeSettings.deleteMany({ where: { key: STATE_PREFIX + r.id } })
    }
  }
  if (!fresh.length || !cfg.enabled) return { sent: [] }

  // Remember first, so two orders at the same moment send one e-mail, not two.
  for (const r of fresh) {
    await prisma.storeSettings.upsert({
      where: { key: STATE_PREFIX + r.id },
      create: { key: STATE_PREFIX + r.id, value: r.level },
      update: { value: r.level },
    })
  }
  try {
    await sendLowStockEmail(await recipients(cfg), fresh.map((r) => ({
      title: r.title, stock: r.stock, level: r.level as 'low' | 'out', daysLeft: r.daysLeft,
    })))
  } catch (err) {
    console.error('[stock-alerts] e-mail failed', err instanceof Error ? err.message : err)
    // Forget the state again so the next check tries once more.
    await prisma.storeSettings.deleteMany({ where: { key: { in: fresh.map((r) => STATE_PREFIX + r.id) } } })
    return { sent: [] }
  }
  return { sent: fresh.map((r) => r.title) }
}

/** Run the check after the response is out, so nobody waits for the e-mail. */
export async function checkStockLater() {
  const run = () => checkStockAlerts().then(() => undefined).catch((e) => console.error('[stock-alerts]', e))
  try {
    const { after } = await import('next/server')
    after(run)
  } catch {
    void run()
  }
}
