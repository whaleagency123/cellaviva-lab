'use client'
import { useState, useEffect } from 'react'
import { Card } from '@/components/admin/ui'
import { PushNotifications } from '@/components/admin/PushNotifications'
import { Bell, Package, ShoppingCart, AlertTriangle, Users, X, CheckCheck } from 'lucide-react'

type NotifType = 'order' | 'stock' | 'customer' | 'payment' | 'system'

interface Notification {
  id: string
  type: NotifType
  title: string
  body: string
  time: string
  read: boolean
}

const READ_KEY = 'cv-admin-notifs-read'
const HIDDEN_KEY = 'cv-admin-notifs-hidden'

function loadSet(key: string) {
  try { return new Set<string>(JSON.parse(localStorage.getItem(key) ?? '[]')) } catch { return new Set<string>() }
}
function saveSet(key: string, set: Set<string>) {
  try { localStorage.setItem(key, JSON.stringify([...set].slice(-500))) } catch { /* storage full or blocked */ }
}

function timeAgo(iso: string) {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000))
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins} min ago`
  const hrs = Math.round(mins / 60)
  if (hrs < 24) return `${hrs} hr ago`
  const days = Math.round(hrs / 24)
  return `${days} day${days === 1 ? '' : 's'} ago`
}

interface AdminOrder { id: string; shortId: string; customer: string; date: string; total: number; status: string; payment: string }
interface StatsResponse {
  lowStock: { name: string; stock: number }[]
  activity: { at: string; type: string; text: string }[]
}

/** Build the feed from real orders, stock levels, messages and reviews. */
async function loadNotifications(): Promise<(Omit<Notification, 'read' | 'time'> & { at: string })[]> {
  const [ordersRes, statsRes] = await Promise.all([
    fetch('/api/admin/orders', { cache: 'no-store' }),
    fetch('/api/admin/stats?range=90d', { cache: 'no-store' }),
  ])
  const orders: AdminOrder[] = ordersRes.ok ? await ordersRes.json() : []
  const stats: StatsResponse | null = statsRes.ok ? await statsRes.json() : null
  const now = new Date().toISOString()
  return [
    ...orders.slice(0, 50).map(o => ({
      id: `order-${o.id}`,
      type: 'order' as NotifType,
      title: `New Order #${o.shortId}`,
      body: `${o.customer} placed an order for $${o.total.toFixed(2)} · ${o.status.toLowerCase()} · payment ${o.payment.toLowerCase()}.`,
      at: o.date,
    })),
    ...(stats?.lowStock ?? []).map(p => ({
      id: `stock-${p.name}-${p.stock}`,
      type: 'stock' as NotifType,
      title: `Low Stock: ${p.name}`,
      body: `Only ${p.stock} units left. Update the stock in Products after restocking.`,
      at: now,
    })),
    ...(stats?.activity ?? []).filter(a => a.type === 'customer' || a.type === 'payment').map(a => ({
      id: `${a.type}-${a.at}`,
      type: (a.type === 'customer' ? 'customer' : 'payment') as NotifType,
      title: a.type === 'customer' ? 'New Contact Message' : 'New Review',
      body: a.text,
      at: a.at,
    })),
  ].sort((x, y) => y.at.localeCompare(x.at))
}

const TYPE_ICON: Record<NotifType, typeof Bell> = {
  order:    ShoppingCart,
  stock:    AlertTriangle,
  customer: Users,
  payment:  CheckCheck,
  system:   Bell,
}

const TYPE_COLOR: Record<NotifType, string> = {
  order:    '#60a5fa',
  stock:    '#f59e0b',
  customer: '#a78bfa',
  payment:  '#2E6B4F',
  system:   '#94a3b8',
}

const CARD = 'bg-[#13161f] border border-white/5 rounded-2xl'

export default function NotificationsPage() {
  const [notifs, setNotifs] = useState<Notification[]>([])
  const [filter, setFilter] = useState<'all' | 'unread'>('all')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadNotifications()
      .then(list => {
        const read = loadSet(READ_KEY)
        const hidden = loadSet(HIDDEN_KEY)
        setNotifs(list.filter(n => !hidden.has(n.id)).map(n => ({ ...n, time: timeAgo(n.at), read: read.has(n.id) })))
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const unreadCount = notifs.filter(n => !n.read).length

  function markAllRead() {
    const read = loadSet(READ_KEY); notifs.forEach(n => read.add(n.id)); saveSet(READ_KEY, read)
    setNotifs(prev => prev.map(n => ({ ...n, read: true })))
  }

  function dismiss(id: string) {
    const hidden = loadSet(HIDDEN_KEY); hidden.add(id); saveSet(HIDDEN_KEY, hidden)
    setNotifs(prev => prev.filter(n => n.id !== id))
  }

  function markRead(id: string) {
    const read = loadSet(READ_KEY); read.add(id); saveSet(READ_KEY, read)
    setNotifs(prev => prev.map(n => n.id === id ? { ...n, read: true } : n))
  }

  const visible = filter === 'unread' ? notifs.filter(n => !n.read) : notifs

  return (
    <div className="mx-auto max-w-[1200px] p-4 sm:p-6 lg:p-8 space-y-5 min-h-screen">

      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2.5">
            <Bell className="w-6 h-6 text-[#4ade80]" /> Notifications
            {unreadCount > 0 && (
              <span className="bg-[#4ade80] text-[#0b0d13] text-xs font-black px-2 py-0.5 rounded-full">{unreadCount}</span>
            )}
          </h1>
          <p className="text-white/40 text-sm mt-0.5">Store alerts, order events, and system updates.</p>
        </div>
        {unreadCount > 0 && (
          <button onClick={markAllRead}
            className="flex items-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 text-white/60 font-semibold px-4 py-2.5 rounded-xl text-sm transition-colors">
            <CheckCheck className="w-4 h-4" /> Mark all as read
          </button>
        )}
      </div>

      <Card title="Phone notifications">
        <PushNotifications />
      </Card>

      {/* Filter tabs */}
      <div className="flex bg-white/5 rounded-xl p-1 gap-0.5 w-fit">
        {[
          { key: 'all',    label: 'All',    count: notifs.length },
          { key: 'unread', label: 'Unread', count: unreadCount },
        ].map(t => (
          <button key={t.key} onClick={() => setFilter(t.key as 'all' | 'unread')}
            className={`px-4 py-1.5 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 ${filter === t.key ? 'bg-white/10 text-white' : 'text-white/35 hover:text-white/60'}`}>
            {t.label}
            {t.count > 0 && <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${filter === t.key ? 'bg-white/15' : 'bg-white/5'}`}>{t.count}</span>}
          </button>
        ))}
      </div>

      {/* Notification list */}
      <div className={`${CARD} divide-y divide-white/5 overflow-hidden`}>
        {visible.length === 0 && (
          <div className="py-16 text-center text-white/30 text-sm">
            <Bell className="w-10 h-10 mx-auto mb-3 text-white/10" />
            {loading ? 'Loading…' : 'No notifications yet. New orders, low stock, messages and reviews will show up here.'}
          </div>
        )}
        {visible.map(n => {
          const Icon = TYPE_ICON[n.type]
          const color = TYPE_COLOR[n.type]
          return (
            <div key={n.id}
              onClick={() => markRead(n.id)}
              className={`flex items-start gap-4 px-5 py-4 cursor-pointer transition-colors ${n.read ? 'hover:bg-white/2' : 'bg-white/4 hover:bg-white/6'}`}>
              <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5" style={{ background: `${color}18` }}>
                <Icon className="w-4 h-4" style={{ color }} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className={`text-sm font-semibold ${n.read ? 'text-white/60' : 'text-white'}`}>{n.title}</p>
                  {!n.read && <span className="w-2 h-2 rounded-full bg-[#4ade80] flex-shrink-0" />}
                </div>
                <p className="text-xs text-white/35 mt-0.5 leading-relaxed">{n.body}</p>
                <p className="text-[10px] text-white/20 mt-1">{n.time}</p>
              </div>
              <button onClick={e => { e.stopPropagation(); dismiss(n.id) }}
                className="text-white/15 hover:text-white/50 transition-colors p-1 rounded-lg hover:bg-white/5 flex-shrink-0">
                <X className="w-4 h-4" />
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
