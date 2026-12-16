'use client'
import { useT, useLanguage, useTr } from '@/lib/i18n'
import { useState } from 'react'
import { ScrollReveal } from '@/components/ui/scroll-reveal'
import { Star } from 'lucide-react'
import type { BeforeAfterCase } from '@/types'
import { DEFAULT_SETTINGS } from '@/lib/defaults'
import { EmojiIcon } from '@/components/ui/EmojiIcon'

const BG_BEFORE = ['from-[#F1E9D8] to-[#E2D1AF]', 'from-[#EFE6D2] to-[#DAC59F]', 'from-[#ECE2CD] to-[#D3BB92]']
const BG_AFTER  = ['from-[#E4EBE1] to-[#B9CFBC]', 'from-[#E4EBE1] to-[#8FB39B]', 'from-[#DCE6D9] to-[#5E9479]']

interface BeforeAfterSectionProps {
  cases?: BeforeAfterCase[]
}

export function BeforeAfterSection({ cases = DEFAULT_SETTINGS.beforeAfterCases }: BeforeAfterSectionProps) {
  const t = useT()
  const { locale } = useLanguage()
  const ar = locale === 'ar'
  const tr = useTr()
  const [active, setActive] = useState(0)
  const safeCases = cases.length > 0 ? cases : DEFAULT_SETTINGS.beforeAfterCases
  const c = safeCases[active] ?? safeCases[0]

  return (
    <section className="py-28 lux-ivory">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal direction="up" className="text-center mb-14">
          <p className="lux-eyebrow mb-6">{ar ? t('beforeAfter.badge') : 'Real results'}</p>
          <h2
            className="lux-display text-[2.6rem] sm:text-[3.5rem] text-[var(--sf-text)]"
            style={{ fontFamily: 'var(--sf-font-display)' }}
          >
            {ar ? t('beforeAfter.heading') : <>The Proof Is In<br className="hidden sm:block" /> The Before &amp; After</>}
          </h2>
          <p className="mt-4 text-[var(--sf-text-muted)] max-w-xl mx-auto">
            {ar ? t("beforeAfter.subtext") : "Verified customer results from an independent 8-week clinical study with 200 participants."}
          </p>
        </ScrollReveal>

        {/* Case selector */}
        <div className="flex justify-center gap-3 mb-10 flex-wrap">
          {safeCases.map((cs, i) => (
            <button
              key={cs.id}
              onClick={() => setActive(i)}
              className={`px-5 py-2 rounded-[var(--sf-radius-btn)] text-sm font-semibold transition-all ${active === i ? 'bg-[var(--sf-primary)] text-[#F7F4EC] shadow-[0_10px_24px_-12px_rgba(15,46,34,0.7)]' : 'bg-transparent text-[var(--sf-text-muted)] border border-[var(--sf-gold)]/35 hover:border-[var(--sf-gold)] hover:text-[var(--sf-text)]'}`}
            >
              {cs.name} · {tr(cs.duration)}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          {/* Before / After visual */}
          <ScrollReveal direction="left">
            <div className="grid grid-cols-2 gap-4">
              {/* Before */}
              <div className="group relative overflow-hidden rounded-[var(--sf-radius-card)] aspect-square">
                {c.beforeImage ? (
                  <img src={c.beforeImage} alt={tr(c.beforeLabel)} className="absolute inset-0 w-full h-full object-cover object-[50%_40%] transition-transform duration-700 group-hover:scale-105" />
                ) : (
                  <div className={`absolute inset-0 bg-gradient-to-br ${BG_BEFORE[active % BG_BEFORE.length]} flex items-end justify-center pb-6`}>
                    <div className="text-center">
                      <div className="text-5xl mb-3"><EmojiIcon emoji="🪮" /></div>
                      <div className="flex gap-1 justify-center mb-1">
                        {Array.from({ length: 6 }).map((_, i) => (
                          <div key={i} className="w-0.5 h-6 bg-[#9A7A43]/45 rounded-full" />
                        ))}
                      </div>
                      <div className="flex gap-1 justify-center">
                        {Array.from({ length: 4 }).map((_, i) => (
                          <div key={i} className="w-0.5 h-4 bg-[#9A7A43]/30 rounded-full" />
                        ))}
                      </div>
                    </div>
                  </div>
                )}
                <div className="absolute top-4 start-4 bg-white/90 backdrop-blur-sm rounded-full px-3 py-1 text-xs font-bold text-[var(--sf-text)]">
                  {tr(c.beforeLabel)}
                </div>
                <div className="absolute bottom-4 end-4 bg-[#FBF9F3]/90 rounded-full px-2.5 py-1 text-[10px] uppercase tracking-[0.15em] rtl:tracking-normal font-semibold text-[#8A5A2B]">
                  {ar ? 'قبل الاستخدام' : c.concern.split(' ').slice(0, 2).join(' ')}
                </div>
              </div>

              {/* After */}
              <div className="group relative overflow-hidden rounded-[var(--sf-radius-card)] aspect-square">
                {c.afterImage ? (
                  <img src={c.afterImage} alt={tr(c.afterLabel)} className="absolute inset-0 w-full h-full object-cover object-[50%_40%] transition-transform duration-700 group-hover:scale-105" />
                ) : (
                  <div className={`absolute inset-0 bg-gradient-to-br ${BG_AFTER[active % BG_AFTER.length]} flex items-end justify-center pb-6`}>
                    <div className="text-center">
                      <div className="text-5xl mb-3"><EmojiIcon emoji="✨" /></div>
                      <div className="flex gap-0.5 justify-center mb-1">
                        {Array.from({ length: 12 }).map((_, i) => (
                          <div key={i} className="w-0.5 h-8 bg-[#1F4D3A]/55 rounded-full" />
                        ))}
                      </div>
                      <div className="flex gap-0.5 justify-center">
                        {Array.from({ length: 10 }).map((_, i) => (
                          <div key={i} className="w-0.5 h-6 bg-[#1F4D3A]/35 rounded-full" />
                        ))}
                      </div>
                    </div>
                  </div>
                )}
                <div className="absolute top-4 start-4 bg-white/90 backdrop-blur-sm rounded-full px-3 py-1 text-xs font-bold text-[var(--sf-text)]">
                  {tr(c.afterLabel)}
                </div>
                <div className="absolute bottom-4 end-4 bg-[var(--sf-primary)] rounded-full px-2.5 py-1 text-[10px] uppercase tracking-[0.15em] rtl:tracking-normal font-semibold text-[var(--sf-gold-light)]">
                  {ar ? tr(c.afterLabel) : c.result.split(' ').slice(0, 2).join(' ')}
                </div>
              </div>
            </div>

            {c.illustrative && (c.beforeImage || c.afterImage) && (
              <p className="mt-2 text-[11px] text-[var(--sf-text-muted)] text-center">
                {ar ? 'صور توضيحية، وليست صور العميلة نفسها' : "Illustrative images, not the customer's own photos"}
              </p>
            )}

            {/* Stat bar */}
            <div className="mt-4 lux-card p-4 flex items-center gap-4">
              <div className="lux-medallion flex-shrink-0 text-xl"><EmojiIcon emoji="📊" /></div>
              <div>
                <p className="font-semibold text-[var(--sf-primary-dark)] text-lg">{tr(c.result)}</p>
                <p className="text-xs text-[var(--sf-text-muted)]">{tr(c.concern)}</p>
              </div>
            </div>
          </ScrollReveal>

          {/* Testimonial */}
          <ScrollReveal direction="right">
            <div className="lux-card p-10">
              <div className="flex gap-0.5 mb-6">
                {Array.from({ length: c.stars }).map((_, i) => (
                  <Star key={i} className="w-5 h-5 text-amber-400 fill-amber-400" />
                ))}
              </div>
              <p className="text-2xl text-[var(--sf-text)] leading-snug font-light italic mb-8" style={{ fontFamily: 'var(--sf-font-display)' }}>
                "{tr(c.quote)}"
              </p>
              <div className="flex items-center gap-4 pt-6 border-t border-[var(--sf-border)]/50">
                <div className="w-12 h-12 rounded-full bg-[var(--sf-primary)] ring-1 ring-[var(--sf-gold)]/50 ring-offset-2 ring-offset-[var(--sf-ivory)] flex items-center justify-center text-[var(--sf-gold-light)] text-xl" style={{ fontFamily: 'var(--sf-font-display)' }}>
                  {c.name[0]}
                </div>
                <div>
                  <p className="font-semibold text-[var(--sf-text)]">{c.name}, {c.age}</p>
                  <p className="text-sm text-[var(--sf-text-muted)]">{tr(c.concern)}</p>
                </div>
                <div className="ml-auto border border-[var(--sf-gold)]/40 rounded-full px-4 py-1.5 text-center">
                  <p className="text-[10px] font-semibold text-[var(--sf-gold-dark)] uppercase tracking-[0.2em]">{tr('Verified')}</p>
                  <p className="text-xs text-[var(--sf-primary)]">{ar ? `${tr('result')}: ${tr(c.duration)}` : `${c.duration} result`}</p>
                </div>
              </div>
            </div>

            {/* Study callout */}
            <div className="mt-5 lux-forest rounded-[var(--sf-radius-card)] p-5 flex items-center gap-4">
              <div className="text-3xl flex-shrink-0"><EmojiIcon emoji="🔬" /></div>
              <div>
                <p className="font-semibold">{ar ? t("beforeAfter.clinicalStudy") : "Independent Clinical Study"}</p>
                <p className="text-sm text-white/65 mt-0.5">{ar ? t("beforeAfter.clinicalStudyDesc") : "200 participants · 8 weeks · Third-party verified results"}</p>
              </div>
            </div>
          </ScrollReveal>
        </div>

        {/* Aggregate stat pills */}
        <ScrollReveal direction="up" delay={100} className="mt-12">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { value: '91%', label: 'Reduction in shedding', icon: '📉' },
              { value: '94%', label: 'Saw visible results', icon: '✨' },
              { value: '8 wks', label: 'Average to see results', icon: '⏱' },
              { value: '4.9★', label: 'Average rating (1,247)', icon: '⭐' },
            ].map((s) => (
              <div key={s.label} className="bg-white rounded-2xl p-5 border border-[var(--sf-border)]/50 text-center shadow-sm">
                <p className="text-2xl mb-1"><EmojiIcon emoji={s.icon} /></p>
                <p className="text-2xl font-bold text-[var(--sf-primary-dark)]" style={{ fontFamily: 'var(--sf-font-display)' }}>{tr(s.value)}</p>
                <p className="text-xs text-[var(--sf-text-muted)] mt-1">{tr(s.label)}</p>
              </div>
            ))}
          </div>
        </ScrollReveal>
      </div>
    </section>
  )
}
