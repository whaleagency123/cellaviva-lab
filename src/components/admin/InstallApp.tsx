'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Smartphone, Share, X } from 'lucide-react'

type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }

/**
 * "Install app" in the sidebar. Android/Chrome: the browser's own install dialog.
 * iPhone/iPad: Safari has no such dialog, so we show the two taps it takes.
 * Hidden once the admin runs as an installed app.
 */
export function InstallApp() {
  const [prompt, setPrompt] = useState<PromptEvent | null>(null)
  const [ios, setIos] = useState(false)
  const [installed, setInstalled] = useState(true)
  const [help, setHelp] = useState(false)

  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    const onPrompt = (e: Event) => { e.preventDefault(); setPrompt(e as PromptEvent) }
    const onInstalled = () => { setInstalled(true); setPrompt(null) }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    // Read once on mount: these only exist in the browser.
    queueMicrotask(() => { setIos(isIos); setInstalled(standalone) })
    return () => { window.removeEventListener('beforeinstallprompt', onPrompt); window.removeEventListener('appinstalled', onInstalled) }
  }, [])

  if (installed || (!prompt && !ios)) return null

  async function install() {
    if (prompt) {
      await prompt.prompt()
      const { outcome } = await prompt.userChoice
      if (outcome === 'accepted') setInstalled(true)
      setPrompt(null)
    } else setHelp(true)
  }

  return (
    <>
      <button onClick={install} className="flex w-full items-center gap-2.5 px-3 h-8 rounded-lg text-[13px] font-medium text-[#303030] hover:bg-black/[.04]">
        <Smartphone className="w-4 h-4 shrink-0 text-[#4A4A4A]" /> Install app
      </button>
      {help && createPortal(
        <div className="fixed inset-0 z-[60] flex items-end justify-center p-4 sm:items-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => setHelp(false)} />
          <div className="relative w-full max-w-sm rounded-xl bg-white p-4 shadow-xl">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-[14px] font-semibold text-[#303030]">Add the admin to your home screen</h2>
              <button onClick={() => setHelp(false)} aria-label="Close" className="rounded-md p-1 text-[#616161] hover:bg-[#F1F1F1]"><X className="h-4 w-4" /></button>
            </div>
            <ol className="list-decimal space-y-1.5 pl-5 text-[13px] text-[#303030]">
              <li>Open this page in <b>Safari</b>.</li>
              <li>Tap <Share className="mx-0.5 inline h-4 w-4 -translate-y-px" /> <b>Share</b> at the bottom of the screen.</li>
              <li>Choose <b>Add to Home Screen</b>, then <b>Add</b>.</li>
            </ol>
            <p className="mt-3 text-[12px] text-[#8A8A8A]">The app opens straight into the admin, full screen, with the “CV Admin” icon.</p>
          </div>
        </div>,
        document.body,
      )}
    </>
  )
}
