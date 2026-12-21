'use client'

import { useEffect } from 'react'

/** Keeps the admin light: undoes the shop's dark mode when you come from the shop or the phone is in dark mode. */
export function LightOnly() {
  useEffect(() => {
    const html = document.documentElement
    const force = () => {
      if (html.getAttribute('data-theme') !== 'light') html.setAttribute('data-theme', 'light')
      if (html.classList.contains('dark')) html.classList.remove('dark')
    }
    force()
    const watch = new MutationObserver(force)
    watch.observe(html, { attributes: true, attributeFilter: ['data-theme', 'class'] })
    return () => watch.disconnect()
  }, [])
  return null
}
