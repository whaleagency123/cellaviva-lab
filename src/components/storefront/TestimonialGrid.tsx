'use client'
import { Fragment } from 'react'
import { useT, useLanguage } from '@/lib/i18n'
import { Star, CheckCircle2, Quote } from 'lucide-react'
import type { Testimonial } from '@/types'
import { ScrollReveal } from '@/components/ui/scroll-reveal'
import { DEFAULT_SETTINGS } from '@/lib/defaults'
import { bi, ovText } from '@/lib/i18n/texts'

/** Arabic versions of the default testimonials, matched by their English text. */
const AR_TEXT: Record<string, string> = {
  "I've tried everything for my dry, flaky scalp. After just 3 weeks with Stemuvita, I finally have a healthy scalp and my hair has never looked better. Absolutely incredible.":
    'جرّبت كل شيء لفروة رأسي الجافة والمتقشّرة. بعد 3 أسابيع فقط مع ستيموفيتا أصبحت فروة رأسي صحية أخيرًا، ولم يبدُ شعري أجمل من قبل. رائع حقًا.',
  'The serum is a game changer. My hair feels thicker and looks fuller. My barber even asked what I was using. 100% recommend to anyone struggling with hair thinning.':
    'السيروم غيّر كل شيء. شعري أصبح أكثف ويبدو ممتلئًا أكثر. حتى الحلاق سألني عمّا أستخدمه. أنصح به 100٪ لكل من يعاني من خفّة الشعر.',
  "As someone with color-treated hair, I was nervous about trying something new. Cellaviva is gentle, effective, and my color lasts so much longer now. This is my permanent routine.":
    'شعري مصبوغ، لذلك كنت متردّدة في تجربة شيء جديد. سيلافيفا لطيف وفعّال، ولوني يدوم أطول بكثير الآن. أصبح روتيني الدائم.',
  'My hair was shedding so badly after pregnancy. A friend recommended Stemuvita and within 6 weeks the shedding reduced dramatically. I cried happy tears!':
    'كان شعري يتساقط بشدّة بعد الحمل. نصحتني صديقة بستيموفيتا، وخلال 6 أسابيع انخفض التساقط بشكل كبير. بكيت من الفرح!',
  'Skeptical at first but the science made sense. After a month my scalp is clear, hair is growing back in the temples. Real results, not marketing fluff.':
    'كنت متشكّكًا في البداية لكن العلم كان منطقيًا. بعد شهر أصبحت فروة رأسي نظيفة، والشعر يعود للنمو عند الصدغين. نتائج حقيقية، لا مجرد تسويق.',
  "Love that it's plant-based and still outperforms every chemical product I've tried. The smell is divine too — like a forest spa. I'm obsessed.":
    'أحب أنه نباتي ومع ذلك يتفوّق على كل منتج كيميائي جرّبته. ورائحته رائعة أيضًا — كأنها منتجع في غابة. أنا مهووسة به.',
}

const AR_DATE: Record<string, string> = {
  '5 days ago': 'قبل 5 أيام', '1 week ago': 'قبل أسبوع', '2 weeks ago': 'قبل أسبوعين', '3 weeks ago': 'قبل 3 أسابيع',
  '1 month ago': 'قبل شهر', '2 months ago': 'قبل شهرين',
}

interface TestimonialGridProps {
  testimonials?: Testimonial[]
}

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} className={`w-4 h-4 ${i < rating ? 'text-amber-400 fill-amber-400' : 'text-gray-200 fill-gray-200'}`} />
      ))}
    </div>
  )
}

export function TestimonialGrid({ testimonials = DEFAULT_SETTINGS.testimonials }: TestimonialGridProps) {
  const t = useT()
  const { locale } = useLanguage()
  const ar = locale === 'ar'

  return (
    <section className="py-28 lux-paper overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal className="text-center mb-14">
          <p className="lux-eyebrow mb-6">{ar ? t('testimonials.badge') : ovText('en', 'Real customers · Real results')}</p>
          <h2 className="lux-display text-[2.6rem] sm:text-[3.5rem] text-[var(--sf-text)]" style={{ fontFamily: 'var(--sf-font-display)' }}>
            {ar ? t('testimonials.heading') : ovText('en', 'Rave Reviews From Happy Hair Days')}
          </h2>
        </ScrollReveal>

      </div>

      {/* Slow, endless band of reviews. Pauses on hover; the second copy is only for the seamless loop. */}
      <ScrollReveal direction="up" className="lux-marquee-fade">
        <div className="lux-review-track flex w-max gap-6 py-2">
          {[0, 1].map((copy) => (
            <div key={copy} className="flex gap-6" aria-hidden={copy === 1 || undefined}>
              {testimonials.map((t) => (
                <article key={`${copy}-${t.id}`} className="lux-card p-8 cursor-default w-[300px] sm:w-[360px] flex-shrink-0 flex flex-col">
                  <Quote className="w-7 h-7 text-[var(--sf-gold)]/50 mb-4" strokeWidth={1.25} />
                  <StarRating rating={t.rating} />
                  <p className="mt-5 text-[var(--sf-text)] text-[1.15rem] leading-relaxed italic flex-1" style={{ fontFamily: 'var(--sf-font-display)' }}>&ldquo;{(ar && AR_TEXT[t.text]) || t.text}&rdquo;</p>
                  <div className="mt-7 pt-5 border-t border-[var(--sf-gold)]/15 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-[var(--sf-primary)] ring-1 ring-[var(--sf-gold)]/50 ring-offset-2 ring-offset-[var(--sf-ivory)] flex items-center justify-center text-[var(--sf-gold-light)] text-base flex-shrink-0" style={{ fontFamily: 'var(--sf-font-display)' }}>
                        {t.name[0]}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[var(--sf-text)]">{t.name}</p>
                        <p className="text-xs text-gray-400">{(ar && AR_DATE[t.date]) || t.date}</p>
                      </div>
                    </div>
                    {t.verified && (
                      <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.18em] text-[var(--sf-gold-dark)] font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {bi(ar, 'Verified', 'موثّق')}
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          ))}
        </div>
      </ScrollReveal>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal delay={200} className="mt-14 flex flex-col sm:flex-row items-center justify-center gap-6 sm:gap-12 text-center">
          {[
            { value: '4.9', label: bi(ar, 'Average Rating', 'متوسط التقييم'), stars: true },
            { value: '12K+', label: bi(ar, 'Verified Customers', 'عميل موثّق'), stars: false },
            { value: '94%', label: bi(ar, 'Report Visible Results', 'لاحظوا نتائج واضحة'), stars: false },
          ].map((s, i) => (
            <Fragment key={s.value}>
            {i > 0 && <span aria-hidden className="hidden sm:block self-stretch w-px bg-gradient-to-b from-transparent via-[var(--sf-gold)]/40 to-transparent" />}
            <div className="flex flex-col items-center">
              <p className="text-6xl font-light text-[var(--sf-text)]" style={{ fontFamily: 'var(--sf-font-display)' }}>{s.value}</p>
              {s.stars && (
                <div className="flex gap-0.5 justify-center mt-1.5 mb-1">
                  {Array.from({ length: 5 }).map((_, i) => <Star key={i} className="w-4 h-4 text-amber-400 fill-amber-400" />)}
                </div>
              )}
              <p className="text-[10px] uppercase tracking-[0.22em] text-[var(--sf-text-muted)] mt-2">{s.label}</p>
            </div>
            </Fragment>
          ))}
        </ScrollReveal>
      </div>
    </section>
  )
}
