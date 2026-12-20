'use client'
import { useState, useEffect } from 'react'
import dynamic from 'next/dynamic'
import { DollarSign, ShoppingBag, Users, CreditCard, Globe, Package } from 'lucide-react'
import type { DataPoint, Share } from './AnalyticsCharts'

const AnalyticsCharts = dynamic(() => import('./AnalyticsCharts'), {
  ssr: false,
  loading: () => (
    <div className="space-y-6">
      <div className="bg-[#13161f] border border-white/5 rounded-2xl p-6 h-[320px] animate-pulse" />
      <div className="bg-[#13161f] border border-white/5 rounded-2xl p-6 h-[260px] animate-pulse" />
    </div>
  ),
})

const RANGES = { '7d': 7, '30d': 30, '90d': 90, '12m': 365 } as const
type RangeKey = keyof typeof RANGES
const DAY = 24 * 60 * 60 * 1000

interface AdminOrder {
  id: string; shortId: string; customer: string; email: string; date: string
  status: string; payment: string; total: number; paymentMethod: string; source?: string
  shippingAddress: { city: string; country: string }
  items: { name: string; qty: number; price: number }[]
}

const COLORS = ['#2E6B4F', '#60a5fa', '#a78bfa', '#f59e0b', '#f87171', '#94a3b8']
const CHANNEL_LABEL: Record<string, string> = {
  STOREFRONT: 'Website', WHATSAPP: 'WhatsApp', FACEBOOK: 'Facebook', INSTAGRAM: 'Instagram', TIKTOK: 'TikTok', DIRECT: 'Direct',
}
const COUNTRY_LABEL: Record<string, string> = { LB: 'Lebanon' }

const PAYMENT_BADGE: Record<string, string> = {
  AUTHORIZED: 'bg-blue-500/15 text-blue-400',
  PAID: 'bg-emerald-500/15 text-emerald-400',
  REFUNDED: 'bg-purple-500/15 text-purple-400',
  FAILED: 'bg-red-500/15 text-red-400',
  PENDING: 'bg-white/8 text-white/50',
}
const CARD = 'bg-[#13161f] border border-white/5 rounded-2xl'
const money = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

function shares(counts: Map<string, number>): Share[] {
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([name, value], i) => ({ name, value, color: COLORS[i % COLORS.length] }))
}

export default function AnalyticsPage() {
  const [range, setRange] = useState<RangeKey>('30d')
  const [orders, setOrders] = useState<AdminOrder[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/admin/orders', { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : []))
      .then(setOrders)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  // Orders in the selected period; cancelled orders never count as sales.
  const days = RANGES[range]
  const start = new Date(); start.setHours(0, 0, 0, 0); start.setTime(start.getTime() - (days - 1) * DAY)
  const inRange = orders.filter(o => new Date(o.date) >= start && o.status !== 'CANCELLED')

  const revenue = inRange.reduce((s, o) => s + o.total, 0)
  const paid = inRange.filter(o => o.payment === 'PAID').reduce((s, o) => s + o.total, 0)
  const customers = new Set(inRange.map(o => o.email.toLowerCase())).size
  const units = inRange.reduce((s, o) => s + o.items.reduce((u, i) => u + i.qty, 0), 0)

  // Chart buckets: days, or months for the 12-month view.
  const monthly = range === '12m'
  const buckets = monthly ? 12 : days
  const chart: DataPoint[] = Array.from({ length: buckets }, (_, i) => {
    let from: Date, to: Date
    if (monthly) {
      from = new Date(); from.setDate(1); from.setHours(0, 0, 0, 0); from.setMonth(from.getMonth() - (11 - i))
      to = new Date(from); to.setMonth(to.getMonth() + 1)
    } else {
      from = new Date(start.getTime() + i * DAY); to = new Date(from.getTime() + DAY)
    }
    const hits = inRange.filter(o => { const d = new Date(o.date); return d >= from && d < to })
    return {
      date: monthly ? from.toLocaleDateString('en-GB', { month: 'short' }) : from.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
      revenue: Math.round(hits.reduce((s, o) => s + o.total, 0) * 100) / 100,
      orders: hits.length,
    }
  })

  const channelCounts = new Map<string, number>()
  const methodCounts = new Map<string, number>()
  const productTotals = new Map<string, { units: number; revenue: number }>()
  const placeTotals = new Map<string, { orders: number; revenue: number }>()
  for (const o of inRange) {
    const ch = CHANNEL_LABEL[o.source ?? 'STOREFRONT'] ?? o.source ?? 'Website'
    channelCounts.set(ch, (channelCounts.get(ch) ?? 0) + 1)
    methodCounts.set(o.paymentMethod, (methodCounts.get(o.paymentMethod) ?? 0) + 1)
    for (const it of o.items) {
      const p = productTotals.get(it.name) ?? { units: 0, revenue: 0 }
      p.units += it.qty; p.revenue += it.qty * it.price
      productTotals.set(it.name, p)
    }
    const country = COUNTRY_LABEL[o.shippingAddress.country] ?? o.shippingAddress.country
    const place = [o.shippingAddress.city, country].filter(Boolean).join(', ') || 'Unknown'
    const pl = placeTotals.get(place) ?? { orders: 0, revenue: 0 }
    pl.orders += 1; pl.revenue += o.total
    placeTotals.set(place, pl)
  }
  const topProducts = [...productTotals.entries()].sort((a, b) => b[1].revenue - a[1].revenue).slice(0, 5)
  const maxProduct = topProducts[0]?.[1].revenue || 1
  const places = [...placeTotals.entries()].sort((a, b) => b[1].revenue - a[1].revenue).slice(0, 8)

  const kpis = [
    { label: 'Revenue', value: money(revenue), icon: DollarSign, accent: '#2E6B4F', bg: 'bg-emerald-500/10' },
    { label: 'Paid', value: money(paid), icon: CreditCard, accent: '#60a5fa', bg: 'bg-blue-500/10' },
    { label: 'Orders', value: inRange.length, icon: ShoppingBag, accent: '#a78bfa', bg: 'bg-purple-500/10' },
    { label: 'Customers', value: customers, icon: Users, accent: '#f59e0b', bg: 'bg-amber-500/10' },
    { label: 'Units Sold', value: units, icon: Package, accent: '#f87171', bg: 'bg-red-500/10' },
  ]

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-8">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">Analytics</h1>
          <p className="text-white/40 mt-0.5 text-sm">
            {loading ? 'Loading…' : 'Sales from your orders. Cancelled orders are not counted.'}
          </p>
        </div>
        <div className="flex rounded-xl border border-white/10 overflow-hidden text-sm">
          {(Object.keys(RANGES) as RangeKey[]).map(r => (
            <button key={r} onClick={() => setRange(r)}
              className={`px-4 py-2 font-semibold transition-colors ${range === r ? 'bg-[#4ade80] text-[#0b0d13]' : 'text-white/40 hover:bg-white/5 hover:text-white/70'}`}>
              {r}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-4">
        {kpis.map(k => (
          <div key={k.label} className={`${CARD} p-5`}>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${k.bg} mb-4`}>
              <k.icon className="w-5 h-5" style={{ color: k.accent }} />
            </div>
            <p className="text-2xl font-black text-white">{k.value}</p>
            <p className="text-xs text-white/30 mt-1">{k.label}</p>
          </div>
        ))}
      </div>

      <AnalyticsCharts data={chart} channels={shares(channelCounts)} methods={shares(methodCounts)} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className={`${CARD} p-6`}>
          <h2 className="text-lg font-bold text-white mb-5">Top Products</h2>
          {topProducts.length === 0 && <p className="text-sm text-white/30">No sales in this period yet.</p>}
          <div className="space-y-5">
            {topProducts.map(([name, p]) => (
              <div key={name}>
                <div className="flex justify-between mb-2 text-sm">
                  <span className="font-semibold text-white/80 line-clamp-1">{name}</span>
                  <span className="font-bold text-white ml-4 flex-shrink-0">{money(p.revenue)}</span>
                </div>
                <div className="h-2.5 bg-white/8 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-[#4ade80] to-[#22c55e] rounded-full" style={{ width: `${(p.revenue / maxProduct) * 100}%` }} />
                </div>
                <p className="text-xs text-white/30 mt-1">{p.units} {p.units === 1 ? 'unit' : 'units'} sold</p>
              </div>
            ))}
          </div>
        </div>

        <div className={`${CARD} p-6`}>
          <h2 className="text-lg font-bold text-white mb-5 flex items-center gap-2">
            <Globe className="w-5 h-5 text-white/30" /> Sales by Location
          </h2>
          {places.length === 0 && <p className="text-sm text-white/30">No sales in this period yet.</p>}
          <div className="space-y-2.5">
            {places.map(([place, g]) => (
              <div key={place} className="flex items-center justify-between text-sm">
                <span className="text-white/60">{place}</span>
                <div className="flex items-center gap-4">
                  <span className="text-white/30 text-xs">{g.orders} order{g.orders === 1 ? '' : 's'}</span>
                  <span className="font-bold text-white w-24 text-right">{money(g.revenue)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className={`${CARD} overflow-hidden`}>
        <div className="px-6 py-5 border-b border-white/5">
          <h2 className="text-lg font-bold text-white">Payment Ledger</h2>
          <p className="text-sm text-white/30 mt-0.5">Every order in this period with how it was paid</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/5 bg-white/3">
                {['Order', 'Customer', 'Method', 'Date', 'Status', 'Amount'].map(h => (
                  <th key={h} className="px-5 py-3.5 text-left text-xs font-semibold text-white/30 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {inRange.length === 0 && (
                <tr><td colSpan={6} className="px-5 py-10 text-center text-white/30 text-sm">{loading ? 'Loading…' : 'No orders in this period yet.'}</td></tr>
              )}
              {inRange.slice(0, 50).map(o => (
                <tr key={o.id} className="hover:bg-white/3 transition-colors">
                  <td className="px-5 py-4 font-mono text-xs text-[#4ade80]">{o.shortId}</td>
                  <td className="px-5 py-4 font-semibold text-white">{o.customer}</td>
                  <td className="px-5 py-4 text-white/40 text-xs">{o.paymentMethod}</td>
                  <td className="px-5 py-4 text-white/30 text-xs">{new Date(o.date).toLocaleDateString('en-GB')}</td>
                  <td className="px-5 py-4">
                    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${PAYMENT_BADGE[o.payment] ?? PAYMENT_BADGE.PENDING}`}>{o.payment}</span>
                  </td>
                  <td className="px-5 py-4 font-bold text-white">{money(o.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
