'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Radio, Inbox, Clock, Truck, Banknote, Wallet, ShieldAlert, ArrowRight, AlertTriangle } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Counts { new: number; processing: number; shipped: number; codOpen: number; whishOpen: number; late: number }

/** Dashboard top: who is on the site now, what needs packing, what money is still out. */
export default function TodayStrip() {
  const [live, setLive] = useState<{ visitors: number; inCheckout: number; today: number } | null>(null)
  const [counts, setCounts] = useState<Counts | null>(null)
  const [money, setMoney] = useState<{ codOpen: number; codWithCourier: number; whishOpen: number } | null>(null)
  const [mfaOff, setMfaOff] = useState(false)

  useEffect(() => {
    const loadLive = () => fetch('/api/admin/live?range=today', { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : null))
      .then(d => d && setLive({ visitors: d.now.visitors, inCheckout: d.now.inCheckout, today: d.visitors }))
      .catch(() => {})
    loadLive()
    const t = setInterval(loadLive, 30_000)
    fetch('/api/admin/delivery', { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).then(d => { if (d) { setCounts(d.counts); setMoney(d.money) } }).catch(() => {})
    fetch('/api/admin/me', { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).then(d => setMfaOff(d?.mfaEnabled === false)).catch(() => {})
    return () => clearInterval(t)
  }, [])

  const usd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`
  const tiles = counts ? [
    { label: 'New orders', value: counts.new, icon: Inbox, hot: counts.new > 0 },
    { label: 'Packing', value: counts.processing, icon: Clock, hot: false },
    { label: 'On the way', value: counts.shipped, icon: Truck, hot: false },
    { label: 'Cash open', value: counts.codOpen, icon: Banknote, hot: false, sub: money ? usd(money.codOpen + money.codWithCourier) : undefined },
    { label: 'Whish open', value: counts.whishOpen, icon: Wallet, hot: false, sub: money ? usd(money.whishOpen) : undefined },
  ] : []

  return (
    <div className="space-y-3">
      {mfaOff && (
        <Link href="/admin/security" className="flex items-center gap-3 rounded-2xl border border-[#C5A46D]/50 bg-[#F4ECD8] px-4 py-3 text-sm text-[#6f5426] hover:bg-[#EFE3C8]">
          <ShieldAlert className="h-5 w-5 shrink-0" />
          <span className="flex-1"><b>Recommended for your security:</b> turn on e-mail login codes, so a stolen password alone cannot open the admin.</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      )}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        {live && (
          <Link href="/admin/live" className="group flex items-center gap-4 rounded-2xl bg-[#0F2E22] px-5 py-4 text-[#F1ECDF] shadow-[0_14px_30px_-20px_rgba(8,23,17,.9)]">
            <span className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-[#173A2C]">
              <Radio className="h-5 w-5 text-[#98CBB0]" />
              <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full bg-[#4fbf8b] ring-2 ring-[#0F2E22] animate-pulse" />
            </span>
            <div className="flex-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#98CBB0]">Live now</p>
              <p className="font-[family-name:var(--font-display)] text-3xl leading-none">{live.visitors} <span className="text-base text-[#AFC0B1]">on the site</span></p>
              <p className="mt-1 text-[12px] text-[#AFC0B1]">{live.inCheckout} in cart or checkout · {live.today} visitors today</p>
            </div>
            <ArrowRight className="h-4 w-4 text-[#C5A46D] transition-transform group-hover:translate-x-0.5" />
          </Link>
        )}
        {counts && (
          <Link href="/admin/delivery" className={cn('grid grid-cols-5 gap-1 rounded-2xl border border-[#E6DFCF] bg-white p-2 hover:border-[#C9BEA6]', !live && 'lg:col-span-2')}>
            {tiles.map(t => (
              <div key={t.label} className={cn('rounded-xl px-2 py-2.5 text-center', t.hot && 'bg-[#F4ECD8]')}>
                <t.icon className={cn('mx-auto h-4 w-4', t.hot ? 'text-[#9A7A43]' : 'text-[#1F4D3A]')} />
                <p className="mt-1 text-xl font-semibold tabular-nums text-[#10231A]">{t.value}</p>
                <p className="text-[11px] leading-tight text-[#566A5D]">{t.label}</p>
                {t.sub && <p className="text-[10.5px] tabular-nums text-[#9A7A43]">{t.sub}</p>}
              </div>
            ))}
          </Link>
        )}
      </div>
      {counts && counts.late > 0 && (
        <Link href="/admin/delivery" className="flex items-center gap-2 rounded-xl border border-[#F3C9C4] bg-[#FBE9E7] px-4 py-2.5 text-sm text-[#B3261E]">
          <AlertTriangle className="h-4 w-4" /> {counts.late} {counts.late === 1 ? 'order is' : 'orders are'} waiting for more than 3 days — please ship or contact the customer.
        </Link>
      )}
    </div>
  )
}
