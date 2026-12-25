'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  LayoutDashboard, ShoppingCart, BarChart3, Settings, Package, ExternalLink, Users, Tag, Bell,
  LogOut, Shield, Languages, Palette, Repeat2, Star, RotateCcw, Megaphone, Type, CreditCard, Newspaper,
  Puzzle, Layers, BookOpen, ShieldCheck, Radio, Truck, ScrollText, Calculator, DatabaseBackup, MessageCircle, Boxes, ShoppingBasket, Crown, Menu, X, ShieldAlert,
  HandCoins, Mail,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { InstallApp } from './InstallApp'
import { PushNotifications } from './PushNotifications'
import type { Permission } from '@/lib/permissions-shared'

type Need = Permission | Permission[] | 'any' | 'super'

interface NavItem {
  href: string
  icon: React.ElementType
  label: string
  need: Need
}

const GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: 'Overview',
    items: [
      { href: '/admin',          icon: LayoutDashboard, label: 'Dashboard',     need: 'dashboard' },
      { href: '/admin/live',     icon: Radio,           label: 'Live visitors', need: ['analytics', 'dashboard'] },
      { href: '/admin/delivery', icon: Truck,           label: 'Delivery',      need: 'orders' },
      { href: '/admin/couriers', icon: HandCoins,       label: 'Courier settlement', need: 'orders' },
      { href: '/admin/whatsapp', icon: MessageCircle,   label: 'WhatsApp',      need: ['settings', 'orders'] },
    ],
  },
  {
    title: 'Sales',
    items: [
      { href: '/admin/orders',        icon: ShoppingCart, label: 'Orders',        need: 'orders' },
      { href: '/admin/carts',         icon: ShoppingBasket, label: 'Abandoned carts', need: ['orders', 'customers'] },
      { href: '/admin/payments',      icon: CreditCard,   label: 'Payments',      need: 'payments' },
      { href: '/admin/accounting',    icon: Calculator,   label: 'Accounting',    need: ['payments', 'analytics'] },
      { href: '/admin/customers',     icon: Users,        label: 'Customers',     need: 'customers' },
      { href: '/admin/loyalty',       icon: Crown,        label: 'Customer value', need: 'customers' },
      { href: '/admin/subscriptions', icon: Repeat2,      label: 'Subscriptions', need: 'subscriptions' },
      { href: '/admin/returns',       icon: RotateCcw,    label: 'Returns',       need: 'returns' },
      { href: '/admin/discounts',     icon: Tag,          label: 'Discounts',     need: 'discounts' },
    ],
  },
  {
    title: 'Catalog',
    items: [
      { href: '/admin/products', icon: Package, label: 'Products', need: 'products' },
      { href: '/admin/stock', icon: Boxes, label: 'Stock', need: ['products', 'dashboard'] },
      { href: '/admin/reviews',  icon: Star,    label: 'Reviews',  need: 'reviews' },
    ],
  },
  {
    title: 'Marketing',
    items: [
      { href: '/admin/analytics', icon: BarChart3, label: 'Sales analytics', need: 'analytics' },
      { href: '/admin/daily-report', icon: Mail, label: 'Daily report', need: 'analytics' },
      { href: '/admin/channels',  icon: Megaphone, label: 'Channels & Ads',  need: 'channels' },
      { href: '/admin/blog',      icon: Newspaper, label: 'Blog posts',      need: 'blog' },
    ],
  },
  {
    title: 'Storefront',
    items: [
      { href: '/admin/builder',    icon: Layers,   label: 'Page builder',    need: 'builder' },
      { href: '/admin/library',    icon: BookOpen, label: 'Section library', need: 'builder' },
      { href: '/admin/settings',   icon: Settings, label: 'Content & CMS',   need: 'settings' },
      { href: '/admin/texts',      icon: Languages, label: 'Texts EN / AR',  need: 'settings' },
      { href: '/admin/appearance', icon: Palette,  label: 'Appearance',      need: 'settings' },
      { href: '/admin/fonts',      icon: Type,     label: 'Typography',      need: 'settings' },
      { href: '/admin/plugins',    icon: Puzzle,   label: 'Plugins',         need: 'plugins' },
    ],
  },
  {
    title: 'Admin & security',
    items: [
      { href: '/admin/users',         icon: Shield,      label: 'Admin users',    need: 'users' },
      { href: '/admin/activity',      icon: ScrollText,  label: 'Activity log',   need: 'any' },
      { href: '/admin/backups',       icon: DatabaseBackup, label: 'Backups',     need: 'super' },
      { href: '/admin/security',      icon: ShieldCheck, label: 'Login security', need: 'any' },
      { href: '/admin/notifications', icon: Bell,        label: 'Notifications',  need: 'any' },
    ],
  },
]

interface Me {
  id: string
  username: string
  email: string
  role: string
  permissions: Permission[]
  mfaEnabled?: boolean
}

function allowed(me: Me | null, need: Need, fallback: boolean) {
  if (!me) return fallback
  if (me.role === 'super_admin' || need === 'any') return true
  if (need === 'super') return false
  return (Array.isArray(need) ? need : [need]).some(p => me.permissions.includes(p))
}

export function AdminSidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const [me, setMe] = useState<Me | null>(null)
  const [loadTimeout, setLoadTimeout] = useState(false)
  // The menu is open for the page it was opened on, so navigating closes it.
  const [openOn, setOpenOn] = useState<string | null>(null)
  const open = openOn === pathname
  const setOpen = (v: boolean) => setOpenOn(v ? pathname : null)

  useEffect(() => {
    const timer = setTimeout(() => setLoadTimeout(true), 4000)
    fetch('/api/admin/me', { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : null))
      .then(data => { clearTimeout(timer); setMe(data) })
      .catch(() => { clearTimeout(timer); setLoadTimeout(true) })
    return () => clearTimeout(timer)
  }, [])

  async function handleLogout() {
    await fetch('/api/admin/logout', { method: 'POST' })
    router.replace('/admin/login')
  }

  const groups = GROUPS
    .map(g => ({ ...g, items: g.items.filter(i => allowed(me, i.need, loadTimeout)) }))
    .filter(g => g.items.length > 0)
  const loading = !me && !loadTimeout
  const initials = me?.username?.slice(0, 2).toUpperCase() ?? 'A'
  const isSuperAdmin = me?.role === 'super_admin'

  const isActive = (href: string) => (href === '/admin' ? pathname === '/admin' : pathname.startsWith(href))

  return (
    <>
      {/* Mobile top bar */}
      <header className="md:hidden sticky top-0 z-40 flex items-center justify-between px-3 h-[calc(3.5rem+env(safe-area-inset-top))] pt-[env(safe-area-inset-top)] bg-[#1A1A1A] text-[#fff]">
        <button onClick={() => setOpen(true)} aria-label="Open menu" className="p-2 rounded-lg hover:bg-white/10">
          <Menu className="w-5 h-5" />
        </button>
        <Link href="/admin" className="text-[15px] font-semibold tracking-wide">CELLAVIVA</Link>
        <Link href="/admin/delivery" aria-label="Delivery" className="p-2 rounded-lg hover:bg-white/10">
          <Truck className="w-5 h-5" />
        </Link>
      </header>

      {open && <div className="md:hidden fixed inset-0 z-40 bg-black/40" onClick={() => setOpen(false)} />}

      <aside
        className={cn(
          'sb fixed md:sticky top-0 left-0 z-50 h-dvh pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] w-[240px] shrink-0 flex flex-col bg-[#EBEBEB] text-[#303030] border-r border-[#E3E3E3] transition-transform duration-200 md:translate-x-0',
          open ? 'translate-x-0 shadow-xl' : '-translate-x-full',
        )}
      >
        <div className="px-4 h-14 flex items-center justify-between">
          <Link href="/admin" className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#1A1A1A] text-[12px] font-bold text-[#fff]">C</span>
            <span className="text-[14px] font-semibold">CELLAVIVA</span>
          </Link>
          <button onClick={() => setOpen(false)} aria-label="Close menu" className="md:hidden p-1.5 rounded-lg text-[#616161] hover:bg-black/5">
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-2 pb-4 space-y-4 [scrollbar-width:thin]">
          {loading
            ? Array.from({ length: 9 }).map((_, i) => <div key={i} className="h-8 mx-1 rounded-lg bg-black/5 animate-pulse" />)
            : groups.length === 0
              ? <p className="px-3 py-4 text-xs text-[#616161] text-center">No permissions assigned.</p>
              : groups.map(group => (
                  <div key={group.title}>
                    <p className="px-3 mb-1 text-[12px] font-medium text-[#8A8A8A]">{group.title}</p>
                    <div className="space-y-px">
                      {group.items.map(item => {
                        const active = isActive(item.href)
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            className={cn(
                              'flex items-center gap-2.5 px-3 h-8 rounded-lg text-[13px] font-medium transition-colors',
                              active ? 'bg-white text-[#303030] shadow-[0_1px_0_rgba(0,0,0,.06)]' : 'text-[#303030] hover:bg-black/[.04]',
                            )}
                          >
                            <item.icon className={cn('w-4 h-4 shrink-0', active ? 'text-[#303030]' : 'text-[#4A4A4A]')} />
                            <span className="truncate">{item.label}</span>
                          </Link>
                        )
                      })}
                    </div>
                  </div>
                ))}
        </nav>

        {me && me.mfaEnabled === false && (
          <Link href="/admin/security" className="mx-2 mb-2 flex items-start gap-2 rounded-lg bg-[#FFF1E3] px-3 py-2 text-[12px] leading-snug text-[#5E4200] hover:bg-[#FFE4C6]">
            <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" />
            <span>Turn on e-mail login codes</span>
          </Link>
        )}

        <div className="px-2 pb-1">
          <Link href="/" target="_blank" className="flex items-center gap-2.5 px-3 h-8 rounded-lg text-[13px] font-medium text-[#303030] hover:bg-black/[.04]">
            <ExternalLink className="w-4 h-4 shrink-0 text-[#4A4A4A]" /> Online store
          </Link>
          <InstallApp />
          <PushNotifications compact />
        </div>

        <div className="px-3 py-3 border-t border-[#E3E3E3] flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#36A55E] text-[#fff] flex items-center justify-center font-semibold text-[12px] shrink-0">{initials}</div>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-medium truncate">{me?.username ?? '…'}</p>
            <p className="text-[12px] text-[#616161] truncate">{isSuperAdmin ? 'Owner' : me?.email ?? '…'}</p>
          </div>
          <button onClick={handleLogout} title="Log out" aria-label="Log out" className="p-1.5 rounded-lg text-[#616161] hover:text-[#303030] hover:bg-black/5">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>
    </>
  )
}
