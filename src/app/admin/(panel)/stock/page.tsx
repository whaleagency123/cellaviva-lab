'use client'

import { useCallback, useEffect, useState } from 'react'
import { AlertTriangle, CalendarClock, CircleCheck, Loader2, PackageX, Plus, Mail, X } from 'lucide-react'
import { Page, PageHeader, Card, Stat, Badge, btn } from '@/components/admin/ui'
import { cn } from '@/lib/utils'

type Level = 'out' | 'low' | 'ok' | 'preorder'
interface Row {
  id: string; title: string; stock: number; sold30: number; perDay: number
  daysLeft: number | null; runsOutOn: string | null; level: Level; reason: string | null
}
interface Config { enabled: boolean; threshold: number; leadDays: number; emails: string[] }
type BatchStatus = 'expired' | 'soon' | 'ok' | 'none'
interface Batch {
  id: string; productId: string; productTitle: string; code: string | null; expiresOn: string | null
  received: number; left: number; writtenOff: number; createdAt: string; note: string | null
  daysLeft: number | null; status: BatchStatus; closed: boolean
}
interface Batches { warnDays: number; rows: Batch[]; unbatched: { productId: string; title: string; units: number }[]; attention: Batch[] }
interface Data { config: Config; rows: Row[]; batches: Batches; fallbackEmail: string }

const BATCH: Record<BatchStatus, { label: string; tone: 'red' | 'gold' | 'green' | 'neutral' }> = {
  expired: { label: 'Expired', tone: 'red' }, soon: { label: 'Expires soon', tone: 'gold' },
  ok: { label: 'OK', tone: 'green' }, none: { label: 'No date', tone: 'neutral' },
}
const date = (ymd: string) => new Date(ymd + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

function ReceiveDialog({ rows, onClose, onDone }: { rows: Row[]; onClose: () => void; onDone: (msg: string, error?: boolean) => void }) {
  const products = [...rows].sort((a, b) => a.title.localeCompare(b.title))
  const [f, setF] = useState({ id: products[0]?.id ?? '', units: '', code: '', expiresOn: '', note: '' })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const n = Number(f.units)
    if (!Number.isInteger(n) || n <= 0) { setErr('Enter the number of units that arrived'); return }
    setBusy(true); setErr('')
    const r = await fetch('/api/admin/stock', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: f.id, add: n, code: f.code.trim() || undefined, expiresOn: f.expiresOn || undefined, note: f.note.trim() || undefined }) })
    const d = await r.json().catch(() => ({}))
    setBusy(false)
    if (!r.ok) { setErr(d.error ?? 'Could not save'); return }
    const title = products.find(p => p.id === f.id)?.title ?? 'Product'
    onDone(`${title}: +${n} → ${d.stock} units${f.code ? ` · batch ${f.code}` : ''}`)
    onClose()
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <form onSubmit={submit} className="relative w-full max-w-md rounded-xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E3E3E3] px-4 py-3">
          <h2 className="text-[14px] font-semibold text-[#303030]">Receive stock</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-md p-1 text-[#616161] hover:bg-[#F1F1F1]"><X className="h-4 w-4" /></button>
        </div>
        <div className="grid gap-3 p-4 text-[13px] text-[#616161]">
          <label>Product
            <select value={f.id} onChange={e => setF({ ...f, id: e.target.value })} className={cn(btn.input, 'mt-1')}>
              {products.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label>Units received
              <input value={f.units} onChange={e => setF({ ...f, units: e.target.value.replace(/\D/g, '') })} inputMode="numeric" className={cn(btn.input, 'mt-1 tabular-nums')} autoFocus />
            </label>
            <label>Expiry date
              <input type="date" value={f.expiresOn} onChange={e => setF({ ...f, expiresOn: e.target.value })} className={cn(btn.input, 'mt-1')} />
            </label>
          </div>
          <label>Batch / lot number
            <input value={f.code} onChange={e => setF({ ...f, code: e.target.value })} maxLength={60} placeholder="As printed on the box" className={cn(btn.input, 'mt-1')} />
          </label>
          <label>Note
            <input value={f.note} onChange={e => setF({ ...f, note: e.target.value })} maxLength={200} placeholder="Optional, e.g. supplier invoice" className={cn(btn.input, 'mt-1')} />
          </label>
          {err && <p className="text-[#8E0B21]">{err}</p>}
        </div>
        <div className="flex justify-end gap-2 border-t border-[#E3E3E3] px-4 py-3">
          <button type="button" onClick={onClose} className={btn.ghost}>Cancel</button>
          <button disabled={busy} className={btn.primary}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Receive</button>
        </div>
      </form>
    </div>
  )
}

function BatchesCard({ data, onDone }: { data: Batches; onDone: (msg: string, error?: boolean) => void }) {
  const [showAll, setShowAll] = useState(false)
  const [warn, setWarn] = useState(String(data.warnDays))
  const [busy, setBusy] = useState<string | null>(null)
  const list = data.rows.filter(b => showAll || (b.left > 0 && !b.closed))
  async function writeOff(b: Batch) {
    if (!confirm(`Take ${b.left} units of ${b.productTitle}${b.code ? ` (batch ${b.code})` : ''} out of stock?`)) return
    setBusy(b.id)
    const r = await fetch('/api/admin/stock/batches', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: b.id }) })
    const d = await r.json().catch(() => ({}))
    setBusy(null)
    onDone(r.ok ? `${b.productTitle}: ${d.units} units written off` : d.error ?? 'Could not write off', !r.ok)
  }
  async function saveWarn() {
    const n = Number(warn)
    if (!Number.isInteger(n) || n < 0 || n > 730 || n === data.warnDays) return
    const r = await fetch('/api/admin/stock/batches', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ warnDays: n }) })
    onDone(r.ok ? `Expiry warning set to ${n} days` : 'Could not save', !r.ok)
  }
  return (
    <Card title="Batches and expiry" action={
      <label className="flex items-center gap-2 text-[13px] text-[#616161]">
        <input type="checkbox" checked={showAll} onChange={e => setShowAll(e.target.checked)} className="accent-[#303030]" />Show used up
      </label>
    }>
      {list.length === 0 ? (
        <p className="py-4 text-[13px] text-[#8A8A8A]">No batches yet. Use “Receive stock” to book a delivery with its batch number and expiry date.</p>
      ) : (
        <div className="-mx-4 overflow-x-auto">
          <table className="w-full min-w-[720px] text-[13px]">
            <thead>
              <tr className="border-b border-[#EBEBEB] text-left text-[#616161]">
                <th className="px-4 py-2 font-medium">Product</th>
                <th className="py-2 font-medium">Batch</th>
                <th className="py-2 font-medium">Received</th>
                <th className="py-2 font-medium">Expires</th>
                <th className="py-2 text-right font-medium">Left</th>
                <th className="py-2 pl-4 font-medium">Status</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EBEBEB]">
              {list.map(b => (
                <tr key={b.id} className={cn(b.closed || b.left === 0 ? 'text-[#8A8A8A]' : 'text-[#303030]')}>
                  <td className="px-4 py-2.5 font-medium">{b.productTitle}</td>
                  <td className="py-2.5">{b.code || <span className="text-[#8A8A8A]">–</span>}{b.note && <p className="text-[12px] text-[#8A8A8A]">{b.note}</p>}</td>
                  <td className="py-2.5 tabular-nums">{b.received} · {new Date(b.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</td>
                  <td className="py-2.5">{b.expiresOn ? <>{date(b.expiresOn)}{b.daysLeft != null && b.left > 0 && <span className="text-[#8A8A8A]"> · {b.daysLeft < 0 ? `${-b.daysLeft} days ago` : `in ${b.daysLeft} days`}</span>}</> : <span className="text-[#8A8A8A]">–</span>}</td>
                  <td className="py-2.5 text-right font-semibold tabular-nums">{b.left}</td>
                  <td className="py-2.5 pl-4">{b.closed ? <Badge>Written off · {b.writtenOff}</Badge> : b.left === 0 ? <Badge>Used up</Badge> : <Badge tone={BATCH[b.status].tone}>{BATCH[b.status].label}</Badge>}</td>
                  <td className="px-4 py-2.5 text-right">
                    {!b.closed && b.left > 0 && (
                      <button onClick={() => writeOff(b)} disabled={busy === b.id} className={cn(btn.ghost, 'px-2.5 py-1 text-[12px]')}>
                        {busy === b.id && <Loader2 className="h-3.5 w-3.5 animate-spin" />}Write off
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data.unbatched.length > 0 && (
        <p className="mt-3 text-[12px] text-[#8A8A8A]">Without a batch (stock from before batches were recorded): {data.unbatched.map(u => `${u.title} ${u.units}`).join(' · ')}</p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-2 text-[13px] text-[#616161]">
        Warn
        <input value={warn} onChange={e => setWarn(e.target.value.replace(/\D/g, ''))} onBlur={saveWarn} onKeyDown={e => e.key === 'Enter' && saveWarn()} inputMode="numeric" aria-label="Days before expiry to warn" className={cn(btn.input, 'w-16 py-1 text-right tabular-nums')} />
        days before a batch expires. The oldest expiry date is assumed to sell first.
      </div>
    </Card>
  )
}

const LEVEL: Record<Level, { label: string; tone: 'red' | 'gold' | 'green' | 'blue' }> = {
  out: { label: 'Sold out', tone: 'red' }, low: { label: 'Low', tone: 'gold' },
  ok: { label: 'In stock', tone: 'green' }, preorder: { label: 'Pre-order', tone: 'blue' },
}
const ORDER: Record<Level, number> = { out: 0, low: 1, ok: 2, preorder: 3 }
const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

function RestockCell({ row, onDone }: { row: Row; onDone: (msg: string, error?: boolean) => void }) {
  const [add, setAdd] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit() {
    const n = Number(add)
    if (!Number.isInteger(n) || n === 0) return
    setBusy(true)
    try {
      const r = await fetch('/api/admin/stock', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: row.id, add: n }) })
      const d = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(d.error ?? 'Could not save')
      setAdd('')
      onDone(`${row.title}: ${n > 0 ? '+' : ''}${n} → ${d.stock} units`)
    } catch (e) {
      onDone(e instanceof Error ? e.message : 'Could not save', true)
    } finally {
      setBusy(false)
    }
  }
  return (
    <form onSubmit={e => { e.preventDefault(); submit() }} className="flex items-center justify-end gap-1.5">
      <input
        aria-label={`Units to add for ${row.title}`} value={add} onChange={e => setAdd(e.target.value.replace(/[^\d-]/g, ''))}
        placeholder="+ units" inputMode="numeric" className={cn(btn.input, 'w-24 py-1.5 text-right tabular-nums')}
      />
      <button disabled={busy || !add || add === '-'} className={cn(btn.ghost, 'px-2.5 py-1.5')} aria-label={`Add stock for ${row.title}`}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
      </button>
    </form>
  )
}

export default function StockPage() {
  const [data, setData] = useState<Data | null>(null)
  const [cfg, setCfg] = useState<Config | null>(null)
  const [emails, setEmails] = useState('')
  const [msg, setMsg] = useState<{ text: string; error?: boolean } | null>(null)
  const [saving, setSaving] = useState(false)
  const [receiving, setReceiving] = useState(false)

  const load = useCallback(() => {
    fetch('/api/admin/stock', { cache: 'no-store' })
      .then(async r => {
        const d = await r.json()
        if (!r.ok) throw new Error(d.error ?? 'Could not load')
        setData(d)
        setCfg(c => c ?? d.config)
        setEmails(e => e || d.config.emails.join(', '))
      })
      .catch(e => setMsg({ text: e.message, error: true }))
  }, [])
  useEffect(() => { load() }, [load])

  const flash = (text: string, error?: boolean) => { setMsg({ text, error }); load() }

  async function save(next: Config) {
    setCfg(next); setSaving(true)
    try {
      const r = await fetch('/api/admin/stock', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(next) })
      const d = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(d.error ?? 'Could not save')
      flash(d.alerted?.length ? `Saved – alert e-mail sent for ${d.alerted.join(', ')}` : 'Saved')
    } catch (e) {
      setMsg({ text: e instanceof Error ? e.message : 'Could not save', error: true })
    } finally {
      setSaving(false)
    }
  }

  if (!data || !cfg) {
    return <Page><PageHeader eyebrow="Catalog" title="Stock" />{msg?.error ? <p className="text-sm text-[#B3261E]">{msg.text}</p> : <Loader2 className="h-5 w-5 animate-spin text-[#1F4D3A]" />}</Page>
  }

  const rows = [...data.rows].sort((a, b) => ORDER[a.level] - ORDER[b.level] || (a.daysLeft ?? 1e9) - (b.daysLeft ?? 1e9) || a.stock - b.stock)
  const count = (l: Level) => data.rows.filter(r => r.level === l).length
  const parsedEmails = emails.split(/[,\s;]+/).map(e => e.trim()).filter(Boolean)

  return (
    <Page>
      <PageHeader
        eyebrow="Catalog"
        title="Stock"
        subtitle="How much of each product is left, how fast it sells, when it runs out and when batches expire."
        actions={<button onClick={() => setReceiving(true)} className={btn.primary}><Plus className="h-4 w-4" />Receive stock</button>}
      />
      {receiving && <ReceiveDialog rows={data.rows} onClose={() => setReceiving(false)} onDone={flash} />}

      {msg && <p className={cn('rounded-xl border px-4 py-2.5 text-sm', msg.error ? 'border-[#F3C9C4] bg-[#FBE9E7] text-[#B3261E]' : 'border-[#CFE0D3] bg-[#EEF5EF] text-[#1F4D3A]')}>{msg.text}</p>}

      {data.batches.attention.length > 0 && (
        <a href="#batches" className="flex items-center gap-2 rounded-xl bg-[#FFF1E3] px-4 py-2.5 text-[13px] text-[#5E4200]">
          <CalendarClock className="h-4 w-4 shrink-0" />
          {data.batches.attention.filter(b => b.status === 'expired').length > 0 && <b>{data.batches.attention.filter(b => b.status === 'expired').length} expired batch{data.batches.attention.filter(b => b.status === 'expired').length === 1 ? '' : 'es'} still in stock. </b>}
          {data.batches.attention.filter(b => b.status === 'soon').length > 0 && <span>{data.batches.attention.filter(b => b.status === 'soon').length} {data.batches.attention.filter(b => b.status === 'soon').length === 1 ? 'batch expires' : 'batches expire'} within {data.batches.warnDays} days.</span>}
        </a>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Sold out" icon={PackageX} tone={count('out') ? 'red' : 'ink'} value={count('out')} hint="Customers cannot order these" />
        <Stat label="Running low" icon={AlertTriangle} tone={count('low') ? 'gold' : 'ink'} value={count('low')} hint={`Below ${cfg.threshold} units or under ${cfg.leadDays} days left`} />
        <Stat label="Well stocked" icon={CircleCheck} value={count('ok')} hint={count('preorder') ? `+ ${count('preorder')} pre-order` : 'Products for sale'} />
        <Stat label="Expiring" icon={CalendarClock} value={data.batches.attention.reduce((n, b) => n + b.left, 0)} hint={`Units expired or due within ${data.batches.warnDays} days`} />
      </div>

      <Card title="Products" className="overflow-hidden">
        <div className="-mx-5 overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-[#F1ECE0] text-left text-[11.5px] uppercase tracking-wide text-[#8e9a90]">
                <th className="px-5 pb-2 font-medium">Product</th>
                <th className="pb-2 text-right font-medium">In stock</th>
                <th className="pb-2 text-right font-medium">Sold (30 days)</th>
                <th className="pb-2 text-right font-medium">Lasts until</th>
                <th className="pb-2 pl-4 font-medium">Status</th>
                <th className="px-5 pb-2 text-right font-medium">Restock</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1ECE0]">
              {rows.map(r => (
                <tr key={r.id} className={cn(r.level === 'out' && 'bg-[#FDF5F4]', r.level === 'low' && 'bg-[#FDFAF2]')}>
                  <td className="px-5 py-3 font-medium text-[#10231A]">{r.title}</td>
                  <td className={cn('py-3 text-right text-base font-semibold tabular-nums', r.level === 'out' ? 'text-[#B3261E]' : r.level === 'low' ? 'text-[#9A7A43]' : 'text-[#10231A]')}>{r.stock}</td>
                  <td className="py-3 text-right tabular-nums text-[#566A5D]">{r.sold30}{r.perDay > 0 && <span className="text-[#8e9a90]"> · {r.perDay}/day</span>}</td>
                  <td className="py-3 text-right text-[#566A5D]">
                    {r.level === 'preorder' ? '–' : r.daysLeft == null ? <span className="text-[#8e9a90]">No sales yet</span> : r.level === 'out' ? '–' : r.daysLeft > 365 ? <span className="text-[#8e9a90]">More than a year</span> : <>≈ {day(r.runsOutOn!)} <span className="text-[#8e9a90]">({r.daysLeft} days)</span></>}
                  </td>
                  <td className="py-3 pl-4">
                    <Badge tone={LEVEL[r.level].tone}>{LEVEL[r.level].label}</Badge>
                    {r.reason && r.level === 'low' && <p className="mt-0.5 text-[11.5px] text-[#9A7A43]">{r.reason}</p>}
                  </td>
                  <td className="px-5 py-3"><RestockCell row={r} onDone={flash} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[12px] text-[#8e9a90]">Enter the units that arrived and press +, or use “Receive stock” to add a batch number and expiry date. A negative number corrects the count (e.g. −2 for damaged items). Bundles use the stock of the products inside them.</p>
      </Card>

      <div id="batches"><BatchesCard data={data.batches} onDone={flash} /></div>

      <Card title={<span className="inline-flex items-center gap-2"><Mail className="h-4 w-4 text-[#1F4D3A]" />Stock alerts</span>} action={saving ? <Loader2 className="h-4 w-4 animate-spin text-[#1F4D3A]" /> : undefined}>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-[auto_1fr_1fr_2fr] md:items-end">
          <label className="flex items-center gap-3 text-sm font-medium text-[#10231A]">
            <input type="checkbox" checked={cfg.enabled} onChange={e => save({ ...cfg, enabled: e.target.checked, emails: parsedEmails })} className="h-4 w-4 accent-[#1F4D3A]" />
            E-mail alerts on
          </label>
          <label className="text-[12px] text-[#566A5D]">
            Warn below (units)
            <input type="number" min={0} value={cfg.threshold} onChange={e => setCfg({ ...cfg, threshold: Math.max(0, Number(e.target.value) || 0) })} onBlur={() => save({ ...cfg, emails: parsedEmails })} className={cn(btn.input, 'mt-1 tabular-nums')} />
          </label>
          <label className="text-[12px] text-[#566A5D]">
            …or less than (days left)
            <input type="number" min={0} value={cfg.leadDays} onChange={e => setCfg({ ...cfg, leadDays: Math.max(0, Number(e.target.value) || 0) })} onBlur={() => save({ ...cfg, emails: parsedEmails })} className={cn(btn.input, 'mt-1 tabular-nums')} />
          </label>
          <label className="text-[12px] text-[#566A5D]">
            Send to (comma separated)
            <input value={emails} onChange={e => setEmails(e.target.value)} onBlur={() => save({ ...cfg, emails: parsedEmails })} placeholder={data.fallbackEmail} className={cn(btn.input, 'mt-1')} />
          </label>
        </div>
        <p className="mt-3 text-[12px] text-[#8e9a90]">
          Set the days to how long a new delivery takes to arrive. One e-mail per product when it gets low and one when it sells out; after restocking it warns again next time.
          {!parsedEmails.length && <> Without an address, alerts go to {data.fallbackEmail}.</>}
        </p>
      </Card>
    </Page>
  )
}
