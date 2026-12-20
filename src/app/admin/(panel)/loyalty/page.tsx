'use client'

import { useEffect, useMemo, useState } from 'react'
import { Crown, Repeat, Wallet, Timer, MessageCircle, Phone, Loader2, Search } from 'lucide-react'
import { Page, PageHeader, Card, Stat, Badge, Segmented, btn } from '@/components/admin/ui'
import { cn } from '@/lib/utils'

type Segment = 'vip' | 'loyal' | 'new' | 'one_time' | 'at_risk' | 'lost'
interface Customer {
  key: string; name: string; email: string; phone: string | null; lang: 'en' | 'ar'
  orders: number; spent: number; avgOrder: number; firstOrder: string; lastOrder: string
  daysSinceLast: number; gapDays: number | null; nextOrderDue: string; segment: Segment
  favorite: { title: string; quantity: number } | null
}
interface Overview {
  customers: number; repeatCustomers: number; repeatRate: number; revenue: number
  repeatRevenue: number; repeatRevenueShare: number; avgValue: number; avgOrders: number
  avgDaysToSecond: number | null; vipThreshold: number
  segments: Record<Segment, { count: number; value: number }>
  cohorts: { month: string; customers: number; returned: number; rate: number; revenue: number }[]
}
type View = 'due' | 'top' | Segment

const SEG: Record<Segment, { label: string; hint: string; tone: 'gold' | 'green' | 'blue' | 'neutral' | 'red' | 'violet' }> = {
  vip: { label: 'VIP', hint: 'Top 10 % of repeat buyers by spend', tone: 'gold' },
  loyal: { label: 'Repeat buyers', hint: 'Ordered more than once', tone: 'green' },
  new: { label: 'New', hint: 'First order in the last 60 days', tone: 'blue' },
  one_time: { label: 'One-time', hint: 'One order, more than 60 days ago', tone: 'neutral' },
  at_risk: { label: 'At risk', hint: 'Repeat buyers far past their usual rhythm', tone: 'red' },
  lost: { label: 'Lost', hint: 'No order for 6 months', tone: 'violet' },
}
const SITE = 'https://www.cellavivalab.com'
const money = (n: number) => `$${n.toLocaleString('en-US', { maximumFractionDigits: 0 })}`
const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
const month = (m: string) => new Date(m + '-01T00:00:00Z').toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' })

function dueText(c: Customer, now: number) {
  const d = Math.round((new Date(c.nextOrderDue).getTime() - now) / 86_400_000)
  if (d > 1) return `Next order expected in ${d} days`
  if (d >= -1) return 'Next order expected now'
  return `Next order ${-d} days overdue`
}

function waLink(c: Customer) {
  const digits = (c.phone ?? '').replace(/\D/g, '')
  if (digits.length < 7) return null
  const intl = digits.startsWith('961') ? digits : `961${digits.replace(/^0/, '')}`
  const first = c.name.split(/\s+/)[0]
  const product = c.favorite?.title
  const text = c.lang === 'ar'
    ? `مرحباً ${first}، معك CELLAVIVA LAB 🌿 ${product ? `هل اقترب ${product} من النفاد؟ ` : ''}يسعدنا تجهيز طلبك التالي وتوصيله إليك. ${SITE}/products`
    : `Hi ${first}, this is CELLAVIVA LAB 🌿 ${product ? `Running low on your ${product}? ` : ''}We'd be happy to prepare your next order and deliver it to you. ${SITE}/products`
  return `https://wa.me/${intl}?text=${encodeURIComponent(text)}`
}

export default function LoyaltyPage() {
  const [data, setData] = useState<{ overview: Overview; customers: Customer[] } | null>(null)
  const [error, setError] = useState('')
  const [view, setView] = useState<View>('due')
  const [q, setQ] = useState('')
  const [now] = useState(() => Date.now())

  useEffect(() => {
    fetch('/api/admin/customer-value', { cache: 'no-store' })
      .then(async r => { const d = await r.json(); if (!r.ok) throw new Error(d.error ?? 'Could not load'); setData(d) })
      .catch(e => setError(e.message))
  }, [])

  const list = useMemo(() => {
    if (!data) return []
    let rows = data.customers
    if (view === 'due') {
      // Expected to re-order between two weeks ago and one week from now.
      rows = rows.filter(c => c.segment !== 'lost' && Math.abs(new Date(c.nextOrderDue).getTime() - now - 3.5 * 86_400_000) <= 10.5 * 86_400_000)
        .sort((a, b) => b.spent - a.spent)
    } else if (view !== 'top') rows = rows.filter(c => c.segment === view)
    const term = q.trim().toLowerCase()
    if (term) rows = rows.filter(c => [c.name, c.email, c.phone ?? ''].some(v => v.toLowerCase().includes(term)))
    return rows.slice(0, 100)
  }, [data, view, q, now])

  if (!data) {
    return <Page><PageHeader eyebrow="Customers" title="Customer value" />{error ? <p className="text-sm text-[#B3261E]">{error}</p> : <Loader2 className="h-5 w-5 animate-spin text-[#1F4D3A]" />}</Page>
  }
  const o = data.overview

  return (
    <Page>
      <PageHeader
        eyebrow="Customers"
        title="Customer value"
        subtitle="Who buys again, what each customer is worth, and who is due for their next order. Cancelled, refunded and failed orders are not counted. Orders with the same e-mail or phone count as one customer."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Repeat buyers" icon={Repeat} value={`${o.repeatRate}%`} hint={`${o.repeatCustomers} of ${o.customers} customers ordered again`} />
        <Stat label="Value per customer" icon={Wallet} tone="gold" value={money(o.avgValue)} hint={`${o.avgOrders} orders on average`} />
        <Stat label="From repeat orders" icon={Crown} tone="green" value={`${o.repeatRevenueShare}%`} hint={`${money(o.repeatRevenue)} of ${money(o.revenue)} revenue`} />
        <Stat label="Time to 2nd order" icon={Timer} tone="ink" value={o.avgDaysToSecond === null ? '–' : `${o.avgDaysToSecond} days`} hint="Average, repeat buyers" />
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {(Object.keys(SEG) as Segment[]).map(s => (
          <button key={s} onClick={() => setView(s)} title={SEG[s].hint}
            className={cn('rounded-2xl border bg-white p-3 text-left transition hover:border-[#1F4D3A]/40', view === s ? 'border-[#1F4D3A] ring-1 ring-[#1F4D3A]/20' : 'border-[#E6DFCF]')}>
            <Badge tone={SEG[s].tone}>{SEG[s].label}</Badge>
            <p className="mt-2 text-xl font-semibold tabular-nums text-[#10231A]">{o.segments[s].count}</p>
            <p className="text-[11.5px] text-[#8e9a90]">{money(o.segments[s].value)} spent</p>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented<'due' | 'top'>
          value={view === 'due' || view === 'top' ? view : ('' as 'due')}
          onChange={setView}
          options={[{ value: 'due', label: 'Due to re-order' }, { value: 'top', label: 'Top customers' }]}
        />
        <label className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8e9a90]" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search name, e-mail, phone" className={cn(btn.input, 'pl-9')} />
        </label>
      </div>
      <p className="-mt-2 text-[12.5px] text-[#566A5D]">
        {view === 'due' ? 'Customers whose next order is expected around now, based on their own rhythm (or 45 days after a first order). A friendly WhatsApp often brings the order in.'
          : view === 'top' ? 'All customers, highest spend first.' : SEG[view].hint + '.'}
        {' '}{list.length === 100 ? 'First 100 shown.' : `${list.length} customer${list.length === 1 ? '' : 's'}.`}
      </p>

      {list.length === 0 ? (
        <Card><p className="text-sm text-[#8e9a90]">{view === 'due' ? 'Nobody is due to re-order right now.' : 'No customers here yet.'}</p></Card>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[#E6DFCF] bg-white">
          <div className="hidden grid-cols-[1.5fr_.5fr_.7fr_1.6fr_160px] gap-3 border-b border-[#F1ECE0] px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#8e9a90] md:grid">
            <span>Customer</span><span className="text-right">Orders</span><span className="text-right">Spent</span><span>Last order</span><span className="w-[150px]" />
          </div>
          {list.map(c => {
            const wa = waLink(c)
            return (
              <div key={c.key} className="grid grid-cols-1 gap-2 border-b border-[#F1ECE0] px-4 py-3 last:border-0 md:grid-cols-[1.5fr_.5fr_.7fr_1.6fr_160px] md:items-center md:gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-[#10231A]"><bdi>{c.name}</bdi></p>
                    <Badge tone={SEG[c.segment].tone}>{SEG[c.segment].label}</Badge>
                    {c.lang === 'ar' && <Badge>Arabic</Badge>}
                  </div>
                  <p className="truncate text-[12.5px] text-[#566A5D]">{[c.email, c.phone].filter(Boolean).join(' · ')}</p>
                  {c.favorite && <p className="text-[12px] text-[#8e9a90]">Buys most: <bdi>{c.favorite.title}</bdi> ({c.favorite.quantity}×)</p>}
                </div>
                <p className="text-[13px] tabular-nums text-[#10231A] md:text-right"><span className="text-[#8e9a90] md:hidden">Orders: </span>{c.orders}</p>
                <p className="text-[13px] font-semibold tabular-nums text-[#10231A] md:text-right"><span className="font-normal text-[#8e9a90] md:hidden">Spent: </span>{money(c.spent)}<span className="block text-[11.5px] font-normal text-[#8e9a90]">⌀ {money(c.avgOrder)}</span></p>
                <div className="min-w-0 pr-2 text-[12.5px] text-[#455a4d]">
                  <p>{day(c.lastOrder)} <span className="text-[#8e9a90]">· {c.daysSinceLast} days ago</span></p>
                  <p className={cn('text-[12px]', new Date(c.nextOrderDue).getTime() < now ? 'text-[#9a6a1f]' : 'text-[#8e9a90]')}>
                    {dueText(c, now)}{c.gapDays ? ` · orders every ~${c.gapDays} days` : ''}
                  </p>
                </div>
                <div className="flex gap-2 md:w-[150px] md:justify-end">
                  {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className={cn(btn.ghost, 'py-1.5')}><MessageCircle className="h-4 w-4 text-[#1F8F5A]" />WhatsApp</a>}
                  {c.phone && <a href={`tel:${c.phone}`} className={cn(btn.ghost, 'px-2.5 py-1.5')} aria-label={`Call ${c.name}`}><Phone className="h-4 w-4" /></a>}
                </div>
              </div>
            )
          })}
        </div>
      )}

      <Card title="Do customers come back? (by month of first order)">
        {o.cohorts.length === 0 ? <p className="text-sm text-[#8e9a90]">No orders yet.</p> : (
          <div className="space-y-2">
            {o.cohorts.map(c => (
              <div key={c.month} className="grid grid-cols-[90px_1fr_auto] items-center gap-3 text-[12.5px]">
                <span className="text-[#455a4d]">{month(c.month)}</span>
                <div className="h-2.5 overflow-hidden rounded-full bg-[#F1ECE0]"><div className="h-full rounded-full bg-[#1F4D3A]" style={{ width: `${Math.max(c.rate, c.returned ? 3 : 0)}%` }} /></div>
                <span className="w-[190px] text-right tabular-nums text-[#566A5D]">{c.returned} of {c.customers} came back · <b className="text-[#10231A]">{c.rate}%</b></span>
              </div>
            ))}
            <p className="pt-1 text-[11.5px] text-[#8e9a90]">Recent months look lower because those customers have had less time to order again.</p>
          </div>
        )}
      </Card>
    </Page>
  )
}
