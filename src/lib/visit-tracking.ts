'use client'

/**
 * Privacy-friendly visit tracking for the shop's own admin (Admin → Live).
 * Sends nothing unless the visitor allowed "analytics" in the cookie banner.
 * Uses no cookie: a random id lives in sessionStorage (gone when the tab closes)
 * and the server stores only a salted hash of it that changes every day.
 */

const CONSENT_KEY = 'cellaviva_cookie_consent'
const SID_KEY = 'cv_sid'

export type VisitEvent = 'pageview' | 'add_to_cart' | 'checkout' | 'purchase'

export function analyticsAllowed(): boolean {
  try {
    const raw = localStorage.getItem(CONSENT_KEY)
    return !!raw && JSON.parse(raw)?.analytics === true
  } catch {
    return false
  }
}

function sessionId(): string {
  let sid = sessionStorage.getItem(SID_KEY)
  if (!sid) {
    sid = typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('')
    sessionStorage.setItem(SID_KEY, sid)
  }
  return sid
}

export function sendVisitEvent(type: VisitEvent, extra?: { value?: number; path?: string }) {
  if (typeof window === 'undefined' || !analyticsAllowed()) return
  try {
    const path = extra?.path ?? window.location.pathname
    if (path.startsWith('/admin')) return
    let ref = ''
    try {
      if (document.referrer) {
        const host = new URL(document.referrer).hostname
        if (host !== window.location.hostname) ref = host
      }
    } catch { /* no referrer */ }
    const params = new URLSearchParams(window.location.search)
    const body = JSON.stringify({
      sid: sessionId(),
      type,
      path,
      ref,
      utm: params.get('utm_source') ?? '',
      // The saved choice, because the page switches to Arabic only after this first event.
      lang: localStorage.getItem('cellaviva_locale') || document.documentElement.lang || '',
      value: extra?.value,
      w: window.innerWidth,
    })
    const blob = new Blob([body], { type: 'application/json' })
    if (!navigator.sendBeacon?.('/api/track', blob)) {
      fetch('/api/track', { method: 'POST', body, headers: { 'Content-Type': 'application/json' }, keepalive: true }).catch(() => {})
    }
  } catch { /* tracking must never break the shop */ }
}
