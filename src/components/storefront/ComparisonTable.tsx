'use client'
import { useT, useLanguage, useTr } from '@/lib/i18n'
import { Check, X } from 'lucide-react'
import { ScrollReveal } from '@/components/ui/scroll-reveal'
import type { ComparisonRow } from '@/types'
import { DEFAULT_SETTINGS } from '@/lib/defaults'
import { ovText } from '@/lib/i18n/texts'

interface ComparisonTableProps {
  rows?: ComparisonRow[]
}

export function ComparisonTable({ rows = DEFAULT_SETTINGS.comparisonRows }: ComparisonTableProps) {
  const t = useT()
  const { locale } = useLanguage()
  const ar = locale === 'ar'
  const tr = useTr()

  return (
    <section className="py-28 lux-forest lux-grain text-white overflow-hidden">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Heading */}
        <ScrollReveal direction="up" className="text-center mb-14">
          <p className="lux-eyebrow on-dark mb-6">
            {ar ? t('comparison.badge') : ovText('en', 'Why Choose Cellaviva')}
          </p>
          <h2 className="lux-display text-[2.6rem] sm:text-[3.5rem] text-[#F7F4EC]">
            {ar ? t('comparison.heading') : ovText('en', 'Plant-Based vs. Harsh Chemicals')}
          </h2>
          <p className="text-white/70 mt-4 max-w-lg mx-auto">
            {tr("Don't settle for products loaded with chemicals your scalp doesn't need.")}
          </p>
        </ScrollReveal>

        <div className="bg-white/[0.03] backdrop-blur rounded-[var(--sf-radius-card)] overflow-hidden border border-[var(--sf-gold)]/20">
          {/* Header */}
          <ScrollReveal direction="fade" className="grid grid-cols-3 bg-white/[0.04] border-b border-[var(--sf-gold)]/20">
            <div className="p-5 text-[10px] font-semibold text-white/50 uppercase tracking-[0.25em] flex items-center">
              {tr('Feature')}
            </div>
            <div className="p-5 text-center">
              <span className="inline-block lux-btn-gold text-[var(--sf-ink)] text-[10px] font-bold tracking-[0.22em] rounded-full px-4 py-1.5">
                {tr('CELLAVIVA ✓')}
              </span>
            </div>
            <div className="p-5 text-center">
              <span className="inline-block border border-white/15 text-white/45 text-[10px] font-semibold tracking-[0.22em] rounded-full px-4 py-1.5">
                {ar ? t('comparison.them') : ovText('en', 'COMPETITORS')}
              </span>
            </div>
          </ScrollReveal>

          {/* Rows — staggered slide-in */}
          {rows.map((row, i) => (
            <ScrollReveal
              key={row.id ?? row.feature}
              direction="left"
              delay={i * 60}
              className={`grid grid-cols-3 border-t border-white/[0.06] ${i % 2 === 0 ? 'bg-white/[0.02]' : ''}`}
            >
              <div className="p-4 sm:p-5 text-sm text-white/80 flex items-center">
                {tr(row.feature)}
              </div>
              <div className="p-4 sm:p-5 flex items-center justify-center">
                <div className="w-8 h-8 rounded-full border border-[var(--sf-gold)]/50 bg-[var(--sf-gold)]/10 flex items-center justify-center">
                  <Check className="w-4 h-4 text-[var(--sf-gold-light)]" strokeWidth={2} />
                </div>
              </div>
              <div className="p-4 sm:p-5 flex items-center justify-center">
                <div className="w-8 h-8 rounded-full border border-white/10 flex items-center justify-center">
                  <X className="w-4 h-4 text-white/30" strokeWidth={2} />
                </div>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  )
}
