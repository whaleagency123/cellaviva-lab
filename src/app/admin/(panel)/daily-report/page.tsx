'use client'

import { useCallback, useEffect, useState } from 'react'
import { Loader2, Send, Mail, AlertTriangle } from 'lucide-react'
import { Page, PageHeader, Card, btn } from '@/components/admin/ui'
import { cn } from '@/lib/utils'

interface Config { enabled: boolean; hour: number; emails: string[] }
interface Data { config: Config; emailReady: boolean; subject: string; html: string }

export default function DailyReportPage() {
  const [data, setData] = useState<Data | null>(null)
  const [form, setForm] = useState<{ enabled: boolean; hour: number; emails: string } | null>(null)
  const [msg, setMsg] = useState<{ text: string; error?: boolean } | null>(null)
  const [busy, setBusy] = useState<'save' | 'send' | null>(null)

  const load = useCallback(() => {
    fetch('/api/admin/daily-report', { cache: 'no-store' })
      .then(async r => { const j = await r.json(); if (!r.ok) throw new Error(j.error ?? 'Could not load'); setData(j); setForm(f => f ?? { ...j.config, emails: j.config.emails.join(', ') }) })
      .catch(e => setMsg({ text: e.message, error: true }))
  }, [])
  useEffect(() => { load() }, [load])

  async function save() {
    if (!form) return
    setBusy('save')
    const emails = form.emails.split(/[\s,;]+/).map(s => s.trim()).filter(Boolean)
    const r = await fetch('/api/admin/daily-report', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ enabled: form.enabled, hour: form.hour, emails }) })
    const j = await r.json().catch(() => ({}))
    setBusy(null)
    setMsg(r.ok ? { text: 'Saved' } : { text: j.error ?? 'Could not save', error: true })
    if (r.ok) load()
  }
  async function sendNow() {
    setBusy('send')
    const r = await fetch('/api/admin/daily-report', { method: 'POST' })
    const j = await r.json().catch(() => ({}))
    setBusy(null)
    setMsg(r.ok ? { text: `Sent to ${j.to.join(', ')}` } : { text: j.error ?? 'Could not send', error: true })
  }

  return (
    <Page>
      <PageHeader eyebrow="Overview" title="Daily report" subtitle="Every morning one e-mail with yesterday's sales and what needs doing today." />
      {msg && <p className={cn('rounded-xl border px-4 py-2.5 text-sm', msg.error ? 'border-[#F3C9C4] bg-[#FBE9E7] text-[#B3261E]' : 'border-[#CFE0D3] bg-[#EEF5EF] text-[#1F4D3A]')}>{msg.text}</p>}
      {data && !data.emailReady && (
        <div className="flex items-start gap-3 rounded-2xl border border-[#F0DDB0] bg-[#FBF5E6] p-4 text-[13px] text-[#6b5428]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>E-mail sending is not set up on this server (SMTP_HOST, SMTP_USER, SMTP_PASS in Vercel). Until then no report can go out.</p>
        </div>
      )}
      {!data || !form ? <Loader2 className="h-5 w-5 animate-spin text-[#1F4D3A]" /> : (
        <div className="grid gap-4 lg:grid-cols-[340px_1fr] [&>*]:min-w-0">
          <Card title="Settings">
            <div className="grid gap-4 text-[13px] text-[#455a4d]">
              <label className="flex items-center gap-2"><input type="checkbox" checked={form.enabled} onChange={e => setForm({ ...form, enabled: e.target.checked })} className="accent-[#1F4D3A]" />Send the report every morning</label>
              <label>Time (Beirut)
                <select value={form.hour} onChange={e => setForm({ ...form, hour: Number(e.target.value) })} className={cn(btn.input, 'mt-1')}>
                  {Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>from {String(h).padStart(2, '0')}:00</option>)}
                </select>
              </label>
              <label>Recipients
                <input value={form.emails} onChange={e => setForm({ ...form, emails: e.target.value })} placeholder="Empty: the shop e-mail" className={cn(btn.input, 'mt-1')} />
                <span className="mt-1 block text-[12px] text-[#8e9a90]">Several addresses: separate with commas.</span>
              </label>
              <div className="flex flex-wrap gap-2">
                <button onClick={save} disabled={busy !== null} className={btn.primary}>{busy === 'save' && <Loader2 className="h-4 w-4 animate-spin" />}Save</button>
                <button onClick={sendNow} disabled={busy !== null} className={btn.ghost}>{busy === 'send' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}Send now</button>
              </div>
              <p className="text-[12px] text-[#8e9a90]">It goes out once a day, shortly after the chosen time. “Send now” uses the saved recipients.</p>
            </div>
          </Card>
          <Card title={<span className="flex items-center gap-2"><Mail className="h-4 w-4" />Preview · yesterday</span>}>
            <p className="mb-3 truncate text-[13px] font-medium text-[#10231A]">{data.subject}</p>
            <iframe title="Report preview" srcDoc={data.html} sandbox="" className="h-[900px] w-full rounded-xl border border-[#E6DFCF] bg-white" />
          </Card>
        </div>
      )}
    </Page>
  )
}
