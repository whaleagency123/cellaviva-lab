'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Check, Loader2, Shield, Truck, RefreshCw, Leaf, Clock } from 'lucide-react'
import Link from 'next/link'
import { useLanguage } from '@/lib/i18n'
import { productText } from '@/lib/catalog'
import { loc } from '@/lib/i18n/texts'

type L = 'en' | 'ar'
type Text = Record<L, string>

/**
 * Subscription plans. Each one is charged with the Stripe price saved in the
 * store settings under `stripePriceId_<slug>`. Prices shown here are display
 * values and must match those Stripe prices.
 * The Duo is Shampoo + Leave-In Mask in one monthly delivery: 15% off the
 * Duo price ($89), 27% below buying both separately ($104).
 * The Growth Hair Serum is pre-order only and is not offered as a subscription.
 */
const PLANS: {
  slug: string
  desc: Text
  monthlyPrice: string
  regularPrice: string
  savings: string
  popular: boolean
  bestValue?: boolean
  features: Text[]
}[] = [
  {
    slug: 'stemuvita',
    desc: {
      en: 'Grape stem cells, exosomes and peptides — delivered every month.',
      ar: 'خلايا جذعية من العنب وإكسوسومات وببتيدات — تصلك كل شهر.',
    },
    monthlyPrice: '$41.65',
    regularPrice: '$49.00',
    savings: '15%',
    popular: true,
    features: [
      { en: 'Hair loss protection & growth stimulation', ar: 'حماية من التساقط وتحفيز للنمو' },
      { en: 'Sulfate-free formula', ar: 'تركيبة خالية من الكبريتات' },
      { en: 'Free priority shipping', ar: 'شحن مجاني سريع' },
      { en: 'Cancel anytime', ar: 'إلغاء في أي وقت' },
    ],
  },
  {
    slug: 'stemuvita-leave-in-mask',
    desc: {
      en: 'Intensive care for damaged and dry hair — delivered every month.',
      ar: 'عناية مكثّفة للشعر التالف والجاف — تصلك كل شهر.',
    },
    monthlyPrice: '$46.75',
    regularPrice: '$55.00',
    savings: '15%',
    popular: false,
    features: [
      { en: 'Repair & silky shine', ar: 'ترميم ولمعان حريري' },
      { en: 'Anti-frizz', ar: 'مضاد للتجعّد' },
      { en: 'Sulfate-free formula', ar: 'تركيبة خالية من الكبريتات' },
      { en: 'Free priority shipping', ar: 'شحن مجاني سريع' },
      { en: 'Cancel anytime', ar: 'إلغاء في أي وقت' },
    ],
  },
  {
    slug: 'stemuvita-duo',
    desc: {
      en: 'Shampoo + Leave-In Mask together — the full routine, delivered every month.',
      ar: 'الشامبو + ماسك بدون غسل معًا — الروتين الكامل يصلك كل شهر.',
    },
    monthlyPrice: '$75.65',
    regularPrice: '$104.00',
    savings: '27%',
    popular: false,
    bestValue: true,
    features: [
      { en: 'Shampoo and Leave-In Mask in one box', ar: 'الشامبو والماسك في علبة واحدة' },
      { en: '$28.35 less than buying both separately', ar: 'أقل بـ 28.35$ من شراء المنتجين منفصلين' },
      { en: 'Both sulfate-free', ar: 'كلاهما خالٍ من الكبريتات' },
      { en: 'Free priority shipping', ar: 'شحن مجاني سريع' },
      { en: 'Cancel anytime', ar: 'إلغاء في أي وقت' },
    ],
  },
]

const COPY = {
  eyebrow: { en: 'Subscribe & Save', ar: 'اشترك ووفّر' },
  title1: { en: 'Never Run Out.', ar: 'لن ينفد منك أبدًا.' },
  title2: { en: 'Always Save.', ar: 'ووفّر دائمًا.' },
  intro: {
    en: 'Get your Stemuvita favourites delivered automatically every 30 days and save 15%. Pause or cancel anytime — no commitment.',
    ar: 'احصل على منتجات ستيموفيتا المفضّلة لديك تلقائيًا كل 30 يومًا ووفّر 15٪. أوقف أو ألغِ في أي وقت — بلا التزام.',
  },
  popular: { en: 'Most Popular', ar: 'الأكثر طلبًا' },
  bestValue: { en: 'Best Value', ar: 'أفضل قيمة' },
  perMonth: { en: '/ month', ar: '/ شهريًا' },
  save: { en: 'Save', ar: 'وفّر' },
  subscribe: { en: 'Subscribe Now', ar: 'اشترك الآن' },
  redirecting: { en: 'Redirecting…', ar: 'جارٍ التحويل…' },
  serumTitle: { en: 'Growth Hair Serum — coming soon', ar: 'سيروم نمو الشعر — قريبًا' },
  serumText: {
    en: 'The new serum is not available as a subscription yet. Pre-order it now at a lower price than after launch, and get it first — pre-orders ship before regular sale, and the first batch may sell out quickly.',
    ar: 'السيروم الجديد غير متاح للاشتراك بعد. اطلبه مسبقًا الآن بسعر أقل من السعر بعد الإطلاق، واحصل عليه أولًا — فالطلبات المسبقة تُشحن قبل البيع العادي، وقد تنفد الدفعة الأولى بسرعة.',
  },
  serumCta: { en: 'Pre-order the Serum', ar: 'اطلب السيروم مسبقًا' },
  oneTime: { en: 'Prefer a one-time purchase?', ar: 'تفضّل الشراء لمرة واحدة؟' },
  oneTimeLink: { en: 'Shop without subscription', ar: 'تسوّق دون اشتراك' },
  faqTitle: { en: 'Subscription FAQ', ar: 'أسئلة شائعة عن الاشتراك' },
  error: { en: 'Something went wrong', ar: 'حدث خطأ ما' },
  network: { en: 'Network error. Please try again.', ar: 'خطأ في الاتصال. يرجى المحاولة مرة أخرى.' },
}

const PERKS: { icon: typeof Shield; text: Text }[] = [
  { icon: Shield, text: { en: 'Personal Advice on WhatsApp', ar: 'نصيحة شخصية عبر واتساب' } },
  { icon: Truck, text: { en: 'Free Priority Shipping', ar: 'شحن مجاني سريع' } },
  { icon: RefreshCw, text: { en: 'Pause or Cancel Anytime', ar: 'أوقف أو ألغِ في أي وقت' } },
  { icon: Leaf, text: { en: 'Early Access to New Formulas', ar: 'وصول مبكر إلى التركيبات الجديدة' } },
]

const FAQS: { q: Text; a: Text }[] = [
  {
    q: { en: 'When will I be charged?', ar: 'متى سيتم خصم المبلغ؟' },
    a: { en: "You'll be charged immediately for the first month, then automatically every 30 days.", ar: 'يُخصم مبلغ الشهر الأول فورًا، ثم تلقائيًا كل 30 يومًا.' },
  },
  {
    q: { en: 'Can I cancel anytime?', ar: 'هل يمكنني الإلغاء في أي وقت؟' },
    a: { en: 'Yes — cancel anytime from your account page or via our customer portal. No cancellation fees.', ar: 'نعم — ألغِ في أي وقت من صفحة حسابك أو عبر بوابة العملاء. بدون رسوم إلغاء.' },
  },
  {
    q: { en: 'What if I need to skip a delivery?', ar: 'ماذا لو أردت تخطّي شحنة؟' },
    a: { en: "You can pause your subscription from your account page. We'll hold your next shipment.", ar: 'يمكنك إيقاف اشتراكك مؤقتًا من صفحة حسابك، وسنؤجّل شحنتك التالية.' },
  },
  {
    q: { en: 'Can I return a delivery?', ar: 'هل يمكنني إرجاع شحنة؟' },
    a: { en: 'Unopened, sealed deliveries can be returned within 14 days of delivery; opened products cannot be returned for hygiene reasons. You can also pause or cancel before your next delivery at any time.', ar: 'يمكن إرجاع الشحنات غير المفتوحة والمختومة خلال 14 يومًا من الاستلام، ولا يمكن إرجاع المنتجات المفتوحة لأسباب صحية. ويمكنك أيضًا إيقاف اشتراكك مؤقتًا أو إلغاؤه قبل الشحنة التالية في أي وقت.' },
  },
]

export default function SubscribePage() {
  const { locale } = useLanguage()
  const l: L = locale === 'ar' ? 'ar' : 'en'
  const [loading, setLoading] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [enabled, setEnabled] = useState<boolean | null>(null)
  const router = useRouter()

  useEffect(() => {
    fetch('/api/settings')
      .then(r => r.json())
      .then((d: Record<string, string>) => {
        const on = d.subscriptionsEnabled !== 'false'
        setEnabled(on)
        if (!on) router.replace('/products')
      })
      .catch(() => setEnabled(true))
  }, [router])

  async function subscribe(slug: string) {
    setLoading(slug)
    setError(null)
    try {
      const res = await fetch('/api/subscription/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productSlug: slug }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error ?? loc(COPY.error, l)); return }
      window.location.href = data.url
    } catch {
      setError(loc(COPY.network, l))
    } finally {
      setLoading(null)
    }
  }

  if (enabled !== true) {
    return (
      <div className="min-h-screen lux-paper flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[var(--sf-gold-dark)]" />
      </div>
    )
  }

  const name = (slug: string) => productText({ slug, title: '', description: '' }, l).title

  return (
    <div className="min-h-screen lux-paper">
      {/* Hero */}
      <div className="relative overflow-hidden bg-[var(--sf-ink)] text-white text-center py-24 px-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/brand/stemuvita-grapes.webp" alt="" className="lux-kenburns absolute inset-0 w-full h-full object-cover opacity-30" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(8,23,17,0.55),rgba(8,23,17,0.92))]" />
        <div className="relative">
          <p className="lux-eyebrow on-dark mb-6">{loc(COPY.eyebrow, l)}</p>
          <h1 className="lux-display text-[3rem] sm:text-[4rem] text-[#F7F4EC] mb-5">
            {loc(COPY.title1, l)}<br /><em className="lux-gold-text inline-block pe-[0.1em]">{loc(COPY.title2, l)}</em>
          </h1>
          <p className="text-white/70 max-w-lg mx-auto text-lg mb-10">{loc(COPY.intro, l)}</p>
          <div className="flex flex-wrap justify-center gap-x-8 gap-y-3">
            {PERKS.map(({ icon: Icon, text }) => (
              <div key={text.en} className="flex items-center gap-2 text-sm text-white/75">
                <Icon className="w-4 h-4 text-[var(--sf-gold-light)]" />
                {loc(text, l)}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Plans */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        {error && (
          <div className="mb-8 bg-red-50 border border-red-200 text-red-700 rounded-2xl px-5 py-4 text-sm text-center">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 items-stretch">
          {PLANS.map(plan => (
            <div
              key={plan.slug}
              className={`relative rounded-[var(--sf-radius-card)] p-7 flex flex-col transition-all ${
                plan.popular ? 'lux-forest text-[#F7F4EC] shadow-2xl' : 'lux-card'
              }`}
            >
              {(plan.popular || plan.bestValue) && (
                <div className="absolute -top-3.5 inset-x-0 mx-auto w-max lux-btn-gold text-[var(--sf-ink)] text-[10px] font-semibold uppercase tracking-[0.22em] px-4 py-1.5 rounded-full">
                  {plan.popular ? loc(COPY.popular, l) : loc(COPY.bestValue, l)}
                </div>
              )}

              <div className="mb-6">
                <h3 className={`text-2xl mb-2 ${plan.popular ? 'text-[#F7F4EC]' : 'text-[var(--sf-text)]'}`} style={{ fontFamily: 'var(--sf-font-display)' }}>
                  {name(plan.slug)}
                </h3>
                <p className={`text-sm ${plan.popular ? 'text-[#F1ECDF]/70' : 'text-[var(--sf-text-muted)]'}`}>{loc(plan.desc, l)}</p>
              </div>

              <div className="mb-6">
                <div className="flex items-baseline gap-2">
                  <span className={`text-4xl font-light ${plan.popular ? 'text-[#F7F4EC]' : 'text-[var(--sf-text)]'}`} style={{ fontFamily: 'var(--sf-font-display)' }}>
                    {plan.monthlyPrice}
                  </span>
                  <span className={`text-sm ${plan.popular ? 'text-white/60' : 'text-[var(--sf-text-muted)]'}`}>{loc(COPY.perMonth, l)}</span>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <span className={`text-sm line-through ${plan.popular ? 'text-white/45' : 'text-[var(--sf-text-muted)]/70'}`}>{plan.regularPrice}</span>
                  <span className="text-[10px] font-bold tracking-[0.1em] px-2 py-0.5 rounded-full bg-[var(--sf-gold)] text-[var(--sf-ink)]">
                    {loc(COPY.save, l)} {plan.savings}
                  </span>
                </div>
              </div>

              <ul className="space-y-2.5 mb-8 flex-1">
                {plan.features.map(f => (
                  <li key={f.en} className="flex items-start gap-2.5 text-sm">
                    <Check className={`w-4 h-4 flex-shrink-0 mt-0.5 ${plan.popular ? 'text-[var(--sf-gold-light)]' : 'text-[var(--sf-gold-dark)]'}`} />
                    <span className={plan.popular ? 'text-[#F1ECDF]/85' : 'text-[var(--sf-text-muted)]'}>{loc(f, l)}</span>
                  </li>
                ))}
              </ul>

              <button
                onClick={() => subscribe(plan.slug)}
                disabled={!!loading}
                className={`lux-btn w-full disabled:opacity-60 ${plan.popular ? 'lux-btn-gold' : 'lux-btn-emerald'}`}
              >
                {loading === plan.slug ? <><Loader2 className="w-4 h-4 animate-spin" /> {loc(COPY.redirecting, l)}</> : loc(COPY.subscribe, l)}
              </button>
            </div>
          ))}

          {/* Serum: pre-order only */}
          <div className="rounded-[var(--sf-radius-card)] border border-dashed border-[var(--sf-gold)]/50 bg-[var(--sf-ivory)] p-7 flex flex-col">
            <p className="text-[10px] uppercase tracking-[0.22em] text-[var(--sf-gold-dark)] mb-3 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" /> {loc(COPY.serumTitle, l)}
            </p>
            <h3 className="text-2xl text-[var(--sf-text)] mb-3" style={{ fontFamily: 'var(--sf-font-display)' }}>{name('stemuvita-serum')}</h3>
            <p className="text-sm text-[var(--sf-text-muted)] mb-8 flex-1">{loc(COPY.serumText, l)}</p>
            <Link href="/products/stemuvita-serum" className="lux-btn lux-btn-gold w-full">{loc(COPY.serumCta, l)}</Link>
          </div>
        </div>

        {/* One-time option */}
        <p className="text-center mt-12 text-sm text-[var(--sf-text-muted)]">
          {loc(COPY.oneTime, l)}{' '}
          <Link href="/products" className="text-[var(--sf-gold-dark)] font-semibold hover:underline">
            {loc(COPY.oneTimeLink, l)} <span className="inline-block rtl:rotate-180">→</span>
          </Link>
        </p>

        {/* FAQ */}
        <div className="mt-16 lux-card p-8 sm:p-10">
          <h2 className="lux-display text-[2rem] text-[var(--sf-text)] mb-8">{loc(COPY.faqTitle, l)}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-6">
            {FAQS.map(({ q, a }) => (
              <div key={q.en} className="border-t border-[var(--sf-gold)]/25 pt-4">
                <p className="font-semibold text-[var(--sf-text)] text-sm mb-1">{loc(q, l)}</p>
                <p className="text-sm text-[var(--sf-text-muted)]">{loc(a, l)}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
