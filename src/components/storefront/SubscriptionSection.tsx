'use client'
import { useEffect, useState } from 'react'
import { useT, useLanguage, useTr } from '@/lib/i18n'
import Link from 'next/link'
import { ScrollReveal } from '@/components/ui/scroll-reveal'
import { Check, Loader2, RefreshCw, ShoppingBag } from 'lucide-react'
import { DEFAULT_SETTINGS } from '@/lib/defaults'
import { FALLBACK_PRODUCTS, productText } from '@/lib/catalog'
import { firstDeal } from '@/lib/bundles'
import { formatPrice } from '@/lib/utils'
import { flyToCart } from '@/lib/fly-to-cart'
import { useCartStore } from '@/store/cart'
import type { Product } from '@/types'
import { bi, ovText } from '@/lib/i18n/texts'
import { En } from '@/components/storefront/T'

interface SubscriptionSectionProps {
  perks?: string[]
}

export function SubscriptionSection({ perks = DEFAULT_SETTINGS.subscriptionPerks }: SubscriptionSectionProps) {
  const t = useT()
  const { locale } = useLanguage()
  const ar = locale === 'ar'
  const tr = useTr()

  return (
    <section className="py-28 lux-ivory">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="lux-forest lux-grain rounded-[2rem] overflow-hidden border border-[var(--sf-gold)]/20 shadow-[0_40px_80px_-40px_rgba(8,23,17,0.6)]">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-0">
            <div className="p-10 sm:p-14">
              <ScrollReveal direction="left">
                <span className="inline-block border border-[var(--sf-gold)]/50 text-[var(--sf-gold-light)] text-[10px] font-semibold px-4 py-1.5 rounded-full mb-7 uppercase tracking-[0.28em]">
                  {ar ? t('subscription.badge') : ovText('en', 'Subscribe & Save')}
                </span>
                <h2 className="lux-display text-[2.6rem] sm:text-5xl text-[#F7F4EC] mb-5" style={{ fontFamily: 'var(--sf-font-display)' }}>
                  {ar ? t('subscription.heading') : <En>Never Run Out.<br />Always Save 15%.</En>}
                </h2>
                <p className="text-white/65 text-lg mb-8 leading-relaxed">
                  {ar ? t('subscription.subtext') : ovText('en', 'Join over 4,200 subscribers who get Stemuvita delivered automatically — and keep the results they\'ve worked for.')}
                </p>
                <ul className="space-y-3 mb-10">
                  {perks.map((p) => (
                    <li key={p} className="flex items-center gap-3 text-white/85 text-sm">
                      <div className="w-5 h-5 rounded-full bg-[var(--sf-primary)] flex items-center justify-center flex-shrink-0">
                        <Check className="w-3 h-3 text-white" />
                      </div>
                      {tr(p)}
                    </li>
                  ))}
                </ul>
                <Link href="/subscribe" className="inline-flex items-center gap-2 bg-white text-[var(--sf-text)] font-semibold px-8 py-4 rounded-[var(--sf-radius-btn)] text-sm hover:bg-[var(--sf-accent-light)] transition-colors">
                  {tr('Shop & Save 15% →')}
                </Link>
                <p className="mt-3 text-xs text-white/40">
                  {tr('Use discount code')} <strong className="text-white/60">SAVE15</strong> {tr('at checkout for 15% off every order.')}
                </p>
              </ScrollReveal>
            </div>

            <div className="bg-white/8 p-8 sm:p-14 flex items-center">
              <ScrollReveal direction="right" className="w-full">
                <PlanPicker />
              </ScrollReveal>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

type PlanId = 'once' | 'sub-shampoo' | 'sub-mask' | 'duo'

interface PlanOption {
  id: PlanId
  title: string
  sub: string
  price: number
  was?: number
  unit?: string
  badge?: string
  tags: string[]
}

/**
 * The plans on the right of the section, as a choice: pick one and the button
 * below does the matching thing (add to cart, add the Duo set, or start a
 * Stripe subscription). Prices come from the live products.
 */
function PlanPicker() {
  const { locale } = useLanguage()
  const ar = locale === 'ar'
  const tr = useTr()
  const addItem = useCartStore((s) => s.addItem)
  const [products, setProducts] = useState<Product[]>(FALLBACK_PRODUCTS)
  const [subsOn, setSubsOn] = useState(true)
  const [choice, setChoice] = useState<PlanId>('sub-shampoo')
  const [busy, setBusy] = useState(false)
  const [added, setAdded] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/products')
      .then((r) => r.json())
      .then((d: Product[]) => { if (Array.isArray(d) && d.length) setProducts(d) })
      .catch(() => {})
    fetch('/api/settings')
      .then((r) => r.json())
      .then((d: Record<string, string>) => setSubsOn(d.subscriptionsEnabled !== 'false'))
      .catch(() => {})
  }, [])

  const shampoo = products.find((p) => p.slug === 'stemuvita')
  const mask = products.find((p) => p.slug === 'stemuvita-leave-in-mask')
  const duo = firstDeal(products)
  const priceOf = (p?: Product) => (p ? p.salePrice ?? p.price : 0)
  const subPrice = (p?: Product) => Math.round(priceOf(p) * 0.85 * 100) / 100

  const options: PlanOption[] = []
  if (shampoo) {
    options.push({
      id: 'once', title: tr('One-Time Purchase'), sub: tr('No commitment'),
      price: priceOf(shampoo), unit: tr('per bottle'), tags: ['Standard shipping', 'Cash on delivery'],
    })
    if (subsOn) options.push({
      id: 'sub-shampoo', title: tr('Subscribe & Save'), sub: tr('Delivered every 30 days'),
      price: subPrice(shampoo), was: priceOf(shampoo), badge: tr('MOST POPULAR'),
      tags: ['Free priority shipping', 'Cancel anytime', 'Loyalty points'],
    })
  }
  if (mask && subsOn) options.push({
    id: 'sub-mask', title: tr('Leave-In Mask Subscription'), sub: tr('Delivered every 30 days'),
    price: subPrice(mask), was: priceOf(mask), tags: ['Save 15%', 'Free shipping', 'Cancel anytime'],
  })
  if (duo && duo.stock > 0) options.push({
    id: 'duo', title: productText(duo.bundle, locale).title, sub: tr('Shampoo + Leave-In Mask, one set'),
    price: duo.price, was: duo.separately, badge: tr('BEST VALUE'),
    tags: [bi(ar, 'Save {0}', 'وفّر {0}', [formatPrice(duo.savings)]), 'Free shipping', 'Cash on delivery'],
  })

  const selected = options.find((o) => o.id === choice) ?? options[0]

  async function go(e: React.MouseEvent<HTMLButtonElement>) {
    if (!selected || busy) return
    setError(null)
    if (selected.id === 'once' || selected.id === 'duo') {
      const product = selected.id === 'duo' ? duo!.bundle : shampoo!
      addItem(product, 1, { open: false })
      setAdded(true)
      setTimeout(() => setAdded(false), 2200)
      void flyToCart(e.currentTarget, product.images?.[0]).then(() => {
        setTimeout(() => useCartStore.getState().openCart(), 250)
      })
      return
    }
    setBusy(true)
    try {
      const res = await fetch('/api/subscription/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productSlug: selected.id === 'sub-mask' ? 'stemuvita-leave-in-mask' : 'stemuvita' }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.url) {
        setError(bi(ar, 'Subscriptions are not available right now. Please try again later or message us on WhatsApp.', 'الاشتراك غير متاح حاليًا. يرجى المحاولة لاحقًا أو التواصل معنا عبر واتساب.'))
        return
      }
      window.location.assign(data.url)
    } catch {
      setError(bi(ar, 'Network error. Please try again.', 'خطأ في الاتصال. يرجى المحاولة مرة أخرى.'))
    } finally {
      setBusy(false)
    }
  }

  if (!selected) return null
  const isSub = selected.id === 'sub-shampoo' || selected.id === 'sub-mask'
  const cta = isSub
    ? (bi(ar, 'Subscribe — {0}/month', 'اشترك — {0} شهريًا', [formatPrice(selected.price)]))
    : selected.id === 'duo'
      ? (bi(ar, 'Add the Set to Cart — {0}', 'أضف المجموعة إلى السلة — {0}', [formatPrice(selected.price)]))
      : (bi(ar, 'Add to Cart — {0}', 'أضف إلى السلة — {0}', [formatPrice(selected.price)]))

  return (
    <div>
      <div role="radiogroup" aria-label={bi(ar, 'Choose your plan', 'اختر خطتك')} className="space-y-3">
        {options.map((o) => {
          const on = o.id === selected.id
          return (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => { setChoice(o.id); setError(null) }}
              className={`relative w-full text-start rounded-2xl p-5 sm:p-6 border transition-all duration-300 overflow-hidden ${
                on
                  ? 'bg-[var(--sf-primary)] border-[var(--sf-gold)] shadow-[0_18px_40px_-20px_rgba(0,0,0,0.6)]'
                  : 'bg-white/[0.06] border-white/15 hover:border-white/35 hover:bg-white/[0.09]'
              }`}
            >
              {o.badge && (
                <span className={`absolute top-0 end-0 text-[10px] font-bold tracking-[0.12em] px-3 py-1.5 rounded-es-2xl ${
                  o.id === 'duo' ? 'lux-btn-gold text-[var(--sf-ink)]' : 'bg-white text-[var(--sf-text)]'
                }`}>{o.badge}</span>
              )}
              <div className="flex items-start gap-3.5">
                <span className={`mt-1 flex-shrink-0 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${
                  on ? 'border-[var(--sf-gold-light)]' : 'border-white/40'
                }`}>
                  <span className={`w-2.5 h-2.5 rounded-full bg-[var(--sf-gold-light)] transition-transform duration-300 ${on ? 'scale-100' : 'scale-0'}`} />
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-white font-semibold">{o.title}</p>
                      <p className={`text-xs mt-0.5 ${on ? 'text-white/70' : 'text-white/45'}`}>{o.sub}</p>
                    </div>
                    <div className={`text-end flex-shrink-0 ${o.badge ? 'pt-5' : ''}`}>
                      <p className="text-2xl font-bold text-white">{formatPrice(o.price)}</p>
                      {o.was ? <p className="text-white/50 text-xs line-through">{formatPrice(o.was)}</p> : o.unit ? <p className="text-white/45 text-xs">{o.unit}</p> : null}
                    </div>
                  </div>
                  <div className="flex gap-2 mt-3 flex-wrap">
                    {o.tags.map((f) => (
                      <span key={f} className={`text-xs rounded-full px-2.5 py-1 ${on ? 'text-white bg-white/20' : 'text-white/55 bg-white/8'}`}>{tr(f)}</span>
                    ))}
                  </div>
                </div>
              </div>
            </button>
          )
        })}
      </div>

      <button
        type="button"
        onClick={go}
        disabled={busy}
        className="lux-btn lux-btn-gold w-full mt-6 disabled:opacity-60"
      >
        {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : added ? <Check className="w-4 h-4" /> : isSub ? <RefreshCw className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
        {added ? (bi(ar, 'Added', 'تمت الإضافة')) : cta}
      </button>
      {error && <p className="mt-3 text-xs text-[#F3D9A4] text-center" role="alert">{error}</p>}
    </div>
  )
}
