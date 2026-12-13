'use client'
import { Fragment } from 'react'
import { useT, useLanguage } from '@/lib/i18n'
import { Star, CheckCircle2, Quote } from 'lucide-react'
import type { Testimonial } from '@/types'
import { ScrollReveal } from '@/components/ui/scroll-reveal'
import { DEFAULT_SETTINGS } from '@/lib/defaults'

interface TestimonialGridProps {
  testimonials?: Testimonial[]
}

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} className={`w-4 h-4 ${i < rating ? 'text-amber-400 fill-amber-400' : 'text-gray-200 fill-gray-200'}`} />
      ))}
    </div>
  )
}

export function TestimonialGrid({ testimonials = DEFAULT_SETTINGS.testimonials }: TestimonialGridProps) {
  const t = useT()
  const { locale } = useLanguage()
  const ar = locale === 'ar'

  return (
    <section className="py-28 lux-paper overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal className="text-center mb-14">
          <p className="lux-eyebrow mb-6">Real customers · Real results</p>
          <h2 className="lux-display text-[2.6rem] sm:text-[3.5rem] text-[var(--sf-text)]" style={{ fontFamily: 'var(--sf-font-display)' }}>
            {ar ? t('testimonials.heading') : 'Rave Reviews From Happy Hair Days'}
          </h2>
        </ScrollReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {testimonials.map((t, i) => (
            <ScrollReveal key={t.id} delay={i * 80} direction="up" className="lux-card p-8 cursor-default h-full flex flex-col">
              <Quote className="w-7 h-7 text-[var(--sf-gold)]/50 mb-4" strokeWidth={1.25} />
              <StarRating rating={t.rating} />
              <p className="mt-5 text-[var(--sf-text)] text-[1.15rem] leading-relaxed italic flex-1" style={{ fontFamily: 'var(--sf-font-display)' }}>&ldquo;{t.text}&rdquo;</p>
              <div className="mt-7 pt-5 border-t border-[var(--sf-gold)]/15 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[var(--sf-primary)] ring-1 ring-[var(--sf-gold)]/50 ring-offset-2 ring-offset-[var(--sf-ivory)] flex items-center justify-center text-[var(--sf-gold-light)] text-base flex-shrink-0" style={{ fontFamily: 'var(--sf-font-display)' }}>
                    {t.name[0]}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[var(--sf-text)]">{t.name}</p>
                    <p className="text-xs text-gray-400">{t.date}</p>
                  </div>
                </div>
                {t.verified && (
                  <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.18em] text-[var(--sf-gold-dark)] font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Verified
                  </div>
                )}
              </div>
            </ScrollReveal>
          ))}
        </div>

        <ScrollReveal delay={200} className="mt-14 flex flex-col sm:flex-row items-center justify-center gap-6 sm:gap-12 text-center">
          {[
            { value: '4.9', label: 'Average Rating', stars: true },
            { value: '12K+', label: 'Verified Customers', stars: false },
            { value: '94%', label: 'Report Visible Results', stars: false },
          ].map((s, i) => (
            <Fragment key={s.value}>
            {i > 0 && <span aria-hidden className="hidden sm:block self-stretch w-px bg-gradient-to-b from-transparent via-[var(--sf-gold)]/40 to-transparent" />}
            <div className="flex flex-col items-center">
              <p className="text-6xl font-light text-[var(--sf-text)]" style={{ fontFamily: 'var(--sf-font-display)' }}>{s.value}</p>
              {s.stars && (
                <div className="flex gap-0.5 justify-center mt-1.5 mb-1">
                  {Array.from({ length: 5 }).map((_, i) => <Star key={i} className="w-4 h-4 text-amber-400 fill-amber-400" />)}
                </div>
              )}
              <p className="text-[10px] uppercase tracking-[0.22em] text-[var(--sf-text-muted)] mt-2">{s.label}</p>
            </div>
            </Fragment>
          ))}
        </ScrollReveal>
      </div>
    </section>
  )
}
