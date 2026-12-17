'use client'
import Link from 'next/link'
import Image from 'next/image'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Search, Menu, X } from 'lucide-react'
import { useCartStore } from '@/store/cart'
import { CartDrawer } from './CartDrawer'
import { StorefrontIcon } from './StorefrontIcon'
import { AuthButton } from './AuthButton'
import { LanguageSwitcher } from './LanguageSwitcher'
import { ThemeSwitcher } from './ThemeSwitcher'
import { useLanguage, useT, useTx } from '@/lib/i18n'
import { CART_BUMP_EVENT } from '@/lib/fly-to-cart'
import type { NavLink } from '@/types'
import { DEFAULT_SETTINGS } from '@/lib/defaults'

interface HeaderProps {
  navLinks?: NavLink[]
  sfIconCart?: string
}

export function Header({ navLinks = DEFAULT_SETTINGS.navLinks, sfIconCart = 'ShoppingBag' }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const t = useT()
  const tx = useTx()
  const { isRTL } = useLanguage()
  const [searchQuery, setSearchQuery] = useState('')
  const { openCart, itemCount } = useCartStore()
  const router = useRouter()
  const count = itemCount()
  // The cart icon bumps when a product lands in it (see flyToCart).
  const [bumping, setBumping] = useState(false)
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const onBump = () => {
      setBumping(false)
      requestAnimationFrame(() => setBumping(true))
      clearTimeout(timer)
      timer = setTimeout(() => setBumping(false), 700)
    }
    window.addEventListener(CART_BUMP_EVENT, onBump)
    return () => { window.removeEventListener(CART_BUMP_EVENT, onBump); clearTimeout(timer) }
  }, [])
  const [mounted, setMounted] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  // Pinned = scrolled far enough that the header has left the screen; it then slides back in.
  const [pinned, setPinned] = useState(false)
  useEffect(() => setMounted(true), [])
  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 12)
      setPinned(window.scrollY > 160)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    const q = searchQuery.trim()
    if (!q) return
    setSearchOpen(false)
    setSearchQuery('')
    router.push(`/products?q=${encodeURIComponent(q)}`)
  }

  return (
    <>
      {/* Keeps the page from jumping up while the header is lifted out of the flow */}
      {pinned && <div aria-hidden className="h-[76px]" />}
      <header
        className={`lux-header relative z-50 transition-shadow duration-500 ${scrolled ? 'is-scrolled' : ''} ${pinned ? 'is-pinned' : ''}`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className={`flex items-center justify-between transition-[height] duration-500 ${scrolled ? 'h-16' : 'h-[76px]'}`}>
            {/* Logo — official CELLAVIVA LAB logo (colour in light mode, white in dark mode) */}
            <Link href="/" dir="ltr" className="flex-shrink-0 flex items-center" aria-label={tx('CELLAVIVA LAB — Home', 'CELLAVIVA LAB — الرئيسية')}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/company/logo-cellaviva-lab.png"
                alt="CELLAVIVA LAB — we care we share"
                width={467}
                height={153}
                className="logo-light h-11 sm:h-[52px] w-auto"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/company/logo-cellaviva-lab-white.png"
                alt="CELLAVIVA LAB — we care we share"
                width={467}
                height={153}
                className="logo-dark h-11 sm:h-[52px] w-auto"
              />
            </Link>

            {/* Desktop Nav */}
            <nav className="hidden lg:flex items-center gap-5 xl:gap-7 mx-6">
              {navLinks.map((l, i) => {
                // Translate nav labels when in Arabic
                const arLabel: Record<string, string> = {
                  'Shop All': t('nav.shopAll'),
                  'Collection': t('nav.shopAll'),
                  'The Science': t('nav.theScience'),
                  'Subscribe & Save': t('nav.subscribeSave'),
                  'Take the Quiz': t('nav.takeTheQuiz'),
                  'Blog': t('nav.blog'),
                  'About': t('nav.about'),
                  'Contact': t('nav.contact'),
                }
                const label = isRTL ? (arLabel[l.label] || l.label) : l.label
                return (
                  <Link key={l.href} href={l.href} className="lux-nav-link" style={{ animationDelay: `${i * 60 + 100}ms` }}>
                    {label}
                  </Link>
                )
              })}
            </nav>

            {/* Actions */}
            <div className="flex items-center gap-0.5 sm:gap-2">
              <div className="hidden sm:flex items-center gap-2">
                <ThemeSwitcher />
                <LanguageSwitcher />
              </div>
              <button onClick={() => setSearchOpen(!searchOpen)} className="p-2 text-[var(--sf-text-muted)] hover:text-[var(--sf-text)] transition-colors hover:scale-110 transform duration-150" aria-label={t('nav.search')}>
                <Search style={{ width: 'var(--sf-icon-size)', height: 'var(--sf-icon-size)' }} />
              </button>
              <AuthButton />
              <button onClick={openCart} data-cart-target className={`relative p-2 text-[var(--sf-text-muted)] hover:text-[var(--sf-text)] transition-colors hover:scale-110 transform duration-150 ${bumping ? 'lux-cart-bump' : ''}`} aria-label={tx('Cart', 'السلة')}>
                <StorefrontIcon name={sfIconCart} style={{ width: 'var(--sf-icon-size)', height: 'var(--sf-icon-size)' }} />
                {mounted && count > 0 && (
                  <span key={count} className="lux-cart-count absolute -top-0.5 -right-0.5 bg-[var(--sf-gold)] text-[var(--sf-ink)] text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center ring-2 ring-[var(--sf-bg)]">
                    {count}
                  </span>
                )}
              </button>
              <button onClick={() => setMobileOpen(!mobileOpen)} className="lg:hidden p-2 text-[var(--sf-text-muted)] hover:text-[var(--sf-text)] transition-colors" aria-label={tx('Menu', 'القائمة')}>
                <span className={`transition-transform duration-200 inline-block ${mobileOpen ? 'rotate-90' : 'rotate-0'}`}>
                  {mobileOpen
                    ? <X style={{ width: 'var(--sf-icon-size)', height: 'var(--sf-icon-size)' }} />
                    : <Menu style={{ width: 'var(--sf-icon-size)', height: 'var(--sf-icon-size)' }} />}
                </span>
              </button>
            </div>
          </div>

          {/* Search bar */}
          <div className={`overflow-hidden transition-all duration-300 ease-in-out ${searchOpen ? 'max-h-16 pb-4 opacity-100' : 'max-h-0 opacity-0'}`}>
            <form onSubmit={handleSearch}>
              <input
                type="search"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder={t('products.searchPlaceholder')}
                autoFocus={searchOpen}
                className="w-full border border-[var(--sf-border)] bg-[var(--sf-ivory)] rounded-full px-5 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-[var(--sf-gold)] focus:border-[var(--sf-gold)]"
              />
            </form>
          </div>
        </div>

        {/* Mobile Nav */}
        <div className={`lg:hidden border-t border-[var(--sf-gold)]/20 bg-[var(--sf-bg)] px-4 space-y-1 overflow-hidden transition-all duration-500 ease-in-out ${mobileOpen ? 'max-h-[34rem] py-5 opacity-100' : 'max-h-0 opacity-0'}`}>
          {navLinks.map((l) => {
            const arLabel: Record<string, string> = {
              'Shop All': t('nav.shopAll'), 'Collection': t('nav.shopAll'), 'The Science': t('nav.theScience'),
              'Subscribe & Save': t('nav.subscribeSave'),
              'Take the Quiz': t('nav.takeTheQuiz'), 'Blog': t('nav.blog'),
              'About': t('nav.about'), 'Contact': t('nav.contact'),
            }
            return (
              <Link key={l.href} href={l.href} onClick={() => setMobileOpen(false)} className="block text-[0.95rem] text-[var(--sf-text)] hover:text-[var(--sf-gold-dark)] border-b border-[var(--sf-border)]/50 last:border-0 px-2 py-3 transition-colors" style={{ fontFamily: 'var(--sf-font-display)', fontSize: '1.35rem' }}>
                {isRTL ? (arLabel[l.label] || l.label) : l.label}
              </Link>
            )
          })}
          <div className="sm:hidden flex items-center justify-between gap-3 px-2 pt-4">
            <ThemeSwitcher />
            <LanguageSwitcher />
          </div>
        </div>
      </header>

      <CartDrawer />
    </>
  )
}
