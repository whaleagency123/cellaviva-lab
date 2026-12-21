'use client'
import { useState, useRef, useEffect } from 'react'
import { Sun, Moon, Monitor } from 'lucide-react'
import { useTheme } from '@/lib/theme'
import type { ThemeMode } from '@/lib/theme'
import { useTx } from '@/lib/i18n'

const OPTIONS: { value: ThemeMode; icon: typeof Sun; label: string; ar: string }[] = [
  { value: 'light',  icon: Sun,     label: 'Light',  ar: 'فاتح' },
  { value: 'dark',   icon: Moon,    label: 'Dark',   ar: 'داكن' },
  { value: 'system', icon: Monitor, label: 'System', ar: 'تلقائي' },
]

/** `inline` shows all three choices side by side (phone menu, where a dropdown would run off the screen). */
export function ThemeSwitcher({ inline = false }: { inline?: boolean }) {
  const { mode, isDark, setMode } = useTheme()
  const tx = useTx()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const ActiveIcon = isDark ? Moon : Sun

  if (inline) {
    return (
      <div role="group" aria-label={tx('Theme', 'المظهر')} className="inline-flex items-center gap-1 rounded-full border border-[var(--sf-border)] p-1">
        {OPTIONS.map(({ value, icon: Icon, label, ar }) => (
          <button
            key={value}
            onClick={() => setMode(value)}
            aria-label={tx(label, ar)}
            aria-pressed={mode === value}
            className={`w-10 h-9 rounded-full flex items-center justify-center transition-colors ${
              mode === value
                ? 'bg-[var(--sf-gold)] text-[var(--sf-ink)]'
                : 'text-[var(--sf-text-muted)] hover:text-[var(--sf-text)]'
            }`}
          >
            <Icon className="w-4 h-4" strokeWidth={1.5} />
          </button>
        ))}
      </div>
    )
  }

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(o => !o)}
        title="Toggle theme"
        className="p-2 text-[var(--sf-text-muted)] hover:text-[var(--sf-gold-dark)] transition-colors duration-300"
        aria-label={tx('Theme', 'المظهر')}
      >
        <ActiveIcon className="w-4 h-4" strokeWidth={1.5} />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-36 bg-[var(--sf-ivory)] border border-[var(--sf-gold)]/25 rounded-2xl shadow-xl overflow-hidden z-50 py-1">
          {OPTIONS.map(({ value, icon: Icon, label }) => (
            <button
              key={value}
              onClick={() => { setMode(value); setOpen(false) }}
              className={`w-full flex items-center gap-2.5 px-4 py-2.5 text-sm transition-colors ${
                mode === value
                  ? 'bg-[var(--sf-accent-light)] text-[var(--sf-primary)] font-semibold'
                  : 'text-[var(--sf-text-muted)] hover:bg-[var(--sf-accent-light)]/40 hover:text-[var(--sf-text)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 flex-shrink-0" />
              {tx(label, OPTIONS.find(o => o.label === label)?.ar ?? label)}
              {mode === value && <span className="ml-auto text-[var(--sf-gold-dark)]">✓</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
