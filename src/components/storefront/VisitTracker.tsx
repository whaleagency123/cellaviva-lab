'use client'
import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { analyticsAllowed, sendVisitEvent } from '@/lib/visit-tracking'

/** Counts a page view on every page change, only with the visitor's consent. */
export function VisitTracker() {
  const pathname = usePathname()
  const last = useRef<string | null>(null)

  useEffect(() => {
    if (!pathname || last.current === pathname) return
    if (!analyticsAllowed()) return
    last.current = pathname
    sendVisitEvent('pageview', { path: pathname })
  }, [pathname])

  // Consent given right now: count the page the visitor is on.
  useEffect(() => {
    const onConsent = (e: Event) => {
      const c = (e as CustomEvent<{ analytics?: boolean }>).detail
      if (c?.analytics && pathname && last.current !== pathname) {
        last.current = pathname
        sendVisitEvent('pageview', { path: pathname })
      }
    }
    window.addEventListener('cookie-consent', onConsent)
    return () => window.removeEventListener('cookie-consent', onConsent)
  }, [pathname])

  return null
}
