'use client'
import { useLanguage, useTr } from '@/lib/i18n'
import { ScrollReveal } from '@/components/ui/scroll-reveal'
import { StorefrontIcon } from './StorefrontIcon'
import { DEFAULT_SETTINGS } from '@/lib/defaults'
import type { GuaranteeCard } from '@/types'
import { bi } from '@/lib/i18n/texts'

const ACCENTS = [
  'text-[var(--sf-primary)] bg-[var(--sf-accent-light)]',
  'text-[var(--sf-primary-dark)] bg-[var(--sf-accent-light)]',
  'text-[var(--sf-gold-dark)] bg-[#F3EBDA]',
]

interface GuaranteeSectionProps {
  sfIconGuarantee1?: string
  sfIconGuarantee2?: string
  sfIconGuarantee3?: string
  guaranteeCards?: GuaranteeCard[]
  whatsapp?: string
}

export function GuaranteeSection({
  sfIconGuarantee1 = DEFAULT_SETTINGS.sfIconGuarantee1,
  sfIconGuarantee2 = DEFAULT_SETTINGS.sfIconGuarantee2,
  sfIconGuarantee3 = DEFAULT_SETTINGS.sfIconGuarantee3,
  guaranteeCards = DEFAULT_SETTINGS.guaranteeCards,
  whatsapp = DEFAULT_SETTINGS.storeWhatsapp,
}: GuaranteeSectionProps) {
  const { locale } = useLanguage()
  const ar = locale === 'ar'
  const tr = useTr()

  const icons = [sfIconGuarantee1, sfIconGuarantee2, sfIconGuarantee3]
  const waText = bi(ar, 'Hello CELLAVIVA, I would like advice on which product suits my hair.', 'مرحبًا سيلافيفا، أحتاج نصيحة لاختيار المنتج المناسب لشعري.')
  const waHref = `https://wa.me/${(whatsapp || '').replace(/\D/g, '')}?text=${encodeURIComponent(waText)}`

  return (
    <section className="py-24 lux-paper">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Pay-on-delivery promise (no returns: confidence comes from paying on arrival and advice before buying) */}
        <ScrollReveal direction="up" className="flex justify-center mb-14">
          <div className="relative flex flex-col sm:flex-row items-center gap-8 lux-card px-8 sm:px-10 py-9 max-w-3xl w-full text-center sm:text-start">
            <div className="relative flex-shrink-0">
              <div className="w-28 h-28 rounded-full lux-forest ring-1 ring-[var(--sf-gold)]/60 ring-offset-4 ring-offset-[var(--sf-ivory)] flex items-center justify-center text-center">
                <div>
                  <p className="text-[var(--sf-gold-light)] text-[9px] tracking-[0.3em] leading-tight">{bi(ar, 'PAY ON', 'الدفع')}</p>
                  <p className="text-[#F7F4EC] text-xl leading-none mt-1 italic" style={{ fontFamily: 'var(--sf-font-display)' }}>{bi(ar, 'Delivery', 'عند الاستلام')}</p>
                </div>
              </div>
              <div className="absolute inset-0 rounded-full border border-[var(--sf-gold)] animate-ping opacity-20" />
            </div>
            <div>
              <h3 className="lux-display text-3xl text-[var(--sf-text)]">{bi(ar, 'Pay When It Arrives.', 'ادفع عندما يصلك طلبك.')}</h3>
              <p className="text-[var(--sf-text-muted)] mt-1.5 text-sm leading-relaxed">
                {bi(ar, 'No card needed: pay in cash when your order is delivered, or pay with Whish. Not sure which product suits your hair? Ask our team on WhatsApp before you order — we are happy to help.', 'لا حاجة إلى بطاقة: ادفع نقدًا عند استلام طلبك، أو ادفع عبر Whish. لست متأكدًا أي منتج يناسب شعرك؟ اسأل فريقنا عبر واتساب قبل أن تطلب، ويسعدنا مساعدتك.')}
              </p>
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block mt-4 text-[11px] uppercase tracking-[0.22em] font-semibold text-[var(--sf-gold-dark)] link-underline"
              >
                {bi(ar, 'Ask us on WhatsApp →', 'اسألنا عبر واتساب ←')}
              </a>
            </div>
          </div>
        </ScrollReveal>

        {/* Three pillars */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {guaranteeCards.map((card, i) => (
            <ScrollReveal key={card.id} direction="up" delay={i * 100}>
              <div className="lux-card p-8 h-full">
                <div className="lux-medallion mb-6">
                  <StorefrontIcon name={icons[i]} style={{ width: 'var(--sf-icon-size)', height: 'var(--sf-icon-size)' }} />
                </div>
                <h3 className="text-2xl text-[var(--sf-text)] mb-2" style={{ fontFamily: 'var(--sf-font-display)' }}>{tr(card.title)}</h3>
                <p className="text-sm text-[var(--sf-text-muted)] leading-relaxed">{tr(card.body)}</p>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  )
}
