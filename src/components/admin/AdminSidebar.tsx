'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  LayoutDashboard, ShoppingCart, BarChart3, Settings, Package, ExternalLink, Users, Tag, Bell,
  LogOut, Shield, Palette, Repeat2, Star, RotateCcw, Megaphone, Type, CreditCard, Newspaper,
  Puzzle, Layers, BookOpen, ShieldCheck, Radio, Truck, ScrollText, MessageCircle, Boxes, ShoppingBasket, Crown, Menu, X, ShieldAlert,
  HandCoins,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Permission } from '@/lib/permissions-shared'

type Need = Permission | Permission[] | 'any'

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
      <header className="md:hidden sticky top-0 z-40 flex items-center justify-between px-4 h-14 bg-[#0F2E22] text-[#F1ECDF] border-b border-[#24402F]">
        <button onClick={() => setOpen(true)} aria-label="Open menu" className="p-2 -ml-2 rounded-lg hover:bg-[#173A2C]">
          <Menu className="w-5 h-5" />
        </button>
        <Link href="/admin" className="font-[family-name:var(--font-display)] text-lg tracking-[0.18em]">
          CELLAVIVA <span className="text-[#C5A46D]">LAB</span>
        </Link>
        <Link href="/admin/delivery" aria-label="Delivery" className="p-2 -mr-2 rounded-lg hover:bg-[#173A2C]">
          <Truck className="w-5 h-5" />
        </Link>
      </header>

      {open && <div className="md:hidden fixed inset-0 z-40 bg-[#081711]/50 backdrop-blur-[2px]" onClick={() => setOpen(false)} />}

      <aside
        className={cn(
          'fixed md:sticky top-0 left-0 z-50 h-dvh w-[264px] shrink-0 flex flex-col bg-[#0F2E22] text-[#F1ECDF] transition-transform duration-200 md:translate-x-0',
          open ? 'translate-x-0 shadow-2xl' : '-translate-x-full',
        )}
      >
        {/* Brand */}
        <div className="px-5 pt-6 pb-5 flex items-start justify-between border-b border-[#24402F]">
          <Link href="/admin" className="block">
            <span className="font-[family-name:var(--font-display)] text-[22px] leading-none tracking-[0.2em]">
              CELLAVIVA <span className="text-[#C5A46D]">LAB</span>
            </span>
            <span className="mt-1.5 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#AFC0B1]">
              Admin
              {me && (
                <span className="rounded-full border border-[#3E7A5E] px-2 py-[1px] text-[9px] tracking-[0.15em] text-[#D9E6DC]">
                  {isSuperAdmin ? 'Super admin' : 'Admin'}
                </span>
              )}
            </span>
          </Link>
          <button onClick={() => setOpen(false)} aria-label="Close menu" className="md:hidden p-1.5 rounded-lg text-[#AFC0B1] hover:bg-[#173A2C]">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5 [scrollbar-width:thin] [scrollbar-color:#24402F_transparent]">
          {loading
            ? Array.from({ length: 9 }).map((_, i) => <div key={i} className="h-9 mx-1 rounded-xl bg-[#173A2C] animate-pulse" />)
            : groups.length === 0
              ? <p className="px-3 py-4 text-xs text-[#AFC0B1] text-center">No permissions assigned.</p>
              : groups.map(group => (
                  <div key={group.title}>
                    <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#7E978A]">{group.title}</p>
                    <div className="space-y-0.5">
                      {group.items.map(item => {
                        const active = isActive(item.href)
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            className={cn(
                              'group flex items-center gap-3 px-3 py-2 rounded-xl text-[13.5px] transition-colors',
                              active ? 'bg-[#F7F4EC] text-[#0F2E22] font-semibold' : 'text-[#D2DDD4] hover:bg-[#173A2C] hover:text-[#FBF9F3]',
                            )}
                          >
                            <item.icon className={cn('w-4 h-4 shrink-0', active ? 'text-[#1F4D3A]' : 'text-[#98CBB0]/80 group-hover:text-[#98CBB0]')} />
                            <span className="truncate">{item.label}</span>
                            {active && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-[#C5A46D]" />}
                          </Link>
                        )
                      })}
                    </div>
                  </div>
                ))}
        </nav>

        {/* Login-code reminder */}
        {me && me.mfaEnabled === false && (
          <Link href="/admin/security" className="mx-3 mb-3 flex items-start gap-2.5 rounded-xl border border-[#C5A46D]/40 bg-[#C5A46D]/10 px-3 py-2.5 text-[12px] leading-snug text-[#E7D6A8] hover:bg-[#C5A46D]/20">
            <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" />
            <span><b className="font-semibold">Recommended:</b> turn on e-mail login codes.</span>
          </Link>
        )}

        <div className="px-3 pb-2">
          <Link href="/" target="_blank" className="flex items-center gap-3 px-3 py-2 rounded-xl text-[12.5px] text-[#AFC0B1] hover:bg-[#173A2C] hover:text-[#FBF9F3]">
            <ExternalLink className="w-4 h-4 shrink-0" /> View storefront
          </Link>
        </div>

        {/* User */}
        <div className="px-4 py-4 border-t border-[#24402F] flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-[#C5A46D] text-[#0F2E22] flex items-center justify-center font-bold text-xs shrink-0">{initials}</div>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold truncate">{me?.username ?? '…'}</p>
            <p className="text-[11px] text-[#AFC0B1] truncate">{me?.email ?? '…'}</p>
          </div>
          <button onClick={handleLogout} title="Sign out" aria-label="Sign out" className="p-2 rounded-lg text-[#AFC0B1] hover:text-[#FBF9F3] hover:bg-[#173A2C]">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>
    </>
  )
}
