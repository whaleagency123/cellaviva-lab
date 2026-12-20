'use client'
import { useCallback, useEffect, useState } from 'react'
import { Radio, Eye, ShoppingBag, MousePointerClick, DollarSign, Smartphone, Monitor, Tablet, ShieldCheck, RefreshCw } from 'lucide-react'
import { Page, PageHeader, Card, Stat, Segmented, BarList, Badge, btn } from '@/components/admin/ui'

type Range = 'today' | '7d' | '30d'
type Row = { name: string; visitors: number }
interface Live {
  now: { visitors: number; inCheckout: number; pages: Row[]; sessions: { path: string; device: string | null; source: string | null; country: string | null; at: string }[] }
  visitors: number
  pageviews: number
  pagesPerVisit: number
  orders: number
  revenue: number
  conversion: number
  funnel: { step: string; visitors: number }[]
  timeline: { label: string; views: number; visitors: number }[]
  sources: Row[]
  devices: Row[]
  countries: Row[]
  languages: Row[]
  topPages: Row[]
}

const money = (n: number) => `$${n.toLocaleString('en-US', { maximumFractionDigits: 2 })}`
const ago = (iso: string) => {
  const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000))
  return s < 60 ? `${s}s ago` : `${Math.round(s / 60)} min ago`
}
const DeviceIcon = ({ d }: { d: string | null }) => (d === 'mobile' ? <Smartphone className="w-3.5 h-3.5" /> : d === 'tablet' ? <Tablet className="w-3.5 h-3.5" /> : <Monitor className="w-3.5 h-3.5" />)
const pageName = (p: string) => (p === '/' ? 'Home' : p.replace(/^\/products\//, 'Product: ').replace(/^\//, ''))

export default function LivePage() {
  const [range, setRange] = useState<Range>('today')
  const [data, setData] = useState<Live | null>(null)
  const [error, setError] = useState('')
  const [updated, setUpdated] = useState<Date | null>(null)

  const load = useCallback(() => {
    fetch(`/api/admin/live?range=${range}`, { cache: 'no-store' })
      .then(async r => {
        const d = await r.json()
        if (!r.ok) throw new Error(d.error ?? 'Could not load')
        setData(d); setError(''); setUpdated(new Date())
      })
      .catch(e => setError(e.message))
  }, [range])

  useEffect(() => {
    load()
    const t = setInterval(load, 15_000)
    return () => clearInterval(t)
  }, [load])

  const maxViews = Math.max(1, ...(data?.timeline.map(t => t.views) ?? [1]))
  const first = data?.funnel[0]?.visitors || 0

  return (
    <Page>
      <PageHeader
        eyebrow="Overview"
        title="Live visitors"
        subtitle={<>Who is in the shop right now, where they come from and how far they get. {updated && <span className="text-[#8e9a90]">Updated {updated.toLocaleTimeString('en-GB')}, refreshes every 15 s.</span>}</>}
        actions={<>
          <Segmented value={range} onChange={setRange} options={[{ value: 'today', label: 'Today' }, { value: '7d', label: '7 days' }, { value: '30d', label: '30 days' }]} />
          <button onClick={load} className={btn.ghost} aria-label="Refresh"><RefreshCw className="w-4 h-4" /></button>
        </>}
      />

      {error && <p className="rounded-xl border border-[#F3C9C4] bg-[#FBE9E7] px-4 py-3 text-sm text-[#B3261E]">{error}</p>}

      {/* Right now */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-2xl bg-[#0F2E22] p-6 text-[#F1ECDF] shadow-[0_18px_40px_-24px_rgba(8,23,17,.8)]">
          <div className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.2em] text-[#98CBB0]">
            <span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#4fbf8b] opacity-70" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#4fbf8b]" /></span>
            On the site now
          </div>
          <p className="mt-3 font-[family-name:var(--font-display)] text-[64px] leading-none">{data?.now.visitors ?? '–'}</p>
          <p className="mt-2 text-sm text-[#AFC0B1]">visitors in the last 5 minutes</p>
          <div className="mt-5 flex items-center gap-2 rounded-xl bg-[#173A2C] px-3 py-2 text-sm">
            <ShoppingBag className="w-4 h-4 text-[#C5A46D]" />
            <span><b className="tabular-nums">{data?.now.inCheckout ?? 0}</b> in cart or checkout</span>
          </div>
        </div>
        <Card title="Pages being viewed" className="lg:col-span-1">
          <BarList rows={(data?.now.pages ?? []).map(r => ({ ...r, name: pageName(r.name) }))} empty="Nobody on the site right now" />
        </Card>
        <Card title="Latest activity">
          {data?.now.sessions.length ? (
            <ul className="divide-y divide-[#F1ECE0]">
              {data.now.sessions.map((s, i) => (
                <li key={i} className="flex items-center gap-3 py-2 text-sm">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F4F0E6] text-[#1F4D3A]"><DeviceIcon d={s.device} /></span>
                  <span className="min-w-0 flex-1 truncate text-[#10231A]" dir="auto">{pageName(s.path)}</span>
                  {s.source && s.source !== 'direct' && <Badge tone="gold">{s.source}</Badge>}
                  <span className="text-[11.5px] text-[#8e9a90] tabular-nums">{ago(s.at)}</span>
                </li>
              ))}
            </ul>
          ) : <p className="py-6 text-center text-sm text-[#8e9a90]">No activity in the last 5 minutes</p>}
        </Card>
      </div>

      {/* Period KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat label="Visitors" value={data?.visitors ?? '–'} icon={Eye} hint="with consent" />
        <Stat label="Page views" value={data?.pageviews ?? '–'} icon={MousePointerClick} hint={`${data?.pagesPerVisit ?? 0} per visit`} tone="blue" />
        <Stat label="Orders" value={data?.orders ?? '–'} icon={ShoppingBag} tone="gold" hint="all orders, not cancelled" />
        <Stat label="Revenue" value={data ? money(data.revenue) : '–'} icon={DollarSign} tone="ink" />
        <Stat label="Conversion" value={data ? `${data.conversion}%` : '–'} icon={Radio} hint="orders ÷ visitors" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        {/* Funnel */}
        <Card title="Path to purchase" className="lg:col-span-3">
          <div className="space-y-3">
            {(data?.funnel ?? []).map((f, i, all) => {
              const pct = first ? Math.round((f.visitors / first) * 100) : 0
              const prev = i > 0 ? all[i - 1].visitors : 0
              const step = i > 0 && prev ? Math.round((f.visitors / prev) * 100) : null
              return (
                <div key={f.step}>
                  <div className="mb-1 flex items-baseline justify-between text-sm">
                    <span className="font-medium text-[#10231A]">{i + 1}. {f.step}</span>
                    <span className="tabular-nums text-[#566A5D]"><b className="text-[#10231A]">{f.visitors}</b> · {pct}%{step !== null && <span className="ml-2 text-[11.5px] text-[#9A7A43]">{step}% of step before</span>}</span>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full bg-[#F1ECE0]">
                    <div className="h-full rounded-full bg-gradient-to-r from-[#1F4D3A] to-[#3E7A5E]" style={{ width: `${Math.max(pct, f.visitors ? 2 : 0)}%` }} />
                  </div>
                </div>
              )
            })}
          </div>
          <p className="mt-4 text-[12px] text-[#8e9a90]">Counted per visit. Visitors who declined analytics cookies are not tracked, so real numbers are higher.</p>
        </Card>

        {/* Timeline */}
        <Card title={range === 'today' ? 'Page views by hour' : 'Page views by day'} className="lg:col-span-2">
          <div className="flex h-44 items-end gap-[3px]">
            {(data?.timeline ?? []).map(t => (
              <div key={t.label} className="group relative flex-1">
                <div className="w-full rounded-t-md bg-[#98CBB0] group-hover:bg-[#1F4D3A] transition-colors" style={{ height: `${Math.max((t.views / maxViews) * 176, t.views ? 4 : 1)}px` }} />
                <div className="pointer-events-none absolute bottom-full left-1/2 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-[#0F2E22] px-2 py-1 text-[11px] text-[#F1ECDF] group-hover:block">
                  {t.label}: {t.views} views · {t.visitors} visitors
                </div>
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-between text-[10.5px] text-[#8e9a90]">
            <span>{data?.timeline[0]?.label}</span><span>{data?.timeline[data.timeline.length - 1]?.label}</span>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card title="Where they come from"><BarList rows={data?.sources ?? []} /></Card>
        <Card title="Top pages"><BarList rows={(data?.topPages ?? []).map(r => ({ ...r, name: pageName(r.name) }))} /></Card>
        <Card title="Devices"><BarList rows={data?.devices ?? []} /></Card>
        <Card title="Country & language">
          <BarList rows={data?.countries ?? []} />
          <div className="mt-3 flex flex-wrap gap-2">{(data?.languages ?? []).map(l => <Badge key={l.name} tone="green">{l.name === 'ar' ? 'العربية' : 'English'} · {l.visitors}</Badge>)}</div>
        </Card>
      </div>

      <div className="flex items-start gap-3 rounded-2xl border border-[#DDD5C2] bg-[#FBF9F3] p-4 text-[13px] text-[#53675a]">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#1F4D3A]" />
        <p>
          Privacy: counted only after a visitor accepts analytics cookies. No IP address and no cookie are stored — just a
          random per-tab id, hashed with a key that changes daily, plus page, source site, device type and country. Data is deleted after 90 days.
        </p>
      </div>
    </Page>
  )
}
