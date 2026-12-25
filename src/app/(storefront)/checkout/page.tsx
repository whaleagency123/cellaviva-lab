'use client'
import { zoneFor, shippingCost, SHIPPING_COUNTRIES } from '@/lib/shipping-zones'
import { useTr, useLanguage } from '@/lib/i18n'
import { useState, useCallback, useEffect, useRef } from 'react'
import Link from 'next/link'
import { loadStripe } from '@stripe/stripe-js'
import {
  Elements,
  PaymentElement,
  ExpressCheckoutElement,
  useStripe,
  useElements,
} from '@stripe/react-stripe-js'
import {
  ShoppingBag, ArrowLeft, Lock, Truck, CreditCard, CheckCircle2, ChevronRight,
  Tag, X, Loader2, Smartphone, Banknote, MessageCircle,
} from 'lucide-react'
import { useCartStore } from '@/store/cart'
import { formatPrice } from '@/lib/utils'
import { EmojiIcon } from '@/components/ui/EmojiIcon'
import { CartItemTitle, CartThumb } from '@/components/storefront/CartItemTitle'
import { SuccessMark } from '@/components/storefront/SuccessMark'
import { HygieneNotice } from '@/components/storefront/HygieneNotice'
import { trackPurchase } from '@/lib/pixels'
import { bi } from '@/lib/i18n/texts'

// Card payment needs a Stripe key; without one the checkout offers Whish and cash on delivery only.
const STRIPE_KEY = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
const stripePromise = STRIPE_KEY ? loadStripe(STRIPE_KEY) : null

// ─── Types ───────────────────────────────────────────────────────────────────
interface ContactForm {
  firstName: string
  lastName: string
  email: string
  phone: string
  address: string
  city: string
  country: string
  postalCode: string
}

/** Id of the saved (possibly abandoned) checkout, kept until the order is placed. */
const CART_KEY = 'cellaviva_cart_draft'

const INITIAL_FORM: ContactForm = {
  firstName: '', lastName: '', email: '', phone: '',
  address: '', city: '', country: 'LB', postalCode: '',
}

/** Arabic country name for a region code, e.g. 'LB' -> 'لبنان'. */
function regionName(code: string) {
  try {
    return new Intl.DisplayNames(['ar'], { type: 'region' }).of(code) ?? code
  } catch {
    return code
  }
}

const COUNTRIES = [
  // Lebanon first (default)
  { code: 'LB', name: '🇱🇧 Lebanon' },
  // Arab countries
  { code: 'SA', name: '🇸🇦 Saudi Arabia' },
  { code: 'AE', name: '🇦🇪 United Arab Emirates' },
  { code: 'KW', name: '🇰🇼 Kuwait' },
  { code: 'QA', name: '🇶🇦 Qatar' },
  { code: 'BH', name: '🇧🇭 Bahrain' },
  { code: 'OM', name: '🇴🇲 Oman' },
  { code: 'JO', name: '🇯🇴 Jordan' },
  { code: 'EG', name: '🇪🇬 Egypt' },
  { code: 'IQ', name: '🇮🇶 Iraq' },
  { code: 'SY', name: '🇸🇾 Syria' },
  { code: 'PS', name: '🇵🇸 Palestine' },
  { code: 'MA', name: '🇲🇦 Morocco' },
  { code: 'TN', name: '🇹🇳 Tunisia' },
  { code: 'DZ', name: '🇩🇿 Algeria' },
  { code: 'LY', name: '🇱🇾 Libya' },
  { code: 'SD', name: '🇸🇩 Sudan' },
  { code: 'YE', name: '🇾🇪 Yemen' },
  // Europe
  { code: 'IE', name: '🇮🇪 Ireland' },
  { code: 'GB', name: '🇬🇧 United Kingdom' },
  { code: 'DE', name: '🇩🇪 Germany' },
  { code: 'FR', name: '🇫🇷 France' },
  { code: 'NL', name: '🇳🇱 Netherlands' },
  { code: 'BE', name: '🇧🇪 Belgium' },
  { code: 'ES', name: '🇪🇸 Spain' },
  { code: 'IT', name: '🇮🇹 Italy' },
  { code: 'PT', name: '🇵🇹 Portugal' },
  { code: 'SE', name: '🇸🇪 Sweden' },
  { code: 'NO', name: '🇳🇴 Norway' },
  { code: 'DK', name: '🇩🇰 Denmark' },
  { code: 'FI', name: '🇫🇮 Finland' },
  { code: 'CH', name: '🇨🇭 Switzerland' },
  { code: 'AT', name: '🇦🇹 Austria' },
  { code: 'PL', name: '🇵🇱 Poland' },
  { code: 'CZ', name: '🇨🇿 Czech Republic' },
  { code: 'HU', name: '🇭🇺 Hungary' },
  { code: 'RO', name: '🇷🇴 Romania' },
  { code: 'GR', name: '🇬🇷 Greece' },
  { code: 'TR', name: '🇹🇷 Turkey' },
  { code: 'CY', name: '🇨🇾 Cyprus' },
  // Americas
  { code: 'US', name: '🇺🇸 United States' },
  { code: 'CA', name: '🇨🇦 Canada' },
  { code: 'MX', name: '🇲🇽 Mexico' },
  { code: 'BR', name: '🇧🇷 Brazil' },
  { code: 'AR', name: '🇦🇷 Argentina' },
  // Asia-Pacific
  { code: 'AU', name: '🇦🇺 Australia' },
  { code: 'NZ', name: '🇳🇿 New Zealand' },
  { code: 'IN', name: '🇮🇳 India' },
  { code: 'PK', name: '🇵🇰 Pakistan' },
  { code: 'SG', name: '🇸🇬 Singapore' },
  { code: 'MY', name: '🇲🇾 Malaysia' },
  { code: 'JP', name: '🇯🇵 Japan' },
  { code: 'KR', name: '🇰🇷 South Korea' },
  { code: 'CN', name: '🇨🇳 China' },
  // Africa
  { code: 'ZA', name: '🇿🇦 South Africa' },
  { code: 'NG', name: '🇳🇬 Nigeria' },
  { code: 'KE', name: '🇰🇪 Kenya' },
  { code: 'GH', name: '🇬🇭 Ghana' },
  { code: 'SN', name: '🇸🇳 Senegal' },
]

const INPUT = 'w-full bg-[var(--sf-bg)] border border-[var(--sf-border)] rounded-xl px-4 py-3 text-sm text-[var(--sf-text)] placeholder:text-[var(--sf-text-muted)]/60 focus:outline-none focus:border-[var(--sf-gold)] focus:ring-2 focus:ring-[var(--sf-gold)]/25 transition'
const LABEL = 'block text-[11px] uppercase tracking-[0.18em] text-[var(--sf-text-muted)] mb-2'
const PANEL = 'lux-panel p-7 sm:p-8'
const H2 = 'lux-display text-2xl text-[var(--sf-text)] mb-6'
const REQ = 'text-[var(--sf-gold-dark)]'
const OPT = 'normal-case tracking-normal text-[var(--sf-text-muted)]/70'
/** Selectable payment option card. */
const optionCls = (on: boolean) => `flex items-center gap-4 p-4 rounded-2xl border cursor-pointer transition-all ${on ? 'border-[var(--sf-gold)] bg-[var(--sf-gold)]/[0.07] shadow-[0_12px_30px_-20px_rgba(154,122,67,0.6)]' : 'border-[var(--sf-border)] hover:border-[var(--sf-gold)]/60'}`
const radioCls = (on: boolean) => `w-5 h-5 rounded-full border flex items-center justify-center flex-shrink-0 transition-colors ${on ? 'border-[var(--sf-gold)]' : 'border-[var(--sf-border)]'}`
const ICON_WRAP = 'w-10 h-10 rounded-full bg-[var(--sf-primary)]/10 text-[var(--sf-primary)] flex items-center justify-center flex-shrink-0'

/** Small accepted-payment marks shown on the card option and in the payment step. */
function PayMarks() {
  const mark = 'inline-flex items-center h-6 px-2 rounded-md border text-[10px] font-semibold tracking-wide'
  return (
    <span className="flex flex-wrap items-center gap-1.5" dir="ltr">
      <span className={`${mark} border-[var(--sf-border)] bg-white text-[#1A1F71] italic`}>VISA</span>
      <span className={`${mark} border-[var(--sf-border)] bg-white gap-0`} aria-label="Mastercard">
        <span className="w-3 h-3 rounded-full bg-[#EB001B]" /><span className="w-3 h-3 rounded-full bg-[#F79E1B] -ms-1.5 mix-blend-multiply" />
      </span>
      <span className={`${mark} border-black bg-black text-white`}>Apple&nbsp;Pay</span>
      <span className={`${mark} border-[var(--sf-border)] bg-white text-[#3C4043]`}>
        <span className="text-[#4285F4]">G</span>&nbsp;Pay
      </span>
    </span>
  )
}

/** Stripe Elements styling that follows the storefront palette and light/dark mode. */
function stripeAppearance(dark: boolean) {
  return {
    theme: (dark ? 'night' : 'stripe') as 'night' | 'stripe',
    variables: {
      colorPrimary: dark ? '#C5A46D' : '#1F4D3A',
      colorBackground: dark ? '#0A1812' : '#F7F4EC',
      colorText: dark ? '#F1ECDF' : '#10231A',
      colorTextSecondary: dark ? '#AFC0B1' : '#566A5D',
      colorDanger: '#B4442F',
      fontFamily: 'DM Sans, system-ui, sans-serif',
      borderRadius: '12px',
      spacingUnit: '4px',
    },
    rules: {
      '.Input': { border: `1px solid ${dark ? '#24402F' : '#DDD5C2'}`, boxShadow: 'none' },
      '.Input:focus': { border: '1px solid #C5A46D', boxShadow: '0 0 0 3px rgba(197,164,109,0.25)' },
      '.Tab': { border: `1px solid ${dark ? '#24402F' : '#DDD5C2'}`, boxShadow: 'none' },
      '.Tab--selected': { border: '1px solid #C5A46D', boxShadow: '0 0 0 1px #C5A46D' },
      '.Label': { textTransform: 'uppercase', letterSpacing: '0.12em', fontSize: '11px' },
    },
  }
}

// ─── Step 2: Payment form (must be inside <Elements>) ────────────────────────
function PaymentForm({
  total,
  onBack,
  onSuccess,
}: {
  total: number
  onBack: () => void
  onSuccess: (piId: string) => void
}) {
  const tr = useTr()
  const stripe = useStripe()
  const elements = useElements()
  const [status, setStatus] = useState<'idle' | 'processing' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState('')
  // Apple Pay / Google Pay buttons only render when the device and browser support them.
  const [walletsReady, setWalletsReady] = useState(false)

  async function confirm() {
    if (!stripe || !elements) return
    setStatus('processing')
    setErrorMsg('')

    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? window.location.origin
    const { error } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${appUrl}/checkout/success`,
      },
    })

    // confirmPayment only returns here on error; success causes a redirect
    if (error) {
      setErrorMsg(error.message ?? tr('Payment failed. Please try again.'))
      setStatus('error')
    }
  }

  async function handlePay(e: React.FormEvent) {
    e.preventDefault()
    await confirm()
  }

  return (
    <form onSubmit={handlePay} className="space-y-5">
      <div className={PANEL}>
        <div className="flex items-center gap-3 mb-5">
          <span className={ICON_WRAP}><CreditCard className="w-5 h-5" /></span>
          <h2 className="lux-display text-2xl text-[var(--sf-text)]">{tr("Payment")}</h2>
        </div>

        {/* Accepted methods */}
        <div className="flex items-center gap-3 mb-6">
          <PayMarks />
          <Lock className="w-3.5 h-3.5 text-[var(--sf-gold-dark)] ms-auto" />
          <span className="text-[10px] uppercase tracking-[0.15em] text-[var(--sf-text-muted)]">{tr("SSL Secured")}</span>
        </div>

        {/* Apple Pay / Google Pay — one tap, shown only where available */}
        <ExpressCheckoutElement
          options={{
            buttonType: { applePay: 'buy', googlePay: 'buy' },
            buttonTheme: { applePay: 'black', googlePay: 'black' },
            buttonHeight: 48,
            paymentMethods: { applePay: 'always', googlePay: 'always', link: 'never', paypal: 'never', amazonPay: 'never', klarna: 'never' },
          }}
          onReady={({ availablePaymentMethods }) => setWalletsReady(Boolean(availablePaymentMethods))}
          onConfirm={() => { void confirm() }}
        />
        {walletsReady && (
          <div className="flex items-center gap-4 my-6 text-[10px] uppercase tracking-[0.2em] text-[var(--sf-text-muted)]">
            <span className="h-px flex-1 bg-[var(--sf-border)]" />
            {tr('or pay by card')}
            <span className="h-px flex-1 bg-[var(--sf-border)]" />
          </div>
        )}

        {/* Card form */}
        <PaymentElement
          options={{
            layout: 'tabs',
            wallets: { applePay: 'never', googlePay: 'never' },
            fields: { billingDetails: { name: 'never', email: 'never' } },
          }}
        />

        {errorMsg && (
          <div className="mt-4 bg-red-50 border border-red-100 rounded-xl px-4 py-3">
            <p className="text-sm text-red-600">{errorMsg}</p>
          </div>
        )}
      </div>

      <div className="flex gap-3">
        <button
          type="button"
          onClick={onBack}
          disabled={status === 'processing'}
          className="lux-btn lux-btn-ghost !px-5 text-[var(--sf-text)] disabled:opacity-40"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" /> {tr("Edit details")}
        </button>
        <button
          type="submit"
          disabled={!stripe || status === 'processing'}
          className="lux-btn lux-btn-gold flex-1 disabled:opacity-50"
        >
          <Lock className="w-4 h-4" />
          {status === 'processing' ? tr('Processing…') : `${tr('Pay')} ${formatPrice(total)}`}
        </button>
      </div>
    </form>
  )
}

// ─── Main checkout page ───────────────────────────────────────────────────────
export default function CheckoutPage() {
  const tr = useTr()
  const { locale } = useLanguage()
  const ar = locale === 'ar'
  const { items, total, clearCart, restoreItems } = useCartStore()
  const [form, setForm] = useState<ContactForm>(INITIAL_FORM)
  const [waUpdates, setWaUpdates] = useState(true)
  // Honeypot against order bots: hidden from people, left empty by them.
  const honeypotRef = useRef<HTMLInputElement>(null)
  const [step, setStep] = useState<1 | 2>(1)
  const [clientSecret, setClientSecret] = useState<string | null>(null)
  const [intentTotal, setIntentTotal] = useState(0)
  const [loadingIntent, setLoadingIntent] = useState(false)
  const [intentError, setIntentError] = useState('')

  // Card payment enabled check (WhatsApp / COD / Whish are unaffected)
  const [cardEnabled, setCardEnabled] = useState(Boolean(STRIPE_KEY))
  useEffect(() => {
    // Public settings; the admin can switch card payments off.
    fetch('/api/settings')
      .then(r => r.json())
      .then((d: Record<string, string>) => {
        if (d.paymentEnabled === 'false') {
          setCardEnabled(false)
          setPaymentMethod(m => m === 'card' ? 'whish' : m)
        }
      })
      .catch(() => {})
  }, [])

  // Shipping config (fetched from DB via settings API)
  const [shippingThreshold, setShippingThreshold] = useState(50)
  const [shippingFee, setShippingFee] = useState(5)
  useEffect(() => {
    fetch('/api/shipping-config')
      .then(r => r.json())
      .then((d: { threshold: number; fee: number }) => {
        if (d.threshold) setShippingThreshold(d.threshold)
        if (d.fee !== undefined) setShippingFee(d.fee)
      })
      .catch(() => {})
  }, [])

  // Payment method
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'whish' | 'cod'>(STRIPE_KEY ? 'card' : 'whish')
  const [whatsappNumber, setWhatsappNumber] = useState('+961 3 054 122')
  const [showCountry, setShowCountry] = useState(true)
  const [manualOrderDone, setManualOrderDone] = useState(false)
  const [manualOrderData, setManualOrderData] = useState<any>(null)

  useEffect(() => {
    fetch('/api/settings')
      .then(r => r.json())
      .then((d: any) => {
        if (d.storeWhatsapp) setWhatsappNumber(d.storeWhatsapp)
        if (d.checkoutShowCountry === 'false') setShowCountry(false)
      })
      .catch(() => {})
  }, [])

  // Discount code state
  const [discountInput, setDiscountInput] = useState('')
  const [discountLoading, setDiscountLoading] = useState(false)
  const [discountError, setDiscountError] = useState('')
  const [appliedDiscount, setAppliedDiscount] = useState<{
    code: string; type: string; value: number; discountAmount: number
  } | null>(null)

  const cartTotal = total()
  // Shipping by delivery zone (lib/shipping-zones); Lebanon's fee comes from the admin settings.
  const zone = zoneFor(form.country)
  const freeFrom = zone && zone.id !== 'lb' ? zone.freeFrom : shippingThreshold
  const shipping = zone ? shippingCost(zone, cartTotal, { threshold: shippingThreshold, fee: shippingFee }) : 0
  const codAvailable = !!zone?.cod
  useEffect(() => {
    if (!codAvailable && paymentMethod === 'cod') setPaymentMethod('whish')
  }, [codAvailable, paymentMethod])
  const discountAmount = appliedDiscount?.discountAmount ?? 0
  const orderTotal = cartTotal + shipping - discountAmount

  async function applyDiscount() {
    if (!discountInput.trim()) return
    setDiscountLoading(true)
    setDiscountError('')
    try {
      const res = await fetch('/api/discount/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: discountInput, orderTotal: cartTotal + shipping }),
      })
      const data = await res.json()
      if (!res.ok) {
        setDiscountError(data.error ? tr(data.error) : tr('Invalid code'))
        setAppliedDiscount(null)
      } else {
        setAppliedDiscount(data)
        setDiscountInput('')
        setDiscountError('')
      }
    } catch {
      setDiscountError(tr('Could not validate code. Try again.'))
    } finally {
      setDiscountLoading(false)
    }
  }

  // Abandoned checkout: once an e-mail or phone is typed, the cart is saved, so we
  // can send one reminder if the order is not finished. The reminder link
  // (?restore=…) puts the same items back.
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('restore')
    if (!id) return
    fetch(`/api/cart/draft?id=${encodeURIComponent(id)}`)
      .then(r => (r.ok ? r.json() : null))
      .then((d: { items?: Parameters<typeof restoreItems>[0] } | null) => {
        if (d?.items?.length) {
          restoreItems(d.items)
          try { localStorage.setItem(CART_KEY, id) } catch {}
        }
      })
      .catch(() => {})
      .finally(() => window.history.replaceState(null, '', window.location.pathname))
  }, [restoreItems])

  useEffect(() => {
    const email = form.email.trim()
    const phoneDigits = form.phone.replace(/\D/g, '')
    if (manualOrderDone || !items.length || (!/^\S+@\S+\.\S+$/.test(email) && phoneDigits.length < 7)) return
    const t = setTimeout(() => {
      let id: string | null = null
      try { id = localStorage.getItem(CART_KEY) } catch {}
      fetch('/api/cart/draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id, email, phone: form.phone, name: `${form.firstName} ${form.lastName}`.trim(), lang: ar ? 'ar' : 'en',
          items: items.map(i => ({ productId: i.product.id, quantity: i.quantity })),
        }),
        keepalive: true,
      })
        .then(r => (r.ok ? r.json() : null))
        .then((d: { id?: string | null } | null) => { if (d?.id) try { localStorage.setItem(CART_KEY, d.id) } catch {} })
        .catch(() => {})
    }, 1500)
    return () => clearTimeout(t)
  }, [form.email, form.phone, form.firstName, form.lastName, items, ar, manualOrderDone])

  const setField = useCallback(
    (k: keyof ContactForm, v: string) => setForm((f) => ({ ...f, [k]: v })),
    [],
  )

  function buildWhatsAppMessage(order: any) {
    const method = order.paymentMethod === 'whish' ? '💳 Whish Money'
                 : order.paymentMethod === 'cod'   ? '💵 Cash on Delivery'
                 :                                   '💳 Credit / Debit Card'
    const items  = order.items.map((i: any) => `  • ${i.title}${i.preOrder ? ' (PRE-ORDER)' : ''} × ${i.quantity} = $${(i.price * i.quantity).toFixed(2)}`).join('\n')
    const addr   = order.shippingAddress
    return encodeURIComponent(
      `🛒 *New Order — CELLAVIVA*\n\n` +
      `📋 *Order ID:* ${order.orderId.slice(0,10).toUpperCase()}\n` +
      `💰 *Payment:* ${method}\n\n` +
      `👤 *Customer:*\n` +
      `  Name: ${order.customerName}\n` +
      `  Phone: ${order.customerPhone}\n` +
      `  Email: ${order.customerEmail}\n\n` +
      `📦 *Items:*\n${items}\n\n` +
      `🚚 *Shipping Address:*\n` +
      `  ${addr.address}\n` +
      `  ${addr.city}, ${addr.country} ${addr.postalCode}\n\n` +
      `💵 *Total: $${order.total.toFixed(2)}*`
    )
  }

  async function handleManualOrder(e: React.FormEvent) {
    e.preventDefault()
    setLoadingIntent(true)
    setIntentError('')
    try {
      const res = await fetch('/api/orders/manual', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName:  `${form.firstName} ${form.lastName}`.trim(),
          customerEmail: form.email,
          customerPhone: form.phone,
          address:       form.address,
          city:          form.city,
          country:       form.country,
          postalCode:    form.postalCode,
          cartItems: items.map(i => ({
            productId: i.product.id,
            slug:      i.product.slug,
            quantity:  i.quantity,
          })),
          shippingAmount: shipping,
          discountCode:   appliedDiscount?.code ?? null,
          discountAmount: appliedDiscount?.discountAmount ?? 0,
          paymentMethod,
          lang: ar ? 'ar' : 'en',
          whatsappUpdates: waUpdates,
          cartToken: (() => { try { return localStorage.getItem(CART_KEY) } catch { return null } })(),
          website: honeypotRef.current?.value ?? '',
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ? tr(data.error) : tr('Could not place order'))
      clearCart()
      try { localStorage.removeItem(CART_KEY) } catch {}
      setManualOrderData(data)
      setManualOrderDone(true)
      trackPurchase({ orderId: data.orderId, value: Number(data.total) || 0 })
      const waNumber = whatsappNumber.replace(/\D/g, '') || '9613054122'
      const msg = buildWhatsAppMessage(data)
      window.open(`https://wa.me/${waNumber}?text=${msg}`, '_blank')
    } catch (err) {
      setIntentError(err instanceof Error ? err.message : tr('Something went wrong'))
    } finally {
      setLoadingIntent(false)
    }
  }

  async function handleContinue(e: React.FormEvent) {
    e.preventDefault()
    setLoadingIntent(true)
    setIntentError('')
    try {
      const res = await fetch('/api/payment/intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: `${form.firstName} ${form.lastName}`.trim(),
          customerEmail: form.email,
          customerPhone: form.phone,
          cartItems: items.map((i) => ({
            productId: i.product.id,
            slug: i.product.slug,
            quantity: i.quantity,
            clientPrice: i.product.salePrice ?? i.product.price,
          })),
          shippingAmount: shipping,
          discountCode: appliedDiscount?.code ?? null,
          discountAmount: appliedDiscount?.discountAmount ?? 0,
          shippingAddress: {
            address: form.address,
            city: form.city,
            country: form.country,
            postalCode: form.postalCode,
          },
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(typeof data.error === 'string' ? tr(data.error) : tr('Could not create payment session'))
      setClientSecret(data.clientSecret)
      setIntentTotal(data.total)
      setStep(2)
    } catch (err) {
      setIntentError(err instanceof Error ? err.message : tr('Something went wrong'))
    } finally {
      setLoadingIntent(false)
    }
  }

  // Manual order success screen
  if (manualOrderDone && manualOrderData) {
    const msg = buildWhatsAppMessage(manualOrderData)
    const waNumber = whatsappNumber.replace(/\D/g, '') || '9613054122'
    const waUrl = `https://wa.me/${waNumber}?text=${msg}`
    return (
      <div className="lux-paper min-h-screen flex items-center justify-center px-4 py-20">
        <div className="lux-panel max-w-md w-full text-center p-8 sm:p-10">
          <SuccessMark />
          <p className="lux-eyebrow mb-3">{bi(ar, 'Thank you', 'شكرًا لك')}</p>
          <h2 className="lux-display text-4xl text-[var(--sf-text)] mb-3">{tr("Order Placed!")}</h2>
          <p className="text-[var(--sf-text-muted)] mb-1">
            {tr('Order')} <span dir="ltr" className="font-semibold tracking-wider text-[var(--sf-text)]">#{manualOrderData.orderId.slice(0,10).toUpperCase()}</span>
          </p>
          <p className="text-[var(--sf-text-muted)] leading-relaxed mb-8">
            {manualOrderData.paymentMethod === 'whish'
              ? tr('Please send payment via Whish Money. Our team will confirm your order via WhatsApp.')
              : manualOrderData.paymentMethod === 'cod'
              ? tr('Your order will be delivered and you pay upon receipt.')
              : tr('Your order details have been sent via WhatsApp. Our team will confirm shortly.')}
          </p>

          {/* WhatsApp button */}
          <a href={waUrl} target="_blank" rel="noreferrer"
            className="lux-btn w-full text-white mb-4 hover:opacity-95"
            style={{ background: '#1FA855' }}>
            <MessageCircle className="w-5 h-5" />
            {tr("Send Order via WhatsApp")}
          </a>

          {/* Whish instructions */}
          {manualOrderData.paymentMethod === 'whish' && (
            <div className="rounded-2xl border border-[var(--sf-gold)]/40 bg-[var(--sf-gold)]/[0.06] p-5 mb-6 text-start">
              <p className="lux-eyebrow lux-left mb-3">{tr("Whish Payment Instructions")}</p>
              <ol className="text-[var(--sf-text)] text-sm leading-relaxed space-y-1.5 list-decimal ps-4 marker:text-[var(--sf-gold-dark)]">
                <li>{bi(ar, 'Open your Whish app and choose “Send Money”.', 'افتح تطبيق Whish واختر «إرسال الأموال».')}</li>
                <li>
                  {bi(ar, 'Send to our number: ', 'أرسل إلى رقمنا: ')}
                  <span dir="ltr" className="font-bold">{whatsappNumber}</span>
                  <button type="button" onClick={() => navigator.clipboard?.writeText(whatsappNumber.replace(/\s/g, ''))} className="ms-2 text-xs uppercase tracking-[0.15em] text-[var(--sf-gold-dark)] underline underline-offset-4">
                    {bi(ar, 'Copy', 'نسخ')}
                  </button>
                </li>
                <li>{bi(ar, 'Amount: ', 'المبلغ: ')}<span dir="ltr" className="font-bold">${manualOrderData.total.toFixed(2)}</span></li>
                <li>{bi(ar, 'Send a screenshot of the transfer via WhatsApp and we will confirm your order.', 'أرسل لقطة شاشة للتحويل عبر واتساب، وسنؤكّد طلبك.')}</li>
              </ol>
            </div>
          )}

          <Link href="/products"
            className="lux-btn lux-btn-ghost text-[var(--sf-text)]">
            {tr("Continue Shopping")}
          </Link>
        </div>
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="lux-paper min-h-screen flex items-center justify-center px-4 py-20">
        <div className="text-center">
          <ShoppingBag className="w-14 h-14 text-[var(--sf-gold)] mx-auto mb-6" strokeWidth={1.2} />
          <h2 className="lux-display text-4xl text-[var(--sf-text)] mb-3">{tr("Your cart is empty")}</h2>
          <p className="text-[var(--sf-text-muted)] mb-8">{tr("Add some products before checking out.")}</p>
          <Link href="/products" className="lux-btn lux-btn-gold">
            {tr("Shop Now")}
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="lux-paper min-h-screen">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-20">
        {/* Back */}
        <Link href="/products" className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-[var(--sf-text-muted)] hover:text-[var(--sf-gold-dark)] transition-colors mb-8">
          <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" /> {tr("Continue Shopping")}
        </Link>

        {/* Title + step indicator */}
        <div className="mb-10">
          <p className="lux-eyebrow lux-left mb-3">{bi(ar, 'Secure Checkout', 'دفع آمن')}</p>
          <h1 className="lux-display text-4xl sm:text-5xl text-[var(--sf-text)] mb-7">{bi(ar, 'Checkout', 'إتمام الطلب')}</h1>
          <div className="flex items-center gap-4">
            <div className={`flex items-center gap-2.5 text-[11px] uppercase tracking-[0.18em] ${step === 1 ? 'text-[var(--sf-text)]' : 'text-[var(--sf-gold-dark)]'}`}>
              <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs border ${step === 1 ? 'bg-[var(--sf-primary)] border-[var(--sf-primary)] text-[#F7F4EC]' : 'border-[var(--sf-gold)] text-[var(--sf-gold-dark)]'}`}>
                {step === 2 ? <CheckCircle2 className="w-4 h-4" /> : '1'}
              </span>
              {tr("Contact & Shipping")}
            </div>
            <span className="h-px w-10 sm:w-16 bg-gradient-to-r from-[var(--sf-gold)] to-[var(--sf-gold)]/20" />
            <div className={`flex items-center gap-2.5 text-[11px] uppercase tracking-[0.18em] ${step === 2 ? 'text-[var(--sf-text)]' : 'text-[var(--sf-text-muted)]/70'}`}>
              <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs border ${step === 2 ? 'bg-[var(--sf-primary)] border-[var(--sf-primary)] text-[#F7F4EC]' : 'border-[var(--sf-border)]'}`}>2</span>
              {tr("Payment")}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 lg:gap-10">
          {/* Left column */}
          <div className="lg:col-span-3">
            {/* ── Step 1: Contact & Shipping ── */}
            {step === 1 && (
              <form onSubmit={paymentMethod === 'card' ? handleContinue : handleManualOrder} className="space-y-5">
                <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', top: 'auto', width: 1, height: 1, overflow: 'hidden' }}>
                  <label>Leave this field empty<input ref={honeypotRef} type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" /></label>
                </div>
                <div className={PANEL}>
                  <h2 className={H2}>{tr("Contact Information")}</h2>
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className={LABEL}>{tr("First Name")} <span className={REQ}>*</span></label>
                        <input required value={form.firstName} onChange={(e) => setField('firstName', e.target.value)} className={INPUT} placeholder={tr("Jane")} />
                      </div>
                      <div>
                        <label className={LABEL}>{tr("Last Name")} <span className={REQ}>*</span></label>
                        <input required value={form.lastName} onChange={(e) => setField('lastName', e.target.value)} className={INPUT} placeholder={tr("Smith")} />
                      </div>
                    </div>
                    <div>
                      <label className={LABEL}>{tr("Email Address")} <span className={REQ}>*</span></label>
                      <input required type="email" value={form.email} onChange={(e) => setField('email', e.target.value)} className={INPUT} placeholder="jane@example.com" />
                      <p className="mt-2 text-xs text-[var(--sf-text-muted)]">
                        {bi(ar, 'If you don\'t finish your order, we may send you one e-mail reminder about your cart. You can stop it anytime.', 'إذا لم تكمل طلبك، قد نرسل لك تذكيراً واحداً بسلتك عبر البريد الإلكتروني. يمكنك إيقافه في أي وقت.')}
                      </p>
                    </div>
                    <div>
                      <label className={LABEL}>{tr("Phone")} {paymentMethod === 'card'
                        ? <span className={OPT}>{tr("(optional)")}</span>
                        : <span className={REQ}>*</span>}</label>
                      <input type="tel" dir="ltr" required={paymentMethod !== 'card'} value={form.phone} onChange={(e) => setField('phone', e.target.value)} className={INPUT} placeholder="+961 3 000 000" />
                      {paymentMethod !== 'card' && (
                        <p className="mt-2 text-xs text-[var(--sf-text-muted)]">
                          {bi(ar, 'We contact you on this number via WhatsApp to confirm your order and delivery.', 'نتواصل معك على هذا الرقم عبر واتساب لتأكيد الطلب والتوصيل.')}
                        </p>
                      )}
                      {paymentMethod !== 'card' && (
                        <label className="mt-3 flex items-start gap-2.5 text-sm text-[var(--sf-text-muted)] cursor-pointer">
                          <input type="checkbox" checked={waUpdates} onChange={(e) => setWaUpdates(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#1F4D3A]" />
                          <span>{bi(ar, 'Send me order and delivery updates on WhatsApp.', 'أرسلوا لي تحديثات الطلب والتوصيل على واتساب.')}</span>
                        </label>
                      )}
                    </div>
                  </div>
                </div>

                <div className={PANEL}>
                  <h2 className={H2}>{tr("Shipping Address")}</h2>
                  <div className="space-y-4">
                    <div>
                      <label className={LABEL}>{tr("Address")} <span className={REQ}>*</span></label>
                      <input required value={form.address} onChange={(e) => setField('address', e.target.value)} className={INPUT} placeholder={bi(ar, 'Street, building, floor', 'الشارع، المبنى، الطابق')} />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className={LABEL}>{tr("City")} <span className={REQ}>*</span></label>
                        <input required value={form.city} onChange={(e) => setField('city', e.target.value)} className={INPUT} placeholder={bi(ar, 'Beirut', 'بيروت')} />
                      </div>
                      <div>
                        <label className={LABEL}>{tr("Postal Code")} <span className={OPT}>{tr("(optional)")}</span></label>
                        <input value={form.postalCode} onChange={(e) => setField('postalCode', e.target.value)} className={INPUT} placeholder={bi(ar, 'If any', 'إن وُجد')} />
                      </div>
                    </div>
                    {showCountry && (
                      <div>
                        <label className={LABEL}>{tr("Country")} <span className={REQ}>*</span></label>
                        <select required value={form.country} onChange={(e) => setField('country', e.target.value)} className={INPUT}>
                          {COUNTRIES.filter((c) => SHIPPING_COUNTRIES.includes(c.code)).map((c) => (
                            <option key={c.code} value={c.code}>{ar ? `${c.name.split(' ')[0]} ${regionName(c.code)}` : c.name}</option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                </div>

                {/* ── Payment Method ── */}
                <div className={PANEL}>
                  <h2 className={H2}>{tr("Payment Method")}</h2>
                  <div className="space-y-3">
                    {/* Credit Card — hidden when admin disables card payments */}
                    {cardEnabled && (
                      <label className={optionCls(paymentMethod === 'card')}>
                        <input type="radio" name="paymentMethod" value="card" checked={paymentMethod === 'card'} onChange={() => setPaymentMethod('card')} className="sr-only" />
                        <div className={radioCls(paymentMethod === 'card')}>
                          {paymentMethod === 'card' && <div className="w-2.5 h-2.5 rounded-full bg-[var(--sf-gold)]" />}
                        </div>
                        <span className={ICON_WRAP}><CreditCard className="w-5 h-5" /></span>
                        <div className="min-w-0">
                          <p className="text-[1.05rem] text-[var(--sf-text)]" style={{ fontFamily: 'var(--sf-font-display)' }}>{tr("Card, Apple Pay & Google Pay")}</p>
                          <p className="text-xs text-[var(--sf-text-muted)] mb-2">{tr("Pay instantly and securely — processed by Stripe")}</p>
                          <PayMarks />
                        </div>
                      </label>
                    )}

                    {/* Whish Money */}
                    <label className={optionCls(paymentMethod === 'whish')}>
                      <input type="radio" name="paymentMethod" value="whish" checked={paymentMethod === 'whish'} onChange={() => setPaymentMethod('whish')} className="sr-only" />
                      <div className={radioCls(paymentMethod === 'whish')}>
                        {paymentMethod === 'whish' && <div className="w-2.5 h-2.5 rounded-full bg-[var(--sf-gold)]" />}
                      </div>
                      <span className={ICON_WRAP}><Smartphone className="w-5 h-5" /></span>
                      <div>
                        <p className="text-[1.05rem] text-[var(--sf-text)]" style={{ fontFamily: 'var(--sf-font-display)' }}>{tr("Whish Money")}</p>
                        <p className="text-xs text-[var(--sf-text-muted)] leading-relaxed">
                          {bi(ar, 'Transfer the amount via the Whish app to ', 'حوّل المبلغ عبر تطبيق Whish إلى ')}
                          <span dir="ltr" className="font-semibold text-[var(--sf-gold-dark)]">{whatsappNumber}</span>
                          {bi(ar, ' — we confirm via WhatsApp', ' — نؤكّد طلبك عبر واتساب')}
                        </p>
                      </div>
                    </label>

                    {/* Cash on Delivery (only where the delivery zone allows it) */}
                    {codAvailable && <label className={optionCls(paymentMethod === 'cod')}>
                      <input type="radio" name="paymentMethod" value="cod" checked={paymentMethod === 'cod'} onChange={() => setPaymentMethod('cod')} className="sr-only" />
                      <div className={radioCls(paymentMethod === 'cod')}>
                        {paymentMethod === 'cod' && <div className="w-2.5 h-2.5 rounded-full bg-[var(--sf-gold)]" />}
                      </div>
                      <span className={ICON_WRAP}><Banknote className="w-5 h-5" /></span>
                      <div>
                        <p className="text-[1.05rem] text-[var(--sf-text)]" style={{ fontFamily: 'var(--sf-font-display)' }}>{tr("Cash on Delivery")}</p>
                        <p className="text-xs text-[var(--sf-text-muted)]">{tr("Pay when your order arrives")}</p>
                      </div>
                    </label>}
                  </div>
                </div>

                {intentError && (
                  <div className="rounded-2xl border border-red-300/60 bg-red-500/[0.06] px-5 py-4">
                    <p className="text-sm text-red-600">{intentError}</p>
                  </div>
                )}

                <HygieneNotice variant="checkout" />

                <button
                  type="submit"
                  disabled={loadingIntent}
                  className="lux-btn lux-btn-gold w-full !py-[1.15rem] disabled:opacity-50"
                >
                  {paymentMethod === 'cod' ? <Banknote className="w-4 h-4" /> :
                   paymentMethod === 'whish' ? <Smartphone className="w-4 h-4" /> :
                   <CreditCard className="w-4 h-4" />}
                  {loadingIntent ? tr('Placing order…') :
                   paymentMethod === 'cod' ? tr('Place Order — Cash on Delivery') :
                   paymentMethod === 'whish' ? tr('Place Order — Pay via Whish') :
                   tr('Continue to Payment')}
                  <ChevronRight className="w-4 h-4 rtl:rotate-180" />
                </button>

                {/* Trust strip */}
                <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[10px] uppercase tracking-[0.18em] text-[var(--sf-text-muted)]">
                  <span className="flex items-center gap-1.5"><Lock className="w-3.5 h-3.5 text-[var(--sf-gold-dark)]" /> {tr("SSL Secured")}</span>
                  <span className="flex items-center gap-1.5"><MessageCircle className="w-3.5 h-3.5 text-[var(--sf-gold-dark)]" /> {bi(ar, 'WhatsApp confirmation', 'تأكيد عبر واتساب')}</span>
                  <span className="flex items-center gap-1.5"><Truck className="w-3.5 h-3.5 text-[var(--sf-gold-dark)]" /> {tr("Fast Delivery")}</span>
                </div>
              </form>
            )}

            {/* ── Step 2: Payment ── */}
            {step === 2 && clientSecret && (
              <Elements
                stripe={stripePromise}
                options={{
                  clientSecret,
                  locale: ar ? 'ar' : 'en',
                  appearance: stripeAppearance(typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark'),
                }}
              >
                <PaymentForm
                  total={intentTotal}
                  onBack={() => setStep(1)}
                  onSuccess={(piId) => {
                    clearCart()
                    window.location.href = `/checkout/success?payment_intent=${piId}`
                  }}
                />
              </Elements>
            )}
          </div>

          {/* Right: Order summary */}
          <div className="lg:col-span-2">
            <div className={`${PANEL} lg:sticky lg:top-28`}>
              <h2 className={H2}>{tr("Order Summary")}</h2>
              <div className="space-y-4 mb-5">
                {items.map(({ product, quantity }) => (
                  <div key={product.id} className="flex gap-4">
                    <CartThumb product={product} className="w-16 h-16 rounded-xl border border-[var(--sf-border)]" />
                    <div className="flex-1 min-w-0">
                      <p className="text-[1.02rem] text-[var(--sf-text)] leading-snug" style={{ fontFamily: 'var(--sf-font-display)' }}><CartItemTitle product={product} /></p>
                      <p className="text-[11px] uppercase tracking-[0.15em] text-[var(--sf-text-muted)] mt-1">{tr('Qty:')} {quantity}</p>
                      <p className="text-sm text-[var(--sf-gold-dark)] mt-1">
                        {formatPrice((product.salePrice ?? product.price) * quantity)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              {/* Discount code input */}
              {step === 1 && (
                <div className="mb-4">
                  {appliedDiscount ? (
                    <div className="flex items-center justify-between border border-[var(--sf-gold)]/50 bg-[var(--sf-gold)]/[0.07] rounded-xl px-3.5 py-2.5">
                      <div className="flex items-center gap-2">
                        <Tag className="w-4 h-4 text-[var(--sf-gold-dark)]" />
                        <span className="text-sm font-semibold text-[var(--sf-text)] font-mono">{appliedDiscount.code}</span>
                        <span className="text-xs text-[var(--sf-primary)]">−{formatPrice(appliedDiscount.discountAmount)}</span>
                      </div>
                      <button onClick={() => setAppliedDiscount(null)} className="p-1 text-[var(--sf-text-muted)] hover:text-[var(--sf-gold-dark)] transition-colors">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <input
                        value={discountInput}
                        onChange={(e) => setDiscountInput(e.target.value.toUpperCase())}
                        onKeyDown={(e) => e.key === 'Enter' && applyDiscount()}
                        placeholder={tr("Promo code")}
                        className="flex-1 min-w-0 bg-[var(--sf-bg)] border border-[var(--sf-border)] rounded-xl px-3.5 py-2.5 text-sm text-[var(--sf-text)] font-mono uppercase placeholder:normal-case placeholder:font-sans placeholder:text-[var(--sf-text-muted)]/60 focus:outline-none focus:border-[var(--sf-gold)] focus:ring-2 focus:ring-[var(--sf-gold)]/25 transition"
                      />
                      <button
                        onClick={applyDiscount}
                        disabled={discountLoading || !discountInput.trim()}
                        className="px-4 py-2.5 rounded-xl border border-[var(--sf-gold)]/60 text-[11px] uppercase tracking-[0.18em] text-[var(--sf-text)] hover:bg-[var(--sf-gold)]/10 transition-colors disabled:opacity-40 flex items-center gap-1.5"
                      >
                        {discountLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : tr('Apply')}
                      </button>
                    </div>
                  )}
                  {discountError && <p className="mt-1.5 text-xs text-red-500">{discountError}</p>}
                </div>
              )}

              <div className="border-t border-[var(--sf-border)] pt-4 space-y-2.5">
                <div className="flex justify-between text-sm text-[var(--sf-text-muted)]">
                  <span>{tr("Subtotal")}</span>
                  <span className="text-[var(--sf-text)]">{formatPrice(cartTotal)}</span>
                </div>
                <div className="flex justify-between text-sm text-[var(--sf-text-muted)]">
                  <span>{tr("Shipping")}</span>
                  <span className={shipping === 0 ? 'uppercase tracking-[0.15em] text-xs text-[var(--sf-primary)] font-semibold' : 'text-[var(--sf-text)]'}>
                    {shipping === 0 ? tr('FREE') : formatPrice(shipping)}
                  </span>
                </div>
                {shipping > 0 && (
                  <p className="text-xs text-[var(--sf-text-muted)]">{tr('Add')} {formatPrice(freeFrom - cartTotal)} {tr('more for free shipping')}</p>
                )}
                {discountAmount > 0 && (
                  <div className="flex justify-between text-sm text-[var(--sf-primary)]">
                    <span className="flex items-center gap-1.5"><Tag className="w-3.5 h-3.5" /> {tr("Discount")}</span>
                    <span className="font-semibold">−{formatPrice(discountAmount)}</span>
                  </div>
                )}
                <div className="border-t border-[var(--sf-border)] pt-4 mt-1 flex items-baseline justify-between">
                  <span className="text-[11px] uppercase tracking-[0.2em] text-[var(--sf-text)]">{tr("Total")}</span>
                  <span className="lux-display text-3xl text-[var(--sf-gold-dark)]">{formatPrice(Math.max(0, orderTotal))}</span>
                </div>
              </div>
              <p className="text-center text-xs text-[var(--sf-text-muted)] leading-relaxed mt-6">
                {tr('By continuing, you agree to our')}{' '}
                <Link href="/terms" className="underline underline-offset-2 hover:text-[var(--sf-gold-dark)]">{tr("Terms")}</Link>,{' '}
                <Link href="/returns" className="underline underline-offset-2 hover:text-[var(--sf-gold-dark)]">{bi(ar, 'Returns Policy', 'سياسة الإرجاع')}</Link> {tr('and')}{' '}
                <Link href="/privacy" className="underline underline-offset-2 hover:text-[var(--sf-gold-dark)]">{tr("Privacy Policy")}</Link>.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
