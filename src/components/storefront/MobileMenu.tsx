'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { X, ChevronRight, Mail, MessageCircle } from 'lucide-react'
import { ThemeSwitcher } from './ThemeSwitcher'
import { LanguageSwitcher } from './LanguageSwitcher'
import { useLanguage, useTx } from '@/lib/i18n'

interface MobileMenuProps {
  open: boolean
  onClose: () => void
  links: { href: string; label: string }[]
}

// Quick links to the four products, shown as photo tiles in the phone menu.
const PRODUCTS = [
  { slug: 'stemuvita', image: '/images/brand/stemuvita-grapes.webp', en: 'Shampoo', ar: 'الشامبو' },
  { slug: 'stemuvita-leave-in-mask', image: '/images/brand/stemuvita-mask-grapes.webp', en: 'Leave-In Mask', ar: 'الماسك' },
  { slug: 'stemuvita-serum', image: '/images/brand/stemuvita-serum-grapes.webp', en: 'Hair Serum', ar: 'السيروم', tagEn: 'Pre-order', tagAr: 'طلب مسبق' },
  { slug: 'stemuvita-duo', image: '/images/brand/stemuvita-duo-marble.webp', en: 'Duo Set', ar: 'مجموعة الثنائي', tagEn: 'Save', tagAr: 'وفّر' },
]

/** Full-screen menu for phones: big links, product tiles, WhatsApp, theme and language. */
export function MobileMenu({ open, onClose, links }: MobileMenuProps) {
  const tx = useTx()
  const { isRTL } = useLanguage()
  const pathname = usePathname()
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')

  // Close when the page changes (e.g. via browser back).
  useEffect(() => { onClose() }, [pathname]) // eslint-disable-line react-hooks/exhaustive-deps

  // Lock page scroll and close on Escape while open.
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey) }
  }, [open, onClose])

  // WhatsApp number and e-mail from the shop settings, loaded the first time the menu opens.
  useEffect(() => {
    if (!open || phone) return
    fetch('/api/settings').then(r => r.json())
      .then((d: { storeWhatsapp?: string; storeEmail?: string }) => {
        if (d.storeWhatsapp) setPhone(d.storeWhatsapp.replace(/\D/g, ''))
        if (d.storeEmail) setEmail(d.storeEmail)
      })
      .catch(() => {})
  }, [open, phone])

  const step = (i: number) => ({ transitionDelay: open ? `${120 + i * 45}ms` : '0ms' })
  const reveal = `transition-all duration-500 ease-out ${open ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'}`
  const waText = tx('Hello CELLAVIVA! I have a question about your products.', 'مرحبًا سيلافيفا! لدي سؤال عن منتجاتكم.')

  return (
    <div className={`lg:hidden fixed inset-0 z-[90] ${open ? 'visible' : 'invisible pointer-events-none'}`} aria-hidden={!open}>
      {/* Backdrop */}
      <div
        onClick={onClose}
        className={`absolute inset-0 bg-black/45 backdrop-blur-[2px] transition-opacity duration-300 ${open ? 'opacity-100' : 'opacity-0'}`}
      />

      {/* Panel slides in from the end side (right in English, left in Arabic) */}
      <nav
        role="dialog"
        aria-modal="true"
        aria-label={tx('Menu', 'القائمة')}
        className={`absolute top-0 bottom-0 end-0 w-[88vw] max-w-[400px] bg-[var(--sf-bg)] shadow-2xl flex flex-col transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          open ? 'translate-x-0' : isRTL ? '-translate-x-full' : 'translate-x-full'
        }`}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between px-5 h-16 border-b border-[var(--sf-gold)]/20 flex-shrink-0">
          <Link href="/" onClick={onClose} dir="ltr" aria-label={tx('CELLAVIVA LAB — Home', 'CELLAVIVA LAB — الرئيسية')}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/company/logo-cellaviva-lab.png" alt="CELLAVIVA LAB" className="logo-light h-9 w-auto" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/company/logo-cellaviva-lab-white.png" alt="CELLAVIVA LAB" className="logo-dark h-9 w-auto" />
          </Link>
          <button
            onClick={onClose}
            className="w-10 h-10 -me-2 rounded-full flex items-center justify-center text-[var(--sf-text-muted)] hover:text-[var(--sf-text)] hover:bg-[var(--sf-border)]/30 transition-colors"
            aria-label={tx('Close menu', 'إغلاق القائمة')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 pt-3 pb-6">
          <ul>
            {links.map((l, i) => {
              const active = pathname === l.href || (l.href !== '/' && pathname.startsWith(l.href + '/'))
              return (
                <li key={l.href} className={reveal} style={step(i)}>
                  <Link
                    href={l.href}
                    onClick={onClose}
                    className={`group flex items-center justify-between py-3.5 border-b border-[var(--sf-border)]/50 transition-colors ${
                      active ? 'text-[var(--sf-gold-dark)]' : 'text-[var(--sf-text)] hover:text-[var(--sf-gold-dark)]'
                    }`}
                    style={{ fontFamily: 'var(--sf-font-display)', fontSize: '1.4rem', lineHeight: 1.2 }}
                  >
                    <span>{l.label}</span>
                    <ChevronRight className={`w-4 h-4 opacity-40 transition-transform group-hover:opacity-80 ${isRTL ? 'rotate-180 group-hover:-translate-x-1' : 'group-hover:translate-x-1'}`} />
                  </Link>
                </li>
              )
            })}
          </ul>

          {/* Product tiles */}
          <div className={`mt-7 ${reveal}`} style={step(links.length)}>
            <p className="text-[0.7rem] tracking-[0.22em] uppercase text-[var(--sf-text-muted)] mb-3">
              {tx('Shop the collection', 'تسوّق المجموعة')}
            </p>
            <div className="grid grid-cols-2 gap-3">
              {PRODUCTS.map(p => (
                <Link
                  key={p.slug}
                  href={`/products/${p.slug}`}
                  onClick={onClose}
                  className="group relative rounded-2xl overflow-hidden aspect-square bg-[var(--sf-ivory)] ring-1 ring-[var(--sf-border)]/60"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.image} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/5 to-transparent" />
                  {p.tagEn && (
                    <span className="absolute top-2 start-2 text-[0.65rem] font-semibold tracking-wide uppercase bg-[var(--sf-gold)] text-[var(--sf-ink)] rounded-full px-2 py-0.5">
                      {tx(p.tagEn, p.tagAr!)}
                    </span>
                  )}
                  <span className="absolute bottom-2.5 inset-x-3 text-white text-sm font-medium leading-tight">
                    {tx(p.en, p.ar)}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom: WhatsApp, theme, language */}
        <div className="flex-shrink-0 border-t border-[var(--sf-gold)]/20 px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] space-y-4">
          {phone && (
            <a
              href={`https://wa.me/${phone}?text=${encodeURIComponent(waText)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 w-full rounded-full bg-[#25D366] text-white py-3 text-sm font-semibold hover:brightness-95 transition"
            >
              <MessageCircle className="w-4 h-4" />
              {tx('Order or ask on WhatsApp', 'اطلب أو اسأل عبر واتساب')}
            </a>
          )}
          {email && (
            <a href={`mailto:${email}`} className="flex items-center justify-center gap-2 text-sm text-[var(--sf-text)]">
              <Mail className="h-4 w-4 flex-shrink-0 text-[var(--sf-gold-dark)]" aria-hidden />
              <span dir="ltr">{email}</span>
            </a>
          )}
          <div className="flex items-center justify-between">
            <ThemeSwitcher inline />
            <LanguageSwitcher />
          </div>
        </div>
      </nav>
    </div>
  )
}
