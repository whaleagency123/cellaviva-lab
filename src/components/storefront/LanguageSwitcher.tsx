'use client'
import { useLanguage } from '@/lib/i18n'
import { bi } from '@/lib/i18n/texts'

const LANGS = [
  { code: 'en', label: 'EN', title: 'English' },
  { code: 'ar', label: 'عربي', title: 'العربية' },
] as const

export function LanguageSwitcher() {
  const { locale, setLocale } = useLanguage()

  return (
    <div className="flex items-center" role="group" aria-label={bi(locale === 'ar', 'Language', 'اللغة')}>
      {LANGS.map((l, i) => {
        const active = locale === l.code
        return (
          <div key={l.code} className="flex items-center">
            {i > 0 && <span aria-hidden className="mx-1 h-3.5 w-px bg-[var(--sf-gold)]/45" />}
            <button
              onClick={() => setLocale(l.code)}
              title={l.title}
              aria-pressed={active}
              className={`relative px-2 py-1 text-[11px] font-semibold tracking-[0.18em] transition-colors duration-300 ${
                active
                  ? 'text-[var(--sf-text)]'
                  : 'text-[var(--sf-text-muted)]/70 hover:text-[var(--sf-text)]'
              }`}
            >
              {l.label}
              <span
                aria-hidden
                className={`absolute left-2 right-2 -bottom-0.5 h-px bg-[var(--sf-gold)] origin-center transition-transform duration-300 ${active ? 'scale-x-100' : 'scale-x-0'}`}
              />
            </button>
          </div>
        )
      })}
    </div>
  )
}
