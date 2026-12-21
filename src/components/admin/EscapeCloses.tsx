'use client'

import { useEffect } from 'react'

/** Escape closes the top-most open dialog or drawer: it clicks that panel's backdrop, which every admin modal closes on. */
export function EscapeCloses() {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== 'Escape' || e.defaultPrevented) return
      const backdrops = [...document.querySelectorAll<HTMLElement>('.admin-ui main .backdrop-blur-sm, .admin-ui main [data-backdrop]')]
        .filter(el => el.offsetParent !== null || getComputedStyle(el).position === 'fixed')
      backdrops.at(-1)?.click()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return null
}
