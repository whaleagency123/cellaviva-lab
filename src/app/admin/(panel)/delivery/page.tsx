'use client'
import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  Truck, PackageCheck, Clock, Inbox, Banknote, Wallet, AlertTriangle, Phone, MessageCircle,
  ChevronRight, Check, X, RefreshCw, Search, Loader2, Printer, Receipt,
} from 'lucide-react'
import { Page, PageHeader, Card, Badge, btn } from '@/components/admin/ui'
import { cn } from '@/lib/utils'

type Status = 'PENDING' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED'
interface Row {
  id: string; shortId: string; customer: string; phone: string; city: string; address: string
  total: number; status: Status; payment: string; method: 'cod' | 'whish' | 'card' | 'admin' | 'other'
  createdAt: string; items: string; courier: string; tracking: string; driverPhone: string; note: string
  cashCollected: boolean; paymentRef: string; shippedAt: string | null; deliveredAt: string | null; late: boolean
  waOptIn: boolean; lang: 'en' | 'ar'; wa: { event: string; status: string; error: string | null }[]
}
interface Data {
  orders: Row[]
  counts: Record<'new' | 'processing' | 'shipped' | 'delivered' | 'codOpen' | 'whishOpen' | 'late', number>
  money: { codOpen: number; codOpenCount: number; codWithCourier: number; codWithCourierCount: number; codReceivedMonth: number; whishOpen: number; whishOpenCount: number; whishReceivedMonth: number }
  lateDays: number
}
type Tab = 'new' | 'processing' | 'shipped' | 'delivered' | 'codOpen' | 'whishOpen' | 'late' | 'all'

const money = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`
const METHOD: Record<Row['method'], { label: string; tone: 'gold' | 'blue' | 'violet' | 'neutral' }> = {
  cod: { label: 'Cash on delivery', tone: 'gold' }, whish: { label: 'Whish', tone: 'blue' },
  card: { label: 'Card', tone: 'violet' }, admin: { label: 'Admin order', tone: 'neutral' }, other: { label: 'Other', tone: 'neutral' },
}
const STATUS: Record<Status, { label: string; tone: 'neutral' | 'green' | 'gold' | 'red' | 'blue' }> = {
  PENDING: { label: 'New', tone: 'gold' }, PROCESSING: { label: 'Processing', tone: 'blue' },
  SHIPPED: { label: 'On the way', tone: 'green' }, DELIVERED: { label: 'Delivered', tone: 'neutral' }, CANCELLED: { label: 'Cancelled', tone: 'red' },
}
const NEXT: Partial<Record<Status, { to: Status; label: string }>> = {
  PENDING: { to: 'PROCESSING', label: 'Start packing' },
  PROCESSING: { to: 'SHIPPED', label: 'Hand to courier' },
  SHIPPED: { to: 'DELIVERED', label: 'Mark delivered' },
}

function age(iso: string) {
  const h = Math.round((Date.now() - new Date(iso).getTime()) / 3600_000)
  return h < 1 ? 'just now' : h < 24 ? `${h} h ago` : `${Math.round(h / 24)} d ago`
}
const digits = (p: string) => p.replace(/\D/g, '')

export default function DeliveryPage() {
  const [data, setData] = useState<Data | null>(null)
  const [tab, setTab] = useState<Tab>('new')
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState('')

  const load = useCallback(() => {
    fetch('/api/admin/delivery', { cache: 'no-store' })
      .then(async r => { const d = await r.json(); if (!r.ok) throw new Error(d.error ?? 'Could not load'); setData(d); setError('') })
      .catch(e => setError(e.message))
  }, [])
  useEffect(() => { load() }, [load])

  // Field saves (courier, tracking …) run quietly, so a button clicked right after still works.
  async function patch(id: string, body: Record<string, unknown>, quiet = false) {
    if (!quiet) setBusy(id)
    try {
      const r = await fetch('/api/admin/delivery', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, ...body }) })
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? 'Could not save')
      load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save')
    } finally {
      if (!quiet) setBusy(null)
    }
  }

  async function resend(id: string, event: string) {
    setBusy(id)
    try {
      const r = await fetch('/api/admin/whatsapp', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'resend', orderId: id, event }) })
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? 'Could not send')
      setError('')
    } catch (e) {
      setError(e instanceof Error ? `WhatsApp: ${e.message}` : 'Could not send')
    } finally {
      setBusy(null)
      load()
    }
  }

  const rows = useMemo(() => {
    if (!data) return []
    const late = (r: Row) => r.late && r.status !== 'CANCELLED'
    const by: Record<Tab, (r: Row) => boolean> = {
      new: r => r.status === 'PENDING', processing: r => r.status === 'PROCESSING', shipped: r => r.status === 'SHIPPED',
      delivered: r => r.status === 'DELIVERED', codOpen: r => r.method === 'cod' && r.payment === 'PENDING' && r.status !== 'CANCELLED',
      whishOpen: r => r.method === 'whish' && r.payment === 'PENDING' && r.status !== 'CANCELLED', late, all: () => true,
    }
    const needle = q.trim().toLowerCase()
    return data.orders.filter(by[tab]).filter(r => !needle || [r.shortId, r.customer, r.phone, r.city, r.tracking, r.courier].some(v => v.toLowerCase().includes(needle)))
  }, [data, tab, q])

  const c = data?.counts
  const tabs: { key: Tab; label: string; count?: number; icon: React.ElementType; tone: string }[] = [
    { key: 'new', label: 'New', count: c?.new, icon: Inbox, tone: 'text-[#9A7A43]' },
    { key: 'processing', label: 'Processing', count: c?.processing, icon: Clock, tone: 'text-[#1D4ED8]' },
    { key: 'shipped', label: 'On the way', count: c?.shipped, icon: Truck, tone: 'text-[#1F4D3A]' },
    { key: 'delivered', label: 'Delivered', count: c?.delivered, icon: PackageCheck, tone: 'text-[#53675a]' },
    { key: 'codOpen', label: 'Cash open', count: c?.codOpen, icon: Banknote, tone: 'text-[#9A7A43]' },
    { key: 'whishOpen', label: 'Whish open', count: c?.whishOpen, icon: Wallet, tone: 'text-[#1D4ED8]' },
    { key: 'late', label: `Late (>${data?.lateDays ?? 3} d)`, count: c?.late, icon: AlertTriangle, tone: 'text-[#B3261E]' },
  ]

  return (
    <Page>
      <PageHeader
        eyebrow="Overview"
        title="Delivery"
        subtitle="Every open order from packing to doorstep, with courier details and the cash and Whish check."
        actions={<>
          <Link href="/admin/orders" className={btn.ghost}>All orders</Link>
          <button onClick={load} className={btn.ghost} aria-label="Refresh"><RefreshCw className="w-4 h-4" /></button>
        </>}
      />

      {error && <p className="rounded-xl border border-[#F3C9C4] bg-[#FBE9E7] px-4 py-3 text-sm text-[#B3261E]">{error}</p>}

      {/* Status strip */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 xl:grid-cols-7">
        {tabs.map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              'rounded-2xl border p-3.5 text-left transition-all',
              tab === t.key ? 'border-[#1F4D3A] bg-[#0F2E22] text-[#F1ECDF] shadow-[0_10px_24px_-16px_rgba(8,23,17,.9)]' : 'border-[#E6DFCF] bg-white hover:border-[#C9BEA6]',
            )}
          >
            <t.icon className={cn('w-4 h-4', tab === t.key ? 'text-[#C5A46D]' : t.tone)} />
            <p className={cn('mt-2 text-2xl font-semibold tabular-nums', tab === t.key ? 'text-[#FBF9F3]' : 'text-[#10231A]')}>{t.count ?? '–'}</p>
            <p className={cn('text-[12px]', tab === t.key ? 'text-[#AFC0B1]' : 'text-[#566A5D]')}>{t.label}</p>
          </button>
        ))}
      </div>

      {/* Money check */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card title="Cash on delivery check">
          <div className="grid grid-cols-3 gap-3 text-sm">
            <div><p className="text-[#566A5D] text-[12px]">Not collected yet</p><p className="text-xl font-semibold tabular-nums">{money(data?.money.codOpen ?? 0)}</p><p className="text-[11.5px] text-[#8e9a90]">{data?.money.codOpenCount ?? 0} orders</p></div>
            <div><p className="text-[#566A5D] text-[12px]">With the courier</p><p className="text-xl font-semibold tabular-nums text-[#9A7A43]">{money(data?.money.codWithCourier ?? 0)}</p><p className="text-[11.5px] text-[#8e9a90]">{data?.money.codWithCourierCount ?? 0} orders to settle</p></div>
            <div><p className="text-[#566A5D] text-[12px]">Received this month</p><p className="text-xl font-semibold tabular-nums text-[#1F4D3A]">{money(data?.money.codReceivedMonth ?? 0)}</p></div>
          </div>
        </Card>
        <Card title="Whish transfer check">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div><p className="text-[#566A5D] text-[12px]">Waiting for transfer</p><p className="text-xl font-semibold tabular-nums text-[#1D4ED8]">{money(data?.money.whishOpen ?? 0)}</p><p className="text-[11.5px] text-[#8e9a90]">{data?.money.whishOpenCount ?? 0} orders — compare with the Whish app</p></div>
            <div><p className="text-[#566A5D] text-[12px]">Received this month</p><p className="text-xl font-semibold tabular-nums text-[#1F4D3A]">{money(data?.money.whishReceivedMonth ?? 0)}</p></div>
          </div>
        </Card>
      </div>

      {/* List */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-semibold text-[#10231A]">{tabs.find(t => t.key === tab)?.label ?? 'All'}</h2>
          <Badge>{rows.length}</Badge>
          <button onClick={() => setTab('all')} className={cn('text-[12.5px] underline-offset-2 hover:underline', tab === 'all' ? 'text-[#1F4D3A] font-semibold' : 'text-[#566A5D]')}>show all</button>
          {rows.length > 0 && (
            <a href={`/admin/slips?ids=${rows.filter(r => r.status !== 'CANCELLED').slice(0, 100).map(r => r.id).join(',')}`} target="_blank" rel="noopener"
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[12.5px] font-medium text-[#1F4D3A] hover:bg-[#EEF5EF]" title="Packing slips for every order in this list (max. 100)">
              <Printer className="h-3.5 w-3.5" />Packing slips
            </a>
          )}
        </div>
        <label className="relative sm:w-72">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8e9a90]" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Order, name, phone, city, tracking…" className={cn(btn.input, 'pl-9')} />
        </label>
      </div>

      {!data ? (
        <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-[#1F4D3A]" /></div>
      ) : rows.length === 0 ? (
        <Card><p className="py-10 text-center text-sm text-[#8e9a90]">Nothing here. 🎉</p></Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
          {rows.map(r => <OrderCard key={r.id} r={r} busy={busy === r.id} onPatch={(b, quiet) => patch(r.id, b, quiet)} onResend={ev => resend(r.id, ev)} />)}
        </div>
      )}
    </Page>
  )
}

const WA_LABEL: Record<string, string> = { received: 'Order received', confirmed: 'Confirmed', shipped: 'On the way', delivered: 'Delivered', review: 'Review request' }

function WaLine({ r, busy, onResend }: { r: Row; busy: boolean; onResend: (event: string) => void }) {
  if (!r.waOptIn) return <p className="mt-2 text-[12px] text-[#8e9a90]">Customer did not want WhatsApp updates.</p>
  if (!r.wa.length) return null
  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[12px]">
      <MessageCircle className="h-3.5 w-3.5 text-[#1F8F5A]" />
      <span className="text-[#566A5D]">WhatsApp{r.lang === 'ar' ? ' (Arabic)' : ''}:</span>
      {r.wa.map(m => (
        <span key={m.event} title={m.error ?? undefined} className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5',
          m.status === 'sent' ? 'bg-[#E8F3EC] text-[#1F4D3A]' : m.status === 'failed' ? 'bg-[#FBE9E7] text-[#B3261E]' : 'bg-[#F1ECE0] text-[#566A5D]')}>
          {m.status === 'sent' ? <Check className="h-3 w-3" /> : m.status === 'failed' ? <AlertTriangle className="h-3 w-3" /> : null}
          {WA_LABEL[m.event] ?? m.event}{m.status === 'skipped' ? ' · not sent' : m.status === 'sending' ? ' · sending' : ''}
          {(m.status === 'failed' || m.status === 'skipped') && (
            <button disabled={busy} onClick={() => onResend(m.event)} className="ml-1 font-semibold underline underline-offset-2 disabled:opacity-50">Send again</button>
          )}
        </span>
      ))}
    </div>
  )
}

function OrderCard({ r, busy, onPatch, onResend }: { r: Row; busy: boolean; onPatch: (b: Record<string, unknown>, quiet?: boolean) => void; onResend: (event: string) => void }) {
  const [courier, setCourier] = useState(r.courier)
  const [tracking, setTracking] = useState(r.tracking)
  const [driverPhone, setDriverPhone] = useState(r.driverPhone)
  const [paymentRef, setPaymentRef] = useState(r.paymentRef)
  const next = NEXT[r.status]
  const open = r.status !== 'CANCELLED' && r.status !== 'DELIVERED'
  const saveIfChanged = (field: string, value: string, before: string) => { if (value.trim() !== before) onPatch({ [field]: value.trim() }, true) }
  const wa = digits(r.phone)

  return (
    <article className={cn('rounded-2xl border bg-white p-4 shadow-[0_1px_2px_rgba(16,35,26,.04)]', r.status === 'CANCELLED' ? 'border-[#F3C9C4] opacity-70' : 'border-[#E6DFCF]')}>
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[12.5px] font-semibold text-[#1F4D3A]">#{r.shortId}</span>
            <a href={`/admin/slips?ids=${r.id}`} target="_blank" rel="noopener" className="rounded-md p-1 text-[#8e9a90] hover:bg-[#F4F0E6] hover:text-[#1F4D3A]" title="Packing slip" aria-label={`Packing slip for order ${r.shortId}`}><Printer className="h-3.5 w-3.5" /></a>
            <a href={`/admin/invoice?ids=${r.id}`} target="_blank" rel="noopener" className="rounded-md p-1 text-[#8e9a90] hover:bg-[#F4F0E6] hover:text-[#1F4D3A]" title="Invoice" aria-label={`Invoice for order ${r.shortId}`}><Receipt className="h-3.5 w-3.5" /></a>
            <Badge tone={STATUS[r.status].tone}>{STATUS[r.status].label}</Badge>
            <Badge tone={METHOD[r.method].tone}>{METHOD[r.method].label}</Badge>
            {r.payment === 'PAID' ? <Badge tone="green"><Check className="h-3 w-3" />Paid</Badge> : r.payment === 'PENDING' ? <Badge tone="red">Not paid</Badge> : <Badge>{r.payment.toLowerCase()}</Badge>}
          </div>
          <p className="mt-1.5 font-semibold text-[#10231A]" dir="auto">{r.customer}</p>
          <p className="text-[13px] text-[#566A5D]" dir="auto">{r.address || r.city || 'No address'}</p>
        </div>
        <div className="text-right">
          <p className="text-xl font-semibold tabular-nums text-[#10231A]">{money(r.total)}</p>
          <p className="text-[11.5px] text-[#8e9a90]">{age(r.createdAt)}</p>
        </div>
      </header>

      <p className="mt-2 text-[12.5px] text-[#455a4d]" dir="auto">{r.items}</p>

      {r.phone && (
        <div className="mt-3 flex flex-wrap gap-2">
          <a href={`tel:${r.phone}`} className={cn(btn.ghost, 'px-3 py-1.5 text-[12.5px]')}><Phone className="h-3.5 w-3.5" />{r.phone}</a>
          {wa && <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" className={cn(btn.ghost, 'px-3 py-1.5 text-[12.5px]')}><MessageCircle className="h-3.5 w-3.5 text-[#1F8F5A]" />WhatsApp</a>}
        </div>
      )}
      <WaLine r={r} busy={busy} onResend={onResend} />

      {r.status !== 'CANCELLED' && (
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <input aria-label="Courier" value={courier} onChange={e => setCourier(e.target.value)} onBlur={() => saveIfChanged('courier', courier, r.courier)} placeholder="Courier (e.g. Aramex)" className={cn(btn.input, 'py-1.5')} />
          <input aria-label="Tracking number" value={tracking} onChange={e => setTracking(e.target.value)} onBlur={() => saveIfChanged('tracking', tracking, r.tracking)} placeholder="Tracking no." className={cn(btn.input, 'py-1.5')} />
          <input aria-label="Driver phone" value={driverPhone} onChange={e => setDriverPhone(e.target.value)} onBlur={() => saveIfChanged('driverPhone', driverPhone, r.driverPhone)} placeholder="Driver phone" inputMode="tel" className={cn(btn.input, 'py-1.5')} />
        </div>
      )}

      {r.method === 'whish' && r.payment === 'PENDING' && r.status !== 'CANCELLED' && (
        <input aria-label="Whish reference" value={paymentRef} onChange={e => setPaymentRef(e.target.value)} onBlur={() => saveIfChanged('paymentRef', paymentRef, r.paymentRef)} placeholder="Whish transfer reference (from the Whish app)" className={cn(btn.input, 'mt-2 py-1.5')} />
      )}

      <footer className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#F1ECE0] pt-3">
        {next && <button disabled={busy} onClick={() => onPatch({ status: next.to })} className={cn(btn.primary, 'py-1.5')}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ChevronRight className="h-4 w-4" />}{next.label}</button>}
        {r.method === 'cod' && r.payment === 'PENDING' && r.status !== 'CANCELLED' && (
          r.cashCollected
            ? <button disabled={busy} onClick={() => onPatch({ paymentStatus: 'PAID' })} className={cn(btn.primary, 'py-1.5 bg-[#9A7A43] hover:bg-[#7f6436]')}><Banknote className="h-4 w-4" />Cash received from courier</button>
            : <button disabled={busy} onClick={() => onPatch({ cashCollected: true })} className={cn(btn.ghost, 'py-1.5')}><Banknote className="h-4 w-4 text-[#9A7A43]" />Courier collected cash</button>
        )}
        {r.method === 'whish' && r.payment === 'PENDING' && r.status !== 'CANCELLED' && (
          <button disabled={busy} onClick={() => onPatch({ paymentStatus: 'PAID', paymentRef: paymentRef.trim() || undefined })} className={cn(btn.ghost, 'py-1.5')}><Wallet className="h-4 w-4 text-[#1D4ED8]" />Whish received</button>
        )}
        {r.cashCollected && r.payment === 'PENDING' && <span className="text-[12px] text-[#9A7A43]">Cash is with the courier</span>}
        {open && (
          <button
            disabled={busy}
            onClick={() => { if (confirm(`Cancel order #${r.shortId}? The items go back into stock.`)) onPatch({ status: 'CANCELLED' }) }}
            className="ml-auto inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[12px] text-[#8e9a90] hover:bg-[#FBE9E7] hover:text-[#B3261E]"
          >
            <X className="h-3.5 w-3.5" />Cancel
          </button>
        )}
      </footer>
    </article>
  )
}
