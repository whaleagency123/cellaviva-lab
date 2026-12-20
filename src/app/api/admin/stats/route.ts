import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/admin-guard'
import { getStockConfig, getStockOverview } from '@/lib/stock-alerts'


type RangeKey = 'today' | '7d' | '30d' | '90d'
const DAY = 24 * 60 * 60 * 1000

/** Start of the period and how the chart splits it into buckets. */
function periodFor(range: RangeKey, now: Date) {
  if (range === 'today') {
    const start = new Date(now); start.setHours(0, 0, 0, 0)
    return { start, bucketMs: 4 * 60 * 60 * 1000, buckets: 6, length: DAY }
  }
  const days = range === '7d' ? 7 : range === '30d' ? 30 : 90
  const start = new Date(now); start.setHours(0, 0, 0, 0)
  start.setTime(start.getTime() - (days - 1) * DAY)
  const bucketDays = range === '90d' ? 7 : 1
  return { start, bucketMs: bucketDays * DAY, buckets: Math.ceil(days / bucketDays), length: days * DAY }
}

function bucketLabel(range: RangeKey, at: Date) {
  if (range === 'today') return at.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  if (range === '7d') return at.toLocaleDateString('en-GB', { weekday: 'short' })
  return at.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

function pctChange(cur: number, prev: number) {
  if (prev === 0) return cur > 0 ? 100 : 0
  return Math.round(((cur - prev) / prev) * 1000) / 10
}

export async function GET(req: NextRequest) {
  const g = await requireAdmin(req, ['dashboard', 'orders', 'analytics'])
  if (!g.ok) return g.res

  try {
    const raw = req.nextUrl.searchParams.get('range')
    const range: RangeKey = raw === 'today' || raw === '30d' || raw === '90d' ? raw : '7d'
    const now = new Date()
    const { start, bucketMs, buckets, length } = periodFor(range, now)
    const prevStart = new Date(start.getTime() - length)

    // Cancelled orders never count as sales.
    const counted = { status: { not: 'CANCELLED' as const } }

    const stockCfg = await getStockConfig()
    const [periodOrders, prevOrders, items, recentOrders, products, openOrders, customerEmails, inquiries, reviews, unpaid] =
      await Promise.all([
        prisma.order.findMany({
          where: { ...counted, createdAt: { gte: start } },
          select: { total: true, createdAt: true },
        }),
        prisma.order.findMany({
          where: { ...counted, createdAt: { gte: prevStart, lt: start } },
          select: { total: true, createdAt: true },
        }),
        prisma.orderItem.findMany({
          where: { order: { ...counted, createdAt: { gte: start } } },
          select: { productId: true, quantity: true, price: true, product: { select: { title: true } } },
        }),
        prisma.order.findMany({
          orderBy: { createdAt: 'desc' },
          take: 5,
          select: { id: true, customerName: true, total: true, status: true, paymentStatus: true, createdAt: true, updatedAt: true },
        }),
        // Low or sold out by the alert level and sales pace set in Admin → Stock.
        getStockOverview(stockCfg).then(rows => rows
          .filter(r => r.level === 'low' || r.level === 'out')
          .sort((a, b) => a.stock - b.stock)
          .map(r => ({ title: r.title, stock: r.stock, reason: r.reason }))),
        prisma.order.count({ where: { status: { in: ['PENDING', 'PROCESSING'] } } }),
        prisma.order.findMany({ distinct: ['customerEmail'], select: { customerEmail: true } }),
        prisma.contactInquiry.findMany({ orderBy: { createdAt: 'desc' }, take: 5, select: { name: true, createdAt: true } }),
        prisma.review.findMany({ orderBy: { createdAt: 'desc' }, take: 5, select: { authorName: true, rating: true, createdAt: true } }),
        // Cash on delivery / Whish orders whose money has not come in yet.
        prisma.order.aggregate({
          where: { ...counted, paymentStatus: { in: ['PENDING', 'AUTHORIZED'] } },
          _count: true,
          _sum: { total: true },
        }),
      ])

    const revenue = periodOrders.reduce((s, o) => s + o.total, 0)
    const prevRevenue = prevOrders.reduce((s, o) => s + o.total, 0)

    // Chart: one point per bucket, with the same bucket of the previous period beside it.
    const chart = Array.from({ length: buckets }, (_, i) => {
      const from = start.getTime() + i * bucketMs
      const to = from + bucketMs
      const inBucket = periodOrders.filter(o => o.createdAt.getTime() >= from && o.createdAt.getTime() < to)
      const prevInBucket = prevOrders.filter(o => {
        const t = o.createdAt.getTime() + length
        return t >= from && t < to
      })
      return {
        label: bucketLabel(range, new Date(from)),
        revenue: Math.round(inBucket.reduce((s, o) => s + o.total, 0) * 100) / 100,
        orders: inBucket.length,
        prev: Math.round(prevInBucket.reduce((s, o) => s + o.total, 0) * 100) / 100,
      }
    })

    // Top products in the period, by revenue.
    const byProduct = new Map<string, { name: string; units: number; revenue: number }>()
    for (const it of items) {
      const p = byProduct.get(it.productId) ?? { name: it.product.title, units: 0, revenue: 0 }
      p.units += it.quantity
      p.revenue += it.quantity * it.price
      byProduct.set(it.productId, p)
    }
    const itemsRevenue = [...byProduct.values()].reduce((s, p) => s + p.revenue, 0)
    const topProducts = [...byProduct.values()]
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 4)
      .map(p => ({ ...p, revenue: Math.round(p.revenue * 100) / 100, pct: itemsRevenue ? Math.round((p.revenue / itemsRevenue) * 100) : 0 }))

    // Activity feed: the newest orders, messages and reviews, newest first.
    const activity = [
      ...recentOrders.map(o => ({
        at: o.createdAt.toISOString(),
        type: 'order' as const,
        text: `New order #${o.id.slice(0, 8).toUpperCase()} from ${o.customerName} ($${o.total.toFixed(2)})`,
      })),
      ...inquiries.map(q => ({ at: q.createdAt.toISOString(), type: 'customer' as const, text: `New message from ${q.name}` })),
      ...reviews.map(r => ({ at: r.createdAt.toISOString(), type: 'payment' as const, text: `New ${r.rating}★ review by ${r.authorName}` })),
      ...products.map(p => ({ at: now.toISOString(), type: 'alert' as const, text: p.stock <= 0 ? `Sold out: ${p.title}` : `Low stock: ${p.title} at ${p.stock} units` })),
    ]
      .sort((a, b) => b.at.localeCompare(a.at))
      .slice(0, 6)

    return NextResponse.json({
      range,
      revenue: Math.round(revenue * 100) / 100,
      orders: periodOrders.length,
      aov: periodOrders.length ? Math.round((revenue / periodOrders.length) * 100) / 100 : 0,
      revChange: pctChange(revenue, prevRevenue),
      ordChange: pctChange(periodOrders.length, prevOrders.length),
      openOrders,
      awaitingPayment: unpaid._count,
      awaitingAmount: Math.round((unpaid._sum.total ?? 0) * 100) / 100,
      customers: customerEmails.length,
      chart,
      topProducts,
      recentOrders: recentOrders.map(o => ({
        id: o.id,
        customer: o.customerName,
        date: o.createdAt.toISOString(),
        status: o.status,
        total: o.total,
      })),
      lowStock: products.map(p => ({ name: p.title, stock: p.stock, threshold: stockCfg.threshold, reason: p.reason })),
      activity,
    })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
