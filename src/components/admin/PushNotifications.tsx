'use client'

import { useCallback, useEffect, useState } from 'react'
import { Bell, BellOff, Loader2 } from 'lucide-react'
import { btn } from './ui'
import { cn } from '@/lib/utils'

type State = 'loading' | 'unsupported' | 'install-first' | 'blocked' | 'off' | 'on'

function keyBytes(base64: string) {
  const pad = '='.repeat((4 - (base64.length % 4)) % 4)
  const raw = atob((base64 + pad).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(raw, (c) => c.charCodeAt(0))
}

function deviceName() {
  const ua = navigator.userAgent
  const os = /iphone/i.test(ua) ? 'iPhone' : /ipad/i.test(ua) ? 'iPad' : /android/i.test(ua) ? 'Android' : /mac/i.test(ua) ? 'Mac' : /windows/i.test(ua) ? 'Windows' : 'Device'
  const app = window.matchMedia('(display-mode: standalone)').matches ? 'app' : /edg/i.test(ua) ? 'Edge' : /chrome/i.test(ua) ? 'Chrome' : /safari/i.test(ua) ? 'Safari' : /firefox/i.test(ua) ? 'Firefox' : 'browser'
  return `${os} · ${app}`
}

async function registration() {
  return navigator.serviceWorker.register('/cellaviva-admin-sw.js', { scope: '/admin' })
}

/** On/off for "new order" notifications on this phone or computer. */
export function PushNotifications({ compact = false }: { compact?: boolean }) {
  const [state, setState] = useState<State>('loading')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ text: string; error?: boolean } | null>(null)

  const check = useCallback(async (): Promise<State> => {
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent)
    const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return ios && !standalone ? 'install-first' : 'unsupported'
    if (Notification.permission === 'denied') return 'blocked'
    const reg = await registration()
    return (await reg.pushManager.getSubscription()) ? 'on' : 'off'
  }, [])

  useEffect(() => { check().then(setState).catch(() => setState('unsupported')) }, [check])

  async function turnOn() {
    setBusy(true); setMsg(null)
    try {
      const permission = await Notification.requestPermission()
      if (permission !== 'granted') { setState(permission === 'denied' ? 'blocked' : 'off'); return }
      const { publicKey } = await fetch('/api/admin/push', { cache: 'no-store' }).then((r) => r.json())
      const reg = await registration()
      await navigator.serviceWorker.ready
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) })
      const r = await fetch('/api/admin/push', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...sub.toJSON(), device: deviceName() }) })
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? 'Could not turn on')
      setState('on'); setMsg({ text: 'On. New orders will now pop up on this device.' })
    } catch (e) {
      setMsg({ text: e instanceof Error ? e.message : 'Could not turn on', error: true })
    } finally {
      setBusy(false)
    }
  }

  async function turnOff() {
    setBusy(true); setMsg(null)
    try {
      const reg = await registration()
      const sub = await reg.pushManager.getSubscription()
      if (sub) {
        await fetch('/api/admin/push', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ endpoint: sub.endpoint }) })
        await sub.unsubscribe()
      }
      setState('off'); setMsg({ text: 'Off for this device.' })
    } finally {
      setBusy(false)
    }
  }

  async function test() {
    setBusy(true); setMsg(null)
    const r = await fetch('/api/admin/push', { method: 'PUT' })
    const d = await r.json().catch(() => ({}))
    setBusy(false)
    setMsg(r.ok ? { text: 'Test sent. It should appear in a few seconds.' } : { text: d.error ?? 'Could not send', error: true })
  }

  if (compact) {
    if (state !== 'off') return null
    return (
      <button onClick={turnOn} disabled={busy} className="flex w-full items-center gap-2.5 px-3 h-8 rounded-lg text-[13px] font-medium text-[#303030] hover:bg-black/[.04]">
        {busy ? <Loader2 className="w-4 h-4 shrink-0 animate-spin" /> : <Bell className="w-4 h-4 shrink-0 text-[#4A4A4A]" />} Order alerts on this device
      </button>
    )
  }

  const text: Record<State, string> = {
    loading: 'Checking this device…',
    unsupported: 'This browser cannot show notifications. Use Chrome, Edge, Firefox or Safari, or the installed admin app.',
    'install-first': 'On iPhone, notifications work in the installed app: add the admin to your home screen first (menu → Install app), then open it from there.',
    blocked: 'Notifications are blocked for this site. Allow them in the browser or phone settings, then reload.',
    off: 'Get a notification on this phone or computer as soon as a new order comes in.',
    on: 'On for this device. Every new order pops up here, also when the admin is closed.',
  }

  return (
    <div className="space-y-3">
      <div className="flex items-start gap-3">
        <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-lg', state === 'on' ? 'bg-[#CDFEE1] text-[#0C5132]' : 'bg-[#F1F1F1] text-[#303030]')}>
          {state === 'on' ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
        </span>
        <p className="text-[13px] text-[#616161]">{text[state]}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {state === 'off' && <button onClick={turnOn} disabled={busy} className={btn.primary}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Turn on for this device</button>}
        {state === 'on' && <>
          <button onClick={test} disabled={busy} className={btn.primary}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Send a test</button>
          <button onClick={turnOff} disabled={busy} className={btn.ghost}>Turn off here</button>
        </>}
      </div>
      {msg && <p className={cn('text-[13px]', msg.error ? 'text-[#8E0B21]' : 'text-[#0C5132]')}>{msg.text}</p>}
    </div>
  )
}
