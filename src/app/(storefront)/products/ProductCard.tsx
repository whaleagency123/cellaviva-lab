'use client'
import Link from 'next/link'
import { Star, Leaf } from 'lucide-react'
import { formatPrice } from '@/lib/utils'
import { WishlistButton } from '@/components/storefront/WishlistButton'
import { ProductVisual } from '@/components/storefront/ProductVisual'
import { useLanguage } from '@/lib/i18n'
import { isPreOrder, productText } from '@/lib/catalog'
import type { Product } from '@/types'

export function ProductCard({ product }: { product: Product }) {
  const { locale, t } = useLanguage()
  const text = productText(product, locale)
  const preOrder = isPreOrder(product)
  const discount = product.salePrice ? Math.round(((product.price - product.salePrice) / product.price) * 100) : 0

  return (
    <div className="group lux-card overflow-hidden flex flex-col h-full transition-shadow duration-500 hover:shadow-[0_40px_80px_-50px_rgba(8,23,17,0.55)]">
      {/* Image */}
      <Link href={`/products/${product.slug}`} className="relative block aspect-[4/5] overflow-hidden img-zoom">
        <ProductVisual src={product.images?.[0]} alt={text.title} icon={text.icon} label={text.title} />
        <div className="absolute top-4 start-4 z-10 flex flex-col items-start gap-2">
          {preOrder && (
            <span className="relative lux-btn-gold lux-shimmer text-[var(--sf-ink)] text-[10px] uppercase tracking-[0.22em] font-semibold rounded-full px-3.5 py-1.5">
              {t('shop.preOrder')}
            </span>
          )}
          {product.featured && !preOrder && (
            <span className="bg-[var(--sf-ink)]/75 backdrop-blur-md border border-[var(--sf-gold)]/40 text-[var(--sf-gold-light)] text-[10px] uppercase tracking-[0.22em] rounded-full px-3.5 py-1.5">
              {t('shop.bestseller')}
            </span>
          )}
        </div>
        {discount > 0 && (
          <span className="absolute top-4 end-4 z-10 bg-[var(--sf-gold)] text-[var(--sf-ink)] text-[10px] tracking-[0.15em] font-bold rounded-full px-3 py-1.5">
            {t('shop.off', { pct: discount })}
          </span>
        )}
        <WishlistButton slug={product.slug} className="absolute bottom-4 end-4 z-10" size="md" />
      </Link>

      {/* Content */}
      <div className="p-7 flex flex-col flex-1">
        {text.tagline && <p className="text-[10px] uppercase tracking-[0.22em] text-[var(--sf-gold-dark)] mb-3">{text.tagline}</p>}
        <h2 className="text-2xl text-[var(--sf-text)] mb-2 leading-snug" style={{ fontFamily: 'var(--sf-font-display)' }}>{text.title}</h2>

        {product.featured && !preOrder && (
          <div className="flex items-center gap-2 mb-3">
            <div className="flex gap-0.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
              ))}
            </div>
            <span className="text-xs text-[var(--sf-text-muted)]">4.9 · {t('shop.reviews', { count: '1,247' })}</span>
          </div>
        )}

        <p className="text-[var(--sf-text-muted)] text-sm leading-relaxed mb-4 line-clamp-3">{text.description}</p>
        <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] font-semibold text-[var(--sf-primary)] mb-5">
          <Leaf className="w-3.5 h-3.5 text-[var(--sf-gold-dark)]" aria-hidden="true" /> {t('shop.badgeSulfate')}
        </p>

        <div className="mt-auto">
          <div className="flex items-baseline gap-3 mb-2">
            <span className="text-3xl font-light text-[var(--sf-text)]" style={{ fontFamily: 'var(--sf-font-display)' }}>
              {formatPrice(product.salePrice ?? product.price)}
            </span>
            {product.salePrice && (
              <span className="text-base text-[var(--sf-text-muted)]/70 line-through">{formatPrice(product.price)}</span>
            )}
          </div>
          <p className="text-xs text-[var(--sf-gold-dark)] mb-5 min-h-[1rem]">
            {preOrder ? t('shop.preOrderNote') : product.stock > 0 && product.stock <= 20 ? t('shop.lowStock', { count: product.stock }) : ''}
          </p>

          <Link href={`/products/${product.slug}`} className={`lux-btn w-full ${preOrder ? 'lux-btn-gold' : 'lux-btn-emerald'}`}>
            {preOrder ? t('shop.preOrderNow') : t('shop.viewProduct')}
          </Link>
        </div>
      </div>
    </div>
  )
}
