'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { ShoppingCart, Mail, MessageCircle, Check, Undo2, Loader2, TrendingUp, Send, Phone } from 'lucide-react'
import { Page, PageHeader, Card, Stat, Badge, Segmented, btn } from '@/components/admin/ui'
import { cn } from '@/lib/utils'

type State = 'in_checkout' | 'abandoned' | 'reminded' | 'recovered' | 'stopped' | 'handled'
interface Cart {
  id: string; state: State; email: string | null; phone: string | null; name: string | null; lang: string
  items: { title: string; quantity: number }[]; value: number; updatedAt: string
  reminderSentAt: string | null; recoveredOrder: string | null; byReminder: boolean
}
interface Config { enabled: boolean; delayHours: number; discountCode: string }
interface Stats { abandoned: number; abandonedValue: number; recovered: number; recoveredValue: number; byReminder: number; byReminderValue: number; reminders: number; rate: number }
interface Data { config: Config; carts: Cart[]; stats: Stats | null }
type Filter = 'open' | 'recovered' | 'all'

const STATE: Record<State, { label: string; tone: 'gold' | 'blue' | 'green' | 'neutral' | 'red' | 'violet' }> = {
  in_checkout: { label: 'In checkout now', tone: 'blue' },
  abandoned: { label: 'Abandoned', tone: 'gold' },
  reminded: { label: 'Reminder sent', tone: 'violet' },
  handled: { label: 'Handled', tone: 'neutral' },
  recovered: { label: 'Ordered', tone: 'green' },
  stopped: { label: 'No reminders', tone: 'red' },
}
const SITE = 'https://www.cellavivalab.com'
const money = (n: number) => `$${n.toLocaleString('en-US', { maximumFractionDigits: 2 })}`
function ago(iso: string) {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (m < 60) return `${Math.max(m, 1)} min ago`
  const h = Math.round(m / 60)
  return h < 48 ? `${h} h ago` : `${Math.round(h / 24)} days ago`
}
function waLink(c: Cart) {
  const digits = (c.phone ?? '').replace(/\D/g, '')
  if (!digits) return null
  const first = (c.name ?? '').split(/\s+/)[0]
  const items = c.items.map(i => `${i.title}${i.quantity > 1 ? ` ×${i.quantity}` : ''}`).join(', ')
  const link = `${SITE}/checkout?restore=${c.id}`
  const text = c.lang === 'ar'
    ? `مرحباً${first ? ` ${first}` : ''}، معك CELLAVIVA LAB. لاحظنا أنك لم تكمل طلبك (${items}). هل يمكننا مساعدتك؟ يمكنك إكماله من هنا: ${link}`
    : `Hi${first ? ` ${first}` : ''}, this is CELLAVIVA LAB. We saw you didn't finish your order (${items}). Can we help with anything? You can complete it here: ${link}`
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
}

export default function CartsPage() {
  const [data, setData] = useState<Data | null>(null)
  const [cfg, setCfg] = useState<Config | null>(null)
  const [filter, setFilter] = useState<Filter>('open')
  const [busy, setBusy] = useState<string | null>(null)
  const [msg, setMsg] = useState<{ text: string; error?: boolean } | null>(null)

  const load = useCallback(() => {
    fetch('/api/admin/carts', { cache: 'no-store' })
      .then(async r => { const d = await r.json(); if (!r.ok) throw new Error(d.error ?? 'Could not load'); setData(d); setCfg(c => c ?? d.config) })
      .catch(e => setMsg({ text: e.message, error: true }))
  }, [])
  useEffect(() => { load() }, [load])

  async function act(id: string, action: 'remind' | 'handled' | 'reopen') {
    setBusy(id)
    try {
      const r = await fetch('/api/admin/carts', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, action }) })
      const d = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(d.error ?? 'Could not save')
      setMsg({ text: action === 'remind' ? 'Reminder e-mail sent' : action === 'handled' ? 'Marked as handled' : 'Reopened' })
    } catch (e) {
      setMsg({ text: e instanceof Error ? e.message : 'Could not save', error: true })
    } finally {
      setBusy(null); load()
    }
  }

  async function save(next: Config) {
    setCfg(next)
    const r = await fetch('/api/admin/carts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(next) })
    const d = await r.json().catch(() => ({}))
    setMsg(r.ok ? { text: 'Saved' } : { text: d.error ?? 'Could not save', error: true })
    if (r.ok) setCfg(d.config)
  }

  const list = useMemo(() => {
    if (!data) return []
    if (filter === 'recovered') return data.carts.filter(c => c.state === 'recovered')
    if (filter === 'open') return data.carts.filter(c => c.state !== 'recovered' && c.state !== 'stopped')
    return data.carts
  }, [data, filter])

  if (!data || !cfg) {
    return <Page><PageHeader eyebrow="Sales" title="Abandoned carts" />{msg?.error ? <p className="text-sm text-[#B3261E]">{msg.text}</p> : <Loader2 className="h-5 w-5 animate-spin text-[#1F4D3A]" />}</Page>
  }
  const s = data.stats

  return (
    <Page>
      <PageHeader
        eyebrow="Sales"
        title="Abandoned carts"
        subtitle="Customers who typed their e-mail or phone at checkout but did not order. They get one reminder e-mail with a link that puts their cart back – or write to them on WhatsApp."
      />

      {msg && <p className={cn('rounded-xl border px-4 py-2.5 text-sm', msg.error ? 'border-[#F3C9C4] bg-[#FBE9E7] text-[#B3261E]' : 'border-[#CFE0D3] bg-[#EEF5EF] text-[#1F4D3A]')}>{msg.text}</p>}

      {s && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Abandoned" icon={ShoppingCart} tone="gold" value={s.abandoned} hint={`${money(s.abandonedValue)} left in carts · 30 days`} />
          <Stat label="Ordered after all" icon={Check} value={s.recovered} hint={`${money(s.recoveredValue)} · ${s.rate}% of carts`} />
          <Stat label="Won back by reminder" icon={TrendingUp} tone="green" value={s.byReminder} hint={money(s.byReminderValue)} />
          <Stat label="Reminders sent" icon={Send} tone="ink" value={s.reminders} hint="Last 30 days" />
        </div>
      )}

      <Card title={<span className="inline-flex items-center gap-2"><Mail className="h-4 w-4 text-[#1F4D3A]" />Reminder e-mail</span>}>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-[auto_1fr_1fr] md:items-end">
          <label className="flex items-center gap-3 text-sm font-medium text-[#10231A]">
            <input type="checkbox" checked={cfg.enabled} onChange={e => save({ ...cfg, enabled: e.target.checked })} className="h-4 w-4 accent-[#1F4D3A]" />
            Send automatically
          </label>
          <label className="text-[12px] text-[#566A5D]">
            Send after
            <select value={cfg.delayHours} onChange={e => save({ ...cfg, delayHours: Number(e.target.value) })} className={cn(btn.input, 'mt-1')}>
              {[1, 2, 4, 12, 24].map(h => <option key={h} value={h}>{h} hour{h > 1 ? 's' : ''} without ordering</option>)}
            </select>
          </label>
          <label className="text-[12px] text-[#566A5D]">
            Discount code in the e-mail (optional)
            <input value={cfg.discountCode} onChange={e => setCfg({ ...cfg, discountCode: e.target.value.toUpperCase() })} onBlur={() => save(cfg)} placeholder="e.g. COMEBACK10" className={cn(btn.input, 'mt-1 font-mono uppercase')} />
          </label>
        </div>
        <p className="mt-3 text-[12px] text-[#8e9a90]">
          One e-mail per cart, in the customer&apos;s language, only if they gave an e-mail address. Customers can stop reminders with one click. Carts are deleted after 30 days.
        </p>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented<Filter> value={filter} onChange={setFilter} options={[{ value: 'open', label: 'To follow up' }, { value: 'recovered', label: 'Ordered' }, { value: 'all', label: 'All' }]} />
        <p className="text-[12.5px] text-[#566A5D]">{list.length} cart{list.length === 1 ? '' : 's'}</p>
      </div>

      {list.length === 0 ? (
        <Card><p className="text-sm text-[#8e9a90]">{filter === 'recovered' ? 'No recovered carts yet.' : 'No abandoned carts right now.'}</p></Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
          {list.map(c => {
            const wa = waLink(c)
            const closed = c.state === 'recovered' || c.state === 'stopped'
            return (
              <article key={c.id} className={cn('rounded-2xl border bg-white p-4 shadow-[0_1px_2px_rgba(16,35,26,.04)]', closed ? 'border-[#E6DFCF] opacity-80' : 'border-[#E6DFCF]')}>
                <header className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={STATE[c.state].tone}>{STATE[c.state].label}</Badge>
                      {c.lang === 'ar' && <Badge>Arabic</Badge>}
                      {c.recoveredOrder && <span className="font-mono text-[12px] text-[#1F4D3A]">{c.recoveredOrder}{c.byReminder ? ' · after reminder' : ''}</span>}
                    </div>
                    <p className="mt-1.5 font-semibold text-[#10231A]"><bdi>{c.name || 'No name yet'}</bdi></p>
                    <p className="text-[13px] text-[#566A5D] break-all">{[c.email, c.phone].filter(Boolean).join(' · ')}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xl font-semibold tabular-nums text-[#10231A]">{money(c.value)}</p>
                    <p className="text-[11.5px] text-[#8e9a90]">{ago(c.updatedAt)}</p>
                  </div>
                </header>
                <p className="mt-2 text-[12.5px] text-[#455a4d]"><bdi>{c.items.map(i => `${i.quantity}× ${i.title}`).join(', ')}</bdi></p>
                {c.reminderSentAt && <p className="mt-1 text-[12px] text-[#6b4fa3]">Reminder e-mail sent {ago(c.reminderSentAt)}</p>}
                {!closed && (
                  <footer className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#F1ECE0] pt-3">
                    {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className={cn(btn.ghost, 'py-1.5')}><MessageCircle className="h-4 w-4 text-[#1F8F5A]" />WhatsApp</a>}
                    {c.phone && <a href={`tel:${c.phone}`} className={cn(btn.ghost, 'py-1.5')}><Phone className="h-4 w-4" />Call</a>}
                    {c.email && !c.reminderSentAt && (
                      <button disabled={busy === c.id} onClick={() => act(c.id, 'remind')} className={cn(btn.ghost, 'py-1.5')}>
                        {busy === c.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}Send reminder now
                      </button>
                    )}
                    {c.state === 'handled'
                      ? <button disabled={busy === c.id} onClick={() => act(c.id, 'reopen')} className="ml-auto inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[12px] text-[#8e9a90] hover:bg-[#F4F0E6]"><Undo2 className="h-3.5 w-3.5" />Reopen</button>
                      : <button disabled={busy === c.id} onClick={() => act(c.id, 'handled')} className="ml-auto inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[12px] text-[#566A5D] hover:bg-[#F4F0E6]"><Check className="h-3.5 w-3.5" />Mark as handled</button>}
                  </footer>
                )}
              </article>
            )
          })}
        </div>
      )}
    </Page>
  )
}
