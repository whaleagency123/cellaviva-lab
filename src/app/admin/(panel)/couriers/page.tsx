'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ChevronLeft, ChevronRight, Banknote, Truck, Receipt, Wallet, Loader2, Plus, Trash2, FileText, Undo2, AlertTriangle } from 'lucide-react'
import { Page, PageHeader, Card, Stat, Badge, btn } from '@/components/admin/ui'
import { cn } from '@/lib/utils'

interface OpenOrder {
  id: string; number: string; customer: string; city: string; total: number; method: string
  cash: number; deliveredAt: string; fromEarlierWeek: boolean; courier: string; cashMarked: boolean; paid: boolean
}
interface CourierWeek { key: string; courier: string; fee: number; orders: OpenOrder[]; deliveries: number; cash: number; fees: number; net: number }
interface Settlement { id: string; createdAt: string; courier: string; periodFrom: string; periodTo: string; orders: number; cash: number; fees: number; net: number; reference: string | null; note: string | null; adminName: string | null }
interface Fees { defaultFee: number; couriers: { name: string; fee: number }[] }
interface Data {
  week: { monday: string; from: string; to: string; prev: string; next: string; isCurrent: boolean; isFuture: boolean; couriers: CourierWeek[]; noCourier: OpenOrder[] }
  fees: Fees; history: Settlement[]
}

const money = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const d = (ymd: string, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) => new Date(ymd + 'T12:00:00Z').toLocaleDateString('en-GB', { ...opts, timeZone: 'UTC' })
const when = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Asia/Beirut' })
const METHOD: Record<string, string> = { cod: 'Cash', whish: 'Whish', card: 'Card', admin: 'Manual', other: 'Other' }

export default function CouriersPage() {
  const [week, setWeek] = useState<string | null>(null)
  const [data, setData] = useState<Data | null>(null)
  const [msg, setMsg] = useState<{ text: string; error?: boolean } | null>(null)

  const load = useCallback(() => {
    fetch(`/api/admin/courier-settlements${week ? `?week=${week}` : ''}`, { cache: 'no-store' })
      .then(async r => { const j = await r.json(); if (!r.ok) throw new Error(j.error ?? 'Could not load'); setData(j) })
      .catch(e => setMsg({ text: e.message, error: true }))
  }, [week])
  useEffect(() => { load() }, [load])

  if (!data) return <Page><PageHeader eyebrow="Overview" title="Courier settlement" />{msg?.error ? <p className="text-sm text-[#B3261E]">{msg.text}</p> : <Loader2 className="h-5 w-5 animate-spin text-[#1F4D3A]" />}</Page>
  const w = data.week
  const total = w.couriers.reduce((s, c) => ({ cash: s.cash + c.cash, fees: s.fees + c.fees, net: s.net + c.net, n: s.n + c.deliveries }), { cash: 0, fees: 0, net: 0, n: 0 })

  return (
    <Page>
      <PageHeader
        eyebrow="Overview"
        title="Courier settlement"
        subtitle="Once a week, each courier hands over the cash they collected, minus their fee per delivery. Every delivered order is settled once; anything not settled carries over to the next week."
        actions={<Link href="/admin/delivery" className={btn.ghost}><Truck className="h-4 w-4" />Delivery</Link>}
      />
      {msg && <p className={cn('rounded-xl border px-4 py-2.5 text-sm', msg.error ? 'border-[#F3C9C4] bg-[#FBE9E7] text-[#B3261E]' : 'border-[#CFE0D3] bg-[#EEF5EF] text-[#1F4D3A]')}>{msg.text}</p>}

      <div className="flex flex-wrap items-center gap-2">
        <button onClick={() => setWeek(w.prev)} className={cn(btn.ghost, 'px-2.5')} aria-label="Previous week"><ChevronLeft className="h-4 w-4" /></button>
        <p className="min-w-[210px] text-center font-semibold text-[#10231A]">Week {d(w.from)} – {d(w.to, { day: 'numeric', month: 'short', year: 'numeric' })}{w.isCurrent ? ' · this week' : ''}</p>
        <button onClick={() => setWeek(w.next)} disabled={w.isCurrent || w.isFuture} className={cn(btn.ghost, 'px-2.5 disabled:opacity-40')} aria-label="Next week"><ChevronRight className="h-4 w-4" /></button>
        <p className="text-[12.5px] text-[#566A5D]">Shows every delivered order up to the end of this week that is not settled yet.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Cash with couriers" icon={Banknote} tone="gold" value={money(total.cash)} hint="Cash orders not handed over yet" />
        <Stat label="Courier fees" icon={Receipt} tone="ink" value={money(total.fees)} hint={`${total.n} deliveries`} />
        <Stat label="To receive" icon={Wallet} value={money(total.net)} hint="Cash minus fees" />
        <Stat label="Couriers" icon={Truck} tone="green" value={w.couriers.length} hint={w.noCourier.length ? `${w.noCourier.length} order(s) without courier` : 'All orders have a courier'} />
      </div>

      {w.noCourier.length > 0 && (
        <div className="flex items-start gap-3 rounded-2xl border border-[#F0DDB0] bg-[#FBF5E6] p-4 text-[13px] text-[#6b5428]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <p><b>{w.noCourier.length} delivered order{w.noCourier.length === 1 ? ' has' : 's have'} no courier</b> and cannot be settled: {w.noCourier.slice(0, 6).map(o => `#${o.number}`).join(', ')}{w.noCourier.length > 6 ? '…' : ''}. Add the courier on the <Link href="/admin/delivery" className="underline">Delivery</Link> page.</p>
        </div>
      )}

      {w.couriers.length === 0
        ? <Card><p className="text-sm text-[#8e9a90]">Nothing to settle for this week. Delivered orders appear here once they have a courier.</p></Card>
        : w.couriers.map(c => <CourierCard key={c.key} c={c} monday={w.monday} onDone={(text, error) => { setMsg({ text, error }); load() }} />)}

      <FeesCard fees={data.fees} couriers={w.couriers.map(c => c.courier)} onSaved={(text, error) => { setMsg({ text, error }); if (!error) load() }} />

      <Card title="Past settlements">
        {data.history.length === 0 ? <p className="text-sm text-[#8e9a90]">No settlements yet.</p> : (
          <div className="-mx-2 overflow-x-auto">
            <table className="w-full min-w-[720px] text-[13px]">
              <thead><tr className="text-left text-[11px] uppercase tracking-wider text-[#8e9a90]">
                <th className="px-2 py-2">Settled</th><th className="px-2">Courier</th><th className="px-2">Week</th><th className="px-2 text-right">Deliveries</th><th className="px-2 text-right">Cash</th><th className="px-2 text-right">Fees</th><th className="px-2 text-right">Net</th><th className="px-2">Reference</th><th className="px-2" />
              </tr></thead>
              <tbody>
                {data.history.map(s => (
                  <tr key={s.id} className="border-t border-[#F1ECE0]">
                    <td className="px-2 py-2">{when(s.createdAt)}<span className="block text-[11px] text-[#8e9a90]">{s.adminName}</span></td>
                    <td className="px-2 font-medium">{s.courier}</td>
                    <td className="px-2 text-[#566A5D]">{when(s.periodFrom)} – {when(s.periodTo)}</td>
                    <td className="px-2 text-right tabular-nums">{s.orders}</td>
                    <td className="px-2 text-right tabular-nums">{money(s.cash)}</td>
                    <td className="px-2 text-right tabular-nums">−{money(s.fees)}</td>
                    <td className="px-2 text-right font-semibold tabular-nums">{money(s.net)}</td>
                    <td className="max-w-[160px] truncate px-2 text-[#566A5D]" title={s.note ?? ''}>{s.reference ?? '—'}</td>
                    <td className="whitespace-nowrap px-2 text-right">
                      <a href={`/admin/statement?id=${s.id}`} target="_blank" rel="noopener" className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[12px] text-[#1F4D3A] hover:bg-[#EEF5EF]"><FileText className="h-3.5 w-3.5" />Statement</a>
                      <UndoButton s={s} onDone={(text, error) => { setMsg({ text, error }); load() }} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </Page>
  )
}

function CourierCard({ c, monday, onDone }: { c: CourierWeek; monday: string; onDone: (text: string, error?: boolean) => void }) {
  const [picked, setPicked] = useState<Set<string>>(() => new Set(c.orders.map(o => o.id)))
  const [reference, setReference] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const sel = useMemo(() => c.orders.filter(o => picked.has(o.id)), [c.orders, picked])
  const cash = sel.reduce((s, o) => s + o.cash, 0)
  const fees = sel.length * c.fee
  const net = cash - fees
  const earlier = c.orders.filter(o => o.fromEarlierWeek).length

  async function submit() {
    if (!sel.length) return
    const line = net >= 0 ? `${c.courier} pays you ${money(net)}` : `You pay ${c.courier} ${money(-net)}`
    if (!window.confirm(`Settle ${sel.length} deliveries with ${c.courier}?\n\nCash ${money(cash)} − fees ${money(fees)}\n${line}\n\nCash orders are marked as paid.`)) return
    setBusy(true)
    try {
      const r = await fetch('/api/admin/courier-settlements', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ courier: c.courier, monday, orderIds: sel.map(o => o.id), reference: reference || undefined, note: note || undefined }) })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(j.error ?? 'Could not settle')
      onDone(`Settled with ${c.courier}: ${money(j.settlement.net)}. The statement is in “Past settlements”.`)
    } catch (e) {
      onDone(e instanceof Error ? e.message : 'Could not settle', true)
    } finally { setBusy(false) }
  }

  const toggle = (id: string) => setPicked(p => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n })

  return (
    <section className="overflow-hidden rounded-2xl border border-[#E6DFCF] bg-white">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F1ECE0] px-4 py-3">
        <div>
          <p className="text-lg font-semibold text-[#10231A]">{c.courier}</p>
          <p className="text-[12.5px] text-[#566A5D]">{c.deliveries} deliveries · fee {money(c.fee)} each{earlier ? ` · ${earlier} from earlier weeks` : ''}</p>
        </div>
        <div className="text-right">
          <p className={cn('text-xl font-semibold tabular-nums', net < 0 ? 'text-[#B3261E]' : 'text-[#10231A]')}>{money(Math.abs(net))}</p>
          <p className="text-[12px] text-[#566A5D]">{net >= 0 ? `${c.courier} pays you` : `you pay ${c.courier}`}</p>
        </div>
      </header>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-[13px]">
          <thead><tr className="text-left text-[11px] uppercase tracking-wider text-[#8e9a90]">
            <th className="w-10 px-4 py-2"><input type="checkbox" aria-label="Select all" checked={picked.size === c.orders.length} onChange={e => setPicked(e.target.checked ? new Set(c.orders.map(o => o.id)) : new Set())} className="accent-[#1F4D3A]" /></th>
            <th className="px-2">Order</th><th className="px-2">Delivered</th><th className="px-2">Customer</th><th className="px-2">Payment</th><th className="px-2 text-right">Order total</th><th className="px-4 text-right">Cash to hand over</th>
          </tr></thead>
          <tbody>
            {c.orders.map(o => (
              <tr key={o.id} className={cn('border-t border-[#F1ECE0]', !picked.has(o.id) && 'opacity-50')}>
                <td className="px-4 py-2"><input type="checkbox" aria-label={`Include order ${o.number}`} checked={picked.has(o.id)} onChange={() => toggle(o.id)} className="accent-[#1F4D3A]" /></td>
                <td className="px-2 font-mono text-[12px] text-[#1F4D3A]">#{o.number}</td>
                <td className="px-2">{when(o.deliveredAt)}{o.fromEarlierWeek && <Badge tone="gold">earlier week</Badge>}</td>
                <td className="px-2"><bdi>{o.customer}</bdi>{o.city && <span className="text-[#8e9a90]"> · {o.city}</span>}</td>
                <td className="px-2">{METHOD[o.method] ?? o.method}{o.method === 'cod' && o.paid && <span className="text-[11.5px] text-[#8e9a90]"> (already received)</span>}</td>
                <td className="px-2 text-right tabular-nums">{money(o.total)}</td>
                <td className="px-4 text-right font-medium tabular-nums">{o.cash ? money(o.cash) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <footer className="grid gap-3 border-t border-[#F1ECE0] bg-[#FBF9F4] px-4 py-3 md:grid-cols-[1fr_1fr_auto] md:items-end">
        <label className="text-[12px] text-[#566A5D]">Reference (optional)<input value={reference} onChange={e => setReference(e.target.value)} maxLength={120} placeholder="e.g. Whish transfer no. or receipt no." className={cn(btn.input, 'mt-1')} /></label>
        <label className="text-[12px] text-[#566A5D]">Note (optional)<input value={note} onChange={e => setNote(e.target.value)} maxLength={500} placeholder="e.g. paid in cash at the shop" className={cn(btn.input, 'mt-1')} /></label>
        <div className="text-right">
          <p className="mb-1.5 text-[12.5px] text-[#566A5D] tabular-nums">Cash {money(cash)} − fees {money(fees)} = <b className="text-[#10231A]">{money(net)}</b></p>
          <button onClick={submit} disabled={busy || !sel.length} className={cn(btn.primary, 'disabled:opacity-50')}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Banknote className="h-4 w-4" />}Settle {sel.length} deliver{sel.length === 1 ? 'y' : 'ies'}
          </button>
        </div>
      </footer>
    </section>
  )
}

function FeesCard({ fees, couriers, onSaved }: { fees: Fees; couriers: string[]; onSaved: (text: string, error?: boolean) => void }) {
  const [form, setForm] = useState<Fees>(() => ({
    defaultFee: fees.defaultFee,
    couriers: [...fees.couriers, ...couriers.filter(n => !fees.couriers.some(c => c.name.trim().toLowerCase() === n.trim().toLowerCase())).map(name => ({ name, fee: fees.defaultFee }))],
  }))
  const [busy, setBusy] = useState(false)
  async function save() {
    setBusy(true)
    try {
      const body = { defaultFee: Number(form.defaultFee) || 0, couriers: form.couriers.filter(c => c.name.trim()).map(c => ({ name: c.name.trim(), fee: Number(c.fee) || 0 })) }
      const r = await fetch('/api/admin/courier-settlements', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(j.error ?? 'Could not save')
      onSaved('Courier fees saved')
    } catch (e) { onSaved(e instanceof Error ? e.message : 'Could not save', true) } finally { setBusy(false) }
  }
  return (
    <Card title="Courier fees per delivery">
      <div className="grid gap-3 sm:max-w-xl">
        <label className="flex items-center justify-between gap-3 text-[13px] text-[#455a4d]">Default fee (any courier not listed)
          <input type="number" min={0} step="0.5" value={form.defaultFee} onChange={e => setForm({ ...form, defaultFee: Number(e.target.value) })} className={cn(btn.input, 'w-28 text-right')} /></label>
        {form.couriers.map((c, i) => (
          <div key={i} className="flex items-center gap-2">
            <input value={c.name} onChange={e => setForm({ ...form, couriers: form.couriers.map((x, k) => k === i ? { ...x, name: e.target.value } : x) })} placeholder="Courier name" className={cn(btn.input, 'flex-1')} aria-label="Courier name" />
            <input type="number" min={0} step="0.5" value={c.fee} onChange={e => setForm({ ...form, couriers: form.couriers.map((x, k) => k === i ? { ...x, fee: Number(e.target.value) } : x) })} className={cn(btn.input, 'w-28 text-right')} aria-label={`Fee for ${c.name || 'courier'}`} />
            <button onClick={() => setForm({ ...form, couriers: form.couriers.filter((_, k) => k !== i) })} className="rounded-lg p-2 text-[#8e9a90] hover:bg-[#F4F0E6] hover:text-[#B3261E]" aria-label="Remove courier"><Trash2 className="h-4 w-4" /></button>
          </div>
        ))}
        <div className="flex items-center justify-between gap-2">
          <button onClick={() => setForm({ ...form, couriers: [...form.couriers, { name: '', fee: form.defaultFee }] })} className={cn(btn.ghost, 'py-1.5')}><Plus className="h-4 w-4" />Add courier</button>
          <button onClick={save} disabled={busy} className={btn.primary}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Save fees</button>
        </div>
        <p className="text-[12px] text-[#8e9a90]">Names match the courier typed on the Delivery page (capital letters and spaces do not matter). New fees apply to settlements from now on.</p>
      </div>
    </Card>
  )
}

function UndoButton({ s, onDone }: { s: Settlement; onDone: (text: string, error?: boolean) => void }) {
  const [busy, setBusy] = useState(false)
  async function undo() {
    if (!window.confirm(`Undo the settlement with ${s.courier} (${money(s.net)})?\n\nIts ${s.orders} orders become open again and its cash orders are marked as not paid.`)) return
    setBusy(true)
    const r = await fetch(`/api/admin/courier-settlements?id=${s.id}`, { method: 'DELETE' })
    const j = await r.json().catch(() => ({}))
    setBusy(false)
    onDone(r.ok ? `Settlement with ${s.courier} undone` : j.error ?? 'Could not undo', !r.ok)
  }
  return <button onClick={undo} disabled={busy} className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[12px] text-[#8e9a90] hover:bg-[#F4F0E6] hover:text-[#B3261E]"><Undo2 className="h-3.5 w-3.5" />Undo</button>
}
