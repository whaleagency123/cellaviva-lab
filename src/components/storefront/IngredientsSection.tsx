'use client'
import { useLanguage, useTr } from '@/lib/i18n'
import { ScrollReveal } from '@/components/ui/scroll-reveal'
import type { IngredientItem } from '@/types'
import { DEFAULT_SETTINGS } from '@/lib/defaults'
import { EmojiIcon } from '@/components/ui/EmojiIcon'
import { AmbientVideo } from '@/components/ui/AmbientVideo'
import { TiltCard } from '@/components/ui/TiltCard'
import { ovText } from '@/lib/i18n/texts'
import { En } from '@/components/storefront/T'

const CERTIFICATIONS = [
  { label: '97% Plant-Based', icon: '🌱' },
  { label: 'Cruelty-Free', icon: '🐰' },
  { label: 'Sulfate-Free', icon: '✅' },
  { label: 'Paraben-Free', icon: '✅' },
  { label: 'Silicone-Free', icon: '✅' },
  { label: 'pH Balanced 4.5–5.5', icon: '⚗️' },
  { label: 'Recyclable Packaging', icon: '♻️' },
  { label: 'For All Hair Types', icon: '🪮' },
]

interface IngredientsSectionProps {
  ingredients?: IngredientItem[]
}

export function IngredientsSection({ ingredients = DEFAULT_SETTINGS.ingredients }: IngredientsSectionProps) {
  const { locale, t } = useLanguage()
  const ar = locale === 'ar'
  const tr = useTr()
  return (
    <section className="relative py-28 lux-forest lux-grain text-white overflow-hidden">
      {/* Grape harvest behind the heading, fading into the forest green */}
      <div className="inset-x-0 top-0 h-[560px] sm:h-[620px] pointer-events-none" style={{ position: 'absolute', zIndex: 0 }} aria-hidden>
        <AmbientVideo src="/videos/grape-harvest.mp4" poster="/videos/grape-harvest-poster.webp" className="absolute inset-0 w-full h-full object-cover opacity-45" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(14,34,25,0.55)_0%,rgba(14,34,25,0.35)_40%,rgb(14,34,25)_100%)]" />
      </div>
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal direction="up" className="text-center mb-16">
          <p className="lux-eyebrow on-dark mb-6">{ar ? t('ingredients.badge') : ovText('en', 'The science')}</p>
          <h2 className="lux-display text-[2.6rem] sm:text-[3.5rem] text-[#F7F4EC]" style={{ fontFamily: 'var(--sf-font-display)' }}>
            {ar ? t('ingredients.heading') : <En>Every Ingredient Has<br className="hidden sm:block" /> A Reason to Be There</En>}
          </h2>
          <p className="mt-4 text-white/55 max-w-xl mx-auto text-lg">
            {tr('No fillers. No fragrance. No marketing fluff. Just clinically-active ingredients chosen for one purpose: making your hair grow back.')}
          </p>
        </ScrollReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mb-16">
          {ingredients.map((ing, i) => (
            <ScrollReveal key={ing.id} direction="up" delay={i * 80}>
              <TiltCard className={`rounded-[var(--sf-radius-card)] p-6 h-full ${ing.highlight ? 'bg-[var(--sf-primary)] text-white' : 'bg-white/8 text-white hover:bg-white/12'}`}>
                <div className="flex items-start justify-between mb-4">
                  {/* The icon draws itself in gold when the card appears, and again on hover. */}
                  <span className="lux-icon-draw text-4xl text-[var(--sf-gold-light)]"><EmojiIcon emoji={ing.icon} strokeWidth={1.4} /></span>
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-white/20 text-white">{tr(ing.role)}</span>
                </div>
                <h3 className="text-lg font-semibold mb-1">{tr(ing.name)}</h3>
                <p className={`text-xs mb-3 font-medium ${ing.highlight ? 'text-white/70' : 'text-white/45'}`}>{ar ? t('ingredients.sourceLabel') : ovText('en', 'Source:')} {tr(ing.source)}</p>
                <p className={`text-sm leading-relaxed ${ing.highlight ? 'text-white/85' : 'text-white/65'}`}>{tr(ing.description)}</p>
              </TiltCard>
            </ScrollReveal>
          ))}
        </div>

        <ScrollReveal direction="up">
          <div className="bg-white/8 rounded-[var(--sf-radius-card)] p-8 mb-10">
            <h3 className="text-2xl text-center mb-6 text-[#E7D6A8]" style={{ fontFamily: 'var(--sf-font-display)' }}>{tr('What You Will NEVER Find in Stemuvita')}</h3>
            <div className="flex flex-wrap justify-center gap-3">
              {['Sulfates (SLS/SLES)', 'Parabens', 'Silicones', 'Artificial Fragrances', 'Mineral Oil', 'Phthalates', 'Formaldehyde', 'Synthetic Dyes', 'Polyethylene Glycol', 'Triclosan'].map((item) => (
                <span key={item} className="flex items-center gap-1.5 bg-white/8 rounded-full px-3.5 py-1.5 text-sm text-white/65">
                  <span className="text-[var(--sf-gold)]/70">✗</span> {tr(item)}
                </span>
              ))}
            </div>
          </div>
        </ScrollReveal>

        <ScrollReveal direction="up" delay={80}>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
            {CERTIFICATIONS.map((c) => (
              <div key={c.label} className="flex flex-col items-center gap-2 bg-white/8 rounded-2xl px-3 py-4 text-center">
                <span className="text-2xl"><EmojiIcon emoji={c.icon} /></span>
                <p className="text-xs font-semibold text-white/75 leading-tight">{tr(c.label)}</p>
              </div>
            ))}
          </div>
        </ScrollReveal>
      </div>
    </section>
  )
}
