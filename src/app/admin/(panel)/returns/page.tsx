'use client'

import { useCallback, useEffect, useState } from 'react'
import { RotateCcw, Plus, Search, Loader2, Undo2, PackageCheck, Banknote, Percent, X, MessageCircle } from 'lucide-react'
import { Page, PageHeader, Card, Stat, Badge, btn } from '@/components/admin/ui'
import { cn } from '@/lib/utils'

type Status = 'REQUESTED' | 'APPROVED' | 'RECEIVED' | 'REFUNDED' | 'REJECTED'
interface Item { productId: string; title: string; quantity: number; price: number }
interface Ret {
  id: string; createdAt: string; status: Status; reason: string; note: string | null; items: Item[]
  refundAmount: number; restock: boolean; restocked: boolean; refundedAt: string | null; adminName: string | null
  order: { number: string; customer: string; phone: string | null; total: number; method: string }
}
interface Data {
  reasons: Record<string, string>
  stats: { returns90: number; rate90: number; refunded90: number; open: number }
  byReason: { key: string; label: string; count: number }[]
  byProduct: { title: string; units: number; topReason: string }[]
  unrecorded: { number: string; customer: string; total: number; refundedAt: string }[]
  returns: Ret[]
}
interface FoundOrder {
  id: string; number: string; customer: string; status: string; payment: string; method: string; total: number
  refundable: number; stockAlreadyBack: boolean; earlierReturns: number
  items: { productId: string; title: string; price: number; ordered: number; left: number }[]
}

const money = (n: number) => `$${n.toFixed(2)}`
const when = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
const TONE: Record<Status, 'gold' | 'blue' | 'violet' | 'green' | 'red'> = { REQUESTED: 'gold', APPROVED: 'blue', RECEIVED: 'violet', REFUNDED: 'green', REJECTED: 'red' }
const LABEL: Record<Status, string> = { REQUESTED: 'Requested', APPROVED: 'Approved', RECEIVED: 'Item received', REFUNDED: 'Refunded', REJECTED: 'Rejected' }
const METHOD: Record<string, string> = { cod: 'Cash', whish: 'Whish', card: 'Card', admin: 'Manual', other: 'Other' }

async function call(method: string, body: unknown) {
  const r = await fetch('/api/admin/returns', { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j.error ?? 'Something went wrong')
  return j
}

async function lookup(code: string): Promise<{ ok: boolean; order?: FoundOrder; error?: string }> {
  const r = await fetch(`/api/admin/returns?order=${encodeURIComponent(code)}`, { cache: 'no-store' })
  const j = await r.json().catch(() => ({}))
  return { ok: r.ok, order: j.order, error: j.error }
}

export default function ReturnsPage() {
  const [data, setData] = useState<Data | null>(null)
  const [msg, setMsg] = useState<{ text: string; error?: boolean } | null>(null)
  const [filter, setFilter] = useState<'OPEN' | 'ALL' | Status>('OPEN')
  const [creating, setCreating] = useState<string | null>(null)

  const load = useCallback(() => {
    fetch('/api/admin/returns', { cache: 'no-store' })
      .then(async r => { const j = await r.json(); if (!r.ok) throw new Error(j.error ?? 'Could not load'); setData(j) })
      .catch(e => setMsg({ text: e.message, error: true }))
  }, [])
  useEffect(() => { load() }, [load])
  const done = (text: string, error?: boolean) => { setMsg({ text, error }); if (!error) load() }

  if (!data) return <Page><PageHeader eyebrow="Sales" title="Returns" />{msg?.error ? <p className="text-sm text-[#B3261E]">{msg.text}</p> : <Loader2 className="h-5 w-5 animate-spin text-[#1F4D3A]" />}</Page>
  const isOpen = (r: Ret) => r.status === 'REQUESTED' || r.status === 'APPROVED' || (r.status === 'RECEIVED' && r.refundAmount > 0)
  const list = data.returns.filter(r => filter === 'ALL' ? true : filter === 'OPEN' ? isOpen(r) : r.status === filter)
  const maxReason = Math.max(1, ...data.byReason.map(r => r.count))

  return (
    <Page>
      <PageHeader
        eyebrow="Sales"
        title="Returns"
        subtitle="Every return with its reason: what came back, why, and what was refunded. Goods go back into stock when the parcel arrives."
        actions={<button onClick={() => setCreating('')} className={btn.primary}><Plus className="h-4 w-4" />Record a return</button>}
      />
      {msg && <p className={cn('rounded-xl border px-4 py-2.5 text-sm', msg.error ? 'border-[#F3C9C4] bg-[#FBE9E7] text-[#B3261E]' : 'border-[#CFE0D3] bg-[#EEF5EF] text-[#1F4D3A]')}>{msg.text}</p>}
      {creating !== null && <NewReturn initial={creating} reasons={data.reasons} onClose={() => setCreating(null)} onDone={(t, e) => { done(t, e); if (!e) setCreating(null) }} />}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Open returns" icon={RotateCcw} tone="gold" value={data.stats.open} hint="Waiting for a decision, the parcel or the refund" />
        <Stat label="Returns · 90 days" icon={PackageCheck} tone="ink" value={data.stats.returns90} />
        <Stat label="Return rate · 90 days" icon={Percent} tone={data.stats.rate90 > 5 ? 'red' : 'green'} value={`${data.stats.rate90}%`} hint="Orders with a return" />
        <Stat label="Refunded · 90 days" icon={Banknote} value={money(data.stats.refunded90)} />
      </div>

      {data.unrecorded.length > 0 && (
        <Card title="Refunded orders without a reason">
          <p className="mb-3 text-[13px] text-[#566A5D]">These orders were refunded before returns were tracked here. Add the reason so the numbers above are complete.</p>
          <div className="flex flex-wrap gap-2">
            {data.unrecorded.map(o => (
              <button key={o.number} onClick={() => setCreating(o.number)} className={cn(btn.ghost, 'py-1.5 text-[12.5px]')}>
                <span className="font-mono">#{o.number}</span><bdi>{o.customer}</bdi><span className="text-[#8e9a90]">{money(o.total)}</span>
              </button>
            ))}
          </div>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-2 [&>*]:min-w-0">
        <Card title="Why customers return · 90 days">
          {data.byReason.length === 0 ? <p className="text-sm text-[#8e9a90]">No returns yet.</p> : (
            <ul className="space-y-2.5">
              {data.byReason.map(r => (
                <li key={r.key} className="text-[13px]">
                  <div className="mb-1 flex justify-between"><span>{r.label}</span><span className="tabular-nums text-[#566A5D]">{r.count}</span></div>
                  <div className="h-2 rounded-full bg-[#F1ECE0]"><div className="h-2 rounded-full bg-[#1F4D3A]" style={{ width: `${(r.count / maxReason) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="Most returned products · 90 days">
          {data.byProduct.length === 0 ? <p className="text-sm text-[#8e9a90]">No returns yet.</p> : (
            <div className="-mx-2 overflow-x-auto px-2"><table className="w-full text-[13px]">
              <thead><tr className="text-left text-[11px] uppercase tracking-wider text-[#8e9a90]"><th className="py-1.5">Product</th><th className="text-right">Units</th><th className="pl-3">Main reason</th></tr></thead>
              <tbody>{data.byProduct.map(p => <tr key={p.title} className="border-t border-[#F1ECE0]"><td className="py-2">{p.title}</td><td className="text-right tabular-nums">{p.units}</td><td className="pl-3 text-[#566A5D]">{p.topReason}</td></tr>)}</tbody>
            </table></div>
          )}
        </Card>
      </div>

      <Card title="Returns">
        <div className="mb-3 flex flex-wrap gap-1.5">
          {(['OPEN', 'ALL', 'REQUESTED', 'APPROVED', 'RECEIVED', 'REFUNDED', 'REJECTED'] as const).map(f => (
            <button key={f} onClick={() => setFilter(f)} className={cn('rounded-full border px-3 py-1 text-[12.5px]', filter === f ? 'border-[#1F4D3A] bg-[#1F4D3A] text-white' : 'border-[#E6DFCF] text-[#455a4d] hover:bg-[#F4F0E6]')}>
              {f === 'OPEN' ? 'Open' : f === 'ALL' ? 'All' : LABEL[f]}
            </button>
          ))}
        </div>
        {list.length === 0 ? <p className="text-sm text-[#8e9a90]">Nothing here.</p> : <div className="divide-y divide-[#F1ECE0]">{list.map(r => <ReturnRow key={r.id} r={r} reasons={data.reasons} onDone={done} />)}</div>}
      </Card>
    </Page>
  )
}

function ReturnRow({ r, reasons, onDone }: { r: Ret; reasons: Record<string, string>; onDone: (t: string, e?: boolean) => void }) {
  const [busy, setBusy] = useState(false)
  async function move(status: Status, extra: Record<string, unknown> = {}) {
    if (status === 'REFUNDED' && !window.confirm(`Mark ${money(r.refundAmount)} as refunded to ${r.order.customer}?\n\nSend the money yourself (cash, Whish or the Stripe dashboard).`)) return
    setBusy(true)
    try { await call('PATCH', { id: r.id, status, ...extra }); onDone(`Return #${r.order.number}: ${LABEL[status].toLowerCase()}`) }
    catch (e) { onDone(e instanceof Error ? e.message : 'Failed', true) }
    finally { setBusy(false) }
  }
  async function editRefund() {
    const v = window.prompt('Refund amount in $', String(r.refundAmount))
    if (v === null) return
    const n = Number(v.replace(',', '.'))
    if (!Number.isFinite(n) || n < 0) return onDone('Enter a valid amount', true)
    await move(r.status, { refundAmount: n })
  }
  const wa = r.order.phone ? `https://wa.me/${r.order.phone.replace(/\D/g, '')}` : null
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 py-3">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[12px] text-[#1F4D3A]">#{r.order.number}</span>
          <Badge tone={TONE[r.status]}>{LABEL[r.status]}</Badge>
          <span className="text-[12px] text-[#8e9a90]">{when(r.createdAt)} · {METHOD[r.order.method] ?? r.order.method}</span>
        </div>
        <p className="mt-1 text-[14px] font-medium text-[#10231A]"><bdi>{r.order.customer}</bdi> · {reasons[r.reason] ?? r.reason}</p>
        <p className="text-[12.5px] text-[#566A5D]">{r.items.map(i => `${i.quantity}× ${i.title}`).join(', ')}{r.restock ? (r.restocked ? ' · back in stock' : ' · goes back into stock when received') : ' · not restocked'}</p>
        {r.note && <p className="mt-1 text-[12.5px] text-[#455a4d]">“{r.note}”</p>}
      </div>
      <div className="flex flex-col items-end gap-2">
        <button onClick={editRefund} disabled={r.status === 'REFUNDED' || busy} className="text-right text-[15px] font-semibold tabular-nums text-[#10231A] disabled:cursor-default" title={r.status === 'REFUNDED' ? '' : 'Change the refund amount'}>
          {money(r.refundAmount)}<span className="block text-[11px] font-normal text-[#8e9a90]">{r.status === 'REFUNDED' ? `refunded ${r.refundedAt ? when(r.refundedAt) : ''}` : 'to refund'}</span>
        </button>
        <div className="flex flex-wrap justify-end gap-1.5">
          {wa && <a href={wa} target="_blank" rel="noopener" className={cn(btn.ghost, 'px-2 py-1.5')} aria-label="WhatsApp the customer"><MessageCircle className="h-4 w-4 text-[#1F8A4C]" /></a>}
          {r.status === 'REQUESTED' && <button disabled={busy} onClick={() => move('APPROVED')} className={cn(btn.ghost, 'py-1.5')}>Approve</button>}
          {(r.status === 'REQUESTED' || r.status === 'APPROVED') && <button disabled={busy} onClick={() => move('RECEIVED')} className={cn(btn.ghost, 'py-1.5')}>Item received</button>}
          {['REQUESTED', 'APPROVED', 'RECEIVED'].includes(r.status) && r.refundAmount > 0 && <button disabled={busy} onClick={() => move('REFUNDED')} className={cn(btn.primary, 'py-1.5')}>Refunded</button>}
          {(r.status === 'REQUESTED' || r.status === 'APPROVED') && <button disabled={busy} onClick={() => move('REJECTED')} className="rounded-lg px-2 py-1.5 text-[12.5px] text-[#8e9a90] hover:bg-[#F4F0E6] hover:text-[#B3261E]">Reject</button>}
          {r.status === 'REJECTED' && <button disabled={busy} onClick={() => move('REQUESTED')} className={cn(btn.ghost, 'py-1.5')}><Undo2 className="h-4 w-4" />Reopen</button>}
        </div>
      </div>
    </div>
  )
}

function NewReturn({ initial, reasons, onClose, onDone }: { initial: string; reasons: Record<string, string>; onClose: () => void; onDone: (t: string, e?: boolean) => void }) {
  const [code, setCode] = useState(initial)
  const [order, setOrder] = useState<FoundOrder | null>(null)
  const [err, setErr] = useState('')
  const [qty, setQty] = useState<Record<string, number>>({})
  const [reason, setReason] = useState('damaged')
  const [note, setNote] = useState('')
  const [refund, setRefund] = useState('')
  const [restock, setRestock] = useState(true)
  const [status, setStatus] = useState<Status>('REQUESTED')
  const [busy, setBusy] = useState(false)

  const apply = useCallback((res: { ok: boolean; order?: FoundOrder; error?: string }) => {
    setErr(''); setOrder(null)
    if (!res.ok || !res.order) return setErr(res.error ?? 'Not found')
    const o = res.order
    setOrder(o)
    setQty(Object.fromEntries(o.items.map(i => [i.productId, i.left])))
    setRefund(String(o.payment === 'REFUNDED' ? o.refundable : Math.min(o.refundable, o.items.reduce((s, i) => s + i.left * i.price, 0)).toFixed(2)))
    setRestock(!o.stockAlreadyBack)
    if (o.payment === 'REFUNDED') setStatus('REFUNDED')
  }, [])
  const find = useCallback((c: string) => lookup(c).then(apply), [apply])
  useEffect(() => { if (initial) lookup(initial).then(apply) }, [initial, apply])

  async function save() {
    if (!order) return
    setBusy(true)
    try {
      await call('POST', { order: order.id, items: Object.entries(qty).map(([productId, quantity]) => ({ productId, quantity })), reason, note: note || undefined, refundAmount: Number(refund.replace(',', '.')) || 0, restock, status })
      onDone(`Return for #${order.number} recorded`)
    } catch (e) { onDone(e instanceof Error ? e.message : 'Could not save', true) }
    finally { setBusy(false) }
  }

  return (
    <Card title="Record a return" action={<button onClick={onClose} className="rounded-lg p-1.5 text-[#8e9a90] hover:bg-[#F4F0E6]" aria-label="Close"><X className="h-4 w-4" /></button>}>
      <form onSubmit={e => { e.preventDefault(); void find(code) }} className="flex max-w-md gap-2">
        <input value={code} onChange={e => setCode(e.target.value)} placeholder="Order number, e.g. CMXWHDKRS0" className={btn.input} aria-label="Order number" />
        <button className={btn.ghost}><Search className="h-4 w-4" />Find</button>
      </form>
      {err && <p className="mt-2 text-[13px] text-[#B3261E]">{err}</p>}
      {order && (
        <div className="mt-4 grid gap-4">
          <p className="text-[13px] text-[#566A5D]"><b className="text-[#10231A]"><bdi>{order.customer}</bdi></b> · #{order.number} · {METHOD[order.method] ?? order.method} · total {money(order.total)} · {order.status.toLowerCase()} / {order.payment.toLowerCase()}{order.earlierReturns ? ` · ${order.earlierReturns} earlier return(s)` : ''}</p>
          <div className="grid gap-2">
            {order.items.map(i => (
              <label key={i.productId} className="flex items-center justify-between gap-3 rounded-xl border border-[#E6DFCF] px-3 py-2 text-[13px]">
                <span>{i.title} <span className="text-[#8e9a90]">· {money(i.price)} · {i.ordered} ordered{i.left < i.ordered ? `, ${i.ordered - i.left} already returned` : ''}</span></span>
                <input type="number" min={0} max={i.left} value={qty[i.productId] ?? 0} disabled={i.left === 0} onChange={e => setQty({ ...qty, [i.productId]: Math.max(0, Math.min(i.left, Number(e.target.value) || 0)) })} className={cn(btn.input, 'w-20 text-right')} aria-label={`Units of ${i.title} returned`} />
              </label>
            ))}
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            <label className="text-[12px] text-[#566A5D]">Reason<select value={reason} onChange={e => setReason(e.target.value)} className={cn(btn.input, 'mt-1')}>{Object.entries(reasons).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
            <label className="text-[12px] text-[#566A5D]">Refund ($, max {money(order.refundable)})<input value={refund} onChange={e => setRefund(e.target.value)} inputMode="decimal" className={cn(btn.input, 'mt-1')} /></label>
            <label className="text-[12px] text-[#566A5D]">Status<select value={status} onChange={e => setStatus(e.target.value as Status)} className={cn(btn.input, 'mt-1')}>{(['REQUESTED', 'APPROVED', 'RECEIVED', 'REFUNDED'] as Status[]).map(s => <option key={s} value={s}>{LABEL[s]}</option>)}</select></label>
          </div>
          <label className="text-[12px] text-[#566A5D]">Note (optional)<input value={note} onChange={e => setNote(e.target.value)} maxLength={1000} placeholder="What the customer said" className={cn(btn.input, 'mt-1')} /></label>
          <label className="flex items-center gap-2 text-[13px] text-[#455a4d]">
            <input type="checkbox" checked={restock} disabled={order.stockAlreadyBack} onChange={e => setRestock(e.target.checked)} className="accent-[#1F4D3A]" />
            Put the goods back into stock when received{order.stockAlreadyBack && <span className="text-[#8e9a90]"> (already back: the order was cancelled)</span>}
          </label>
          <div className="flex justify-end gap-2">
            <button onClick={onClose} className={btn.ghost}>Cancel</button>
            <button onClick={save} disabled={busy} className={btn.primary}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Save return</button>
          </div>
        </div>
      )}
    </Card>
  )
}
