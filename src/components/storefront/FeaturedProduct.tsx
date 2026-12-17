'use client'
import { useLanguage, useTr } from '@/lib/i18n'
import Link from 'next/link'
import { useState } from 'react'
import { Star, Calendar, Shield, Truck, Banknote, Zap, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useCartStore } from '@/store/cart'
import { flyToCart } from '@/lib/fly-to-cart'
import { formatPrice, getDeliveryWindow } from '@/lib/utils'
import { ScrollReveal } from '@/components/ui/scroll-reveal'
import type { Product } from '@/types'

const FEATURED: Product = {
  id: 'featured-stemuvita',
  slug: 'stemuvita',
  title: 'Stemuvita Restore & Growth Shampoo',
  description: 'Plant-based scalp cleanser powered by botanical stem cell technology.',
  price: 100,
  salePrice: 49,
  stock: 47,
  images: ['/images/brand/stemuvita-flatlay-green.webp'],
  featured: true,
  active: true,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
}

const CARD_PAYMENTS = Boolean(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY)

export function FeaturedProduct() {
  const { addItem, openCart } = useCartStore()
  const [added, setAdded] = useState(false)

  function handleAdd(e: React.MouseEvent<HTMLButtonElement>) {
    addItem(FEATURED, 1, { open: false })
    setAdded(true)
    setTimeout(() => setAdded(false), 2200)
    void flyToCart(e.currentTarget, FEATURED.images?.[0]).then(() => setTimeout(openCart, 250))
  }
  const { locale, t } = useLanguage()
  const ar = locale === 'ar'
  const tr = useTr()

  return (
    <section className="py-28 lux-paper overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Heading */}
        <ScrollReveal className="text-center mb-14">
          <p className="lux-eyebrow mb-6">
            {tr('Bestseller')}
          </p>
          <h2
            className="lux-display text-[2.6rem] sm:text-[3.5rem] text-[var(--sf-text)]"
            style={{ fontFamily: 'var(--sf-font-display)' }}
          >
            {ar ? t('featuredProduct.heading') : 'Start Your Routine Today'}
          </h2>
        </ScrollReveal>

        <div className="lux-card !transform-none overflow-hidden max-w-5xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2">
            {/* Product image — slides from left */}
            <ScrollReveal direction="left" className="relative min-h-[460px] overflow-hidden group">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={FEATURED.images[0]}
                alt={tr(FEATURED.title)}
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-[1.6s] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_55%,rgba(8,23,17,0.75)_100%)]" />
              <div className="absolute top-5 left-5 rounded-full bg-[var(--sf-ink)]/70 backdrop-blur-md border border-[var(--sf-gold)]/40 px-3.5 py-1.5 text-[10px] uppercase tracking-[0.25em] text-[var(--sf-gold-light)]">
                {tr('Bestseller')}
              </div>
              <div className="absolute bottom-6 left-6 right-6 flex items-end justify-between">
                <p className="text-[#F7F4EC] text-2xl" style={{ fontFamily: 'var(--sf-font-display)' }}>Stemuvita</p>
                <p className="text-[10px] uppercase tracking-[0.25em] text-[#F7F4EC]/70">{tr('Restore & Growth')}</p>
              </div>
            </ScrollReveal>

            {/* Info — slides from right */}
            <ScrollReveal direction="right" className="p-8 sm:p-10">
              {/* Urgency ticker */}
              <div className="inline-flex items-center gap-2 bg-[var(--sf-ink)] border border-[var(--sf-gold)]/40 rounded-full px-3.5 py-1.5 text-[10px] uppercase tracking-[0.2em] font-semibold text-[var(--sf-gold-light)] mb-5">
                <Zap className="w-3 h-3 text-[var(--sf-gold)] fill-[var(--sf-gold)]" />
                {tr('SELLING OUT FAST — 93% SOLD')}
              </div>

              <h3 className="lux-display text-[2.2rem] text-[var(--sf-text)] mb-2">{tr(FEATURED.title)}</h3>

              {/* Rating */}
              <div className="flex items-center gap-2 mb-4">
                <div className="flex gap-0.5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="w-4 h-4 text-amber-400 fill-amber-400" />
                  ))}
                </div>
                <span className="text-sm text-gray-500">{tr('(1,247 reviews)')}</span>
              </div>

              <p className="text-[var(--sf-text-muted)] text-sm leading-relaxed mb-6">
                {tr(FEATURED.description)} {tr('Zero harsh sulfates, no parabens — just pure plant science.')}
              </p>

              {/* Price */}
              <div className="flex items-baseline gap-3 mb-6">
                <span className="text-5xl font-light text-[var(--sf-text)]" style={{ fontFamily: 'var(--sf-font-display)' }}>
                  {formatPrice(FEATURED.salePrice!)}
                </span>
                <span className="text-xl text-gray-400 line-through">
                  {formatPrice(FEATURED.price)}
                </span>
                <span className="bg-[var(--sf-gold)] text-[var(--sf-ink)] text-[10px] tracking-[0.12em] font-bold px-2.5 py-0.5 rounded-full">
                  {tr('51% OFF')}
                </span>
              </div>

              {/* Delivery window */}
              <div className="flex items-center gap-2 text-sm text-[var(--sf-text-muted)] mb-6 p-3 bg-[var(--sf-bg)] rounded-xl">
                <Calendar className="w-4 h-4 text-[var(--sf-primary)]" />
                <span>
                  <strong>{getDeliveryWindow(locale)}</strong> {tr('if ordered now')}
                </span>
              </div>

              {/* Trust badges */}
              <div className="flex flex-wrap gap-3 mb-7">
                {[
                  { icon: Truck, label: 'Free Shipping' },
                  { icon: Shield, label: 'Safe & Natural' },
                  { icon: Banknote, label: 'Cash on Delivery' },
                ].map(({ icon: Icon, label }) => (
                  <div key={label} className="flex items-center gap-1.5 text-xs text-[var(--sf-text-muted)]">
                    <Icon className="w-3.5 h-3.5 text-[var(--sf-primary)]" />
                    {tr(label)}
                  </div>
                ))}
              </div>

              {/* Actions */}
              <div className="space-y-3">
                <button
                  className={`lux-btn w-full ${added ? 'lux-btn-gold' : 'lux-btn-emerald'}`}
                  onClick={handleAdd}
                >
                  {added ? (
                    <><CheckCircle2 className="w-4 h-4 lux-check-draw" /> <span className="lux-added-in">{t('shop.added')}</span></>
                  ) : (
                    <>{tr('Add to Cart —')} {formatPrice(FEATURED.salePrice!)}</>
                  )}
                </button>
                <Link
                  href="/products/stemuvita"
                  className="lux-btn lux-btn-ghost w-full text-[var(--sf-text)] border-[var(--sf-gold)]/50 hover:border-[var(--sf-gold)]"
                >
                  {tr('View Full Details')}
                </Link>
              </div>

              {/* Only methods the shop really offers: wallets appear once Stripe is configured. */}
              <div className="mt-4 text-center text-xs text-[var(--sf-text-muted)]">
                {CARD_PAYMENTS
                  ? tr('Also available at checkout: Apple Pay & Google Pay')
                  : tr('Pay at checkout with Whish or cash on delivery')}
              </div>
            </ScrollReveal>
          </div>
        </div>
      </div>
    </section>
  )
}
