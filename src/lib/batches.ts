import 'server-only'
import { prisma } from './prisma'
import { ensureAdminTables } from './admin-tables'

/**
 * Batches and expiry. Each delivery can be booked with a batch code and an expiry
 * date. Orders keep changing only the product's stock; which batches that stock is
 * made of is worked out here, assuming the earliest expiry is sold first (FEFO):
 * the units in stock belong to the batches that expire last.
 */

export const EXPIRY_KEY = 'stockAlertExpiry' // private: settings route hides "stockAlert*"
export type ExpiryConfig = { warnDays: number }
const DEFAULT: ExpiryConfig = { warnDays: 60 }
const DAY = 86_400_000

export async function getExpiryConfig(): Promise<ExpiryConfig> {
  const row = await prisma.storeSettings.findUnique({ where: { key: EXPIRY_KEY } })
  try {
    const v = row ? (JSON.parse(row.value) as Partial<ExpiryConfig>) : {}
    return { warnDays: Number.isInteger(v.warnDays) && v.warnDays! >= 0 && v.warnDays! <= 730 ? v.warnDays! : DEFAULT.warnDays }
  } catch {
    return DEFAULT
  }
}

/** Today in Beirut as YYYY-MM-DD. */
function today() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Beirut' }).format(new Date())
}
export function daysUntil(ymd: string) {
  return Math.round((Date.parse(ymd + 'T00:00:00Z') - Date.parse(today() + 'T00:00:00Z')) / DAY)
}

export type BatchStatus = 'expired' | 'soon' | 'ok' | 'none'
export type BatchRow = {
  id: string; productId: string; productTitle: string; code: string | null; expiresOn: string | null
  received: number; left: number; writtenOff: number; createdAt: string; note: string | null
  daysLeft: number | null; status: BatchStatus; closed: boolean
}

/** All batches with the units still left in each, plus stock not covered by any batch. */
export async function getBatchOverview(cfg?: ExpiryConfig) {
  await ensureAdminTables()
  const { warnDays } = cfg ?? (await getExpiryConfig())
  const [batches, products] = await Promise.all([
    prisma.stockBatch.findMany({ orderBy: { createdAt: 'asc' } }),
    prisma.product.findMany({ where: { isBundle: false }, select: { id: true, title: true, stock: true } }),
  ])
  const rows: BatchRow[] = []
  const unbatched: { productId: string; title: string; units: number }[] = []
  for (const p of products) {
    // Fill the current stock from the batches that expire last (no date counts as newest).
    const mine = batches.filter((b) => b.productId === p.id)
      .sort((a, b) => (b.expiresOn ?? '9999').localeCompare(a.expiresOn ?? '9999') || b.createdAt.getTime() - a.createdAt.getTime())
    let pool = Math.max(0, p.stock)
    for (const b of mine) {
      const left = b.closedAt ? 0 : Math.min(pool, b.quantity)
      pool -= left
      const daysLeft = b.expiresOn ? daysUntil(b.expiresOn) : null
      const status: BatchStatus = daysLeft == null ? 'none' : daysLeft < 0 ? 'expired' : daysLeft <= warnDays ? 'soon' : 'ok'
      rows.push({
        id: b.id, productId: p.id, productTitle: p.title, code: b.code, expiresOn: b.expiresOn,
        received: b.quantity, left, writtenOff: b.writtenOff, createdAt: b.createdAt.toISOString(), note: b.note, daysLeft, status, closed: !!b.closedAt,
      })
    }
    if (pool > 0 && mine.length) unbatched.push({ productId: p.id, title: p.title, units: pool })
  }
  rows.sort((a, b) => (a.expiresOn ?? '9999').localeCompare(b.expiresOn ?? '9999'))
  const attention = rows.filter((r) => r.left > 0 && (r.status === 'expired' || r.status === 'soon'))
  return { warnDays, rows, unbatched, attention }
}

const YMD = /^\d{4}-\d{2}-\d{2}$/

/** Book a delivery: stock goes up and the batch is recorded, in one step. */
export async function receiveBatch(input: { productId: string; units: number; code?: string | null; expiresOn?: string | null; note?: string | null; adminName: string }) {
  await ensureAdminTables()
  if (input.expiresOn && (!YMD.test(input.expiresOn) || Number.isNaN(Date.parse(input.expiresOn)))) throw new Error('Expiry date is not valid')
  return prisma.$transaction(async (tx) => {
    const p = await tx.product.findUnique({ where: { id: input.productId }, select: { title: true, isBundle: true } })
    if (!p) throw new Error('Product not found')
    if (p.isBundle) throw new Error('Bundles have no stock of their own')
    const updated = await tx.product.update({ where: { id: input.productId }, data: { stock: { increment: input.units } }, select: { stock: true } })
    const batch = await tx.stockBatch.create({
      data: { productId: input.productId, quantity: input.units, code: input.code || null, expiresOn: input.expiresOn || null, note: input.note || null, adminName: input.adminName },
    })
    return { title: p.title, stock: updated.stock, batch }
  })
}

/** Take the units left in a batch out of stock (expired, damaged, recalled). */
export async function writeOffBatch(id: string) {
  const { rows } = await getBatchOverview()
  const row = rows.find((r) => r.id === id)
  if (!row) throw new Error('Batch not found')
  if (row.closed || row.left <= 0) throw new Error('Nothing left in this batch')
  return prisma.$transaction(async (tx) => {
    // Only if the stock has not dropped since we looked (a sale in between).
    const dec = await tx.product.updateMany({ where: { id: row.productId, stock: { gte: row.left } }, data: { stock: { decrement: row.left } } })
    if (dec.count !== 1) throw new Error('Stock changed, try again')
    // Close it: later stock (returns, corrections) never lands in a written-off batch.
    await tx.stockBatch.update({ where: { id }, data: { writtenOff: row.left, closedAt: new Date() } })
    return { units: row.left, title: row.productTitle, code: row.code }
  })
}
