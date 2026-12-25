'use client'
import { useT, useLanguage, useTr } from '@/lib/i18n'
import { useEffect, useRef } from 'react'
import { ScrollReveal } from '@/components/ui/scroll-reveal'
import { CountUp } from '@/components/ui/count-up'
import { AmbientVideo } from '@/components/ui/AmbientVideo'
import type { MetricItem } from '@/types'
import { DEFAULT_SETTINGS } from '@/lib/defaults'
import { bi, ovText } from '@/lib/i18n/texts'
import { En } from '@/components/storefront/T'

/** Clip next to the study results. Set to null to show the brand placeholder. */
const RESULTS_VIDEO: { src: string; poster: string } | null = { src: '/videos/model-hair.mp4', poster: '/videos/model-hair-poster.webp' }

const BAR_COLORS = ['bg-[var(--sf-primary)]', 'bg-[linear-gradient(90deg,#9A7A43,#D9BE86)]', 'bg-[#5E9479]']

interface MetricsSectionProps {
  metrics?: MetricItem[]
}

function AnimatedBar({ value, color }: { value: number; color: string }) {
  const barRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = barRef.current
    if (!el) return
    const obs = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setTimeout(() => el.classList.add('bar-ready'), 200); obs.disconnect() }
    }, { threshold: 0.4 })
    obs.observe(el)
    return () => obs.disconnect()
  }, [])
  return (
    <div className="mt-2.5 h-2 w-full bg-[var(--sf-accent-light)] rounded-full overflow-hidden">
      <div ref={barRef} className={`h-full ${color} rounded-full bar-animate`} style={{ '--bar-w': `${value}%` } as React.CSSProperties} />
    </div>
  )
}

export function MetricsSection({ metrics = DEFAULT_SETTINGS.metrics }: MetricsSectionProps) {
  const t = useT()
  const { locale } = useLanguage()
  const ar = locale === 'ar'
  const tr = useTr()

  return (
    <section id="results" className="py-28 lux-ivory overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <ScrollReveal direction="left">
            <div className="relative">
              <div className="relative aspect-[4/5] rounded-[var(--sf-radius-card)] overflow-hidden img-zoom ring-1 ring-[var(--sf-gold)]/25">
                {RESULTS_VIDEO ? (
                  <>
                    <AmbientVideo src={RESULTS_VIDEO.src} poster={RESULTS_VIDEO.poster} className="w-full h-full object-cover object-[50%_35%]" />
                    {/* Stock footage: label it so it is not read as a study or customer result */}
                    <span className="absolute top-4 start-4 rounded-full bg-black/45 backdrop-blur-sm px-3 py-1 text-[10px] uppercase tracking-[0.2em] text-white/85">
                      {bi(ar, 'Model', 'عارضة أزياء')}
                    </span>
                  </>
                ) : (
                  <div className="lux-forest lux-grain w-full h-full flex flex-col items-center justify-center text-center p-10">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/images/brand/crest-icon-gold.png" alt="" className="h-28 w-auto mb-8 opacity-90" style={{ animation: 'float 7s ease-in-out infinite' }} />
                    <p className="lux-eyebrow on-dark mb-4">{tr('Cellaviva Lab')}</p>
                    <p className="lux-display text-4xl text-[#F7F4EC]">{ar ? t('metrics.pureLabel') : <En>Pure <em className="lux-gold-text">Plant Power</em></En>}</p>
                  </div>
                )}
              </div>
              <div className="absolute -bottom-5 -right-5 bg-[var(--sf-ivory)] text-[var(--sf-text)] border border-[var(--sf-gold)]/40 rounded-2xl px-6 py-4 shadow-xl" style={{ animation: 'float-badge 3s ease-in-out infinite' }}>
                <p className="text-3xl font-light" style={{ fontFamily: 'var(--sf-font-display)' }}>97<span className="text-[var(--sf-gold)]">%</span></p>
                <p className="text-[10px] uppercase tracking-[0.2em] text-[var(--sf-text-muted)] mt-1">{bi(ar, 'Plant-Based', 'نباتي')}</p>
              </div>
            </div>
          </ScrollReveal>

          <ScrollReveal direction="right">
            <p className="lux-eyebrow lux-left mb-6">{ar ? t('metrics.badge') : ovText('en', 'Clinical study results')}</p>
            <h2 className="lux-display text-[2.6rem] sm:text-[3.5rem] text-[var(--sf-text)] mb-6" style={{ fontFamily: 'var(--sf-font-display)' }}>
              {ar ? ovText('ar', 'نتائج حقيقية، فروة رأس أكثر صحة') : <En>Real Results,<br />Healthier Scalp</En>}
            </h2>
            <p className="text-[var(--sf-text-muted)] text-lg mb-10 leading-relaxed">
              {tr('In an independent 8-week clinical study with 200 participants, Stemuvita delivered measurable improvements across every key scalp health metric.')}
            </p>
            <div className="space-y-7">
              {metrics.map((m, i) => (
                <div key={i} className="flex items-start gap-5">
                  <div className="flex-shrink-0 rounded-2xl bg-[var(--sf-accent-light)] flex items-center justify-center px-3 py-3 min-w-[5.5rem]">
                    <span className="text-2xl font-bold text-[var(--sf-primary-dark)]">
                      <CountUp end={m.value} suffix="%" duration={1600 + i * 150} />
                    </span>
                  </div>
                  <div className="flex-1 pt-1">
                    <p className="text-[var(--sf-text-muted)] font-medium leading-snug">{tr(m.label)}</p>
                    <AnimatedBar value={m.value} color={BAR_COLORS[i % BAR_COLORS.length]} />
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-8 text-xs text-gray-400">{ar ? t('metrics.disclaimer') : ovText('en', '*Results based on independent 8-week double-blind study. Individual results may vary.')}</p>
          </ScrollReveal>
        </div>
      </div>
    </section>
  )
}
