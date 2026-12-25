'use client'
import { useEffect, useRef, useState } from 'react'
import { useT, useLanguage, useTr } from '@/lib/i18n'
import { ScrollReveal } from '@/components/ui/scroll-reveal'
import type { TimelineStep } from '@/types'
import { DEFAULT_SETTINGS } from '@/lib/defaults'
import { EmojiIcon } from '@/components/ui/EmojiIcon'
import { ovText } from '@/lib/i18n/texts'
import { En } from '@/components/storefront/T'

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

/**
 * Scroll-driven journey: a gold line fills across the timeline as the visitor
 * scrolls, and each week lights up when the line reaches it. On narrower screens
 * (stacked cards) each card lights up as it passes the middle of the screen.
 * The fill is written straight to a CSS variable, so scrolling never re-renders.
 */
function useTimelineProgress(steps: number) {
  const trackRef = useRef<HTMLDivElement>(null)
  const cardRefs = useRef<(HTMLDivElement | null)[]>([])
  const [lit, setLit] = useState(0)

  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    let frame = 0
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      // No scroll effect: show the full line and every week lit.
      track.style.setProperty('--tl-progress', '1')
      frame = requestAnimationFrame(() => setLit(steps))
      return () => cancelAnimationFrame(frame)
    }
    const update = () => {
      frame = 0
      const vh = window.innerHeight
      const wide = window.matchMedia('(min-width: 1024px)').matches
      const rect = track.getBoundingClientRect()
      const progress = Math.min(1, Math.max(0, (vh * 0.85 - rect.top) / (vh * 0.55)))
      track.style.setProperty('--tl-progress', progress.toFixed(4))
      let count = 0
      if (wide) {
        for (let i = 0; i < steps; i++) if (progress > 0.01 && progress >= (steps > 1 ? i / (steps - 1) : 0) - 0.02) count = i + 1
      } else {
        cardRefs.current.forEach((el, i) => { if (el && el.getBoundingClientRect().top < vh * 0.7) count = Math.max(count, i + 1) })
      }
      setLit((prev) => (prev === count ? prev : count))
    }
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update) }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      cancelAnimationFrame(frame)
    }
  }, [steps])

  return { trackRef, cardRefs, lit }
}

export function ResultsTimeline({ timeline = DEFAULT_SETTINGS.timeline }: ResultsTimelineProps) {
  const t = useT()
  const { locale } = useLanguage()
  const ar = locale === 'ar'
  const tr = useTr()
  const { trackRef, cardRefs, lit } = useTimelineProgress(timeline.length)

  return (
    <section className="py-28 lux-paper">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal direction="up" className="text-center mb-16">
          <p className="lux-eyebrow mb-6">{ar ? t('timeline.badge') : ovText('en', 'Your treatment journey')}</p>
          <h2 className="lux-display text-[2.6rem] sm:text-[3.5rem] text-[var(--sf-text)]" style={{ fontFamily: 'var(--sf-font-display)' }}>
            {ar ? t('timeline.heading') : <En>What to Expect,<br className="hidden sm:block" /> Week by Week</En>}
          </h2>
          <p className="mt-4 text-[var(--sf-text-muted)] max-w-xl mx-auto text-lg">
            {tr('Unlike conventional shampoos, Stemuvita works at the follicle level — results build progressively and keep improving.')}
          </p>
        </ScrollReveal>

        <div className="relative" ref={trackRef}>
          {/* Faint track, and the gold line that fills it as you scroll */}
          {/* At dot height: the dots sit 25px above the cards, 16px tall, so their centre is 17px up. */}
          <div className="hidden lg:block absolute -top-[17px] left-[12.5%] right-[12.5%] h-px bg-[var(--sf-gold)]/25" />
          <div className="lux-tl-fill hidden lg:block absolute -top-[17px] left-[12.5%] right-[12.5%] h-[2px] -mt-px" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {timeline.map((t, i) => (
              <ScrollReveal key={t.id} direction="up" delay={i * 120}>
                {(() => { const st = STEP_STYLES[Math.min(i, STEP_STYLES.length - 1)]; const on = i < lit; return (
                <div
                  ref={(el) => { cardRefs.current[i] = el }}
                  className={`lux-tl-card relative border ${st.card} rounded-[var(--sf-radius-card)] p-7 h-full shadow-[0_24px_48px_-32px_rgba(8,23,17,0.3)] transition-transform duration-500 hover:-translate-y-1 ${on ? 'is-lit' : ''}`}
                >
                  <div className={`lux-tl-dot hidden lg:block absolute -top-[calc(1.5rem+1px)] left-1/2 -translate-x-1/2 w-4 h-4 rounded-full ${st.dot} border-4 border-[var(--sf-bg)] shadow ${on ? 'is-lit' : ''}`} />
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
