'use client'

import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Download } from 'lucide-react'
import { Page, PageHeader, Card, Stat } from '@/components/admin/ui'
import { saveFile } from '@/lib/save-file'

type Data = {
  month: string
  summary: { orders: number; products: number; discounts: number; shipping: number; revenue: number; refunds: number; courierFees: number; net: number; open: number; cancelled: number }
  byMethod: { method: string; orders: number; total: number; open: number }[]
  counts: { orders: number; returns: number; settlements: number }
}

const money = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const shift = (m: string, by: number) => { const [y, mo] = m.split('-').map(Number); const d = new Date(Date.UTC(y, mo - 1 + by, 1)); return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}` }
const label = (m: string) => new Date(m + '-15T12:00:00Z').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
const thisMonth = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Beirut' }).format(new Date()).slice(0, 7)

export default function AccountingPage() {
  const [month, setMonth] = useState(() => shift(thisMonth(), -1))
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')

  useEffect(() => {
    let live = true
    fetch(`/api/admin/accounting?month=${month}`, { cache: 'no-store' }).then(async (r) => {
      const d = await r.json().catch(() => ({}))
      if (!live) return
      if (!r.ok) setError(d.error ?? 'Could not load'); else { setError(''); setData(d) }
    }).catch(() => live && setError('Could not load'))
    return () => { live = false }
  }, [month])

  async function download(kind: 'orders' | 'returns' | 'couriers') {
    setBusy(kind)
    const r = await fetch(`/api/admin/accounting?month=${month}&csv=${kind}`, { cache: 'no-store' })
    setBusy('')
    if (!r.ok) { setError('Could not export'); return }
    await saveFile(await r.text(), `cellaviva-${month}-${kind}.csv`)
  }

  const current = data?.month === month ? data : null
  const s = current?.summary
  const files: { kind: 'orders' | 'returns' | 'couriers'; title: string; hint: string; n?: number }[] = [
    { kind: 'orders', title: 'Orders', hint: 'Every order of the month with invoice number, payment and amounts', n: current?.counts.orders },
    { kind: 'returns', title: 'Refunds', hint: 'Returns refunded this month, with reason and amount', n: current?.counts.returns },
    { kind: 'couriers', title: 'Courier settlements', hint: 'Cash handed over and courier fees', n: current?.counts.settlements },
  ]

  return (
    <Page>
      <PageHeader title="Accounting" subtitle="One month for your accountant: totals and Excel files (Beirut time)."
        actions={<div className="flex items-center gap-1 rounded-lg bg-white p-1 shadow-[0_0_0_1px_rgba(26,26,26,.1)]">
          <button onClick={() => setMonth(shift(month, -1))} className="rounded-md p-1.5 hover:bg-[#F1F1F1]" aria-label="Previous month"><ChevronLeft className="h-4 w-4" /></button>
          <span className="min-w-[130px] text-center text-[13px] font-medium text-[#303030]">{label(month)}</span>
          <button onClick={() => setMonth(shift(month, 1))} disabled={month >= thisMonth()} className="rounded-md p-1.5 hover:bg-[#F1F1F1] disabled:opacity-30" aria-label="Next month"><ChevronRight className="h-4 w-4" /></button>
        </div>} />
      {error && <Card><p className="text-[13px] text-[#B3261E]">{error}</p></Card>}
      {!current && !error && <Card><p className="text-[13px] text-[#616161]">Loading…</p></Card>}
      {s && current && <>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Sales" value={money(s.revenue)} hint={`${s.orders} orders`} />
          <Stat label="Refunds" value={money(s.refunds)} />
          <Stat label="Courier fees" value={money(s.courierFees)} />
          <Stat label="Net" value={money(s.net)} hint="Sales − refunds − courier fees" />
        </div>
        <div className="grid gap-3 lg:grid-cols-2">
          <Card title="How the sales add up">
            <table className="w-full text-[13px] text-[#303030]"><tbody>
              <tr className="border-b border-[#EBEBEB]"><td className="py-2">Products</td><td className="text-right tabular-nums">{money(s.products)}</td></tr>
              <tr className="border-b border-[#EBEBEB]"><td className="py-2">Discounts</td><td className="text-right tabular-nums">{s.discounts ? `−${money(s.discounts)}` : money(0)}</td></tr>
              <tr className="border-b border-[#EBEBEB]"><td className="py-2">Delivery charged</td><td className="text-right tabular-nums">{money(s.shipping)}</td></tr>
              <tr className="font-semibold"><td className="py-2">Sales</td><td className="text-right tabular-nums">{money(s.revenue)}</td></tr>
            </tbody></table>
            <p className="mt-2 text-[12px] text-[#8A8A8A]">{s.cancelled} cancelled or failed order{s.cancelled === 1 ? '' : 's'} not counted. Still to be paid: {money(s.open)}.</p>
          </Card>
          <Card title="By payment method">
            {current.byMethod.length === 0 ? <p className="text-[13px] text-[#616161]">No sales this month.</p> : (
              <table className="w-full text-[13px] text-[#303030]">
                <thead><tr className="text-left text-[#616161]"><th className="py-1.5 font-medium">Method</th><th className="text-right font-medium">Orders</th><th className="text-right font-medium">Total</th><th className="text-right font-medium">Not paid yet</th></tr></thead>
                <tbody>{current.byMethod.map((m) => (
                  <tr key={m.method} className="border-t border-[#EBEBEB]"><td className="py-2">{m.method}</td><td className="text-right tabular-nums">{m.orders}</td><td className="text-right tabular-nums">{money(m.total)}</td><td className="text-right tabular-nums">{m.open ? money(m.open) : '—'}</td></tr>
                ))}</tbody>
              </table>
            )}
          </Card>
        </div>
        <Card title="Files for the accountant">
          <div className="divide-y divide-[#EBEBEB]">
            {files.map((f) => (
              <div key={f.kind} className="flex items-center justify-between gap-3 py-2.5">
                <div><p className="text-[13px] font-medium text-[#303030]">{f.title} <span className="font-normal text-[#8A8A8A]">· {f.n ?? 0} line{f.n === 1 ? '' : 's'}</span></p><p className="text-[12px] text-[#616161]">{f.hint}</p></div>
                <button onClick={() => download(f.kind)} disabled={busy !== ''} className="flex items-center gap-1.5 rounded-lg border border-[#D4D4D4] bg-white px-3 py-1.5 text-[13px] font-medium text-[#303030] hover:bg-[#F7F7F7] disabled:opacity-50">
                  <Download className="h-3.5 w-3.5" />{busy === f.kind ? 'Preparing…' : 'CSV'}</button>
              </div>
            ))}
          </div>
        </Card>
      </>}
    </Page>
  )
}
