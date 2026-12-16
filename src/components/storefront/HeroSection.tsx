'use client'
import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { AmbientVideo } from '@/components/ui/AmbientVideo'
import { Star, ArrowRight } from 'lucide-react'
import { DEFAULT_SETTINGS } from '@/lib/defaults'
import { useT, useLanguage } from '@/lib/i18n'

interface HeroSectionProps {
  heading?: string
  subtext?: string
  image?: string
  video?: string
  badgeText?: string
  primaryBtnText?: string
  primaryBtnHref?: string
  secondaryBtnText?: string
  secondaryBtnHref?: string
  marqueeItems?: string[]
  elemZ?: Record<string, number>
}

const HERO_FALLBACK_IMAGE = '/images/brand/atelier-greenhouse.webp'
/** Shown when no hero video is set in the admin. */
const HERO_DEFAULT_VIDEO = { src: '/videos/hero-garden.mp4', poster: '/videos/hero-garden-poster.webp' }
const HERO_PRODUCT_IMAGE = '/images/brand/stemuvita-duo-marble.webp'

/** "Your Scalp's New Favorite Routine" → ["Your Scalp's New", "Favorite Routine"] */
function splitHeading(text: string): [string, string] {
  const words = text.trim().split(/\s+/)
  if (words.length < 4) return [text, '']
  return [words.slice(0, -2).join(' '), words.slice(-2).join(' ')]
}

/** Slowly rotating circular seal: "CLINICALLY PROVEN · PLANT-BASED · …" */
function RotatingSeal({ label, caption }: { label: string; caption: string }) {
  const text = `${label} · ${label} · `
  return (
    <div className="relative w-32 h-32 sm:w-36 sm:h-36">
      <svg viewBox="0 0 200 200" className="absolute inset-0 w-full h-full animate-spin-slow" aria-hidden>
        <defs>
          <path id="seal-circle" d="M100,100 m-78,0 a78,78 0 1,1 156,0 a78,78 0 1,1 -156,0" />
        </defs>
        <text fill="#E7D6A8" fontSize="13.5" letterSpacing="4.2" fontFamily="var(--sf-font-body)" fontWeight="600">
          <textPath href="#seal-circle">{text.toUpperCase()}</textPath>
        </text>
      </svg>
      <div className="absolute inset-[22%] rounded-full bg-[var(--sf-ink)]/80 backdrop-blur-md border border-[var(--sf-gold)]/40 flex flex-col items-center justify-center text-center">
        <span className="lux-gold-text text-3xl leading-none" style={{ fontFamily: 'var(--sf-font-display)' }}>94%</span>
        <span className="mt-1 text-[8px] tracking-[0.25em] uppercase text-[#F7F4EC]/70">{caption}</span>
      </div>
    </div>
  )
}

/**
 * Scroll parallax for the hero: writes the scroll distance into --hero-p on the
 * section, and layers with .lux-parallax move by it times their --depth.
 * Runs only while the hero is on screen; off for reduced motion.
 */
function useHeroParallax() {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let frame = 0
    const update = () => {
      frame = 0
      const y = Math.min(window.scrollY, el.offsetHeight)
      el.style.setProperty('--hero-p', String(Math.round(y)))
    }
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update) }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(frame) }
  }, [])
  return ref
}

export function HeroSection({
  heading = DEFAULT_SETTINGS.heroHeading,
  subtext = DEFAULT_SETTINGS.heroSubtext,
  image = DEFAULT_SETTINGS.heroImage,
  video = '',
  badgeText = DEFAULT_SETTINGS.heroBadgeText,
  primaryBtnText = DEFAULT_SETTINGS.heroPrimaryBtnText,
  primaryBtnHref = DEFAULT_SETTINGS.heroPrimaryBtnHref,
  secondaryBtnText = DEFAULT_SETTINGS.heroSecondaryBtnText,
  secondaryBtnHref = DEFAULT_SETTINGS.heroSecondaryBtnHref,
  marqueeItems = DEFAULT_SETTINGS.marqueeItems,
  elemZ,
}: HeroSectionProps) {
  const t = useT()
  const { locale } = useLanguage()
  const ar = locale === 'ar'
  const tx = (en: string, arText: string) => (ar ? arText : en)
  const AR_MARQUEE = ['تركيبة نباتية 100٪', 'نتائج مثبتة سريريًا', 'خالٍ من الكبريتات والبارابين', 'شحن مجاني للطلبات فوق 50$', 'ضمان استرداد المبلغ خلال 30 يومًا', 'نباتي وخالٍ من القسوة', 'أكثر من 12,000 عميل سعيد', 'متوسط التقييم 4.9★']
  const marquee = ar ? AR_MARQUEE : marqueeItems

  const headingText = ar ? t('hero.heading') : (heading || t('hero.heading'))
  const [headLead, headAccent] = ar ? [headingText, ''] : splitHeading(headingText)
  const bgImage = image || HERO_FALLBACK_IMAGE
  const heroRef = useHeroParallax()

  return (
    <>
      {/* ── HERO ─────────────────────────────────────────────────────────── */}
      <section ref={heroRef} className="relative overflow-hidden bg-[var(--sf-ink)] text-[#F7F4EC] min-h-[calc(100svh-110px)] lg:min-h-[88vh] flex items-center">
        {/* Media layer */}
        <div className="absolute inset-0 lux-parallax" style={{ zIndex: elemZ?.bg ?? 0, '--depth': 0.3 } as React.CSSProperties}>
          {video || HERO_DEFAULT_VIDEO ? (
            <AmbientVideo
              eager
              src={video || HERO_DEFAULT_VIDEO.src}
              poster={video ? HERO_FALLBACK_IMAGE : HERO_DEFAULT_VIDEO.poster}
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={bgImage}
              src={bgImage}
              alt=""
              fetchPriority="high"
              className="lux-kenburns absolute inset-0 w-full h-full object-cover object-center"
              onError={(e) => { (e.target as HTMLImageElement).src = HERO_FALLBACK_IMAGE }}
            />
          )}
          {/* Cinematic grade: deep emerald from the left, soft vignette */}
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(8,23,17,0.94)_0%,rgba(8,23,17,0.82)_34%,rgba(8,23,17,0.35)_68%,rgba(8,23,17,0.55)_100%)]" />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(8,23,17,0.55)_0%,transparent_30%,transparent_65%,rgba(8,23,17,0.9)_100%)]" />
          <div className="absolute -top-40 left-[30%] w-[700px] h-[500px] rounded-full bg-[var(--sf-gold)]/10 blur-[140px]" />
        </div>

        <div className="relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-20 lg:py-28 grid grid-cols-1 lg:grid-cols-12 gap-14 lg:gap-10 items-center">

          {/* ── Left: Copy ─────────────────────────────────────────────── */}
          <div className="lg:col-span-7" style={{ position: 'relative', zIndex: elemZ?.text ?? 'auto' }}>
            <p className="animate-hero-badge lux-eyebrow lux-left on-dark mb-8">
              {ar ? t('hero.badge') : (badgeText || t('hero.badge'))}
            </p>

            <h1 className="lux-display text-[clamp(2.9rem,7.2vw,6.4rem)] text-[#F7F4EC] mb-7">
              {/* Each line rises out of its own mask, one after the other. */}
              <span className="lux-reveal-mask">
                <span className="lux-reveal-line" style={{ animationDelay: '0.25s' }}>{headLead}</span>
              </span>
              {headAccent && (
                <>
                  {' '}
                  <span className="lux-reveal-mask">
                    <span className="lux-reveal-line" style={{ animationDelay: '0.42s' }}>
                      <em className="lux-gold-text block pb-2">{headAccent}</em>
                    </span>
                  </span>
                </>
              )}
            </h1>

            {/* A fine gold rule draws itself under the heading. */}
            <span className="lux-hero-rule mb-8" aria-hidden />

            <p className="animate-hero-sub text-base sm:text-lg text-[#F7F4EC]/72 leading-relaxed mb-11 max-w-lg font-light">
              {ar ? t('hero.subtext') : (subtext || t('hero.subtext'))}
            </p>

            <div className="animate-hero-btns flex flex-wrap gap-4 mb-14">
              <Link href={primaryBtnHref} className="lux-btn lux-btn-gold">
                {ar ? t('hero.primaryBtn') : (primaryBtnText || t('hero.primaryBtn'))}
                <ArrowRight className={`w-4 h-4 ${ar ? 'rotate-180' : ''}`} strokeWidth={1.5} />
              </Link>
              <Link href={secondaryBtnHref} className="lux-btn lux-btn-ghost-light">
                {ar ? t('hero.secondaryBtn') : (secondaryBtnText || t('hero.secondaryBtn'))}
              </Link>
            </div>

            <div className="animate-hero-stats flex flex-wrap items-center gap-x-8 gap-y-4 pt-8 border-t border-[var(--sf-gold)]/20 max-w-xl">
              <div>
                <div className="flex gap-0.5 mb-1.5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <p className="text-xs text-[#F7F4EC]/60 tracking-wide"><span className="text-[#F7F4EC] font-semibold">4.9/5</span> · {tx('1,247 reviews', '1,247 تقييم')}</p>
              </div>
              <span className="hidden sm:block h-9 w-px bg-[var(--sf-gold)]/25" />
              <div>
                <p className="text-2xl leading-none text-[#F7F4EC]" style={{ fontFamily: 'var(--sf-font-display)' }}>12,000+</p>
                <p className="text-[10px] mt-1.5 text-[#F7F4EC]/55 tracking-[0.2em] uppercase">{tx('Customers', 'عميل')}</p>
              </div>
              <span className="hidden sm:block h-9 w-px bg-[var(--sf-gold)]/25" />
              <div>
                <p className="text-2xl leading-none text-[#F7F4EC]" style={{ fontFamily: 'var(--sf-font-display)' }}>100%</p>
                <p className="text-[10px] mt-1.5 text-[#F7F4EC]/55 tracking-[0.2em] uppercase">{tx('Plant-based', 'نباتي')}</p>
              </div>
            </div>
          </div>

          {/* ── Right: Arched botanical cabinet ────────────────────────── */}
          <div className="lg:col-span-5 animate-hero-image hidden md:flex justify-center lg:justify-end" style={{ position: 'relative', zIndex: elemZ?.card ?? 'auto' }}>
            <div className="relative w-full max-w-[400px] lux-parallax" style={{ '--depth': -0.12 } as React.CSSProperties}>
              {/* gold outline offset frame */}
              <div className="absolute -inset-3 lux-arch border border-[var(--sf-gold)]/35 pointer-events-none" />
              <Link href="/products/stemuvita-duo" aria-label={tx('The Stemuvita Duo — shampoo and leave-in mask set', 'ثنائي ستيموفيتا — مجموعة الشامبو والماسك')} className="lux-arch relative block aspect-[3/4] bg-[var(--sf-dark-section)] shadow-[0_40px_100px_-30px_rgba(0,0,0,0.8)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={HERO_PRODUCT_IMAGE} alt={tx('Stemuvita Restore & Growth Shampoo and Leave-In Mask', 'ستيموفيتا شامبو الترميم والنمو وماسك الشعر بدون غسل')} className="absolute inset-0 w-full h-full object-cover object-center" />
                <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_45%,rgba(8,23,17,0.92)_100%)]" />
                <div className="absolute bottom-0 inset-x-0 p-6 flex items-end justify-between gap-4">
                  <div>
                    <p className="text-[10px] tracking-[0.3em] uppercase text-[var(--sf-gold-light)]/80 mb-1.5">{tx('The Stemuvita Duo', 'ثنائي ستيموفيتا')}</p>
                    <p className="text-2xl text-[#F7F4EC]" style={{ fontFamily: 'var(--sf-font-display)' }}>{tx('Shampoo & Leave-In Mask', 'شامبو وماسك بدون غسل')}</p>
                  </div>
                  <div className="text-end">
                    <p className="text-[10px] tracking-[0.2em] uppercase text-[#F7F4EC]/55">{tx('Bundle', 'مجموعة')}</p>
                    <p className="text-2xl text-[var(--sf-gold-light)] whitespace-nowrap" style={{ fontFamily: 'var(--sf-font-display)' }}>{tx('& Save', 'ووفّر')}</p>
                  </div>
                </div>
              </Link>

              <div className="absolute -left-14 bottom-24" style={{ zIndex: elemZ?.badge2 ?? 20 }}>
                <RotatingSeal label={tx('Clinically proven · Plant-based', 'مثبت سريريًا · نباتي')} caption={tx('See results', 'لاحظوا نتائج')} />
              </div>

              <div
                className="absolute -top-5 right-6 rounded-full bg-[var(--sf-ink)]/70 backdrop-blur-md border border-[var(--sf-gold)]/35 px-4 py-2 flex items-center gap-2"
                style={{ animation: 'float-badge 5s ease-in-out infinite', zIndex: elemZ?.badge1 ?? 20 }}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--sf-gold)]" />
                <span className="text-[10px] tracking-[0.25em] uppercase text-[#F7F4EC]/85">{tx('Dermatologist tested', 'مُختبر من أطباء الجلد')}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Scroll cue */}
        <div className="hidden lg:flex absolute bottom-8 left-1/2 -translate-x-1/2 flex-col items-center gap-3 text-[#F7F4EC]/50" style={{ zIndex: elemZ?.scroll ?? 10 }}>
          <span className="text-[9px] tracking-[0.4em] uppercase">{tx('Discover', 'اكتشف')}</span>
          <span className="relative block w-px h-10 bg-[var(--sf-gold)]/25 overflow-hidden">
            <span className="lux-scroll-dot absolute left-0 top-0 w-px h-3 bg-[var(--sf-gold-light)]" />
          </span>
        </div>
      </section>

      {/* ── MARQUEE STRIP ────────────────────────────────────────────────── */}
      <div className="bg-[var(--sf-ink)] border-t border-[var(--sf-gold)]/15 border-b border-b-[var(--sf-gold)]/15 py-4 overflow-hidden">
        <div className="flex animate-marquee whitespace-nowrap">
          {[...Array(2)].map((_, rep) => (
            <span key={rep} className="flex items-center gap-0">
              {marquee.map((item) => (
                <span key={item} className="flex items-center gap-8 px-8">
                  <span className="text-[13px] italic tracking-wide text-[#F7F4EC]/75" style={{ fontFamily: 'var(--sf-font-display)', fontSize: '1.05rem' }}>{item}</span>
                  <span className="text-[var(--sf-gold)] text-[9px]">◆</span>
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>
    </>
  )
}
