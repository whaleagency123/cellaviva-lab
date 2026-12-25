'use client'
import { useLanguage } from '@/lib/i18n'
import { loc } from '@/lib/i18n/texts'
import type { LegalDoc, LegalVars } from '@/lib/legal'

/** Bilingual legal page (privacy policy, terms) in the storefront style. */
export function LegalDocument({ doc, vars }: { doc: LegalDoc; vars: LegalVars }) {
  const { locale } = useLanguage()
  const L = (t: { en: string; ar: string }) =>
    loc(t, locale).replace(/\{(\w+)\}/g, (m, k) => vars[locale][k] ?? m)

  return (
    <main className="lux-paper min-h-screen">
      <section className="lux-forest lux-grain text-[#F7F4EC] py-20 px-4 text-center">
        <p className="lux-eyebrow on-dark mb-5">{L(doc.eyebrow)}</p>
        <h1 className="lux-display text-4xl sm:text-6xl text-[#F7F4EC]">{L(doc.title)}</h1>
        <p className="text-[#F1ECDF]/55 text-xs uppercase tracking-[0.2em] mt-5">{L(doc.updated)}</p>
      </section>

      <section className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <p className="text-[var(--sf-text)] text-lg leading-relaxed mb-12" style={{ fontFamily: 'var(--sf-font-display)' }}>
          {L(doc.intro)}
        </p>

        <ol className="space-y-12">
          {doc.sections.map((s, i) => (
            <li key={s.title.en} className="grid grid-cols-[2.5rem_1fr] gap-x-4">
              <span className="lux-display text-3xl text-[var(--sf-gold)] leading-none pt-0.5" dir="ltr">
                {String(i + 1).padStart(2, '0')}
              </span>
              <div>
                <h2 className="lux-display text-2xl text-[var(--sf-text)] mb-4">{L(s.title)}</h2>
                {s.paras?.map((p) => (
                  <p key={p.en} className="text-[var(--sf-text-muted)] leading-relaxed mb-3">{L(p)}</p>
                ))}
                {s.list && (
                  <ul className="space-y-2 mt-1">
                    {s.list.map((item) => (
                      <li key={item.en} className="flex gap-3 text-[var(--sf-text-muted)] leading-relaxed">
                        <span className="mt-[0.6rem] h-1 w-1 rounded-full bg-[var(--sf-gold)] flex-shrink-0" />
                        <span>{L(item)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>
    </main>
  )
}
