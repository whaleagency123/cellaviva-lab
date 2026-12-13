'use client'
import { useT, useLanguage, useTr } from '@/lib/i18n'
import { ScrollReveal } from '@/components/ui/scroll-reveal'
import type { TimelineStep } from '@/types'
import { DEFAULT_SETTINGS } from '@/lib/defaults'
import { EmojiIcon } from '@/components/ui/EmojiIcon'

// Progression from light to deep. Everything uses theme variables so both light
// and dark mode stay readable; the last card is always the forest "finale".
const STEP_STYLES = [
  { card: 'bg-[var(--sf-ivory)] border-[var(--sf-border)]', dot: 'bg-[#C9D8C9]', badge: 'border border-[var(--sf-gold)]/60 text-[var(--sf-gold-dark)]', title: 'text-[var(--sf-text)]', body: 'text-[var(--sf-text-muted)]', icon: 'text-[var(--sf-gold-dark)]' },
  { card: 'bg-[var(--sf-ivory)] border-[#8FB39B]/70', dot: 'bg-[#8FB39B]', badge: 'bg-[var(--sf-accent-light)] text-[var(--sf-text)] border border-[#8FB39B]/60', title: 'text-[var(--sf-text)]', body: 'text-[var(--sf-text-muted)]', icon: 'text-[var(--sf-gold-dark)]' },
  { card: 'bg-[var(--sf-ivory)] border-[var(--sf-primary)]', dot: 'bg-[var(--sf-primary)]', badge: 'bg-[var(--sf-primary)] text-[#F7F4EC]', title: 'text-[var(--sf-text)]', body: 'text-[var(--sf-text-muted)]', icon: 'text-[var(--sf-gold-dark)]' },
  { card: 'lux-forest border-[var(--sf-gold)]/50', dot: 'bg-[var(--sf-gold)]', badge: 'lux-btn-gold text-[#081711]', title: 'text-[#F7F4EC]', body: 'text-[#F1ECDF]/75', icon: 'text-[#E7D6A8]' },
]

interface ResultsTimelineProps {
  timeline?: TimelineStep[]
}

export function ResultsTimeline({ timeline = DEFAULT_SETTINGS.timeline }: ResultsTimelineProps) {
  const t = useT()
  const { locale } = useLanguage()
  const ar = locale === 'ar'
  const tr = useTr()

  return (
    <section className="py-28 lux-paper">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal direction="up" className="text-center mb-16">
          <p className="lux-eyebrow mb-6">{ar ? t('timeline.badge') : 'Your treatment journey'}</p>
          <h2 className="lux-display text-[2.6rem] sm:text-[3.5rem] text-[var(--sf-text)]" style={{ fontFamily: 'var(--sf-font-display)' }}>
            {ar ? t('timeline.heading') : <>What to Expect,<br className="hidden sm:block" /> Week by Week</>}
          </h2>
          <p className="mt-4 text-[var(--sf-text-muted)] max-w-xl mx-auto text-lg">
            {tr('Unlike conventional shampoos, Stemuvita™ works at the follicle level — results build progressively and keep improving.')}
          </p>
        </ScrollReveal>

        <div className="relative">
          <div className="hidden lg:block absolute top-10 left-[12.5%] right-[12.5%] h-px bg-gradient-to-r from-[#C9D8C9] via-[var(--sf-primary)] to-[var(--sf-gold)]" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {timeline.map((t, i) => (
              <ScrollReveal key={t.id} direction="up" delay={i * 120}>
                {(() => { const st = STEP_STYLES[Math.min(i, STEP_STYLES.length - 1)]; return (
                <div className={`relative border ${st.card} rounded-[var(--sf-radius-card)] p-7 h-full shadow-[0_24px_48px_-32px_rgba(8,23,17,0.3)] transition-transform duration-500 hover:-translate-y-1`}>
                  <div className={`hidden lg:block absolute -top-[calc(1.5rem+1px)] left-1/2 -translate-x-1/2 w-4 h-4 rounded-full ${st.dot} border-4 border-[var(--sf-bg)] shadow`} />
                  <div className="flex items-center justify-between mb-5">
                    <span className={`text-[10px] uppercase tracking-[0.2em] font-semibold px-3 py-1 rounded-full ${st.badge}`}>{tr(t.week)}</span>
                    <span className={`text-2xl ${st.icon}`}><EmojiIcon emoji={t.icon} strokeWidth={1.5} /></span>
                  </div>
                  <h3 className={`text-2xl mb-2.5 ${st.title}`} style={{ fontFamily: 'var(--sf-font-display)' }}>{tr(t.title)}</h3>
                  <p className={`text-sm leading-relaxed ${st.body}`}>{tr(t.body)}</p>
                </div>
                ) })()}
              </ScrollReveal>
            ))}
          </div>
        </div>

        <ScrollReveal direction="up" delay={100} className="mt-12 text-center">
          <p className="text-[var(--sf-text-muted)] mb-4 text-sm">{tr('Results may vary. Based on an independent 8-week study of 200 participants.')}</p>
          <a href="/products/stemuvita" className="lux-btn lux-btn-emerald">
            {tr('Start My Journey →')}
          </a>
        </ScrollReveal>
      </div>
    </section>
  )
}
