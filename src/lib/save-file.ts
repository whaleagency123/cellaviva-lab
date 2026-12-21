/**
 * Saves a file from the admin. In the installed iPhone app a normal download
 * does nothing, so there it opens the share sheet ("Save to Files", Mail, WhatsApp).
 */
export async function saveFile(content: string, name: string, type = 'text/csv') {
  const blob = new Blob(['﻿' + content], { type: `${type};charset=utf-8` })
  const nav = navigator as Navigator & { standalone?: boolean }
  const installed = window.matchMedia('(display-mode: standalone)').matches || nav.standalone === true
  if (installed && typeof nav.canShare === 'function') {
    const file = new File([blob], name, { type })
    if (nav.canShare({ files: [file] })) {
      try { await nav.share({ files: [file], title: name }); return } catch (e) {
        if ((e as Error).name === 'AbortError') return
      }
    }
  }
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = name
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30_000)
}
