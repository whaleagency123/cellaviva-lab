'use client'

import { useEffect, useState } from 'react'
import { Card, Badge } from '@/components/admin/ui'

type Config = { enabled: boolean; days: number; email: boolean; whatsapp: boolean }
type Row = { orderId: string; number: string; customer: string; at: string; status: string; email: string | null; whatsapp: string | null; error: string | null; reviewed: boolean }
type Data = { config: Config; stats: { sent: number; reviewed: number; failed: number }; recent: Row[] }

const TONE: Record<string, 'green' | 'red' | 'neutral' | 'gold'> = { sent: 'green', reviewed: 'green', failed: 'red', skipped: 'neutral', sending: 'gold' }

/** Settings and results of the automatic review requests (Reviews page). */
export default function ReviewRequests() {
  const [data, setData] = useState<Data | null>(null)
  const [cfg, setCfg] = useState<Config | null>(null)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  const [tick, setTick] = useState(0)
  const load = () => setTick((t) => t + 1)
  useEffect(() => {
    let live = true
    fetch('/api/admin/review-requests', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((d: Data | null) => {
      if (!live || !d) return
      setData(d); setCfg({ enabled: d.config.enabled, days: d.config.days, email: d.config.email, whatsapp: d.config.whatsapp })
    }).catch(() => undefined)
    return () => { live = false }
  }, [tick])

  async function call(method: 'PUT' | 'POST', body: object, ok: (d: { sent?: number }) => string) {
    setBusy(true); setMsg(null)
    const r = await fetch('/api/admin/review-requests', { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    const d = await r.json().catch(() => ({}))
    setBusy(false)
    setMsg(r.ok ? { ok: true, text: ok(d) } : { ok: false, text: d.error ?? 'Something went wrong' })
    if (r.ok) load()
  }

  if (!data || !cfg) return null
  const changed = JSON.stringify(cfg) !== JSON.stringify({ enabled: data.config.enabled, days: data.config.days, email: data.config.email, whatsapp: data.config.whatsapp })
  const rate = data.stats.sent ? Math.round((data.stats.reviewed / data.stats.sent) * 100) : 0

  return (
    <Card title="Review requests" action={<button disabled={busy} onClick={() => call('POST', { action: 'run' }, (d) => `${d.sent ?? 0} request${d.sent === 1 ? '' : 's'} sent`)} className="rounded-lg border border-[#D4D4D4] bg-white px-3 py-1.5 text-[13px] font-medium text-[#303030] hover:bg-[#F7F7F7] disabled:opacity-50">Send due now</button>}>
      <p className="text-[13px] text-[#616161]">A few days after delivery, each customer is asked once to review what they bought. Reviews from the link are marked “verified purchase” and wait for your approval below.</p>
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-[#303030]">
        <label className="flex items-center gap-2"><input type="checkbox" checked={cfg.enabled} onChange={(e) => setCfg({ ...cfg, enabled: e.target.checked })} /> Ask automatically</label>
        <label className="flex items-center gap-2">after
          <input type="number" min={1} max={30} value={cfg.days} onChange={(e) => setCfg({ ...cfg, days: Math.min(30, Math.max(1, Number(e.target.value) || 1)) })} className="w-16 rounded-lg border border-[#D4D4D4] px-2 py-1" /> days</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={cfg.email} onChange={(e) => setCfg({ ...cfg, email: e.target.checked })} /> E-mail</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={cfg.whatsapp} onChange={(e) => setCfg({ ...cfg, whatsapp: e.target.checked })} /> WhatsApp <span className="text-[#8A8A8A]">(needs the “Review request” template, see WhatsApp)</span></label>
        <button disabled={!changed || busy} onClick={() => call('PUT', cfg, () => 'Saved')} className="rounded-lg bg-[#303030] px-3 py-1.5 font-medium text-[#fff] disabled:opacity-40">Save</button>
      </div>
      {msg && <p className={`mt-2 text-[13px] ${msg.ok ? 'text-[#29845A]' : 'text-[#B3261E]'}`}>{msg.text}</p>}
      <div className="mt-3 grid grid-cols-3 gap-3 text-[13px]">
        <div className="rounded-lg bg-[#F7F7F7] p-3"><p className="text-[#616161]">Asked (30 days)</p><p className="text-[18px] font-semibold text-[#303030]">{data.stats.sent}</p></div>
        <div className="rounded-lg bg-[#F7F7F7] p-3"><p className="text-[#616161]">Reviewed</p><p className="text-[18px] font-semibold text-[#303030]">{data.stats.reviewed} <span className="text-[13px] font-normal text-[#616161]">{rate}%</span></p></div>
        <div className="rounded-lg bg-[#F7F7F7] p-3"><p className="text-[#616161]">Failed</p><p className="text-[18px] font-semibold text-[#303030]">{data.stats.failed}</p></div>
      </div>
      {data.recent.length > 0 && (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[520px] text-[13px]">
            <thead><tr className="text-left text-[#616161]"><th className="py-1.5 font-medium">Order</th><th className="font-medium">Customer</th><th className="font-medium">Asked</th><th className="font-medium">Status</th><th /></tr></thead>
            <tbody>
              {data.recent.map((r) => (
                <tr key={r.orderId} className="border-t border-[#EBEBEB] text-[#303030]">
                  <td className="py-2 font-mono">#{r.number}</td>
                  <td>{r.customer}</td>
                  <td>{new Date(r.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</td>
                  <td title={r.error ?? undefined}><Badge tone={r.reviewed ? 'green' : TONE[r.status] ?? 'neutral'}>{r.reviewed ? 'Reviewed' : r.status[0].toUpperCase() + r.status.slice(1)}</Badge>
                    <span className="ms-2 text-[12px] text-[#8A8A8A]">{[r.email === 'sent' && 'e-mail', r.whatsapp === 'sent' && 'WhatsApp'].filter(Boolean).join(' + ')}</span></td>
                  <td className="text-right">{!r.reviewed && r.status !== 'sending' && <button disabled={busy} onClick={() => call('POST', { action: 'send', orderId: r.orderId }, () => 'Sent again')} className="text-[#005BD3] hover:underline disabled:opacity-50">Send again</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  )
}
