import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/admin-guard'
import { ensureAdminTables } from '@/lib/admin-tables'

const MIN = 60_000
const DAY = 864e5

type Range = 'today' | '7d' | '30d'

function startOf(range: Range): Date {
  const d = new Date(); d.setHours(0, 0, 0, 0)
  if (range === '7d') d.setTime(d.getTime() - 6 * DAY)
  if (range === '30d') d.setTime(d.getTime() - 29 * DAY)
  return d
}

function top(map: Map<string, Set<string>>, n = 8) {
  return [...map.entries()].map(([name, set]) => ({ name, visitors: set.size }))
    .sort((a, b) => b.visitors - a.visitors).slice(0, n)
}
function add(map: Map<string, Set<string>>, key: string | null | undefined, visitor: string) {
  const k = key || 'unknown'
  if (!map.has(k)) map.set(k, new Set())
  map.get(k)!.add(visitor)
}

/** Live visitors (last 5 minutes) and the visit funnel for a period. */
export async function GET(req: NextRequest) {
  const g = await requireAdmin(req, ['analytics', 'dashboard'])
  if (!g.ok) return g.res
  const raw = req.nextUrl.searchParams.get('range')
  const range: Range = raw === '7d' || raw === '30d' ? raw : 'today'
  const start = startOf(range)

  if (!(await ensureAdminTables())) return NextResponse.json({ error: 'Analytics are not available right now.' }, { status: 503 })

  const [events, orders] = await Promise.all([
    prisma.analyticsEvent.findMany({
      where: { createdAt: { gte: new Date(Math.min(start.getTime(), Date.now() - 5 * MIN)) } },
      select: { createdAt: true, visitor: true, type: true, path: true, referrer: true, device: true, country: true, lang: true },
      orderBy: { createdAt: 'asc' },
      take: 200_000,
    }),
    prisma.order.findMany({
      where: { createdAt: { gte: start }, status: { not: 'CANCELLED' } },
      select: { total: true },
    }),
  ])

  // ── Right now ──
  const nowCut = Date.now() - 5 * MIN
  const recent = events.filter(e => e.createdAt.getTime() >= nowCut)
  const lastPage = new Map<string, { path: string; device: string | null; at: Date; referrer: string | null; country: string | null }>()
  for (const e of recent) if (e.type === 'pageview') lastPage.set(e.visitor, { path: e.path, device: e.device, at: e.createdAt, referrer: e.referrer, country: e.country })
  const activeVisitors = new Set(recent.map(e => e.visitor))
  const nowPages = new Map<string, Set<string>>()
  for (const [v, p] of lastPage) add(nowPages, p.path, v)
  const cartNow = new Set(recent.filter(e => e.type === 'add_to_cart' || e.path.startsWith('/checkout') || e.path.startsWith('/cart')).map(e => e.visitor))

  // ── Period ──
  const period = events.filter(e => e.createdAt >= start)
  const views = period.filter(e => e.type === 'pageview')
  const visitors = new Set(period.map(e => e.visitor))
  const sources = new Map<string, Set<string>>(), devices = new Map<string, Set<string>>()
  const countries = new Map<string, Set<string>>(), langs = new Map<string, Set<string>>(), pages = new Map<string, Set<string>>()
  const firstSource = new Map<string, string>()
  for (const e of views) {
    if (!firstSource.has(e.visitor)) firstSource.set(e.visitor, e.referrer || 'direct')
    add(devices, e.device, e.visitor)
    add(countries, e.country, e.visitor)
    add(langs, e.lang, e.visitor)
    add(pages, e.path, e.visitor)
  }
  for (const [v, s] of firstSource) add(sources, s, v)

  const has = (pred: (e: (typeof period)[number]) => boolean) => new Set(period.filter(pred).map(e => e.visitor)).size
  const funnel = [
    { step: 'Visited the shop', visitors: visitors.size },
    { step: 'Viewed a product', visitors: has(e => e.type === 'pageview' && e.path.startsWith('/products/')) },
    { step: 'Added to cart', visitors: has(e => e.type === 'add_to_cart') },
    { step: 'Started checkout', visitors: has(e => e.type === 'checkout' || (e.type === 'pageview' && e.path.startsWith('/checkout'))) },
    { step: 'Ordered', visitors: has(e => e.type === 'purchase') },
  ]

  // Page views over time: hours for today, days otherwise.
  const buckets = range === 'today' ? 24 : range === '7d' ? 7 : 30
  const size = range === 'today' ? 3600_000 : DAY
  const timeline = Array.from({ length: buckets }, (_, i) => {
    const from = start.getTime() + i * size
    const inB = views.filter(e => e.createdAt.getTime() >= from && e.createdAt.getTime() < from + size)
    const label = range === 'today'
      ? `${String(i).padStart(2, '0')}:00`
      : new Date(from).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
    return { label, views: inB.length, visitors: new Set(inB.map(e => e.visitor)).size }
  })

  const revenue = Math.round(orders.reduce((s, o) => s + o.total, 0) * 100) / 100
  return NextResponse.json({
    range,
    now: {
      visitors: activeVisitors.size,
      inCheckout: cartNow.size,
      pages: top(nowPages, 6),
      sessions: [...lastPage.values()].sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, 12).map(p => ({
        path: p.path, device: p.device, source: p.referrer, country: p.country, at: p.at.toISOString(),
      })),
    },
    visitors: visitors.size,
    pageviews: views.length,
    pagesPerVisit: visitors.size ? Math.round((views.length / visitors.size) * 10) / 10 : 0,
    orders: orders.length,
    revenue,
    conversion: visitors.size ? Math.round((orders.length / visitors.size) * 1000) / 10 : 0,
    funnel,
    timeline,
    sources: top(sources),
    devices: top(devices, 3),
    countries: top(countries, 6),
    languages: top(langs, 3),
    topPages: top(pages, 8),
  })
}
