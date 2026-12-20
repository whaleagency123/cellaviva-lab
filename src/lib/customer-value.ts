import 'server-only'
import { prisma } from './prisma'
import { normalizeLebanesePhone } from './order-pricing'

/**
 * Customer value and repeat buyers, computed from orders.
 * A customer is everyone who ordered with the same e-mail OR the same phone
 * (cash-on-delivery customers often type a new e-mail but keep their number).
 * Only real sales count: not cancelled, not refunded, not failed.
 */

const DAY = 86_400_000
/** Without their own rhythm yet, we expect a re-order after this many days (one bottle lasts about 6 weeks). */
export const DEFAULT_REORDER_DAYS = 45
const LOST_AFTER_DAYS = 180
const MIN_GAP_DAYS = 14

export type Segment = 'vip' | 'loyal' | 'new' | 'one_time' | 'at_risk' | 'lost'

export interface CustomerValue {
  key: string
  name: string
  email: string
  phone: string | null
  lang: 'en' | 'ar'
  orders: number
  spent: number
  avgOrder: number
  firstOrder: string
  lastOrder: string
  daysSinceLast: number
  /** Average days between orders (repeat customers only). */
  gapDays: number | null
  nextOrderDue: string
  segment: Segment
  favorite: { title: string; quantity: number } | null
}

export interface ValueOverview {
  customers: number
  repeatCustomers: number
  repeatRate: number
  revenue: number
  repeatRevenue: number
  repeatRevenueShare: number
  avgValue: number
  avgOrders: number
  avgDaysToSecond: number | null
  vipThreshold: number
  segments: Record<Segment, { count: number; value: number }>
  cohorts: { month: string; customers: number; returned: number; rate: number; revenue: number }[]
}

/** Same number in any spelling (+961 3…, 03…, 00961…) gives the same key; other countries: digits. */
const normPhone = (p: string | null | undefined) => {
  if (!p) return null
  const lb = normalizeLebanesePhone(p)
  if (lb) return lb
  const d = p.replace(/\D/g, '')
  return d.length >= 7 ? d : null
}

export async function getCustomerValues(now = Date.now()): Promise<{ customers: CustomerValue[]; overview: ValueOverview }> {
  const orders = await prisma.order.findMany({
    where: { status: { not: 'CANCELLED' }, paymentStatus: { notIn: ['REFUNDED', 'FAILED'] } },
    orderBy: { createdAt: 'asc' },
    select: {
      id: true, customerName: true, customerEmail: true, customerPhone: true, total: true, createdAt: true,
      lineItems: { select: { quantity: true, product: { select: { title: true } } } },
    },
  })
  const langs = await prisma.orderDelivery.findMany({ where: { lang: 'ar' }, select: { orderId: true } }).catch(() => [])
  const arabic = new Set(langs.map((l) => l.orderId))

  // Group orders: same e-mail or same phone is the same customer (union-find).
  const parent = orders.map((_, i) => i)
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])))
  const firstBy = new Map<string, number>()
  orders.forEach((o, i) => {
    for (const k of [`e:${o.customerEmail.trim().toLowerCase()}`, normPhone(o.customerPhone) && `p:${normPhone(o.customerPhone)}`]) {
      if (!k) continue
      const j = firstBy.get(k)
      if (j === undefined) firstBy.set(k, i)
      else parent[find(i)] = find(j)
    }
  })
  const groups = new Map<number, typeof orders>()
  orders.forEach((o, i) => {
    const r = find(i)
    if (!groups.has(r)) groups.set(r, [])
    groups.get(r)!.push(o)
  })

  const list: Omit<CustomerValue, 'segment'>[] = []
  for (const g of groups.values()) {
    const last = g[g.length - 1]
    const spent = Math.round(g.reduce((s, o) => s + o.total, 0) * 100) / 100
    const firstAt = g[0].createdAt.getTime()
    const lastAt = last.createdAt.getTime()
    // Rhythm from distinct order days (several orders on one day are one shopping trip);
    // a bottle does not run out within two weeks.
    const days = new Set(g.map((o) => o.createdAt.toISOString().slice(0, 10))).size
    const gapDays = days > 1 ? Math.max(MIN_GAP_DAYS, Math.round((lastAt - firstAt) / DAY / (days - 1))) : null
    const counts = new Map<string, number>()
    for (const o of g) for (const li of o.lineItems) counts.set(li.product.title, (counts.get(li.product.title) ?? 0) + li.quantity)
    const fav = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]
    list.push({
      key: g[0].id,
      name: last.customerName,
      email: last.customerEmail,
      phone: [...g].reverse().find((o) => o.customerPhone)?.customerPhone ?? null,
      lang: g.some((o) => arabic.has(o.id)) ? 'ar' : 'en',
      orders: g.length,
      spent,
      avgOrder: Math.round((spent / g.length) * 100) / 100,
      firstOrder: g[0].createdAt.toISOString(),
      lastOrder: last.createdAt.toISOString(),
      daysSinceLast: Math.floor((now - lastAt) / DAY),
      gapDays,
      nextOrderDue: new Date(lastAt + (gapDays ?? DEFAULT_REORDER_DAYS) * DAY).toISOString(),
      favorite: fav ? { title: fav[0], quantity: fav[1] } : null,
    })
  }

  // VIP: the top 10 % by spend, among customers who ordered more than once.
  const repeatSpends = list.filter((c) => c.orders > 1).map((c) => c.spent).sort((a, b) => b - a)
  const vipThreshold = repeatSpends.length ? repeatSpends[Math.max(0, Math.ceil(repeatSpends.length * 0.1) - 1)] : Infinity

  const customers: CustomerValue[] = list.map((c) => {
    const expected = c.gapDays ?? DEFAULT_REORDER_DAYS
    let segment: Segment
    if (c.daysSinceLast > LOST_AFTER_DAYS) segment = 'lost'
    else if (c.orders > 1 && c.daysSinceLast > Math.max(expected * 2, 60)) segment = 'at_risk'
    else if (c.orders > 1 && c.spent >= vipThreshold) segment = 'vip'
    else if (c.orders > 1) segment = 'loyal'
    else if (c.daysSinceLast <= 60) segment = 'new'
    else segment = 'one_time'
    return { ...c, segment }
  }).sort((a, b) => b.spent - a.spent)

  const repeat = customers.filter((c) => c.orders > 1)
  const revenue = customers.reduce((s, c) => s + c.spent, 0)
  // Revenue from second and later orders: what repeat buying brings in.
  const repeatRevenue = repeat.reduce((s, c) => s + c.spent - c.spent / c.orders, 0)
  const toSecond = [...groups.values()].filter((g) => g.length > 1).map((g) => (g[1].createdAt.getTime() - g[0].createdAt.getTime()) / DAY)

  const segments = Object.fromEntries((['vip', 'loyal', 'new', 'one_time', 'at_risk', 'lost'] as Segment[]).map((s) => {
    const inSeg = customers.filter((c) => c.segment === s)
    return [s, { count: inSeg.length, value: round(inSeg.reduce((t, c) => t + c.spent, 0)) }]
  })) as ValueOverview['segments']

  // Cohorts: customers by the month of their first order, and how many came back.
  const byMonth = new Map<string, { customers: number; returned: number; revenue: number }>()
  for (const c of customers) {
    const m = c.firstOrder.slice(0, 7)
    const row = byMonth.get(m) ?? { customers: 0, returned: 0, revenue: 0 }
    row.customers++
    if (c.orders > 1) row.returned++
    row.revenue += c.spent
    byMonth.set(m, row)
  }
  const cohorts = [...byMonth.entries()].sort((a, b) => b[0].localeCompare(a[0])).slice(0, 12)
    .map(([month, r]) => ({ month, ...r, revenue: round(r.revenue), rate: r.customers ? Math.round((r.returned / r.customers) * 100) : 0 }))

  return {
    customers,
    overview: {
      customers: customers.length,
      repeatCustomers: repeat.length,
      repeatRate: customers.length ? Math.round((repeat.length / customers.length) * 100) : 0,
      revenue: round(revenue),
      repeatRevenue: round(repeatRevenue),
      repeatRevenueShare: revenue ? Math.round((repeatRevenue / revenue) * 100) : 0,
      avgValue: customers.length ? round(revenue / customers.length) : 0,
      avgOrders: customers.length ? Math.round((orders.length / customers.length) * 10) / 10 : 0,
      avgDaysToSecond: toSecond.length ? Math.round(toSecond.reduce((a, b) => a + b, 0) / toSecond.length) : null,
      vipThreshold: Number.isFinite(vipThreshold) ? vipThreshold : 0,
      segments,
      cohorts,
    },
  }
}

const round = (n: number) => Math.round(n * 100) / 100
