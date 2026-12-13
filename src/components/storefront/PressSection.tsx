import { ScrollReveal } from '@/components/ui/scroll-reveal'
import type { PressItem } from '@/types'
import { DEFAULT_SETTINGS } from '@/lib/defaults'
import { PressLabel } from './PressLabel'

interface PressSectionProps {
  items?: PressItem[]
}

export function PressSection({ items = DEFAULT_SETTINGS.pressItems }: PressSectionProps) {
  return (
    <section className="py-14 lux-ivory border-y border-[var(--sf-gold)]/15">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal direction="up">
          <p className="text-center mb-9"><span className="lux-eyebrow"><PressLabel /></span></p>
          <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-6 sm:gap-x-16">
            {items.map((p) => (
              <span key={p.name} className={`${p.style} text-[var(--sf-text)]/35 hover:text-[var(--sf-gold-dark)] transition-colors duration-500 cursor-default select-none`}>
                {p.name}
              </span>
            ))}
          </div>
        </ScrollReveal>
      </div>
    </section>
  )
}
