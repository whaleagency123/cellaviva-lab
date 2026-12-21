'use client'

import { useCallback, useEffect, useState } from 'react'
import { MessageCircle, Check, Copy, AlertTriangle, Loader2, Send, PlugZap, CircleCheck, CircleDashed } from 'lucide-react'
import { Page, PageHeader, Card, Stat, Badge, btn } from '@/components/admin/ui'
import { cn } from '@/lib/utils'

type WaEvent = 'received' | 'confirmed' | 'shipped' | 'delivered' | 'review'
const EVENTS: WaEvent[] = ['received', 'confirmed', 'shipped', 'delivered', 'review']
const EVENT_INFO: Record<WaEvent, { label: string; when: string }> = {
  received: { label: 'Order received', when: 'Right after a customer orders (cash or Whish)' },
  confirmed: { label: 'Order confirmed', when: 'When the order goes to "Processing"' },
  shipped: { label: 'On the way', when: 'When the order goes to "On the way" – includes courier and driver phone' },
  delivered: { label: 'Delivered', when: 'When the order is marked "Delivered"' },
  review: { label: 'Review request', when: 'A few days after delivery (set the days under Reviews)' },
}

interface Config { enabled: boolean; events: Record<WaEvent, boolean>; templates: Record<WaEvent, string> }
interface Msg { id: string; createdAt: string; orderNo: string; event: string; status: string; toMasked: string | null; error: string | null }
interface Data {
  connected: boolean
  config: Config
  texts: Record<WaEvent, { en: string; ar: string; params: string[] }>
  messages: Msg[]
  sent30: number
  failed30: number
}

function CopyBtn({ text }: { text: string }) {
  const [done, setDone] = useState(false)
  return (
    <button
      type="button"
      onClick={() => { navigator.clipboard?.writeText(text); setDone(true); setTimeout(() => setDone(false), 1500) }}
      className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[12px] text-[#566A5D] hover:bg-[#F4F0E6]"
    >
      {done ? <Check className="h-3.5 w-3.5 text-[#1F4D3A]" /> : <Copy className="h-3.5 w-3.5" />}{done ? 'Copied' : 'Copy'}
    </button>
  )
}

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
      className={cn('relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors', on ? 'bg-[#1F4D3A]' : 'bg-[#DDD5C2]')}
    >
      <span className={cn('inline-block h-5 w-5 rounded-full bg-white shadow transition-transform', on ? 'translate-x-5' : 'translate-x-0.5')} />
    </button>
  )
}

const when = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })

export default function WhatsAppPage() {
  const [data, setData] = useState<Data | null>(null)
  const [cfg, setCfg] = useState<Config | null>(null)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState('')
  const [saving, setSaving] = useState(false)
  const [test, setTest] = useState<{ phone: string; event: WaEvent; lang: 'en' | 'ar' }>({ phone: '', event: 'received', lang: 'en' })
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState('')

  const load = useCallback(() => {
    fetch('/api/admin/whatsapp', { cache: 'no-store' })
      .then(async r => { const d = await r.json(); if (!r.ok) throw new Error(d.error ?? 'Could not load'); setData(d); setCfg(c => c ?? d.config) })
      .catch(e => setError(e.message))
  }, [])
  useEffect(() => { load() }, [load])

  async function save(next: Config) {
    setCfg(next); setSaving(true); setError(''); setSaved('')
    try {
      const r = await fetch('/api/admin/whatsapp', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(next) })
      const d = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(d.error ?? 'Could not save')
      setSaved('Saved'); setTimeout(() => setSaved(''), 1800)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save')
    } finally {
      setSaving(false)
    }
  }

  async function sendTest() {
    setTesting(true); setTestResult('')
    try {
      const r = await fetch('/api/admin/whatsapp', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'test', ...test }) })
      const d = await r.json().catch(() => ({}))
      setTestResult(r.ok ? 'Test message sent – check the phone.' : `Not sent: ${d.error ?? 'error'}`)
    } finally {
      setTesting(false)
    }
  }

  if (!data || !cfg) {
    return <Page><PageHeader eyebrow="Customers" title="WhatsApp updates" />{error ? <p className="text-sm text-[#B3261E]">{error}</p> : <Loader2 className="h-5 w-5 animate-spin text-[#1F4D3A]" />}</Page>
  }

  const active = data.connected && cfg.enabled
  return (
    <Page>
      <PageHeader
        eyebrow="Customers"
        title="WhatsApp updates"
        subtitle="Customers get an automatic WhatsApp message when their order is received, confirmed, on the way and delivered – in English or Arabic, depending on the language they ordered in."
        actions={
          <div className="flex items-center gap-3 rounded-xl border border-[#E6DFCF] bg-white px-3.5 py-2">
            <span className="text-sm font-medium text-[#10231A]">Automatic messages</span>
            <Toggle on={cfg.enabled} label="Automatic messages" onChange={v => save({ ...cfg, enabled: v })} />
          </div>
        }
      />

      {error && <p className="rounded-xl border border-[#F3C9C4] bg-[#FBE9E7] px-4 py-2.5 text-sm text-[#B3261E]">{error}</p>}
      {saved && <p className="text-sm text-[#1F4D3A]">{saved}</p>}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat label="Status" icon={active ? CircleCheck : CircleDashed} tone={active ? 'green' : 'gold'}
          value={active ? 'Sending' : !data.connected ? 'Not connected' : 'Switched off'}
          hint={!data.connected ? 'Add the Meta keys in Vercel (see below)' : cfg.enabled ? 'Messages go out by themselves' : 'Turn on "Automatic messages"'} />
        <Stat label="Sent (latest)" icon={Send} value={data.sent30} hint="Last 30 days" />
        <Stat label="Failed (latest)" icon={AlertTriangle} tone={data.failed30 ? 'red' : 'ink'} value={data.failed30} hint="Send them again on the Delivery page" />
      </div>

      {!data.connected && (
        <Card title={<span className="inline-flex items-center gap-2"><PlugZap className="h-4 w-4 text-[#9A7A43]" />Connect WhatsApp (one time, about 30 minutes)</span>}>
          <ol className="list-decimal space-y-2 pl-5 text-sm text-[#2f4237]">
            <li>In <b>Meta Business Suite</b> → WhatsApp Manager, add the shop&apos;s WhatsApp Business number (it can&apos;t stay in the normal WhatsApp app at the same time).</li>
            <li>In <b>Meta for Developers</b>, create an app of type &quot;Business&quot; and add the WhatsApp product. Note the <b>Phone number ID</b>.</li>
            <li>In Business Settings → System users, create a system user with the permission <code className="rounded bg-[#F4F0E6] px-1">whatsapp_business_messaging</code> and generate a <b>permanent token</b>.</li>
            <li>In <b>Vercel</b> → project cellaviva-lab → Settings → Environment Variables, add <code className="rounded bg-[#F4F0E6] px-1">WHATSAPP_TOKEN</code> and <code className="rounded bg-[#F4F0E6] px-1">WHATSAPP_PHONE_NUMBER_ID</code>, then redeploy. The keys never go into the admin or the database.</li>
            <li>Create the four message templates below in WhatsApp Manager (category <b>Utility</b>, languages English and Arabic, same name for both). Meta usually approves them within minutes to a day.</li>
            <li>Send yourself a test message here, then turn on &quot;Automatic messages&quot;.</li>
          </ol>
        </Card>
      )}

      <Card title="Messages" action={saving ? <Loader2 className="h-4 w-4 animate-spin text-[#1F4D3A]" /> : undefined}>
        <div className="divide-y divide-[#F1ECE0]">
          {EVENTS.map(ev => {
            const t = data.texts[ev]
            return (
              <div key={ev} className="py-4 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-[#10231A]">{EVENT_INFO[ev].label}</p>
                    <p className="text-[12.5px] text-[#566A5D]">{EVENT_INFO[ev].when}</p>
                  </div>
                  <Toggle on={cfg.events[ev]} label={`Send "${EVENT_INFO[ev].label}"`} onChange={v => save({ ...cfg, events: { ...cfg.events, [ev]: v } })} />
                </div>
                <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-[220px_1fr_1fr]">
                  <label className="text-[12px] text-[#566A5D]">
                    Template name in Meta
                    <input
                      value={cfg.templates[ev]}
                      onChange={e => setCfg({ ...cfg, templates: { ...cfg.templates, [ev]: e.target.value } })}
                      onBlur={() => save(cfg)}
                      className={cn(btn.input, 'mt-1 font-mono text-[12.5px]')}
                    />
                  </label>
                  {(['en', 'ar'] as const).map(l => (
                    <div key={l} className="rounded-xl border border-[#EDE6D6] bg-[#FBF9F3] p-3">
                      <div className="mb-1 flex items-center justify-between">
                        <Badge tone={l === 'ar' ? 'gold' : 'green'}>{l === 'ar' ? 'Arabic · ar' : 'English · en'}</Badge>
                        <CopyBtn text={t[l]} />
                      </div>
                      <p className="text-[13px] leading-relaxed text-[#2f4237]" dir={l === 'ar' ? 'rtl' : 'ltr'}>{t[l]}</p>
                    </div>
                  ))}
                </div>
                <p className="mt-2 text-[11.5px] text-[#8e9a90]">Placeholders: {t.params.map((p, i) => `{{${i + 1}}} ${p}`).join(' · ')}</p>
              </div>
            )
          })}
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <Card title="Send a test">
          <div className="space-y-2.5">
            <input value={test.phone} onChange={e => setTest({ ...test, phone: e.target.value })} placeholder="Your number, e.g. +961 3 000 000" inputMode="tel" dir="ltr" className={btn.input} />
            <div className="grid grid-cols-2 gap-2">
              <select value={test.event} onChange={e => setTest({ ...test, event: e.target.value as WaEvent })} className={btn.input}>
                {EVENTS.map(ev => <option key={ev} value={ev}>{EVENT_INFO[ev].label}</option>)}
              </select>
              <select value={test.lang} onChange={e => setTest({ ...test, lang: e.target.value as 'en' | 'ar' })} className={btn.input}>
                <option value="en">English</option>
                <option value="ar">Arabic</option>
              </select>
            </div>
            <button onClick={sendTest} disabled={testing || !data.connected || !test.phone.trim()} className={cn(btn.primary, 'w-full')}>
              {testing ? <Loader2 className="h-4 w-4 animate-spin" /> : <MessageCircle className="h-4 w-4" />}Send test message
            </button>
            {!data.connected && <p className="text-[12px] text-[#8e9a90]">Available once WhatsApp is connected.</p>}
            {testResult && <p className={cn('text-[12.5px]', testResult.startsWith('Not') ? 'text-[#B3261E]' : 'text-[#1F4D3A]')}>{testResult}</p>}
          </div>
        </Card>

        <Card title="Latest messages">
          {data.messages.length === 0 ? (
            <p className="text-sm text-[#8e9a90]">No messages yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-[11.5px] uppercase tracking-wide text-[#8e9a90]">
                    <th className="pb-2 font-medium">When</th><th className="pb-2 font-medium">Order</th><th className="pb-2 font-medium">Message</th><th className="pb-2 font-medium">To</th><th className="pb-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1ECE0]">
                  {data.messages.map(m => (
                    <tr key={m.id}>
                      <td className="py-2 whitespace-nowrap text-[#566A5D]">{when(m.createdAt)}</td>
                      <td className="py-2 font-mono text-[12.5px] text-[#1F4D3A]">{m.orderNo}</td>
                      <td className="py-2">{EVENT_INFO[m.event as WaEvent]?.label ?? m.event}</td>
                      <td className="py-2 text-[#566A5D]">{m.toMasked ?? '–'}</td>
                      <td className="py-2">
                        {m.status === 'sent' ? <Badge tone="green"><Check className="h-3 w-3" />Sent</Badge>
                          : m.status === 'failed' ? <span title={m.error ?? ''}><Badge tone="red">Failed</Badge></span>
                          : m.status === 'skipped' ? <span title={m.error ?? ''}><Badge>Not sent</Badge></span>
                          : <Badge tone="blue">Sending</Badge>}
                        {m.error && <p className="mt-0.5 max-w-[280px] truncate text-[11.5px] text-[#8e9a90]" title={m.error}>{m.error}</p>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </Page>
  )
}
