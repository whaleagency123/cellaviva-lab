import 'server-only'
import { randomUUID } from 'crypto'
import { prisma } from './prisma'
import { ensureAdminTables } from './admin-tables'
import { paymentKind } from './order-status'

/**
 * Weekly settlement with each courier. Every delivered order is settled exactly
 * once: the courier hands over the cash they collected for cash-on-delivery
 * orders, minus their fee per delivery. Orders not settled in their own week
 * stay open and show up in the next one.
 */

const TZ = 'Asia/Beirut'
const DAY = 86_400_000
export const FEES_KEY = 'courierFees:config'
export type FeeConfig = { defaultFee: number; couriers: { name: string; fee: number }[] }
export const DEFAULT_FEES: FeeConfig = { defaultFee: 0, couriers: [] }

export async function getFeeConfig(): Promise<FeeConfig> {
  const row = await prisma.storeSettings.findUnique({ where: { key: FEES_KEY } })
  if (!row) return DEFAULT_FEES
  try {
    const v = JSON.parse(row.value) as Partial<FeeConfig>
    return {
      defaultFee: Number.isFinite(v.defaultFee) ? Number(v.defaultFee) : 0,
      couriers: Array.isArray(v.couriers) ? v.couriers.filter((c) => c && typeof c.name === 'string').map((c) => ({ name: c.name, fee: Number(c.fee) || 0 })) : [],
    }
  } catch {
    return DEFAULT_FEES
  }
}

/** Courier names are typed by hand: "Aramex", "aramex " and "ARAMEX" are the same courier. */
export const courierKey = (name: string | null | undefined) => (name ?? '').trim().replace(/\s+/g, ' ').toLowerCase()

export function feeFor(cfg: FeeConfig, courier: string) {
  const own = cfg.couriers.find((c) => courierKey(c.name) === courierKey(courier))
  return own ? own.fee : cfg.defaultFee
}

/** Calendar parts of a moment in Beirut. */
function beirutParts(at: number) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date(at))
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value)
  return { y: get('year'), m: get('month'), d: get('day'), h: get('hour'), min: get('minute') }
}

/** Offset of Beirut from UTC at a moment, in minutes (+120 or +180). */
function tzOffset(at: number) {
  const p = beirutParts(at)
  return (Date.UTC(p.y, p.m - 1, p.d, p.h, p.min) - Math.floor(at / 60000) * 60000) / 60000
}

/** Midnight in Beirut on a calendar day (YYYY-MM-DD), as a UTC timestamp. */
export function beirutMidnight(ymd: string) {
  const [y, m, d] = ymd.split('-').map(Number)
  const guess = Date.UTC(y, m - 1, d)
  return guess - tzOffset(guess - 3 * 3600_000) * 60000
}

/** Today in Beirut as YYYY-MM-DD. */
export function beirutToday(now = Date.now()) {
  const p = beirutParts(now)
  return `${p.y}-${String(p.m).padStart(2, '0')}-${String(p.d).padStart(2, '0')}`
}

/** The Monday (YYYY-MM-DD) of the week a day belongs to. */
export function mondayOf(ymd: string) {
  const t = Date.parse(ymd + 'T00:00:00Z')
  const dow = (new Date(t).getUTCDay() + 6) % 7
  return new Date(t - dow * DAY).toISOString().slice(0, 10)
}

export const addDays = (ymd: string, n: number) => new Date(Date.parse(ymd + 'T00:00:00Z') + n * DAY).toISOString().slice(0, 10)

export interface OpenOrder {
  id: string; number: string; customer: string; city: string; total: number
  method: ReturnType<typeof paymentKind>; cash: number; deliveredAt: string; fromEarlierWeek: boolean
  courier: string; cashMarked: boolean; paid: boolean
}

export interface CourierWeek {
  key: string; courier: string; fee: number
  orders: OpenOrder[]; deliveries: number; cash: number; fees: number; net: number
}

/**
 * Delivered, not yet settled orders up to the end of the week starting on `monday`,
 * grouped by courier. Orders without a courier are returned apart: they cannot be settled.
 */
export async function openForWeek(monday: string) {
  const empty = { couriers: [] as CourierWeek[], noCourier: [] as OpenOrder[], from: monday, to: addDays(monday, 6) }
  if (!(await ensureAdminTables())) return empty
  const start = beirutMidnight(monday)
  const end = beirutMidnight(addDays(monday, 7))
  const cfg = await getFeeConfig()

  const orders = await prisma.order.findMany({
    where: { status: 'DELIVERED', updatedAt: { gte: new Date(start - 120 * DAY) } },
    select: { id: true, customerName: true, total: true, paymentStatus: true, stripePaymentId: true, shippingAddress: true, updatedAt: true },
  })
  const del = new Map((await prisma.orderDelivery.findMany({ where: { orderId: { in: orders.map((o) => o.id) } } })).map((d) => [d.orderId, d]))

  const groups = new Map<string, CourierWeek>()
  const noCourier: OpenOrder[] = []
  for (const o of orders) {
    const d = del.get(o.id)
    if (d?.settlementId) continue
    const at = (d?.deliveredAt ?? o.updatedAt).getTime()
    if (at >= end) continue
    const method = paymentKind(o.stripePaymentId)
    // Cash the courier holds: a cash order the shop has not marked as paid yet.
    const cash = method === 'cod' && o.paymentStatus !== 'PAID' ? round(o.total) : 0
    const a = (o.shippingAddress ?? {}) as Record<string, string | undefined>
    const row: OpenOrder = {
      id: o.id, number: o.id.slice(0, 10).toUpperCase(), customer: o.customerName, city: a.city ?? '',
      total: round(o.total), method, cash, deliveredAt: new Date(at).toISOString(), fromEarlierWeek: at < start,
      courier: d?.courier?.trim() ?? '', cashMarked: Boolean(d?.cashCollected), paid: o.paymentStatus === 'PAID',
    }
    const key = courierKey(d?.courier)
    if (!key) { noCourier.push(row); continue }
    if (!groups.has(key)) groups.set(key, { key, courier: row.courier, fee: feeFor(cfg, row.courier), orders: [], deliveries: 0, cash: 0, fees: 0, net: 0 })
    groups.get(key)!.orders.push(row)
  }
  const couriers = [...groups.values()].map((g) => {
    // Show the courier as written in the fee list, else the spelling used most often.
    const spelled = new Map<string, number>()
    for (const o of g.orders) { const n = o.courier.replace(/\s+/g, ' '); spelled.set(n, (spelled.get(n) ?? 0) + 1) }
    g.courier = cfg.couriers.find((c) => courierKey(c.name) === g.key)?.name.trim() ?? [...spelled.entries()].sort((a, b) => b[1] - a[1])[0][0]
    g.orders.sort((a, b) => a.deliveredAt.localeCompare(b.deliveredAt))
    g.deliveries = g.orders.length
    g.cash = round(g.orders.reduce((s, o) => s + o.cash, 0))
    g.fees = round(g.deliveries * g.fee)
    g.net = round(g.cash - g.fees)
    return g
  }).sort((a, b) => b.cash - a.cash)
  return { ...empty, couriers, noCourier }
}

export class SettleError extends Error {}

/**
 * Settle a courier's orders: record the statement, mark each order as settled
 * and the cash orders as paid. All or nothing.
 */
export async function settle(input: { courier: string; monday: string; orderIds: string[]; reference?: string | null; note?: string | null; adminName: string }) {
  const { couriers } = await openForWeek(input.monday)
  const group = couriers.find((c) => c.key === courierKey(input.courier))
  if (!group) throw new SettleError('Nothing open for this courier')
  const byId = new Map(group.orders.map((o) => [o.id, o]))
  const chosen = [...new Set(input.orderIds)].map((id) => byId.get(id))
  if (!chosen.length || chosen.some((o) => !o)) throw new SettleError('Some orders are no longer open for this courier. Reload and try again.')
  const rows = chosen as OpenOrder[]
  const cash = round(rows.reduce((s, o) => s + o.cash, 0))
  const fees = round(rows.length * group.fee)
  const paidIds = rows.filter((o) => o.cash > 0).map((o) => o.id)
  const id = randomUUID()
  const now = new Date()

  await prisma.$transaction(async (tx) => {
    // Claim the orders first: a second click or a second admin cannot settle them twice.
    const claimed = await tx.orderDelivery.updateMany({ where: { orderId: { in: rows.map((o) => o.id) }, settlementId: null }, data: { settlementId: id } })
    if (claimed.count !== rows.length) throw new SettleError('Some orders were settled meanwhile. Reload and try again.')
    await tx.courierSettlement.create({
      data: {
        id, courier: group.courier, periodFrom: new Date(beirutMidnight(input.monday)), periodTo: new Date(beirutMidnight(addDays(input.monday, 7)) - 1),
        orders: rows.length, cash, fees, net: round(cash - fees), orderIds: rows.map((o) => o.id), paidOrderIds: paidIds,
        reference: input.reference || null, note: input.note || null, adminName: input.adminName,
      },
    })
    if (paidIds.length) {
      await tx.order.updateMany({ where: { id: { in: paidIds }, paymentStatus: { not: 'PAID' } }, data: { paymentStatus: 'PAID' } })
      await tx.orderDelivery.updateMany({ where: { orderId: { in: paidIds }, cashCollected: false }, data: { cashCollected: true, cashCollectedAt: now } })
    }
  })
  return { id, courier: group.courier, orders: rows.length, cash, fees, net: round(cash - fees) }
}

/** Undo a settlement made by mistake: its orders are open again and its cash orders unpaid. */
export async function undoSettlement(id: string) {
  const s = await prisma.courierSettlement.findUnique({ where: { id } })
  if (!s) throw new SettleError('Settlement not found')
  const paidIds = (s.paidOrderIds as string[]) ?? []
  await prisma.$transaction([
    prisma.orderDelivery.updateMany({ where: { settlementId: id }, data: { settlementId: null } }),
    prisma.order.updateMany({ where: { id: { in: paidIds } }, data: { paymentStatus: 'PENDING' } }),
    prisma.courierSettlement.delete({ where: { id } }),
  ])
  return s
}

export const round = (n: number) => Math.round(n * 100) / 100
