'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import {
  TrendingUp, TrendingDown, ShoppingCart,
  ArrowUpRight, AlertTriangle, Activity, Eye, RefreshCw,
  DollarSign, Bell, Settings, Download,
  Landmark, Pencil, Save, X, Check, Copy, Package,
  CheckCircle2, Wallet,
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import { EmojiIcon } from '@/components/ui/EmojiIcon'
import TodayStrip from './TodayStrip'

const DashboardCharts = dynamic(() => import('./DashboardCharts'), {
  ssr: false,
  loading: () => (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <div className="lg:col-span-2 bg-[#13161f] border border-white/5 rounded-2xl p-6 h-[280px] animate-pulse" />
      <div className="bg-[#13161f] border border-white/5 rounded-2xl p-6 h-[280px] animate-pulse" />
    </div>
  ),
})

const RANGES = ['Today', '7 days', '30 days', '90 days'] as const
type Range = typeof RANGES[number]
const RANGE_PARAM: Record<Range, string> = { 'Today': 'today', '7 days': '7d', '30 days': '30d', '90 days': '90d' }

type OrderStatus = 'PENDING' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED'
interface Stats {
  revenue: number
  orders: number
  aov: number
  revChange: number
  ordChange: number
  openOrders: number
  awaitingPayment: number
  awaitingAmount: number
  customers: number
  chart: { label: string; revenue: number; orders: number; prev: number }[]
  topProducts: { name: string; units: number; revenue: number; pct: number }[]
  recentOrders: { id: string; customer: string; date: string; status: OrderStatus; total: number }[]
  lowStock: { name: string; stock: number; threshold: number; reason?: string | null }[]
  activity: { at: string; type: 'order' | 'payment' | 'ship' | 'customer' | 'alert'; text: string }[]
}
const TOP_COLORS = ['#1F4D3A', '#C5A46D', '#98CBB0', '#566A5D']
const money = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`

function timeAgo(iso: string) {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000))
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins} min ago`
  const hrs = Math.round(mins / 60)
  if (hrs < 24) return `${hrs} hr ago`
  const days = Math.round(hrs / 24)
  return `${days} day${days === 1 ? '' : 's'} ago`
}

const STATUS_STYLE: Record<string, string> = {
  PENDING:    'bg-white/8 text-white/50',
  PROCESSING: 'bg-blue-500/15 text-blue-400',
  SHIPPED:    'bg-amber-500/15 text-amber-400',
  DELIVERED:  'bg-emerald-500/15 text-emerald-400',
  CANCELLED:  'bg-red-500/15 text-red-400',
}
const ACTIVITY_ICON: Record<string, string> = {
  order: '🛒', payment: '💳', ship: '📦', customer: '👤', alert: '⚠️',
}
const CARD = 'bg-[#13161f] border border-white/5 rounded-2xl'

interface BankAccount {
  payoutAccountHolder: string
  payoutBankName:      string
  payoutIBAN:          string
  payoutBIC:           string
  payoutAccountNumber: string
}
const BANK_DEFAULTS: BankAccount = {
  payoutAccountHolder: '', payoutBankName: '',
  payoutIBAN: '', payoutBIC: '', payoutAccountNumber: '',
}
function maskIBAN(iban: string) {
  if (!iban || iban.length < 8) return iban
  return iban.slice(0, 4) + ' •••• •••• ' + iban.slice(-4)
}

export default function AdminDashboard() {
  const router = useRouter()
  const [range, setRange] = useState<Range>('7 days')
  const [showNotifications, setShowNotifications] = useState(false)

  // ── Real stats from DB ─────────────────────────────────────────────────────
  const [stats, setStats] = useState<Stats | null>(null)
  const [statsError, setStatsError] = useState(false)

  useEffect(() => {
    let alive = true
    fetch(`/api/admin/stats?range=${RANGE_PARAM[range]}`, { cache: 'no-store' })
      .then(r => r.ok ? r.json() : Promise.reject())
      .then((d: Stats) => { if (alive) { setStats(d); setStatsError(false) } })
      .catch(() => { if (alive) setStatsError(true) })
    return () => { alive = false }
  }, [range])

  const [bank,        setBank]        = useState<BankAccount>({ ...BANK_DEFAULTS })
  const [bankEdit,    setBankEdit]    = useState<BankAccount>({ ...BANK_DEFAULTS })
  const [bankMode,    setBankMode]    = useState<'view' | 'edit'>('view')
  const [bankSaving,  setBankSaving]  = useState(false)
  const [bankSaved,   setBankSaved]   = useState(false)
  const [bankLoading, setBankLoading] = useState(true)
  const [copied,      setCopied]      = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/admin/payments').then(r => r.json())
      .then((d: Record<string, string>) => {
        const loaded: BankAccount = {
          payoutAccountHolder: d.payoutAccountHolder ?? '',
          payoutBankName:      d.payoutBankName      ?? '',
          payoutIBAN:          d.payoutIBAN          ?? '',
          payoutBIC:           d.payoutBIC           ?? '',
          payoutAccountNumber: d.payoutAccountNumber ?? '',
        }
        setBank(loaded); setBankEdit(loaded)
      }).catch(() => {}).finally(() => setBankLoading(false))
  }, [])

  async function saveBank() {
    setBankSaving(true)
    try {
      await fetch('/api/admin/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bankEdit),
      })
      setBank({ ...bankEdit }); setBankMode('view')
      setBankSaved(true); setTimeout(() => setBankSaved(false), 2500)
    } finally { setBankSaving(false) }
  }

  function copyToClipboard(val: string, key: string) {
    navigator.clipboard.writeText(val).then(() => {
      setCopied(key); setTimeout(() => setCopied(null), 1500)
    })
  }

  function exportDashboard() {
    const data = stats?.recentOrders ?? []
    const rows = [
      ['Order ID', 'Customer', 'Date', 'Status', 'Total'],
      ...data.map(o => [o.id, o.customer, o.date, o.status, `$${o.total}`])
    ]
    const csv = rows.map(r => r.map(v => `"${v}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a'); a.href = url
    a.download = `dashboard-${range.replace(' ','-')}-${new Date().toISOString().slice(0,10)}.csv`
    a.click(); URL.revokeObjectURL(url)
  }

  const hasBank = bank.payoutIBAN || bank.payoutAccountNumber

  const recentOrdersData = (stats?.recentOrders ?? []).map(o => ({ ...o, key: o.id, id: o.id.slice(0, 8).toUpperCase() }))
  const lowStockData = stats?.lowStock ?? []
  const topProducts = stats?.topProducts ?? []
  const activity = stats?.activity ?? []
  const loading = !stats && !statsError
  const show = (v: string) => (loading ? '…' : statsError ? '—' : v)

  const kpis = [
    { label: 'Revenue',     value: show(money(stats?.revenue ?? 0)),      change: stats?.revChange ?? 0, icon: DollarSign,   accent: '#2E6B4F' },
    { label: 'Orders',      value: show(String(stats?.orders ?? 0)),      change: stats?.ordChange ?? 0, icon: ShoppingCart, accent: '#60a5fa' },
    { label: 'Open Orders', value: show(String(stats?.openOrders ?? 0)),  change: 0,                     icon: Package,      accent: '#a78bfa' },
    { label: 'Customers',   value: show(String(stats?.customers ?? 0)),   change: 0,                     icon: Eye,          accent: '#f59e0b' },
    { label: 'Avg. Order',  value: show(money(stats?.aov ?? 0)),          change: 0,                     icon: TrendingUp,   accent: '#f87171' },
    {
      label: stats?.awaitingPayment ? `Awaiting Payment · ${stats.awaitingPayment} ${stats.awaitingPayment === 1 ? 'order' : 'orders'}` : 'Awaiting Payment',
      value: show(money(stats?.awaitingAmount ?? 0)), change: 0, icon: Wallet, accent: '#d4af37',
    },
  ]

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-7 min-h-screen bg-[#0f1117]">

      {/* Top bar */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#9A7A43] mb-1">Overview</p>
          <h1 className="text-[34px] leading-tight text-white">Dashboard</h1>
          <p className="text-white/40 text-sm mt-0.5">Your shop at a glance: visitors, orders, deliveries and money.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex bg-white/5 rounded-xl p-1 gap-0.5">
            {RANGES.map(r => (
              <button key={r} onClick={() => setRange(r)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${range === r ? 'bg-white/10 text-white shadow-sm' : 'text-white/35 hover:text-white/60'}`}>
                {r}
              </button>
            ))}
          </div>
          <button onClick={exportDashboard} className="flex items-center gap-1.5 bg-white/5 hover:bg-white/10 border border-white/8 rounded-xl px-3.5 py-2 text-xs text-white/60 hover:text-white transition-all">
            <Download className="w-3.5 h-3.5" /> Export
          </button>
          {/* Notifications */}
          <div className="relative">
            <button
              onClick={() => setShowNotifications(v => !v)}
              className="w-9 h-9 bg-white/5 hover:bg-white/10 border border-white/8 rounded-xl flex items-center justify-center text-white/50 hover:text-white transition-all relative"
            >
              <Bell className="w-4 h-4" />
              {/* Badge */}
              {lowStockData.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full text-[9px] font-bold text-white flex items-center justify-center">
                  {lowStockData.length}
                </span>
              )}
            </button>

            {/* Notifications dropdown */}
            {showNotifications && (
              <>
                <div data-backdrop className="fixed inset-0 z-40" onClick={() => setShowNotifications(false)} />
                <div className="absolute right-0 top-11 w-80 bg-[#13161f] border border-white/10 rounded-2xl shadow-2xl z-50 overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-white/8">
                    <p className="text-sm font-bold text-white">Notifications</p>
                    <button onClick={() => setShowNotifications(false)} className="text-white/30 hover:text-white">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto">
                    {/* Low stock alerts */}
                    {lowStockData.map(item => (
                      <div key={item.name} className="flex items-start gap-3 px-4 py-3 hover:bg-white/4 transition-colors border-b border-white/4">
                        <div className="w-8 h-8 bg-amber-500/15 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5">
                          <AlertTriangle className="w-4 h-4 text-amber-400" />
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-white/80">{item.name}</p>
                          <p className="text-xs text-amber-400 mt-0.5">{item.stock <= 0 ? 'Sold out' : `Only ${item.stock} left${item.reason?.startsWith('Runs out') ? ` · ${item.reason.toLowerCase()}` : ''}`}</p>
                        </div>
                      </div>
                    ))}
                    {/* Recent orders */}
                    {recentOrdersData.slice(0, 3).map(o => (
                      <div key={o.key} className="flex items-start gap-3 px-4 py-3 hover:bg-white/4 transition-colors border-b border-white/4">
                        <div className="w-8 h-8 bg-[#4ade80]/15 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5">
                          <Package className="w-4 h-4 text-[#4ade80]" />
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-white/80">New order {o.id}</p>
                          <p className="text-xs text-white/40 mt-0.5">{o.customer} — {money(o.total)}</p>
                        </div>
                      </div>
                    ))}
                    {lowStockData.length === 0 && recentOrdersData.length === 0 && (
                      <div className="flex flex-col items-center justify-center py-8 text-white/25">
                        <CheckCircle2 className="w-8 h-8 mb-2" />
                        <p className="text-xs">All clear — no alerts</p>
                      </div>
                    )}
                  </div>
                  <div className="px-4 py-3 border-t border-white/8">
                    <Link href="/admin/orders" onClick={() => setShowNotifications(false)}
                      className="text-xs text-[#4ade80] hover:underline">
                      View all orders →
                    </Link>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Settings — navigate to settings page */}
          <button
            onClick={() => router.push('/admin/settings')}
            className="w-9 h-9 bg-white/5 hover:bg-white/10 border border-white/8 rounded-xl flex items-center justify-center text-white/50 hover:text-white transition-all"
            title="Store Settings"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>

      <TodayStrip />

      {/* KPI cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 2xl:grid-cols-6 gap-4">
        {kpis.map(k => (
          <div key={k.label} className={`${CARD} p-5`}>
            <div className="flex items-start justify-between mb-4">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: `${k.accent}18` }}>
                <k.icon className="w-4 h-4" style={{ color: k.accent }} />
              </div>
              {k.change !== 0 && (
                <span className={`flex items-center gap-0.5 text-xs font-semibold ${k.change > 0 ? 'text-[#4ade80]' : 'text-[#f87171]'}`}>
                  {k.change > 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                  {Math.abs(k.change)}%
                </span>
              )}
            </div>
            <p className="text-2xl font-black text-white">{k.value}</p>
            <p className="text-xs text-white/35 mt-0.5">{k.label}</p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <DashboardCharts chartData={stats?.chart ?? []} />

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className={`${CARD} p-6`}>
          <h2 className="text-sm font-bold text-white mb-5">Top Products</h2>
          <div className="space-y-5 mb-6">
            {topProducts.length === 0 && (
              <p className="text-xs text-white/30">No sales in this period yet.</p>
            )}
            {topProducts.map((p, i) => (
              <div key={p.name}>
                <div className="flex justify-between text-sm mb-2">
                  <span className="font-medium text-white/70 truncate pr-2 text-xs">{p.name}</span>
                  <span className="font-bold text-white flex-shrink-0 text-xs">{money(p.revenue)}</span>
                </div>
                <div className="h-1.5 bg-white/8 rounded-full overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-700" style={{ width: `${p.pct}%`, background: TOP_COLORS[i % TOP_COLORS.length] }} />
                </div>
                <p className="text-[10px] text-white/30 mt-1">{p.units} {p.units === 1 ? 'unit' : 'units'} sold · {p.pct}%</p>
              </div>
            ))}
          </div>
          <div className="border-t border-white/5 pt-5">
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle className="w-3.5 h-3.5 text-[#f59e0b]" />
              <h3 className="text-xs font-bold text-white/60 uppercase tracking-wider">Low Stock Alert</h3>
              <Link href="/admin/stock" className="ml-auto text-xs font-semibold text-[#2E6B4F] hover:underline">Manage stock</Link>
            </div>
            {lowStockData.length === 0 && (
              <p className="text-xs text-white/30">All products are well stocked.</p>
            )}
            {lowStockData.map(item => (
              <div key={item.name} className="flex justify-between items-center text-xs py-2 border-b border-white/5 last:border-0">
                <span className="text-white/50 truncate pr-2">{item.name}</span>
                <span className={`font-bold flex-shrink-0 ${item.stock < item.threshold ? 'text-[#f87171]' : 'text-[#f59e0b]'}`} title={item.reason ?? undefined}>{item.stock <= 0 ? 'Sold out' : `${item.stock} left`}</span>
              </div>
            ))}
          </div>
        </div>

        <div className={`${CARD} lg:col-span-2 overflow-hidden`}>
          <div className="px-6 py-5 border-b border-white/5 flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">Recent Orders</h2>
            <Link href="/admin/orders" className="flex items-center gap-1 text-xs text-[#4ade80] hover:text-[#86efac] transition-colors font-semibold">
              View all <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/5">
                  {['Order', 'Customer', 'Date', 'Status', 'Total'].map(h => (
                    <th key={h} className="px-5 py-3 text-left text-[10px] font-semibold text-white/25 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/4">
                {recentOrdersData.length === 0 && (
                  <tr><td colSpan={5} className="px-5 py-10 text-center text-xs text-white/30">No orders yet. New orders will appear here.</td></tr>
                )}
                {recentOrdersData.map(o => (
                  <tr key={o.key} className="hover:bg-white/3 transition-colors">
                    <td className="px-5 py-3.5">
                      <Link href="/admin/orders" className="font-mono text-xs text-[#4ade80] hover:text-[#86efac] font-semibold transition-colors">{o.id}</Link>
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-white/80 text-xs">{o.customer}</td>
                    <td className="px-5 py-3.5 text-white/30 text-xs">
                      {new Date(o.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${STATUS_STYLE[o.status]}`}>{o.status}</span>
                    </td>
                    <td className="px-5 py-3.5 font-bold text-white text-xs">${o.total.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-white/5 px-6 py-4">
            <div className="flex items-center gap-2 mb-3">
              <Activity className="w-3.5 h-3.5 text-white/25" />
              <h3 className="text-[10px] font-bold text-white/25 uppercase tracking-wider">Live Activity</h3>
            </div>
            <div className="space-y-2.5">
              {activity.length === 0 && (
                <p className="text-xs text-white/30">Nothing yet. Orders, messages and reviews will show up here.</p>
              )}
              {activity.map((a, i) => (
                <div key={i} className="flex items-start gap-2.5 text-xs">
                  <span className="flex-shrink-0 mt-0.5 text-sm"><EmojiIcon emoji={ACTIVITY_ICON[a.type]} /></span>
                  <span className="text-white/50 flex-1">{a.text}</span>
                  <span className="text-white/20 flex-shrink-0 text-[10px]">{timeAgo(a.at)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Payout Bank Account */}
      <div className={`${CARD} p-6`}>
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#4ade80]/10 flex items-center justify-center">
              <Landmark className="w-4 h-4 text-[#4ade80]" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">Payout Bank Account</h2>
              <p className="text-xs text-white/30 mt-0.5">Account where Stripe sends your payments</p>
            </div>
          </div>
          {bankMode === 'view' ? (
            <button onClick={() => { setBankEdit({ ...bank }); setBankMode('edit') }}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold text-white/50 hover:text-white border border-white/10 hover:border-white/20 transition-all">
              <Pencil className="w-3.5 h-3.5" />{hasBank ? 'Edit' : 'Add Account'}
            </button>
          ) : (
            <div className="flex gap-2">
              <button onClick={() => { setBankEdit({ ...bank }); setBankMode('view') }}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white/40 hover:text-white border border-white/8 transition-all">
                <X className="w-3.5 h-3.5" /> Cancel
              </button>
              <button onClick={saveBank} disabled={bankSaving}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#4ade80] text-[#0b0d13] hover:bg-[#22c55e] transition-colors disabled:opacity-50">
                {bankSaving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                {bankSaved ? 'Saved!' : bankSaving ? 'Saving…' : 'Save'}
              </button>
            </div>
          )}
        </div>

        {bankLoading ? (
          <p className="text-xs text-white/25 py-4">Loading…</p>
        ) : bankMode === 'view' ? (
          !hasBank ? (
            <div className="flex items-center gap-4 py-4 border border-dashed border-white/10 rounded-2xl px-5">
              <Landmark className="w-8 h-8 text-white/10 flex-shrink-0" />
              <div>
                <p className="text-sm font-semibold text-white/30">No bank account configured</p>
                <p className="text-xs text-white/20 mt-0.5">Click "Add Account" to configure your payout destination.</p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {[
                { label: 'Account Holder', value: bank.payoutAccountHolder, key: 'holder' },
                { label: 'Bank Name',      value: bank.payoutBankName,      key: 'bank' },
                { label: 'IBAN',           value: bank.payoutIBAN,          key: 'iban', masked: true },
                { label: 'BIC / SWIFT',    value: bank.payoutBIC,           key: 'bic' },
                { label: 'Account Number', value: bank.payoutAccountNumber, key: 'accnum' },
              ].filter(f => f.value).map(field => (
                <div key={field.key} className="bg-white/3 border border-white/6 rounded-xl px-4 py-3">
                  <p className="text-[10px] font-semibold text-white/25 uppercase tracking-wider mb-1">{field.label}</p>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-mono font-semibold text-white truncate">
                      {field.masked ? maskIBAN(field.value) : field.value}
                    </p>
                    <button onClick={() => copyToClipboard(field.value, field.key)}
                      className="shrink-0 p-1 rounded-lg text-white/20 hover:text-white/60 hover:bg-white/8 transition-all">
                      {copied === field.key ? <Check className="w-3.5 h-3.5 text-[#4ade80]" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { label: 'Account Holder Name',       key: 'payoutAccountHolder' as keyof BankAccount, placeholder: 'e.g. CELLAVIVA Ltd.' },
              { label: 'Bank Name',                 key: 'payoutBankName'      as keyof BankAccount, placeholder: 'e.g. Bank of Ireland' },
              { label: 'IBAN',                      key: 'payoutIBAN'          as keyof BankAccount, placeholder: 'e.g. IE29 AIBK 9311 5212 3456 78' },
              { label: 'BIC / SWIFT Code',          key: 'payoutBIC'           as keyof BankAccount, placeholder: 'e.g. AIBKIE2D' },
              { label: 'Account Number (optional)', key: 'payoutAccountNumber' as keyof BankAccount, placeholder: 'For non-IBAN countries' },
            ].map(field => (
              <div key={field.key} className={field.key === 'payoutIBAN' ? 'sm:col-span-2' : ''}>
                <label className="block text-xs font-semibold text-white/40 uppercase tracking-wider mb-1.5">{field.label}</label>
                <input type="text" value={bankEdit[field.key]}
                  onChange={e => setBankEdit(prev => ({ ...prev, [field.key]: e.target.value }))}
                  placeholder={field.placeholder}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white font-mono placeholder-white/20 focus:outline-none focus:border-[#4ade80]/50 transition-colors"
                />
              </div>
            ))}
            <div className="sm:col-span-2 flex items-start gap-2 px-4 py-3 bg-amber-500/5 border border-amber-500/10 rounded-xl">
              <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-white/40 leading-relaxed">
                Stored securely in your database, visible to admin users only. Used as a reference for Stripe payouts.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
