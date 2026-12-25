'use client'
import Link from 'next/link'
import { Suspense } from 'react'
import { useLanguage } from '@/lib/i18n'
import { formatPrice } from '@/lib/utils'
import { productText } from '@/lib/catalog'
import { ProductVisual } from '@/components/storefront/ProductVisual'
import { EmojiIcon } from '@/components/ui/EmojiIcon'
import { MessageCircle } from 'lucide-react'
import type { Product } from '@/types'
import { ProductCard } from './ProductCard'
import { BundleOffer } from '@/components/storefront/BundleOffer'
import type { BundleDeal } from '@/lib/bundles'
import { ScrollReveal } from '@/components/ui/scroll-reveal'
import { SearchInput } from './SearchInput'
import { bi } from '@/lib/i18n/texts'

export function CollectionView({ products, teasers, deal, query, whatsapp }: { products: Product[]; teasers: Product[]; deal: BundleDeal | null; query: string; whatsapp?: string }) {
  const { locale, t } = useLanguage()
  const ar = locale === 'ar'
  const waDigits = (whatsapp ?? '').replace(/\D/g, '')
  /** WhatsApp link with a ready-made reservation message for an announced product. */
  const reserveHref = (title: string) => {
    const msg = bi(ar, 'Hello CELLAVIVA, I would like to reserve the {0}. Please let me know as soon as it is available.', 'مرحبًا CELLAVIVA، أودّ حجز {0}. يُرجى إعلامي عندما يصبح متوفرًا.', [title])
    return `https://wa.me/${waDigits}?text=${encodeURIComponent(msg)}`
  }
  const badges = ['shop.badgePlant', 'shop.badgeTested', 'shop.badgeVegan', 'shop.badgeSulfate']

  return (
    <div className="min-h-screen lux-paper">
      {/* Header */}
      <div className="relative overflow-hidden text-white py-24 text-center px-4 bg-[var(--sf-ink)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/brand/stemuvita-flatlay-green.webp" alt="" className="lux-kenburns absolute inset-0 w-full h-full object-cover opacity-40" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(8,23,17,0.55),rgba(8,23,17,0.92))]" />
        <div className="relative">
          <p className="lux-eyebrow on-dark mb-6">{t('shop.collectionEyebrow')}</p>
          <h1 className="lux-display text-[3rem] sm:text-[4.2rem] text-[#F7F4EC] mb-5">
            {t('shop.collectionTitle')} <em className="lux-gold-text inline-block pe-[0.1em]">{t('shop.collectionTitleAccent')}</em>
          </h1>
          <p className="text-white/70 max-w-xl mx-auto text-lg">{t('shop.collectionSubtitle')}</p>
          <div className="flex flex-wrap justify-center gap-3 mt-8">
            {badges.map(b => (
              <span key={b} className="inline-block border border-[var(--sf-gold)]/35 rounded-full px-4 py-1.5 text-[10px] uppercase tracking-[0.2em] text-[#F7F4EC]/85">{t(b)}</span>
            ))}
          </div>
          <Suspense><SearchInput defaultValue={query} /></Suspense>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        {products.length === 0 && (
          <div className="text-center py-20">
            <p className="lux-display text-3xl text-[var(--sf-text-muted)] mb-2">{t('shop.noResults')}</p>
            <p className="text-[var(--sf-text-muted)] text-sm">{t('shop.noResultsDesc')}</p>
            <Link href="/products" className="mt-5 inline-block text-sm text-[var(--sf-gold-dark)] hover:underline font-semibold">{t('shop.clearSearch')}</Link>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {products.map(product => <ProductCard key={product.id} product={product} />)}
        </div>

        {/* Bundle & Save: shampoo + mask together for less */}
        {deal && (
          <ScrollReveal direction="up" className="mt-16">
            <BundleOffer deal={deal} />
          </ScrollReveal>
        )}

        {/* Teasers: announced but not yet orderable */}
        {teasers.length > 0 && !query && (
          <div className="mt-20">
            <div className="flex items-center gap-4 mb-8">
              <div className="flex-1 h-px bg-[var(--sf-gold)]/30" />
              <span className="lux-eyebrow">{t('shop.comingSoon')}</span>
              <div className="flex-1 h-px bg-[var(--sf-gold)]/30" />
            </div>
            <p className="text-center text-[var(--sf-text-muted)] text-sm mb-10 max-w-md mx-auto">{t('shop.comingSoonDesc')}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {teasers.map(product => {
                const text = productText(product, locale)
                return (
                  <div key={product.id} className="lux-card overflow-hidden select-none">
                    <div className="relative aspect-[4/5]">
                      {product.images?.[0] ? (
                        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,#FBF8F1,#EDE4D2)]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={product.images[0]}
                            alt={text.title}
                            className={/cutout/.test(product.images[0])
                              ? 'absolute inset-0 w-full h-full object-contain p-10 pb-16 drop-shadow-[0_18px_22px_rgba(20,39,24,0.22)]'
                              : 'absolute inset-0 w-full h-full object-cover'}
                          />
                        </div>
                      ) : (
                        <ProductVisual alt={text.title} icon={text.icon} label={text.title} className="grayscale-[40%] opacity-90" />
                      )}
                      <span className="absolute bottom-5 inset-x-0 mx-auto w-max z-10 bg-[var(--sf-ivory)]/90 backdrop-blur text-[var(--sf-text)] text-xs px-4 py-2 rounded-full">
                        <EmojiIcon emoji="🔒" /> {t('shop.notAvailable')}
                      </span>
                    </div>
                    <div className="p-7">
                      <p className="text-[10px] uppercase tracking-[0.22em] text-[var(--sf-gold-dark)] mb-2">{t('shop.comingSoon')}</p>
                      <h3 className="text-2xl text-[var(--sf-text)] mb-1" style={{ fontFamily: 'var(--sf-font-display)' }}>{text.title}</h3>
                      {text.tagline && <p className="text-xs italic text-[var(--sf-gold-dark)] mb-3">{text.tagline}</p>}
                      <p className="text-[var(--sf-text-muted)] text-sm line-clamp-3 mb-4">{text.description}</p>
                      {(product.salePrice ?? product.price) > 0 && (
                        <p className="text-xl text-[var(--sf-text-muted)]" style={{ fontFamily: 'var(--sf-font-display)' }}>{formatPrice(product.salePrice ?? product.price)}</p>
                      )}
                      {waDigits ? (
                        <>
                          <a
                            href={reserveHref(text.title)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-5 w-full lux-btn lux-btn-emerald"
                          >
                            <MessageCircle className="w-4 h-4" aria-hidden="true" />
                            {bi(ar, 'Reserve on WhatsApp', 'احجز عبر واتساب')}
                          </a>
                          <p className="mt-2.5 text-[11px] text-center text-[var(--sf-text-muted)]">
                            {bi(ar, 'No payment now — we will contact you as soon as it launches.', 'بدون دفع الآن — نتواصل معك فور إطلاقه.')}
                          </p>
                        </>
                      ) : (
                        <button disabled className="mt-5 w-full lux-btn lux-btn-ghost opacity-60 cursor-not-allowed">{t('shop.notifyMe')}</button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Routine */}
        <div className="mt-20 relative overflow-hidden rounded-[var(--sf-radius-card)] lux-forest text-[#F7F4EC] p-10 sm:p-14 text-center">
          <p className="lux-eyebrow on-dark mb-5">{t('shop.routineEyebrow')}</p>
          <h3 className="lux-display text-[2.4rem] sm:text-[3rem] text-[#F7F4EC] mb-4">{t('shop.routineTitle')}</h3>
          <p className="text-[#F1ECDF]/70 mb-8 max-w-xl mx-auto">{t('shop.routineDesc')}</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center flex-wrap">
            {products.slice(0, 3).map(p => (
              <Link key={p.id} href={`/products/${p.slug}`} className="lux-btn lux-btn-ghost-light">
                {productText(p, locale).title}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
