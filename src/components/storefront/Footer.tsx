'use client'
import { Mail } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import type { StoreSettings } from '@/types'
import { DEFAULT_SETTINGS } from '@/lib/defaults'
import { useLanguage, useTx } from '@/lib/i18n'
import { productText } from '@/lib/catalog'
import { EmojiIcon } from '@/components/ui/EmojiIcon'
import { bi, ovText } from '@/lib/i18n/texts'
import { COPYRIGHT_AR, STORE_TAGLINE_AR } from '@/lib/i18n/fixed-ar'

const CERTIFICATIONS = [
  { icon: '🌱', label: 'Vegan', ar: 'نباتي' },
  { icon: '🐰', label: 'Cruelty-Free', ar: 'خالٍ من القسوة' },
  { icon: '⚗️', label: 'pH Balanced', ar: 'متوازن الحموضة' },
  { icon: '♻️', label: 'Eco Packaging', ar: 'تغليف صديق للبيئة' },
]

interface FooterProps {
  settings?: StoreSettings
  cardPayments?: boolean
}

export function Footer({ settings = DEFAULT_SETTINGS, cardPayments = false }: FooterProps) {
  const [email, setEmail] = useState('')
  const { locale, t } = useLanguage()
  const tx = useTx()
  const [subState, setSubState] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')

  async function handleNewsletter(e: React.FormEvent) {
    e.preventDefault()
    if (!email) return
    setSubState('loading')
    try {
      await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Newsletter', email, message: 'Newsletter signup – 10% discount requested.' }),
      })
      setSubState('success')
      setEmail('')
    } catch {
      setSubState('error')
    }
  }

  return (
    <footer className="lux-forest lux-grain text-[#F1ECDF]/60 border-t border-[var(--sf-gold)]/25">
      {/* Top trust strip */}
      <div className="border-b border-[var(--sf-gold)]/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-wrap items-center justify-center gap-6 sm:gap-12">
          {[
            { icon: '🔒', text: tx('Secure Checkout', 'دفع آمن'), sub: tx('SSL encrypted', 'مشفّر بتقنية SSL') },
            { icon: '🚚', text: tx('Free Shipping', 'شحن مجاني'), sub: tx('On orders $50+', 'للطلبات فوق 50$') },
            { icon: '💵', text: tx('Cash on Delivery', 'الدفع عند الاستلام'), sub: tx('Pay when it arrives', 'ادفع عندما يصلك طلبك') },
            { icon: '🌿', text: tx('97% Plant-Based', 'نباتي بنسبة 97٪'), sub: tx('No nasty chemicals', 'بلا مواد كيميائية ضارة') },
          ].map((t) => (
            <div key={t.text} className="flex items-center gap-3">
              <span className="lux-medallion lux-medallion-dark !w-11 !h-11 text-lg"><EmojiIcon emoji={t.icon} /></span>
              <div>
                <p className="text-[#F7F4EC] text-[1.05rem]" style={{ fontFamily: 'var(--sf-font-display)' }}>{t.text}</p>
                <p className="text-[#F1ECDF]/45 text-[10px] uppercase tracking-[0.18em]">{t.sub}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-10">
          {/* Brand */}
          <div className="md:col-span-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/company/logo-cellaviva-lab-white.png"
              alt="CELLAVIVA LAB — we care we share"
              width={467}
              height={153}
              className="h-16 w-auto"
            />
            <p className="mt-4 text-sm text-[#F1ECDF]/55 leading-relaxed max-w-xs">
              {locale === 'ar' ? ovText('ar', STORE_TAGLINE_AR) : settings.storeTagline}
            </p>

            {/* Certifications */}
            <div className="flex gap-3 mt-5">
              {CERTIFICATIONS.map((c) => (
                <div key={c.label} className="flex flex-col items-center gap-1 border border-[var(--sf-gold)]/20 rounded-xl px-3 py-2.5 text-center">
                  <span className="text-lg text-[var(--sf-gold-light)]"><EmojiIcon emoji={c.icon} /></span>
                  <span className="text-[9px] uppercase tracking-[0.15em] text-[#F1ECDF]/45">{tx(c.label, c.ar)}</span>
                </div>
              ))}
            </div>

            {/* Social */}
            <div className="flex gap-3 mt-6">
              {[
                {
                  label: 'Instagram', href: settings.socialInstagram,
                  bg: 'hover:bg-gradient-to-br hover:from-[#f09433] hover:via-[#e6683c] hover:via-[#dc2743] hover:via-[#cc2366] hover:to-[#bc1888]',
                  icon: (
                    <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                    </svg>
                  ),
                },
                {
                  label: 'Facebook', href: settings.socialFacebook,
                  bg: 'hover:bg-[#1877F2]',
                  icon: (
                    <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                    </svg>
                  ),
                },
                {
                  label: 'TikTok', href: settings.socialTikTok,
                  bg: 'hover:bg-[#000000]',
                  icon: (
                    <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                      <path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1V9.01a6.31 6.31 0 00-.79-.05 6.34 6.34 0 00-6.34 6.34 6.34 6.34 0 006.34 6.34 6.34 6.34 0 006.33-6.34V8.69a8.18 8.18 0 004.78 1.52V6.76a4.85 4.85 0 01-1.01-.07z"/>
                    </svg>
                  ),
                },
                {
                  label: 'WhatsApp', href: (settings as any).storeWhatsapp ? `https://wa.me/${((settings as any).storeWhatsapp || '').replace(/\D/g,'')}` : '',
                  bg: 'hover:bg-[#25D366]',
                  icon: (
                    <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                    </svg>
                  ),
                },
                {
                  label: 'X (Twitter)', href: settings.socialTwitter,
                  bg: 'hover:bg-[#000000]',
                  icon: (
                    <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.736l7.737-8.835L1.254 2.25H8.08l4.253 5.622zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                    </svg>
                  ),
                },
              ].filter(s => s.href).map(({ label, href, bg, icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={label}
                  className={`w-9 h-9 rounded-full border border-[var(--sf-gold)]/30 flex items-center justify-center text-[var(--sf-gold-light)]/80 hover:text-[var(--sf-ink)] hover:bg-[var(--sf-gold)] hover:border-[var(--sf-gold)] transition-all duration-300 ${bg}`}
                >
                  {icon}
                </a>
              ))}
            </div>
            {settings.storeEmail && (
              <a
                href={`mailto:${settings.storeEmail}`}
                className="mt-5 inline-flex items-center gap-2 text-sm text-[var(--sf-gold-light)]/80 transition-colors hover:text-[var(--sf-gold-light)]"
              >
                <Mail className="h-4 w-4 flex-shrink-0" aria-hidden />
                <span dir="ltr">{settings.storeEmail}</span>
              </a>
            )}
          </div>

          {/* Shop */}
          <div>
            <h4 className="text-[var(--sf-gold-light)] font-semibold mb-5 text-[10px] uppercase tracking-[0.3em]">{t('footer.shopTitle')}</h4>
            <ul className="space-y-2.5">
              {[
                [productText({ slug: 'stemuvita', title: '', description: '' }, locale).title, '/products/stemuvita'],
                [productText({ slug: 'stemuvita-leave-in-mask', title: '', description: '' }, locale).title, '/products/stemuvita-leave-in-mask'],
                [`${productText({ slug: 'stemuvita-serum', title: '', description: '' }, locale).title} · ${t('shop.preOrder')}`, '/products/stemuvita-serum'],
                [t('nav.shopAll'), '/products'],
                [t('trackOrder.title'), '/track-order'],
                ...(settings.subscriptionsEnabled !== 'false' ? [[t('footer.subscribeAndSave'), '/products/stemuvita']] : []),
              ].map(([label, href]) => (
                <li key={label}>
                  <Link href={href} className="text-sm text-[#F1ECDF]/65 hover:text-[var(--sf-gold-light)] transition-colors">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company */}
          <div>
            <h4 className="text-[var(--sf-gold-light)] font-semibold mb-5 text-[10px] uppercase tracking-[0.3em]">{t('footer.companyTitle')}</h4>
            <ul className="space-y-2.5">
              {[
                [t('footer.aboutUs'), '/about'],
                [t('nav.theScience'), '/science'],
                [t('nav.takeTheQuiz'), '/quiz'],
                [t('nav.contact'), '/contact'],
                [t('nav.blog'), '/blog'],
              ].map(([label, href]) => (
                <li key={label}>
                  <Link href={href} className="text-sm text-[#F1ECDF]/65 hover:text-[var(--sf-gold-light)] transition-colors">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Newsletter */}
          <div>
            <h4 className="text-[var(--sf-gold-light)] font-semibold mb-5 text-[10px] uppercase tracking-[0.3em]">
              {t('footer.subscribeTitle')}
            </h4>
            <p className="text-sm text-[#F1ECDF]/55 mb-5">{t('footer.subscribeDesc')}</p>
            {subState === 'success' ? (
              <div className="bg-green-500/15 border border-green-500/25 rounded-xl px-4 py-4 text-center">
                <p className="text-green-400 font-semibold text-sm"><EmojiIcon emoji="🎉" /> {t('quiz.emailSent')}</p>
              </div>
            ) : (
              <form onSubmit={handleNewsletter} className="space-y-2">
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder={t('footer.emailPlaceholder')}
                  required
                  className="w-full bg-transparent border border-[var(--sf-gold)]/30 rounded-full px-5 py-3 text-sm text-[#F7F4EC] placeholder-[#F1ECDF]/35 focus:outline-none focus:border-[var(--sf-gold)]"
                />
                <button
                  type="submit"
                  disabled={subState === 'loading'}
                  className="lux-btn lux-btn-gold w-full !py-3 disabled:opacity-60"
                >
                  {subState === 'loading' ? t('common.loading') : t('footer.subscribeBtn')}
                </button>
                {subState === 'error' && <p className="text-red-400 text-xs">{t('common.error')}</p>}
              </form>
            )}
            <p className="text-[11px] text-[#F1ECDF]/35 mt-3">{t('footer.subscribeLegal')}</p>
          </div>
        </div>

        {/* Legal bar */}
        <div className="mt-14 pt-8 border-t border-[var(--sf-gold)]/15">
          <nav aria-label={tx('Legal', 'روابط قانونية')} className="flex flex-wrap items-center justify-center lg:justify-start gap-x-6 gap-y-2 mb-6">
            {[
              [tx('Privacy Policy', 'سياسة الخصوصية'), '/privacy'],
              [tx('Imprint', 'بيانات الناشر'), '/imprint'],
              [tx('Terms of Service', 'شروط الخدمة'), '/terms'],
              [tx('Returns & Withdrawal', 'الإرجاع وحق العدول'), '/returns'],
              [tx('Contact', 'اتصل بنا'), '/contact'],
            ].map(([label, href]) => (
              <Link key={href} href={href} className="text-[11px] uppercase tracking-[0.18em] text-[#F1ECDF]/60 hover:text-[var(--sf-gold-light)] transition-colors">
                {label}
              </Link>
            ))}
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event('open-cookie-settings'))}
              className="text-[11px] uppercase tracking-[0.18em] text-[#F1ECDF]/60 hover:text-[var(--sf-gold-light)] transition-colors"
            >
              {tx('Cookie Settings', 'إعدادات ملفات تعريف الارتباط')}
            </button>
          </nav>

          <div className="flex flex-col lg:flex-row items-center justify-between gap-5">
            <p className="text-[11px] tracking-wide text-[#F1ECDF]/45 text-center lg:text-start">
              {locale === 'ar'
                ? bi(true, '', COPYRIGHT_AR, [new Date().getFullYear()])
                : settings.copyrightText || `© ${new Date().getFullYear()} CELLAVIVA LAB. All rights reserved.`}
              {settings.storeCommercialRegister && (
                <span className="block mt-1">
                  {locale === 'ar'
                    ? <>السجل التجاري رقم <span dir="ltr">{settings.storeCommercialRegister}</span></>
                    : `Commercial Register No. ${settings.storeCommercialRegister}`}
                </span>
              )}
            </p>
            <div className="flex items-center gap-2 flex-wrap justify-center" aria-label={tx('Payment methods', 'طرق الدفع')}>
              {/* Only methods the shop really offers; card wallets once Stripe is configured. */}
              {[
                ...(cardPayments ? ['Visa', 'Mastercard', 'Apple Pay', 'Google Pay'] : []),
                'Whish',
                tx('Cash on Delivery', 'الدفع عند الاستلام'),
              ].map((p) => (
                <span key={p} className="border border-white/10 rounded px-2 py-1 text-[10px] text-[#F1ECDF]/45 font-medium tracking-wide">{p}</span>
              ))}
            </div>
          </div>
        </div>

        {/* Agency credit */}
        <div className="mt-6 pt-5 border-t border-white/[0.06] text-center">
          <a
            href="https://whaleagency.company"
            target="_blank"
            rel="noopener"
            className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.25em] text-[#F1ECDF]/40 hover:text-[var(--sf-gold-light)] transition-colors"
          >
            {tx('Powered by', 'بدعم من')} <span dir="ltr" className="normal-case tracking-[0.08em] text-[#F1ECDF]/70">Whaleagency.company</span>
          </a>
        </div>
      </div>
    </footer>
  )
}
