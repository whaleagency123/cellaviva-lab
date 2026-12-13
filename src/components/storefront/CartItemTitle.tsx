'use client'
import { useLanguage } from '@/lib/i18n'
import { isPreOrder, productText } from '@/lib/catalog'
import type { Product } from '@/types'

/** Product name in the active language, with a pre-order note where it applies. */
export function CartItemTitle({ product, className = '' }: { product: Product; className?: string }) {
  const { locale, t } = useLanguage()
  return (
    <>
      <span className={className}>{productText(product, locale).title}</span>
      {isPreOrder(product) && (
        <span className="block mt-0.5 text-[10px] uppercase tracking-[0.18em] text-[var(--sf-gold-dark)]">
          {t('shop.preOrderCart')}
        </span>
      )}
    </>
  )
}

/** Small product thumbnail: the first photo, or the gold crest on emerald. */
export function CartThumb({ product, className = '' }: { product: Product; className?: string }) {
  const src = product.images?.[0]
  return (
    <div className={`relative overflow-hidden flex-shrink-0 ${src ? 'bg-[var(--sf-accent-light)]' : 'lux-forest'} ${className}`}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="absolute inset-0 w-full h-full object-cover" />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src="/images/brand/crest-icon-gold.png" alt="" className="absolute inset-0 m-auto h-1/2 w-auto opacity-85" />
      )}
    </div>
  )
}
