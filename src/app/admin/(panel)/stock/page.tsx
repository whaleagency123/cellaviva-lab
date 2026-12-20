'use client'

import { useCallback, useEffect, useState } from 'react'
import { AlertTriangle, Boxes, CircleCheck, Loader2, PackageX, Plus, Mail } from 'lucide-react'
import { Page, PageHeader, Card, Stat, Badge, btn } from '@/components/admin/ui'
import { cn } from '@/lib/utils'

type Level = 'out' | 'low' | 'ok' | 'preorder'
interface Row {
  id: string; title: string; stock: number; sold30: number; perDay: number
  daysLeft: number | null; runsOutOn: string | null; level: Level; reason: string | null
}
interface Config { enabled: boolean; threshold: number; leadDays: number; emails: string[] }
interface Data { config: Config; rows: Row[]; fallbackEmail: string }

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
        subtitle="How much of each product is left, how fast it sells, and when it runs out. The team gets an e-mail when a product gets low."
      />

      {msg && <p className={cn('rounded-xl border px-4 py-2.5 text-sm', msg.error ? 'border-[#F3C9C4] bg-[#FBE9E7] text-[#B3261E]' : 'border-[#CFE0D3] bg-[#EEF5EF] text-[#1F4D3A]')}>{msg.text}</p>}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat label="Sold out" icon={PackageX} tone={count('out') ? 'red' : 'ink'} value={count('out')} hint="Customers cannot order these" />
        <Stat label="Running low" icon={AlertTriangle} tone={count('low') ? 'gold' : 'ink'} value={count('low')} hint={`Below ${cfg.threshold} units or under ${cfg.leadDays} days left`} />
        <Stat label="Well stocked" icon={CircleCheck} value={count('ok')} hint={count('preorder') ? `+ ${count('preorder')} pre-order` : 'Products for sale'} />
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
        <p className="mt-3 text-[12px] text-[#8e9a90]">Enter the units that arrived and press +. A negative number corrects the count (e.g. −2 for damaged items). Bundles use the stock of the products inside them.</p>
      </Card>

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
