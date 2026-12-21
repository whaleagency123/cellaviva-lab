'use client'

import { useEffect, useState } from 'react'
import { Page, PageHeader, Card, Badge } from '@/components/admin/ui'

type Config = { enabled: boolean; weekday: number; emails: string[] }
type Run = { id: string; created_at: string; kind: string; status: string; bytes: number | null; tables: number | null; rows: number | null; detail: string | null }
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const size = (n: number | null) => (n == null ? '—' : n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`)

export default function BackupsPage() {
  const [cfg, setCfg] = useState<Config | null>(null)
  const [saved, setSaved] = useState('')
  const [runs, setRuns] = useState<Run[]>([])
  const [emailReady, setEmailReady] = useState(true)
  const [emails, setEmails] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [error, setError] = useState('')

  const [tick, setTick] = useState(0)
  const load = () => setTick((t) => t + 1)
  useEffect(() => {
    let live = true
    fetch('/api/admin/backup', { cache: 'no-store' }).then(async (r) => {
      const d = await r.json().catch(() => ({}))
      if (!live) return
      if (!r.ok) { setError(r.status === 403 ? 'Only the owner account can manage backups.' : d.error ?? 'Could not load'); return }
      setCfg(d.config); setSaved(JSON.stringify(d.config)); setEmails(d.config.emails.join(', ')); setRuns(d.runs); setEmailReady(d.emailReady)
    }).catch(() => live && setError('Could not load'))
    return () => { live = false }
  }, [tick])

  async function save() {
    if (!cfg) return
    const next = { ...cfg, emails: emails.split(/[\s,;]+/).map((e) => e.trim()).filter(Boolean) }
    setBusy(true); setMsg(null)
    const r = await fetch('/api/admin/backup', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(next) })
    const d = await r.json().catch(() => ({}))
    setBusy(false)
    setMsg(r.ok ? { ok: true, text: 'Saved' } : { ok: false, text: d.error ?? 'Could not save' })
    if (r.ok) load()
  }

  async function sendNow() {
    setBusy(true); setMsg(null)
    const r = await fetch('/api/admin/backup', { method: 'POST' })
    const d = await r.json().catch(() => ({}))
    setBusy(false)
    setMsg(r.ok ? { ok: true, text: 'Backup sent by e-mail' } : { ok: false, text: d.error ?? 'Could not send' })
    load()
  }

  function download() {
    setMsg({ ok: true, text: 'Preparing the file…' })
    const a = document.createElement('a'); a.href = '/api/admin/backup?download=1'; a.download = ''; document.body.appendChild(a); a.click(); a.remove()
    setTimeout(() => { setMsg(null); load() }, 4000)
  }

  const dirty = cfg && (JSON.stringify({ ...cfg, emails: emails.split(/[\s,;]+/).map((e) => e.trim().toLowerCase()).filter(Boolean) }) !== saved)

  return (
    <Page>
      <PageHeader title="Backups" subtitle="A copy of all orders, customers, products and settings as one file. Passwords and secrets are never included." />
      {error && <Card><p className="text-[13px] text-[#B3261E]">{error}</p></Card>}
      {cfg && <>
        <Card title="Back up now" action={<div className="flex gap-2">
          <button onClick={sendNow} disabled={busy} className="rounded-lg border border-[#D4D4D4] bg-white px-3 py-1.5 text-[13px] font-medium text-[#303030] hover:bg-[#F7F7F7] disabled:opacity-50">E-mail a backup</button>
          <button onClick={download} disabled={busy} className="rounded-lg bg-[#303030] px-3 py-1.5 text-[13px] font-medium text-[#fff] disabled:opacity-50">Download backup</button>
        </div>}>
          <p className="text-[13px] text-[#616161]">The file (.json.gz) holds every table of the shop. Keep it somewhere safe, for example in Google Drive. To restore the shop from it, give it to your developer.</p>
          {msg && <p className={`mt-2 text-[13px] ${msg.ok ? 'text-[#29845A]' : 'text-[#B3261E]'}`}>{msg.text}</p>}
        </Card>
        <Card title="Automatic backup by e-mail">
          {!emailReady && <p className="mb-3 rounded-lg bg-[#FFF1E3] p-3 text-[13px] text-[#5E4200]">E-mail sending is not set up yet, so automatic backups cannot be sent. Set it up under Login security.</p>}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3 text-[13px] text-[#303030]">
            <label className="flex items-center gap-2"><input type="checkbox" checked={cfg.enabled} onChange={(e) => setCfg({ ...cfg, enabled: e.target.checked })} /> Send a backup every week</label>
            <label className="flex items-center gap-2">on
              <select value={cfg.weekday} onChange={(e) => setCfg({ ...cfg, weekday: Number(e.target.value) })} className="rounded-lg border border-[#D4D4D4] px-2 py-1">{DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}</select>
              at 03:00</label>
            <label className="flex min-w-[260px] flex-1 items-center gap-2">to
              <input value={emails} onChange={(e) => setEmails(e.target.value)} placeholder="Shop e-mail (leave empty)" className="flex-1 rounded-lg border border-[#D4D4D4] px-2 py-1" /></label>
            <button onClick={save} disabled={!dirty || busy} className="rounded-lg bg-[#303030] px-3 py-1.5 font-medium text-[#fff] disabled:opacity-40">Save</button>
          </div>
          <p className="mt-2 text-[12px] text-[#8A8A8A]">The e-mail contains customer data. Send it only to a private mailbox of the owner.</p>
        </Card>
        <Card title="History">
          {runs.length === 0 ? <p className="text-[13px] text-[#616161]">No backups yet.</p> : (
            <div className="overflow-x-auto"><table className="w-full min-w-[520px] text-[13px]">
              <thead><tr className="text-left text-[#616161]"><th className="py-1.5 font-medium">When</th><th className="font-medium">How</th><th className="font-medium">Status</th><th className="font-medium">Size</th><th className="font-medium">Rows</th><th className="font-medium">Detail</th></tr></thead>
              <tbody>{runs.map((r) => (
                <tr key={r.id} className="border-t border-[#EBEBEB] text-[#303030]">
                  <td className="py-2">{new Date(r.created_at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}</td>
                  <td>{r.kind === 'email' ? 'E-mail' : 'Download'}</td>
                  <td><Badge tone={r.status === 'ok' ? 'green' : 'red'}>{r.status === 'ok' ? 'Done' : r.status === 'too_big' ? 'Too big' : 'Failed'}</Badge></td>
                  <td>{size(r.bytes)}</td><td>{r.rows?.toLocaleString('en') ?? '—'}</td>
                  <td className="max-w-[260px] truncate text-[#616161]" title={r.detail ?? ''}>{r.detail}</td>
                </tr>))}</tbody>
            </table></div>
          )}
        </Card>
      </>}
    </Page>
  )
}
