'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { AmbientVideo } from '@/components/ui/AmbientVideo'
import { useParams } from 'next/navigation'
import {
  Star, ShieldCheck, Truck, RefreshCw, ChevronRight,
  Minus, Plus, Share2, CheckCircle2, Loader2, Clock,
} from 'lucide-react'
import { useCartStore } from '@/store/cart'
import { flyToCart } from '@/lib/fly-to-cart'
import { formatPrice } from '@/lib/utils'
import type { Product } from '@/types'
import { WishlistButton } from '@/components/storefront/WishlistButton'
import { EmojiIcon } from '@/components/ui/EmojiIcon'
import { ProductVisual } from '@/components/storefront/ProductVisual'
import { GalleryStage } from '@/components/storefront/GalleryStage'
import { ProductCard } from '../ProductCard'
import { useLanguage } from '@/lib/i18n'
import { CATALOG, FALLBACK_PRODUCTS, isPreOrder, productText, sortCollection } from '@/lib/catalog'
import { bundleDeal, dealsContaining } from '@/lib/bundles'
import { BundleOffer } from '@/components/storefront/BundleOffer'
import { CartThumb } from '@/components/storefront/CartItemTitle'
import { HygieneNotice } from '@/components/storefront/HygieneNotice'
import { bi, loc } from '@/lib/i18n/texts'

/** Products with a monthly subscription plan (same list as the /subscribe page). */
const SUBSCRIBABLE = new Set(['stemuvita', 'stemuvita-leave-in-mask', 'stemuvita-duo'])
const SUB_DISCOUNT = 0.15

interface ReviewData {
  id: string
  authorName: string
  rating: number
  title: string
  body: string
  verified: boolean
  createdAt: string
}

/** JSON for a <script type="application/ld+json"> tag: "<" escaped so text cannot close the tag. */
function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c')
}

function StarRow({ rating, size = 'sm' }: { rating: number; size?: 'sm' | 'lg' }) {
  const sz = size === 'lg' ? 'w-5 h-5' : 'w-4 h-4'
  return (
    <div className="flex gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={`${sz} ${i < rating ? 'text-amber-400 fill-amber-400' : 'text-gray-200 fill-gray-200'}`}
        />
      ))}
    </div>
  )
}

function RatingBar({ label, pct }: { label: string; pct: number }) {
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="w-12 text-gray-500 text-right">{label}</span>
      <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
        <div className="h-full bg-[var(--sf-gold)] rounded-full" style={{ width: `${pct}%` }} />
      </div>
      <span className="w-6 text-gray-400">{pct}%</span>
    </div>
  )
}

type SideMediaItem = { video?: string; image: string; alt?: { en: string; ar: string } }

/** Photo or short clip in a gold-ringed portrait frame beside a tab's text. */
function SideMedia({ media, locale }: { media: SideMediaItem; locale: string }) {
  return (
    <div className={`relative mx-auto w-full max-w-[260px] ${media.video ? 'aspect-[9/16]' : 'aspect-[2/3]'} rounded-[var(--sf-radius-card)] overflow-hidden ring-1 ring-[var(--sf-accent)]/40 shadow-lg`}>
      {media.video ? (
        <AmbientVideo src={media.video} poster={media.image} className="absolute inset-0 w-full h-full object-cover" />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={media.image} alt={media.alt ? media.alt[locale === 'ar' ? 'ar' : 'en'] : ''} loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
      )}
    </div>
  )
}

/** Photo shown beside the description. */
const DESCRIPTION_MEDIA: Record<string, SideMediaItem> = {
  'stemuvita-serum': { image: '/images/brand/serum-braid.webp', alt: { en: 'Long braided hair tied with a ribbon', ar: 'شعر طويل مضفور ومربوط بشريطة' } },
}

/** Photo or short clip shown next to the how-to steps. */
const HOW_TO_MEDIA: Record<string, SideMediaItem> = {
  stemuvita: { image: '/images/brand/shampoo-lather.webp', alt: { en: 'Lathering shampoo into the scalp', ar: 'تدليك الشامبو في فروة الرأس' } },
  'stemuvita-leave-in-mask': { video: '/videos/mask-apply.mp4', image: '/videos/mask-apply-poster.webp' },
  'stemuvita-duo': { video: '/videos/hair-brush.mp4', image: '/videos/hair-brush-poster.webp' },
}

/** "Only a few left" shows only at or below this real stock level. */
const LOW_STOCK = 20

export default function ProductPage() {
  const params = useParams()
  const slug = params?.slug as string
  const { addItem } = useCartStore()
  const { locale, t } = useLanguage()

  // Live product from DB (falls back to static if API unavailable)
  const [dbProduct, setDbProduct] = useState<Product | null>(null)
  const [dbRelated, setDbRelated] = useState<Product[]>([])
  useEffect(() => {
    fetch('/api/products')
      .then(r => r.json())
      .then((all: Product[]) => {
        const found = all.find((p: Product) => p.slug === slug)
        if (found) setDbProduct(found)
        setDbRelated(all.filter((p: Product) => p.slug !== slug))
      })
      .catch(() => {})
  }, [slug])

  const product = dbProduct ?? FALLBACK_PRODUCTS.find((p) => p.slug === slug)
  const entry    = CATALOG[slug]
  const details  = {
    story:       loc(entry?.story, locale) ?? '',
    benefits:    loc(entry?.benefits, locale) ?? [],
    ingredients: loc(entry?.ingredients, locale) ?? [],
    howToUse:    loc(entry?.howToUse, locale) ?? [],
    faqs:        loc(entry?.faqs, locale) ?? [],
  }
  const related  = sortCollection(dbRelated.length > 0 ? dbRelated : FALLBACK_PRODUCTS.filter((p) => p.slug !== slug))
  const relatedProducts = related.filter((p) => !p.isBundle)
  // All products, for working out bundle prices: live ones once loaded, else the built-in ones.
  const pool: Product[] = dbRelated.length > 0 ? [...(dbProduct ? [dbProduct] : []), ...dbRelated] : FALLBACK_PRODUCTS
  // On a bundle's own page: what's inside and what it saves. Elsewhere: bundles this product is part of.
  const ownDeal    = product?.isBundle ? bundleDeal(product, pool) : null
  const bundleDeals = product && !product.isBundle ? dealsContaining(product, pool) : []

  const [activeImage, setActiveImage] = useState(0)
  const [qty, setQty] = useState(1)
  const [added, setAdded] = useState(false)
  const [activeTab, setActiveTab] = useState<'description' | 'ingredients' | 'how-to' | 'faq'>('description')
  const [openFaq, setOpenFaq] = useState<number | null>(null)
  const [reviews, setReviews] = useState<ReviewData[]>([])
  const [reviewsLoading, setReviewsLoading] = useState(true)
  const [showReviewForm, setShowReviewForm] = useState(false)
  const [reviewForm, setReviewForm] = useState({ name: '', email: '', rating: 5, title: '', body: '' })
  const [reviewSubmitting, setReviewSubmitting] = useState(false)
  const [reviewSubmitted, setReviewSubmitted] = useState(false)
  const [reviewError, setReviewError] = useState(false)
  const [subscriptionsEnabled, setSubscriptionsEnabled] = useState(true)
  const [purchase, setPurchase] = useState<'once' | 'sub' | 'duo'>('once')
  const [subBusy, setSubBusy] = useState(false)
  const [subError, setSubError] = useState<string | null>(null)
  useEffect(() => {
    if (!slug) return
    fetch(`/api/reviews/${slug}`)
      .then((r) => r.json())
      .then((data) => { setReviews(Array.isArray(data) ? data : []); setReviewsLoading(false) })
      .catch(() => setReviewsLoading(false))
  }, [slug])
  // Stars tapped elsewhere (?stars=4) open the review form with that rating.
  useEffect(() => {
    const n = Number(new URLSearchParams(window.location.search).get('stars'))
    if (!Number.isInteger(n) || n < 1 || n > 5) return
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setReviewForm(f => ({ ...f, rating: n }))
    setShowReviewForm(true)
  }, [])
  useEffect(() => {
    fetch('/api/settings')
      .then((r) => r.json())
      .then((d: Record<string, string>) => setSubscriptionsEnabled(d.subscriptionsEnabled !== 'false'))
      .catch(() => {})
  }, [])

  if (!product) {
    return (
      <div className="min-h-screen bg-[#f8f9f4] flex items-center justify-center">
        <div className="text-center">
          <p className="text-6xl mb-4 text-[var(--sf-gold-dark)]"><EmojiIcon emoji="🌿" /></p>
          <h1 className="lux-display text-3xl text-[var(--sf-text)] mb-2">{t('shop.notFound')}</h1>
          <Link href="/products" className="text-[var(--sf-gold-dark)] underline">{t('shop.browseAll')}</Link>
        </div>
      </div>
    )
  }

  const activePrice = product.salePrice ?? product.price
  // A bundle is compared with its products bought separately; other products with their regular price.
  const compareAt = ownDeal ? ownDeal.separately : product.salePrice ? product.price : null
  const discount = compareAt && compareAt > activePrice ? Math.round(((compareAt - activePrice) / compareAt) * 100) : 0
  const avgRating = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0
  const displayRating = avgRating
  const reviewCount = reviews.length
  const outOfStock = (ownDeal ? ownDeal.stock : product.stock) <= 0
  const preOrder = isPreOrder(product)
  // Rating badges only where there are real customer reviews.
  const showRating = !preOrder && reviews.length > 0
  const text = productText(product, locale)
  const ar = locale === 'ar'
  const canSubscribe = subscriptionsEnabled && !outOfStock && !preOrder && SUBSCRIBABLE.has(product.slug)
  const isSub = canSubscribe && purchase === 'sub'
  // The set this product belongs to (e.g. the Duo), offered as a third choice.
  const duoDeal = !preOrder && !outOfStock ? (bundleDeals.find((d) => d.stock > 0) ?? null) : null
  const isDuo = !!duoDeal && purchase === 'duo'
  const showPicker = canSubscribe || !!duoDeal
  const subPrice = Math.round(activePrice * (1 - SUB_DISCOUNT) * 100) / 100

  async function handleSubscribe() {
    if (subBusy) return
    setSubBusy(true)
    setSubError(null)
    try {
      const res = await fetch('/api/subscription/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productSlug: product!.slug }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.url) {
        setSubError(bi(ar, 'Subscriptions are not available right now. You can buy once instead, or message us on WhatsApp.', 'الاشتراك غير متاح حاليًا. يمكنك الشراء لمرة واحدة أو مراسلتنا عبر واتساب.'))
        return
      }
      window.location.assign(data.url)
    } catch {
      setSubError(bi(ar, 'Network error. Please try again.', 'خطأ في الاتصال. يرجى المحاولة مرة أخرى.'))
    } finally {
      setSubBusy(false)
    }
  }

  function handleAddToCart(e: React.MouseEvent<HTMLButtonElement>) {
    if (outOfStock) return
    // Button turns into a gold check, the bottle flies to the cart icon, then the drawer opens.
    const item = isDuo ? duoDeal!.bundle : product!
    addItem(item, qty, { open: false })
    setAdded(true)
    setTimeout(() => setAdded(false), 2200)
    const img = isDuo ? item.images?.[0] : product!.images?.[activeImage] ?? product!.images?.[0]
    void flyToCart(e.currentTarget, img).then(() => {
      setTimeout(() => useCartStore.getState().openCart(), 250)
    })
  }

  async function submitReview(e: React.FormEvent) {
    e.preventDefault()
    setReviewSubmitting(true)
    setReviewError(false)
    try {
      const res = await fetch('/api/reviews/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productSlug: slug,
          authorName: reviewForm.name,
          authorEmail: reviewForm.email,
          rating: reviewForm.rating,
          title: reviewForm.title,
          body: reviewForm.body,
        }),
      })
      if (!res.ok) throw new Error('review not saved')
      setReviewSubmitted(true)
      setShowReviewForm(false)
    } catch { setReviewError(true) }
    finally { setReviewSubmitting(false) }
  }

  // Share of each star rating, from real reviews only.
  const ratingDist = [5, 4, 3, 2, 1].map((n) => ({
    label: `${n} ★`,
    pct: reviews.length ? Math.round((reviews.filter((r) => r.rating === n).length / reviews.length) * 100) : 0,
  }))

  const displayReviews = reviews

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://www.cellavivalab.com'
  const productUrl = `${appUrl}/products/${slug}`

  const productSchema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    description: product.description,
    url: productUrl,
    sku: slug,
    ...(product.images?.length ? { image: product.images.map((src) => new URL(src, appUrl).href) } : {}),
    brand: { '@type': 'Brand', name: 'Stemuvita' },
    offers: {
      '@type': 'Offer',
      price: activePrice,
      priceCurrency: 'USD',
      availability: preOrder ? 'https://schema.org/PreOrder' : product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      url: productUrl,
      itemCondition: 'https://schema.org/NewCondition',
      seller: { '@type': 'Organization', name: 'CELLAVIVA LAB' },
    },
    ...(showRating ? { aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: displayRating.toFixed(1),
      reviewCount: reviewCount,
      bestRating: '5',
      worstRating: '1',
    } } : {}),
  }

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: appUrl },
      { '@type': 'ListItem', position: 2, name: 'Products', item: `${appUrl}/products` },
      { '@type': 'ListItem', position: 3, name: product.title, item: productUrl },
    ],
  }

  const faqSchema = details.faqs.length > 0 ? {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: details.faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  } : null

  return (
    <div className="min-h-screen bg-[#f8f9f4]">
      {/* JSON-LD structured data */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(productSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema) }} />
      {faqSchema && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(faqSchema) }} />}

      {/* Breadcrumb */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <nav className="flex items-center gap-2 text-xs text-gray-400">
          <Link href="/" className="hover:text-[var(--sf-primary)]">{t('shop.home')}</Link>
          <ChevronRight className="w-3 h-3 rtl:rotate-180" />
          <Link href="/products" className="hover:text-[var(--sf-primary)]">{t('shop.products')}</Link>
          <ChevronRight className="w-3 h-3 rtl:rotate-180" />
          <span className="text-gray-600 font-medium">{text.title}</span>
        </nav>
      </div>

      {/* Main product section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16">

          {/* LEFT: Product visual */}
          <div className="space-y-4">
            <div className="relative aspect-square bg-gradient-to-br from-[var(--sf-accent-light)] to-[#C9D8C9] rounded-[var(--sf-radius-card)] overflow-hidden flex items-center justify-center ring-1 ring-[var(--sf-gold)]/25 shadow-[0_40px_80px_-50px_rgba(8,23,17,0.5)]">
              {preOrder ? (
                <div className="absolute top-5 start-5 z-10 lux-btn-gold lux-shimmer text-[var(--sf-ink)] text-[10px] uppercase tracking-[0.25em] font-semibold rounded-full px-3.5 py-1.5">
                  {t('shop.preOrder')}
                </div>
              ) : product.featured && (
                <div className="absolute top-5 start-5 z-10 bg-[var(--sf-ink)]/75 backdrop-blur-md border border-[var(--sf-gold)]/40 text-[var(--sf-gold-light)] text-[10px] uppercase tracking-[0.25em] rounded-full px-3.5 py-1.5">
                  {t('shop.bestseller')}
                </div>
              )}
              {discount > 0 && (
                <div className="absolute top-5 end-5 z-10 bg-[var(--sf-gold)] text-[var(--sf-ink)] text-[10px] tracking-[0.15em] font-bold rounded-full px-3 py-1.5">
                  {t('shop.off', { pct: discount })}
                </div>
              )}

              <GalleryStage images={product.images} active={activeImage} onChange={setActiveImage} alt={text.title} icon={text.icon} label={text.title} rtl={locale === 'ar'} />

              {/* Floating badges */}
              {showRating && (<>
              <div className="absolute bottom-5 start-5 z-10 bg-white/90 backdrop-blur-sm rounded-2xl px-3 py-2 shadow-sm">
                <div className="flex items-center gap-1.5">
                  <StarRow rating={5} />
                  <span className="text-xs font-bold text-gray-700">{displayRating.toFixed(1)}</span>
                </div>
                <p className="text-[10px] text-gray-500 mt-0.5">{t('shop.reviews', { count: reviewCount.toLocaleString() })}</p>
              </div>
              <div className="absolute bottom-5 end-5 z-10 bg-[var(--sf-primary-dark)]/90 backdrop-blur-sm rounded-2xl px-3 py-2 text-white shadow-sm text-center">
                <p className="text-xs font-black">94%</p>
                <p className="text-[10px] text-white/70">{t('shop.sawResults')}</p>
              </div>
              </>)}
            </div>

            {/* Thumbnail strip — only shown when product has multiple images */}
            {product.images && product.images.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-1">
                {product.images.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveImage(idx)}
                    className={`flex-shrink-0 w-16 h-16 rounded-xl overflow-hidden border-2 transition-all ${
                      activeImage === idx ? 'border-[var(--sf-gold)] scale-105 shadow-[0_8px_20px_-10px_rgba(197,164,109,0.8)]' : 'border-gray-200 opacity-70 hover:opacity-100 hover:border-[var(--sf-gold)]'
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img} alt={`${text.title} ${idx + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}

            {/* Trust row */}
            <div className="grid grid-cols-3 gap-3">
              {[
                { icon: '🚚', label: t('shop.freeShipping'), sub: t('shop.freeShippingSub') },
                { icon: '🛡️', label: t('shop.returns'), sub: t('shop.returnsSub') },
                { icon: '🌿', label: t('shop.plantBased'), sub: t('shop.plantBasedSub') },
              ].map((t) => (
                <div key={t.label} className="bg-white rounded-2xl p-3 text-center border border-gray-100">
                  <p className="text-xl mb-1"><EmojiIcon emoji={t.icon} /></p>
                  <p className="text-xs font-bold text-gray-800">{t.label}</p>
                  <p className="text-[10px] text-gray-400">{t.sub}</p>
                </div>
              ))}
            </div>
          </div>

          {/* RIGHT: Product info + ATC */}
          <div className="flex flex-col gap-6">
            {/* Title + rating */}
            <div>
              <p className="text-[var(--sf-gold-dark)] font-semibold text-xs uppercase tracking-widest mb-2">
                {preOrder ? `${t('shop.preOrder')} · ${t('shop.comingSoon')}` : text.tagline || t('shop.clinicallyProven')}
              </p>
              <h1 className={`lux-display text-[2.6rem] sm:text-[3.2rem] text-[var(--sf-text)] ${text.size ? 'mb-2' : 'mb-4'}`}>{text.title}</h1>
              {text.size && (
                <p className="mb-4 text-sm tracking-[0.08em] text-[var(--sf-text-muted)]" dir="auto">{text.size}</p>
              )}
              {showRating && <div className="flex items-center gap-3">
                <StarRow rating={Math.round(displayRating)} size="lg" />
                <span className="text-sm font-bold text-gray-700">{displayRating.toFixed(1)}</span>
                <a href="#reviews" className="text-sm text-[var(--sf-primary)] hover:underline">
                  {t('shop.reviews', { count: reviewCount.toLocaleString() })}
                </a>
              </div>}
              <p className="mt-4 text-[var(--sf-text-muted)] leading-relaxed">{text.description}</p>
            </div>

            {/* Price */}
            <div className="flex items-baseline gap-4">
              <span className="text-5xl font-light text-[var(--sf-text)]" style={{ fontFamily: 'var(--sf-font-display)' }}>{formatPrice(activePrice)}</span>
              {compareAt && compareAt > activePrice && (
                <>
                  <span className="text-xl text-gray-400 line-through">{formatPrice(compareAt)}</span>
                  <span className="border border-[var(--sf-gold)]/60 text-[var(--sf-gold-dark)] text-[11px] tracking-[0.12em] uppercase font-semibold px-3 py-1 rounded-full">
                    {t('shop.save', { amount: formatPrice(compareAt - activePrice) })}
                  </span>
                </>
              )}
            </div>

            {/* Bundle: what's inside, each with its own price */}
            {ownDeal && (
              <div className="rounded-2xl border border-[var(--sf-gold)]/30 bg-[var(--sf-ivory)] p-4">
                <p className="text-[10px] uppercase tracking-[0.24em] text-[var(--sf-gold-dark)] font-semibold mb-3">
                  {bi(locale === 'ar', 'In this set', 'تحتوي المجموعة على')}
                </p>
                <div className="space-y-2.5">
                  {ownDeal.components.map((c) => (
                    <Link key={c.id} href={`/products/${c.slug}`} className="flex items-center gap-3 group">
                      <CartThumb product={c} className="w-11 h-11 rounded-xl" />
                      <span className="flex-1 text-sm text-[var(--sf-text)] group-hover:text-[var(--sf-gold-dark)] transition-colors">{productText(c, locale).title}</span>
                      <span className="text-sm text-[var(--sf-text-muted)]">{formatPrice(c.salePrice ?? c.price)}</span>
                    </Link>
                  ))}
                </div>
                <p className="mt-3 pt-3 border-t border-[var(--sf-gold)]/20 text-sm text-[var(--sf-gold-dark)]">
                  {bi(locale === 'ar', 'You save {0} compared to buying separately', 'توفّر {0} مقارنةً بالشراء منفصلًا', [formatPrice(ownDeal.savings)])}
                </p>
              </div>
            )}

            {/* Key benefits */}
            <ul className="space-y-2">
              {details.benefits.map((b) => (
                <li key={b} className="flex items-start gap-2.5 text-sm text-gray-600">
                  <CheckCircle2 className="w-4 h-4 text-[var(--sf-gold-dark)] flex-shrink-0 mt-0.5" />
                  {b}
                </li>
              ))}
            </ul>

            {/* Stock warning */}
            {preOrder && !outOfStock ? (
              <div className="text-sm border border-[var(--sf-gold)]/40 rounded-2xl px-4 py-3.5 bg-[var(--sf-ivory)]">
                <p className="font-semibold text-[var(--sf-gold-dark)] mb-2">
                  <Clock className="inline w-4 h-4 -mt-0.5 me-1" /> {t('shop.preOrderTitle')}
                </p>
                <ul className="space-y-1.5 text-[var(--sf-text-muted)]">
                  {(['shop.preOrderPerk1', 'shop.preOrderPerk2', 'shop.preOrderPerk3'] as const).map((k) => (
                    <li key={k} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0 text-[var(--sf-gold-dark)]" /> {t(k)}
                    </li>
                  ))}
                </ul>
              </div>
            ) : outOfStock ? (
              <p className="text-sm font-semibold text-gray-400">
                {t('shop.outOfStock')}
              </p>
            ) : (
              <p className="text-sm font-semibold text-[var(--sf-gold-dark)]">
                <EmojiIcon emoji="⚡" /> {t((ownDeal ? ownDeal.stock : product.stock) <= LOW_STOCK ? 'shop.lowStock' : 'shop.inStockNow')}
              </p>
            )}

            {/* Purchase type: one-time, subscribe & save, or the Duo set */}
            {showPicker && (
              <div role="radiogroup" aria-label={bi(ar, 'Purchase option', 'طريقة الشراء')} className="space-y-2.5">
                {([
                  {
                    id: 'once' as const,
                    title: bi(ar, 'One-time purchase', 'شراء لمرة واحدة'),
                    sub: bi(ar, 'No commitment · Pay with Whish or cash on delivery', 'بدون التزام · ادفع عبر Whish أو نقدًا عند الاستلام'),
                    price: formatPrice(activePrice),
                    was: null as string | null,
                  },
                  ...(canSubscribe ? [{
                    id: 'sub' as const,
                    title: t('shop.subscribe'),
                    sub: bi(ar, 'Delivered every 30 days · Cancel anytime · Free delivery', 'يُوصَل كل 30 يومًا · ألغِ في أي وقت · توصيل مجاني'),
                    price: `${formatPrice(subPrice)}${bi(ar, ' / month', ' / شهريًا')}`,
                    was: formatPrice(activePrice) as string | null,
                  }] : []),
                  ...(duoDeal ? [{
                    id: 'duo' as const,
                    title: productText(duoDeal.bundle, locale).title,
                    sub: bi(ar, '{0} · save {1}', '{0} · وفّر {1}', [duoDeal.components.map((c) => productText(c, locale).title).join(' + '), formatPrice(duoDeal.savings)]),
                    price: formatPrice(duoDeal.price),
                    was: formatPrice(duoDeal.separately) as string | null,
                  }] : []),
                ]).map((o) => {
                  const on = purchase === o.id
                  return (
                    <button
                      key={o.id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => { setPurchase(o.id); setSubError(null) }}
                      className={`w-full text-start flex items-center gap-3.5 rounded-2xl border px-4 py-3.5 transition-all duration-300 ${
                        on
                          ? 'border-[var(--sf-gold)] bg-[var(--sf-accent-light)] shadow-[0_10px_30px_-18px_rgba(16,35,26,0.45)]'
                          : 'border-[var(--sf-border)] bg-white hover:border-[var(--sf-gold)]/60'
                      }`}
                    >
                      <span className={`flex-shrink-0 w-5 h-5 rounded-full border-2 flex items-center justify-center ${on ? 'border-[var(--sf-primary)]' : 'border-gray-300'}`}>
                        <span className={`w-2.5 h-2.5 rounded-full bg-[var(--sf-primary)] transition-transform duration-300 ${on ? 'scale-100' : 'scale-0'}`} />
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-[var(--sf-primary-dark)]">{o.title}</span>
                          {o.id === 'sub' && (
                            <span className="text-[10px] font-bold tracking-[0.1em] px-2 py-0.5 rounded-full bg-[var(--sf-gold)] text-[var(--sf-ink)]">{bi(ar, 'SAVE 15%', 'وفّر 15٪')}</span>
                          )}
                          {o.id === 'duo' && (
                            <span className="text-[10px] font-bold tracking-[0.1em] px-2 py-0.5 rounded-full bg-[var(--sf-primary-dark)] text-[var(--sf-gold-light)]">{bi(ar, 'BEST VALUE', 'أفضل قيمة')}</span>
                          )}
                        </span>
                        <span className="block text-xs text-[var(--sf-text-muted)] mt-0.5">{o.sub}</span>
                      </span>
                      <span className="text-end flex-shrink-0">
                        <span className="block text-sm font-bold text-[var(--sf-text)]">{o.price}</span>
                        {o.was && <span className="block text-[11px] text-[var(--sf-text-muted)] line-through">{o.was}</span>}
                      </span>
                    </button>
                  )
                })}
              </div>
            )}

            {/* Qty + ATC */}
            <div className="flex gap-3">
              <div className={`flex items-center border border-[var(--sf-gold)]/35 rounded-full overflow-hidden ${isSub ? 'hidden' : ''}`}>
                <button
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="px-4 py-3.5 text-gray-500 hover:bg-gray-50 transition-colors"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center font-bold text-gray-900">{qty}</span>
                <button
                  onClick={() => setQty((q) => q + 1)}
                  className="px-4 py-3.5 text-gray-500 hover:bg-gray-50 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                onClick={isSub ? () => void handleSubscribe() : handleAddToCart}
                disabled={outOfStock || subBusy}
                className={`lux-btn flex-1 ${
                  outOfStock
                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                    : added || preOrder
                    ? 'lux-btn-gold'
                    : 'lux-btn-emerald'
                }`}
              >
                {outOfStock ? (
                  t('shop.outOfStock')
                ) : isSub ? (
                  subBusy
                    ? <Loader2 className="w-4 h-4 animate-spin" />
                    : <><RefreshCw className="w-4 h-4" /> {bi(ar, 'Subscribe · {0}/month', 'اشترك · {0} شهريًا', [formatPrice(subPrice)])}</>
                ) : added ? (
                  <><CheckCircle2 className="w-4 h-4 lux-check-draw" /> <span className="lux-added-in">{t('shop.added')}</span></>
                ) : isDuo ? (
                  <>{bi(ar, 'Add the Set to Cart', 'أضف المجموعة إلى السلة')} · {formatPrice(duoDeal!.price * qty)}</>
                ) : (
                  <>{preOrder ? t('shop.preOrderNow') : t('shop.addToCart')} · {formatPrice(activePrice * qty)}</>
                )}
              </button>

              <WishlistButton slug={slug} className="p-3.5 rounded-2xl" />
            </div>

            <HygieneNotice variant="product" />

            {subError && <p className="text-xs text-red-600 -mt-3" role="alert">{subError}</p>}

            {/* Delivery estimate */}
            {!preOrder && <div className="flex items-center gap-2 text-sm text-gray-500 bg-white rounded-2xl border border-gray-100 px-4 py-3">
              <Truck className="w-4 h-4 text-[var(--sf-gold-dark)] flex-shrink-0" />
              <span>
                {t('shop.delivery')}{' '}
                <strong className="text-gray-800">
                  {new Date(Date.now() + 4 * 86400000).toLocaleDateString(locale === 'ar' ? 'ar' : 'en-GB', { day: 'numeric', month: 'short' })}
                  {' – '}
                  {new Date(Date.now() + 7 * 86400000).toLocaleDateString(locale === 'ar' ? 'ar' : 'en-GB', { day: 'numeric', month: 'short' })}
                </strong>
              </span>
            </div>}
          </div>
        </div>
      </div>

      {/* Sticky mobile ATC */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-100 px-4 py-3 flex gap-3 shadow-lg">
        <div className="flex-1">
          <p className="text-xs font-semibold text-gray-700 truncate">{isDuo ? productText(duoDeal!.bundle, locale).title : text.title}</p>
          <p className="text-lg font-black text-[var(--sf-primary)]">{formatPrice(isSub ? subPrice : isDuo ? duoDeal!.price : activePrice)}{isSub && <span className="text-xs font-semibold">{bi(ar, ' / month', ' / شهريًا')}</span>}</p>
        </div>
        <button
          onClick={isSub ? () => void handleSubscribe() : handleAddToCart}
          disabled={outOfStock || subBusy}
          className={`flex items-center gap-2 px-5 py-3 rounded-2xl text-sm font-bold transition-all flex-shrink-0 ${
            outOfStock ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : added || preOrder ? 'bg-[var(--sf-gold)] text-[var(--sf-ink)]' : 'bg-[var(--sf-primary-dark)] text-white'
          }`}
        >
          {outOfStock ? t('shop.outOfStock') : isSub ? (bi(ar, 'Subscribe', 'اشترك')) : added ? `${t('shop.addedShort')} ✓` : preOrder ? t('shop.preOrderNow') : t('shop.addToCart')}
        </button>
      </div>

      {/* Tabs */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8 lg:pb-16">
        <div className="border-b border-gray-200 mb-8">
          <div className="flex gap-6 overflow-x-auto">
            {([
              { id: 'description', label: t('shop.tabDescription'), show: true },
              { id: 'ingredients', label: t('shop.tabIngredients'), show: details.ingredients.length > 0 },
              { id: 'how-to', label: t('shop.tabHowTo'), show: details.howToUse.length > 0 },
              { id: 'faq', label: t('shop.tabFaq'), show: details.faqs.length > 0 },
            ] as const).filter((tab) => tab.show).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-4 text-sm font-semibold whitespace-nowrap border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-[var(--sf-primary)] text-[var(--sf-primary)]'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="max-w-3xl">
          {activeTab === 'description' && (
            <div className={DESCRIPTION_MEDIA[product.slug] ? 'grid gap-8 md:grid-cols-[1fr_260px] items-start' : ''}>
              <div className="text-[var(--sf-text-muted)] leading-relaxed">
                <p className="text-base leading-relaxed">{text.description}</p>
                {details.story && <p className="mt-4 text-sm">{details.story}</p>}
              </div>
              {DESCRIPTION_MEDIA[product.slug] && <SideMedia media={DESCRIPTION_MEDIA[product.slug]} locale={locale} />}
            </div>
          )}

          {activeTab === 'ingredients' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {details.ingredients.map((ing) => (
                <div key={ing.name} className="bg-white rounded-2xl border border-gray-100 p-4">
                  <p className="font-bold text-gray-900 text-sm">{ing.name}</p>
                  <p className="text-xs text-[var(--sf-gold-dark)] mt-0.5">{ing.benefit}</p>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'how-to' && (
            <div className={HOW_TO_MEDIA[product.slug] ? 'grid gap-8 md:grid-cols-[1fr_260px] items-start' : ''}>
              <ol className="space-y-4">
                {details.howToUse.map((step, i) => (
                  <li key={i} className="flex gap-4">
                    <div className="w-8 h-8 rounded-full bg-[var(--sf-accent-light)] text-[var(--sf-primary-dark)] flex items-center justify-center text-sm font-black flex-shrink-0">
                      {i + 1}
                    </div>
                    <p className="text-sm text-gray-600 pt-1.5">{step}</p>
                  </li>
                ))}
              </ol>
              {HOW_TO_MEDIA[product.slug] && <SideMedia media={HOW_TO_MEDIA[product.slug]} locale={locale} />}
            </div>
          )}

          {activeTab === 'faq' && (
            <div className="space-y-3">
              {details.faqs.map((faq, i) => (
                <div key={i} className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
                  <button
                    onClick={() => setOpenFaq(openFaq === i ? null : i)}
                    className="w-full flex items-center justify-between px-5 py-4 text-left"
                  >
                    <p className="text-sm font-bold text-gray-900">{faq.q}</p>
                    <ChevronRight className={`w-4 h-4 text-gray-400 flex-shrink-0 transition-transform ${openFaq === i ? 'rotate-90' : ''}`} />
                  </button>
                  {openFaq === i && (
                    <div className="px-5 pb-4">
                      <p className="text-sm text-gray-600 leading-relaxed">{faq.a}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Reviews section (not for pre-order products) */}
      {!preOrder && (
      <div id="reviews" className="bg-white border-t border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="flex items-center justify-between mb-10 flex-wrap gap-4">
            <div>
              <h2 className="lux-display text-[2.6rem] text-[var(--sf-text)]">{t('shop.customerReviews')}</h2>
              {showRating && <div className="flex items-center gap-2 mt-2">
                <StarRow rating={5} size="lg" />
                <span className="font-black text-gray-900">{displayRating.toFixed(1)}</span>
                <span className="text-gray-400 text-sm">{t('shop.basedOn', { count: reviewCount.toLocaleString() })}</span>
              </div>}
            </div>
            <button
              onClick={() => setShowReviewForm(true)}
              className="px-5 py-2.5 bg-[var(--sf-primary-dark)] text-white rounded-2xl text-sm font-semibold hover:bg-[var(--sf-primary)] transition-colors"
            >
              {t('shop.writeReview')}
            </button>
          </div>

          {/* Rating breakdown */}
          {reviews.length > 0 && <div className="max-w-xs mb-10 space-y-2">
            {ratingDist.map((r) => <RatingBar key={r.label} {...r} />)}
          </div>}

          {reviewsLoading ? (
            <div className="flex items-center gap-2 text-gray-400">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading reviews…
            </div>
          ) : displayReviews.length === 0 ? (
            <p className="text-sm text-[var(--sf-text-muted)]">{t('product.noReviews')}</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {displayReviews.map((r) => (
                <div key={r.id} className="bg-[#f8f9f4] rounded-2xl p-6">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <p className="font-bold text-gray-900 text-sm">{r.authorName}</p>
                      {r.verified && (
                        <div className="flex items-center gap-1 mt-0.5">
                          <ShieldCheck className="w-3 h-3 text-[var(--sf-gold-dark)]" />
                          <span className="text-[10px] text-[var(--sf-gold-dark)] font-semibold">Verified Purchase</span>
                        </div>
                      )}
                    </div>
                    <span className="text-xs text-gray-400">
                      {new Date(r.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </span>
                  </div>
                  <StarRow rating={r.rating} />
                  <p className="font-bold text-gray-900 text-sm mt-2">{r.title}</p>
                  <p className="text-sm text-gray-600 mt-1 leading-relaxed">{r.body}</p>
                </div>
              ))}
            </div>
          )}

          {reviewSubmitted && (
            <div className="mt-6 bg-[var(--sf-accent-light)] border border-[var(--sf-gold)]/30 rounded-2xl px-5 py-4 flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-[var(--sf-primary)]" />
              <p className="text-sm text-[var(--sf-primary-dark)] font-semibold">{bi(locale === 'ar', 'Thank you! Your review is pending approval.', 'شكرًا لك! سيظهر رأيك بعد مراجعته.')}</p>
            </div>
          )}

          {/* Review form modal */}
          {showReviewForm && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <div className="absolute inset-0 bg-black/50" onClick={() => setShowReviewForm(false)} />
              <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-lg p-8">
                <h3 className="text-xl font-black text-gray-900 mb-6">{bi(locale === 'ar', 'Write a Review', 'اكتب رأيك')}</h3>
                <form onSubmit={submitReview} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">{bi(locale === 'ar', 'Name *', 'الاسم *')}</label>
                      <input required value={reviewForm.name} onChange={(e) => setReviewForm({ ...reviewForm, name: e.target.value })}
                        className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--sf-gold)]" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">{bi(locale === 'ar', 'Email *', 'البريد الإلكتروني *')}</label>
                      <input required type="email" value={reviewForm.email} onChange={(e) => setReviewForm({ ...reviewForm, email: e.target.value })}
                        className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--sf-gold)]" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 uppercase mb-2">{bi(locale === 'ar', 'Rating *', 'التقييم *')}</label>
                    <div className="flex gap-2">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button key={n} type="button" onClick={() => setReviewForm({ ...reviewForm, rating: n })} aria-label={bi(locale === 'ar', '{0} out of 5 stars', '{0} من 5 نجوم', [n])}>
                          <Star className={`w-7 h-7 transition-colors ${n <= reviewForm.rating ? 'text-amber-400 fill-amber-400' : 'text-gray-200 fill-gray-200'}`} />
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">{bi(locale === 'ar', 'Review Title *', 'عنوان رأيك *')}</label>
                    <input required value={reviewForm.title} onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })}
                      placeholder={bi(locale === 'ar', 'Summarise your experience', 'لخّص تجربتك')}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--sf-gold)]" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">{bi(locale === 'ar', 'Your Review *', 'رأيك *')}</label>
                    <textarea required rows={4} value={reviewForm.body} onChange={(e) => setReviewForm({ ...reviewForm, body: e.target.value })}
                      placeholder={bi(locale === 'ar', 'Tell us about your experience with this product', 'أخبرنا عن تجربتك مع هذا المنتج')}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--sf-gold)] resize-none" />
                  </div>
                  {reviewError && (
                    <p role="alert" className="text-sm text-red-700">{bi(locale === 'ar', 'Your review could not be sent. Please try again.', 'تعذّر إرسال رأيك. حاول مرة أخرى.')}</p>
                  )}
                  <div className="flex gap-3 pt-2">
                    <button type="button" onClick={() => setShowReviewForm(false)}
                      className="flex-1 border border-gray-200 rounded-2xl py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50">
                      {bi(locale === 'ar', 'Cancel', 'إلغاء')}
                    </button>
                    <button type="submit" disabled={reviewSubmitting}
                      className="flex-1 bg-[var(--sf-primary-dark)] text-white rounded-2xl py-3 text-sm font-semibold hover:bg-[var(--sf-primary)] disabled:opacity-50">
                      {reviewSubmitting ? (bi(locale === 'ar', 'Submitting…', 'جارٍ الإرسال…')) : (bi(locale === 'ar', 'Submit Review', 'إرسال'))}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>

      )}

      {/* Bundle & Save: sets this product is part of */}
      {bundleDeals.length > 0 && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
          {bundleDeals.map((deal) => <BundleOffer key={deal.bundle.id} deal={deal} />)}
        </div>
      )}

      {/* Related products */}
      {relatedProducts.length > 0 && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <h2 className="lux-display text-[2.4rem] text-[var(--sf-text)] mb-2">{t('shop.completeRoutine')}</h2>
          <p className="text-[var(--sf-text-muted)] text-sm mb-8">{t('shop.completeRoutineSub')}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {relatedProducts.map((rel) => <ProductCard key={rel.id} product={rel} />)}
          </div>
        </div>
      )}

      {/* Bottom spacer for mobile sticky ATC */}
      <div className="h-20 lg:hidden" />
    </div>
  )
}
