'use client'
import { useT, useLanguage, useTr } from '@/lib/i18n'
import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { StorefrontIcon } from './StorefrontIcon'
import type { FAQItem } from '@/types'
import { ScrollReveal } from '@/components/ui/scroll-reveal'
import { DEFAULT_SETTINGS } from '@/lib/defaults'
import { ovText } from '@/lib/i18n/texts'

interface FAQAccordionProps {
  items: FAQItem[]
  sfIconFaq?: string
}

export function FAQAccordion({ items, sfIconFaq = DEFAULT_SETTINGS.sfIconFaq }: FAQAccordionProps) {
  const t = useT()
  const { locale } = useLanguage()
  const ar = locale === 'ar'
  const tr = useTr()

  const [open, setOpen] = useState<string | null>(null)

  return (
    <section className="py-28 lux-ivory overflow-hidden">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Heading */}
        <ScrollReveal className="text-center mb-14">
          <div className="lux-medallion mb-6">
            <StorefrontIcon name={sfIconFaq} className="text-[var(--sf-gold-dark)]" style={{ width: 'var(--sf-icon-size)', height: 'var(--sf-icon-size)' }} />
          </div>
          <p className="lux-eyebrow mb-6">
            {ar ? t('faq.badge') : ovText('en', 'Got Questions?')}
          </p>
          <h2 className="lux-display text-[2.6rem] sm:text-[3.5rem] text-[var(--sf-text)]">
            {ar ? t('faq.heading') : ovText('en', 'Frequently Asked Questions')}
          </h2>
        </ScrollReveal>

        {/* Items — staggered */}
        <div className="border-t border-[var(--sf-gold)]/20">
          {items.map((item, i) => (
            <ScrollReveal key={item.id} delay={i * 70} direction="up">
              <div
                className={`border-b overflow-hidden transition-colors duration-300 ${
                  open === item.id ? 'border-[var(--sf-gold)]' : 'border-[var(--sf-gold)]/20'
                }`}
              >
                <button
                  onClick={() => setOpen(open === item.id ? null : item.id)}
                  className="w-full flex items-center justify-between px-1 py-6 text-left group"
                  aria-expanded={open === item.id}
                >
                  <span className="text-xl sm:text-[1.4rem] text-[var(--sf-text)] pr-4 group-hover:text-[var(--sf-gold-dark)] transition-colors" style={{ fontFamily: 'var(--sf-font-display)' }}>{tr(item.question)}</span>
                  <ChevronDown
                    className={`w-5 h-5 text-[var(--sf-gold-dark)] flex-shrink-0 transition-transform duration-300 ${
                      open === item.id ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                <div
                  className={`overflow-hidden transition-all duration-400 ease-in-out ${
                    open === item.id ? 'max-h-80 opacity-100' : 'max-h-0 opacity-0'
                  }`}
                  style={{ transition: 'max-height 0.35s cubic-bezier(0.16,1,0.3,1), opacity 0.25s ease' }}
                >
                  <p className="px-1 pb-6 text-[var(--sf-text-muted)] leading-relaxed max-w-2xl">
                    {tr(item.answer)}
                  </p>
                </div>
              </div>
            </ScrollReveal>
          ))}
        </div>

        {/* Bottom CTA */}
        <ScrollReveal delay={100} className="mt-16 lux-forest lux-grain rounded-[var(--sf-radius-card)] p-10 text-center">
          <p className="text-3xl text-[#F7F4EC] mb-2" style={{ fontFamily: 'var(--sf-font-display)' }}>{tr('Still have questions?')}</p>
          <p className="text-sm text-[#F7F4EC]/60 mb-7">
            {tr('Our team is happy to help — we typically respond in under 2 hours.')}
          </p>
          <a
            href="/contact"
            className="lux-btn lux-btn-gold"
          >
            {tr('Contact Support')}
          </a>
        </ScrollReveal>
      </div>
    </section>
  )
}
