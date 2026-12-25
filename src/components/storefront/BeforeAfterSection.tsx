'use client'
import { useT, useLanguage, useTr, useTx } from '@/lib/i18n'
import { useState } from 'react'
import Link from 'next/link'
import { ScrollReveal } from '@/components/ui/scroll-reveal'
import { Star } from 'lucide-react'
import type { BeforeAfterCase } from '@/types'
import { DEFAULT_SETTINGS } from '@/lib/defaults'
import { EmojiIcon } from '@/components/ui/EmojiIcon'
import { CompareSlider } from '@/components/storefront/CompareSlider'
import { bi, ovText } from '@/lib/i18n/texts'
import { En } from '@/components/storefront/T'

/** An approved review from the shop. */
export interface HomeReview {
  id: string
  authorName: string
  rating: number
  title: string
  body: string
  verified: boolean
  createdAt: string
}

interface BeforeAfterSectionProps {
  cases?: BeforeAfterCase[]
  reviews?: HomeReview[]
}

/** What the card shows for one tab. Stars and quotation marks only for real customers. */
interface Comment {
  id: string
  tab: string
  text: string
  name: string
  sub: string
  stars?: number
  badge?: { top: string; bottom: string }
  stat: { value: string; label: string }
}

export function BeforeAfterSection({ cases = DEFAULT_SETTINGS.beforeAfterCases, reviews = [] }: BeforeAfterSectionProps) {
  const t = useT()
  const { locale } = useLanguage()
  const ar = locale === 'ar'
  const tr = useTr()
  const tx = useTx()
  const [active, setActive] = useState(0)

  const studyStat = {
    value: tx('91% less hair shedding', 'تساقط أقل بنسبة 91٪'),
    label: tx('Clinical study, 8 weeks, 200 participants', 'دراسة سريرية، 8 أسابيع، 200 مشارك'),
  }

  // 1. Customer stories entered in the admin, 2. shop reviews, 3. notes from our own team.
  const stories = cases.filter(cs => cs.name && cs.quote)
  const comments: Comment[] = stories.length > 0
    ? stories.map(cs => ({
        id: cs.id,
        tab: `${cs.name} · ${tr(cs.duration)}`,
        text: `"${tr(cs.quote)}"`,
        name: cs.age ? `${cs.name}, ${cs.age}` : cs.name,
        sub: tr(cs.concern),
        stars: cs.stars,
        stat: { value: tr(cs.result), label: tr(cs.concern) },
      }))
    : reviews.length > 0
      ? reviews.slice(0, 3).map(rv => ({
          id: rv.id,
          tab: rv.authorName,
          text: `"${rv.body}"`,
          name: rv.authorName,
          sub: rv.title,
          stars: rv.rating,
          badge: rv.verified ? { top: tx('Verified', 'موثّق'), bottom: tx('Purchase', 'عملية شراء') } : undefined,
          stat: studyStat,
        }))
      : [
          {
            id: 'shedding',
            tab: tx('Hair shedding', 'تساقط الشعر'),
            text: tx(
              'We all struggle with hair shedding, men and women alike. That is why we start at the scalp, with grape stem cells, exosomes and peptides.',
              'كلنا بنعاني من تساقط الشعر، إن كان رجال أو نساء. كرمال هيك منبلّش من فروة الراس، بخلايا جذعية من العنب وإكسوسومات وببتيدات.',
            ),
            name: 'CELLAVIVA LAB',
            sub: tx('A note from our team', 'كلمة من فريقنا'),
            badge: { top: tx('Study', 'الدراسة'), bottom: tx('8 weeks', '8 أسابيع') },
            stat: studyStat,
          },
          {
            id: 'gentle',
            tab: tx('Gentle care', 'عناية ناعمة'),
            text: tx(
              'Good care should not strain your scalp. Our formulas are sulfate-free and 97% plant-based, so you can use them as part of your normal routine.',
              'العناية المنيحة ما لازم تتعّب فروة راسك. تركيباتنا بلا سلفات و97٪ نباتية، وبتفوت بروتينك العادي بكل سهولة.',
            ),
            name: 'CELLAVIVA LAB',
            sub: tx('A note from our team', 'كلمة من فريقنا'),
            badge: { top: tx('Plant-based', 'نباتي'), bottom: bi(ar, '97%', '97٪') },
            stat: { value: tx('94% saw visible results', '94٪ لاحظوا نتائج واضحة'), label: studyStat.label },
          },
          {
            id: 'patience',
            tab: tx('When will I see it?', 'إيمتى بشوف الفرق؟'),
            text: tx(
              'Hair grows slowly, so we promise no overnight miracle. Stay with your routine: the best results show within 4 to 12 weeks.',
              'الشعر بيطوّل ع مهلو، وما رح نوعدك بعجايب بين ليلة ونهار. ضلّك ع روتينك: أحلى النتايج بتبيّن من 4 لـ 12 أسبوع.',
            ),
            name: 'CELLAVIVA LAB',
            sub: tx('A note from our team', 'كلمة من فريقنا'),
            badge: { top: tx('Best results', 'أفضل النتائج'), bottom: tx('4–12 weeks', '4–12 أسبوع') },
            stat: { value: tx('Best results in 4–12 weeks', 'أفضل النتائج من 4 لـ 12 أسبوع'), label: tx('With regular use', 'مع الاستخدام المنتظم') },
          },
        ]
  const c = comments[active] ?? comments[0]

  // Photos of the chosen story, else the standard pair.
  const own = stories[active]
  const photos = own?.beforeImage && own?.afterImage
    ? own
    : cases.find(cs => cs.beforeImage && cs.afterImage) ?? DEFAULT_SETTINGS.beforeAfterCases[0]

  return (
    <section className="py-28 lux-ivory">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal direction="up" className="text-center mb-14">
          <p className="lux-eyebrow mb-6">{ar ? t('beforeAfter.badge') : ovText('en', 'Real results')}</p>
          <h2
            className="lux-display text-[2.6rem] sm:text-[3.5rem] text-[var(--sf-text)]"
            style={{ fontFamily: 'var(--sf-font-display)' }}
          >
            {ar ? t('beforeAfter.heading') : <En>The Proof Is In<br className="hidden sm:block" /> The Before &amp; After</En>}
          </h2>
          <p className="mt-4 text-[var(--sf-text-muted)] max-w-xl mx-auto">
            {ar ? t("beforeAfter.subtext") : ovText('en', 'Results from an independent 8-week clinical study with 200 participants.')}
          </p>
        </ScrollReveal>

        {/* Case selector */}
        <div className="flex justify-center gap-3 mb-10 flex-wrap">
          {comments.map((cm, i) => (
            <button
              key={cm.id}
              onClick={() => setActive(i)}
              className={`px-5 py-2 rounded-[var(--sf-radius-btn)] text-sm font-semibold transition-all ${active === i ? 'bg-[var(--sf-primary)] text-[#F7F4EC] shadow-[0_10px_24px_-12px_rgba(15,46,34,0.7)]' : 'bg-transparent text-[var(--sf-text-muted)] border border-[var(--sf-gold)]/35 hover:border-[var(--sf-gold)] hover:text-[var(--sf-text)]'}`}
            >
              <bdi>{cm.tab}</bdi>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          {/* Before / After visual */}
          <ScrollReveal direction="left">
            <CompareSlider
              key={photos.id}
              before={photos.beforeImage!}
              after={photos.afterImage!}
              beforeLabel={tr(photos.beforeLabel)}
              afterLabel={ar && photos.afterLabel === 'After' ? 'بعد' : tr(photos.afterLabel)}
              label={tx('Compare before and after', 'قارن بين قبل وبعد')}
              rtl={ar}
            />

            {photos.illustrative && (
              <p className="mt-2 text-[11px] text-[var(--sf-text-muted)] text-center">
                {tx('Illustrative images, not customer photos', 'صور توضيحية، وليست صورًا لعملاء')}
              </p>
            )}

            {/* Stat bar */}
            <div className="mt-4 lux-card p-4 flex items-center gap-4">
              <div className="lux-medallion flex-shrink-0 text-xl"><EmojiIcon emoji="📊" /></div>
              <div>
                <p className="font-semibold text-[var(--sf-primary-dark)] text-lg">{c.stat.value}</p>
                <p className="text-xs text-[var(--sf-text-muted)]">{c.stat.label}</p>
              </div>
            </div>
          </ScrollReveal>

          {/* Testimonial */}
          <ScrollReveal direction="right">
            <div className="lux-card p-10">
              {c.stars === undefined && <RateStars />}
              {c.stars !== undefined && (
                <div className="flex gap-0.5 mb-6" role="img" aria-label={tx(`${c.stars} out of 5 stars`, `${c.stars} من 5 نجوم`)}>
                  {Array.from({ length: c.stars }).map((_, i) => (
                    <Star key={i} className="w-5 h-5 text-amber-400 fill-amber-400" />
                  ))}
                </div>
              )}
              <p dir="auto" className={`text-start text-2xl text-[var(--sf-text)] leading-snug font-light italic mb-8 ${c.stars === undefined ? '' : 'line-clamp-[8]'}`} style={{ fontFamily: 'var(--sf-font-display)' }}>
                {c.text}
              </p>
              <div className="flex items-center gap-4 pt-6 border-t border-[var(--sf-border)]/50">
                <div className="w-12 h-12 flex-shrink-0 rounded-full bg-[var(--sf-primary)] ring-1 ring-[var(--sf-gold)]/50 ring-offset-2 ring-offset-[var(--sf-ivory)] flex items-center justify-center text-[var(--sf-gold-light)] text-xl" style={{ fontFamily: 'var(--sf-font-display)' }}>
                  {c.name[0]}
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-[var(--sf-text)]"><bdi>{c.name}</bdi></p>
                  <p className="text-sm text-[var(--sf-text-muted)]">{c.sub}</p>
                </div>
                {c.badge && (
                  <div className="ms-auto hidden flex-shrink-0 sm:block border border-[var(--sf-gold)]/40 rounded-full px-4 py-1.5 text-center">
                    <p className="text-[10px] font-semibold text-[var(--sf-gold-dark)] uppercase tracking-[0.2em] rtl:tracking-normal">{c.badge.top}</p>
                    <p className="text-xs text-[var(--sf-primary)]">{c.badge.bottom}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Study callout */}
            <div className="mt-5 lux-forest rounded-[var(--sf-radius-card)] p-5 flex items-center gap-4">
              <div className="text-3xl flex-shrink-0"><EmojiIcon emoji="🔬" /></div>
              <div>
                <p className="font-semibold">{ar ? t("beforeAfter.clinicalStudy") : ovText('en', 'Independent Clinical Study')}</p>
                <p className="text-sm text-white/65 mt-0.5">{ar ? t("beforeAfter.clinicalStudyDesc") : ovText('en', '200 participants · 8 weeks · Third-party verified results')}</p>
              </div>
            </div>
          </ScrollReveal>
        </div>

        {/* Aggregate stat pills */}
        <ScrollReveal direction="up" delay={100} className="mt-12">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { value: '91%', label: 'Reduction in shedding', icon: '📉' },
              { value: '94%', label: 'Saw visible results', icon: '✨' },
              { value: '8 wks', label: 'Average to see results', icon: '⏱' },
              { value: '200', label: 'Study participants', icon: '🔬' },
            ].map((s) => (
              <div key={s.label} className="bg-white rounded-2xl p-5 border border-[var(--sf-border)]/50 text-center shadow-sm">
                <p className="text-2xl mb-1"><EmojiIcon emoji={s.icon} /></p>
                <p className="text-2xl font-bold text-[var(--sf-primary-dark)]" style={{ fontFamily: 'var(--sf-font-display)' }}>{tr(s.value)}</p>
                <p className="text-xs text-[var(--sf-text-muted)] mt-1">{tr(s.label)}</p>
              </div>
            ))}
          </div>
        </ScrollReveal>
      </div>
    </section>
  )
}

/** Five empty stars to tap: they open the review form with that rating. Never shown as a rating of ours. */
function RateStars() {
  const tx = useTx()
  const [hover, setHover] = useState(0)
  return (
    <div className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-1">
      <div className="-ms-1 flex" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map(n => (
          <Link
            key={n}
            href={`/products/stemuvita?stars=${n}#reviews`}
            onMouseEnter={() => setHover(n)}
            onFocus={() => setHover(n)}
            onBlur={() => setHover(0)}
            aria-label={tx(`Rate Stemuvita ${n} out of 5 stars`, `قيّم ستيموفيتا ${n} من 5 نجوم`)}
            className="p-1"
          >
            <Star className={`h-6 w-6 text-amber-400 transition-colors ${n <= hover ? 'fill-amber-400' : ''}`} />
          </Link>
        ))}
      </div>
      <span className="text-sm text-[var(--sf-text-muted)]">{tx('Tried it? Rate it', 'جرّبتوه؟ عطونا رأيكن')}</span>
    </div>
  )
}
