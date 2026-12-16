'use client'
import { useState } from 'react'
import Link from 'next/link'
import { Check, Plus, ShoppingBag } from 'lucide-react'
import { useLanguage } from '@/lib/i18n'
import { formatPrice } from '@/lib/utils'
import { productText } from '@/lib/catalog'
import type { BundleDeal } from '@/lib/bundles'
import { useCartStore } from '@/store/cart'
import { flyToCart } from '@/lib/fly-to-cart'
import { CartThumb } from '@/components/storefront/CartItemTitle'

/**
 * "Bundle & Save" card for a bundle such as the Stemuvita Duo: photo, the
 * products inside, the bundle price against the price bought separately, and
 * an add-to-cart button. Used in the collection and on product pages.
 */
export function BundleOffer({ deal, className = '' }: { deal: BundleDeal; className?: string }) {
  const { locale } = useLanguage()
  const ar = locale === 'ar'
  const addItem = useCartStore((s) => s.addItem)
  const [added, setAdded] = useState(false)
  const { bundle, components, separately, price, savings, percent, stock } = deal
  const text = productText(bundle, locale)
  const outOfStock = stock <= 0
  const image = bundle.images?.[0]

  function add(e: React.MouseEvent<HTMLButtonElement>) {
    if (outOfStock) return
    addItem(bundle, 1, { open: false })
    setAdded(true)
    setTimeout(() => setAdded(false), 2200)
    void flyToCart(e.currentTarget, image).then(() => {
      setTimeout(() => useCartStore.getState().openCart(), 250)
    })
  }

  return (
    <div className={`relative overflow-hidden rounded-[var(--sf-radius-card)] lux-forest text-[#F7F4EC] grid lg:grid-cols-2 ${className}`}>
      {/* Photo */}
      <Link href={`/products/${bundle.slug}`} className="relative block aspect-[4/3] lg:aspect-auto lg:min-h-[480px] overflow-hidden group">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt={text.title} className="absolute inset-0 w-full h-full object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-[1.04]" />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src="/images/brand/crest-icon-gold.png" alt="" className="absolute inset-0 m-auto h-1/3 w-auto opacity-85" />
        )}
        <div className="absolute inset-0 bg-[linear-gradient(90deg,transparent_60%,rgba(8,23,17,0.55))] rtl:bg-[linear-gradient(270deg,transparent_60%,rgba(8,23,17,0.55))] hidden lg:block" />
        <span className="lux-btn-gold lux-shimmer absolute top-5 start-5 z-10 text-[var(--sf-ink)] text-[10px] uppercase tracking-[0.22em] font-semibold rounded-full px-3.5 py-1.5">
          {ar ? `وفّر ${percent}٪` : `Save ${percent}%`}
        </span>
      </Link>

      {/* Offer */}
      <div className="p-8 sm:p-12 flex flex-col justify-center">
        <p className="lux-eyebrow on-dark mb-5">{ar ? 'وفّر مع المجموعة' : 'Bundle & Save'}</p>
        <h3 className="lux-display text-[2.3rem] sm:text-[2.8rem] text-[#F7F4EC] mb-3 leading-[1.05]">{text.title}</h3>
        <p className="text-[#F1ECDF]/70 mb-7 max-w-md">
          {ar
            ? 'الروتين الكامل في مجموعة واحدة — بسعر أقل من شراء المنتجين منفصلين.'
            : 'The complete routine in one set — for less than buying both separately.'}
        </p>

        {/* What's inside */}
        <div className="flex items-center gap-3 mb-8 flex-wrap">
          {components.map((c, i) => (
            <div key={c.id} className="flex items-center gap-3">
              {i > 0 && <Plus className="w-4 h-4 text-[var(--sf-gold-light)]/70" aria-hidden />}
              <Link href={`/products/${c.slug}`} className="flex items-center gap-3 rounded-2xl border border-[var(--sf-gold)]/25 bg-white/[0.04] ps-1.5 pe-4 py-1.5 hover:border-[var(--sf-gold)]/60 transition-colors">
                <CartThumb product={c} className="w-11 h-11 rounded-xl" />
                <span className="text-sm leading-tight">
                  <span className="block text-[#F7F4EC]">{shortName(c.slug, productText(c, locale).title, ar)}</span>
                  <span className="block text-xs text-[#F1ECDF]/55">{formatPrice(c.salePrice ?? c.price)}</span>
                </span>
              </Link>
            </div>
          ))}
        </div>

        {/* Price */}
        <div className="flex items-baseline gap-3 flex-wrap mb-2">
          <span className="text-4xl text-[var(--sf-gold-light)]" style={{ fontFamily: 'var(--sf-font-display)' }}>{formatPrice(price)}</span>
          <span className="text-lg text-[#F1ECDF]/45 line-through">{formatPrice(separately)}</span>
        </div>
        <p className="text-sm text-[var(--sf-gold-light)] mb-8">
          {ar ? `توفّر ${formatPrice(savings)} مقارنةً بالشراء منفصلًا` : `You save ${formatPrice(savings)} compared to buying separately`}
        </p>

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={add}
            disabled={outOfStock}
            className={`lux-btn lux-btn-gold text-[var(--sf-ink)] sm:flex-1 whitespace-nowrap ${outOfStock ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {added ? (
              <span className="lux-added-in inline-flex items-center gap-2"><Check className="w-4 h-4 lux-check-draw" />{ar ? 'تمت الإضافة' : 'Added'}</span>
            ) : outOfStock ? (
              ar ? 'غير متوفر حاليًا' : 'Out of stock'
            ) : (
              <span className="inline-flex items-center gap-2"><ShoppingBag className="w-4 h-4" />{ar ? 'أضف المجموعة إلى السلة' : 'Add the set to cart'}</span>
            )}
          </button>
          <Link href={`/products/${bundle.slug}`} className="lux-btn lux-btn-ghost-light sm:flex-1 whitespace-nowrap">
            {ar ? 'تفاصيل المجموعة' : 'View the set'}
          </Link>
        </div>
      </div>
    </div>
  )
}

/** Short product names for the "what's inside" chips. */
function shortName(slug: string, fallback: string, ar: boolean): string {
  if (slug === 'stemuvita') return ar ? 'الشامبو' : 'Shampoo'
  if (slug === 'stemuvita-leave-in-mask') return ar ? 'الماسك بدون غسل' : 'Leave-In Mask'
  return fallback
}
