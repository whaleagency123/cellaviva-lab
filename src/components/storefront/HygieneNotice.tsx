'use client'
import Link from 'next/link'
import { ShieldCheck } from 'lucide-react'
import { useLanguage } from '@/lib/i18n'
import { bi } from '@/lib/i18n/texts'

type Variant = 'product' | 'line' | 'checkout'

const TEXT = {
  product: {
    en: { strong: 'Hygiene-sealed.', body: 'Unopened products can be returned within 14 days. For hygiene reasons, opened products cannot be returned.' },
    ar: { strong: 'مختوم صحيًا.', body: 'يمكن إرجاع المنتجات غير المفتوحة خلال 14 يومًا. لأسباب صحية، لا يمكن إرجاع المنتجات المفتوحة.' },
  },
  line: {
    en: { strong: 'Hygiene-sealed products', body: 'Returns only with the original seal intact' },
    ar: { strong: 'منتجات مختومة صحيًا', body: 'الإرجاع فقط إذا بقي الختم الأصلي سليمًا' },
  },
  checkout: {
    en: { strong: 'Sealed for your safety.', body: 'Every product is delivered with a hygiene seal. You can return unopened products within 14 days of delivery; once a seal is broken, the product can no longer be returned.' },
    ar: { strong: 'مختوم لسلامتك.', body: 'يُسلَّم كل منتج بختم صحي. يمكنك إرجاع المنتجات غير المفتوحة خلال 14 يومًا من الاستلام؛ وبعد كسر الختم لا يعود بالإمكان إرجاع المنتج.' },
  },
} as const

/**
 * Short hygiene-seal / returns notice shown where people buy: under the
 * product's add-to-cart button, in the cart, and above "Place order".
 * Links to the full Returns & Right of Withdrawal page.
 */
export function HygieneNotice({ variant, className = '', onNavigate }: { variant: Variant; className?: string; onNavigate?: () => void }) {
  const { locale } = useLanguage()
  const ar = locale === 'ar'
  const t = TEXT[variant][ar ? 'ar' : 'en']
  const link = (
    <Link href="/returns" onClick={onNavigate} className="underline underline-offset-2 decoration-[var(--sf-gold)]/60 hover:text-[var(--sf-gold-dark)] whitespace-nowrap">
      {variant === 'checkout' ? (bi(ar, 'Right of Withdrawal', 'حق العدول')) : (bi(ar, 'Return policy', 'سياسة الإرجاع'))}
    </Link>
  )

  if (variant === 'line') {
    return (
      <p className={`flex items-center justify-center gap-1.5 text-[11px] text-[var(--sf-text-muted)] ${className}`}>
        <ShieldCheck className="w-3.5 h-3.5 text-[var(--sf-gold-dark)] flex-shrink-0" />
        <span>{t.strong} · {t.body} · {link}</span>
      </p>
    )
  }

  return (
    <div className={`flex items-start gap-2.5 rounded-2xl border border-[var(--sf-gold)]/25 bg-[var(--sf-gold)]/[0.06] px-4 py-3 ${className}`}>
      <ShieldCheck className="w-4 h-4 text-[var(--sf-gold-dark)] flex-shrink-0 mt-0.5" />
      <p className="text-xs leading-relaxed text-[var(--sf-text-muted)]">
        <strong className="text-[var(--sf-text)] font-semibold">{t.strong}</strong> {t.body} {link}
      </p>
    </div>
  )
}
