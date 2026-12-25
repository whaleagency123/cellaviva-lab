'use client'
import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Clock } from 'lucide-react'
import { EmojiIcon } from '@/components/ui/EmojiIcon'
import { useLanguage } from '@/lib/i18n'
import { productText } from '@/lib/catalog'
import { loc } from '@/lib/i18n/texts'

type L = 'en' | 'ar'
type Text = Record<L, string>

interface Question {
  id: number
  question: Text
  options: { label: Text; value: string; icon: string }[]
}

const QUESTIONS: Question[] = [
  {
    id: 1,
    question: { en: 'What is your primary hair concern?', ar: 'ما هو أكبر ما يقلقك بشأن شعرك؟' },
    options: [
      { label: { en: 'Excessive shedding', ar: 'تساقط الشعر بكثرة' }, value: 'shedding', icon: '💧' },
      { label: { en: 'Thinning & low density', ar: 'خفّة الشعر وقلّة كثافته' }, value: 'thinning', icon: '🔍' },
      { label: { en: 'Dry or damaged hair', ar: 'شعر جاف أو تالف' }, value: 'damaged', icon: '🌵' },
      { label: { en: 'Slow growth', ar: 'بطء نمو الشعر' }, value: 'growth', icon: '🌱' },
    ],
  },
  {
    id: 2,
    question: { en: 'How long have you been experiencing this?', ar: 'منذ متى تعاني من ذلك؟' },
    options: [
      { label: { en: 'Less than 3 months', ar: 'أقل من 3 أشهر' }, value: 'short', icon: '⏱' },
      { label: { en: '3–12 months', ar: 'من 3 إلى 12 شهرًا' }, value: 'medium', icon: '📅' },
      { label: { en: '1–3 years', ar: 'من سنة إلى 3 سنوات' }, value: 'long', icon: '📆' },
      { label: { en: 'More than 3 years', ar: 'أكثر من 3 سنوات' }, value: 'chronic', icon: '🗓' },
    ],
  },
  {
    id: 3,
    question: { en: 'What is your hair type?', ar: 'ما نوع شعرك؟' },
    options: [
      { label: { en: 'Straight & fine', ar: 'ناعم ورفيع' }, value: 'straight-fine', icon: '〰️' },
      { label: { en: 'Straight & thick', ar: 'ناعم وكثيف' }, value: 'straight-thick', icon: '➖' },
      { label: { en: 'Wavy or curly', ar: 'مموّج أو مجعّد' }, value: 'wavy', icon: '🌊' },
      { label: { en: 'Coily or frizzy', ar: 'شديد التجعّد أو منتفش' }, value: 'coily', icon: '🔄' },
    ],
  },
  {
    id: 4,
    question: { en: 'Have you tried hair treatments before?', ar: 'هل جرّبت علاجات للشعر من قبل؟' },
    options: [
      { label: { en: 'No, this is my first time', ar: 'لا، هذه أول مرة' }, value: 'first', icon: '✨' },
      { label: { en: 'Yes, but they did not work', ar: 'نعم، لكنها لم تنجح' }, value: 'failed', icon: '❌' },
      { label: { en: 'Yes, some improvement', ar: 'نعم، مع بعض التحسّن' }, value: 'partial', icon: '📈' },
      { label: { en: 'I use prescription treatments', ar: 'أستخدم علاجات بوصفة طبية' }, value: 'rx', icon: '💊' },
    ],
  },
  {
    id: 5,
    question: { en: 'What is your biggest priority?', ar: 'ما هي أولويتك الأهم؟' },
    options: [
      { label: { en: 'Stop the shedding fast', ar: 'إيقاف التساقط بسرعة' }, value: 'stop-shed', icon: '🛑' },
      { label: { en: 'Regrow thicker hair', ar: 'استعادة شعر أكثف' }, value: 'regrow', icon: '💪' },
      { label: { en: 'Shine & no more frizz', ar: 'لمعان وشعر بلا تجعّد' }, value: 'shine', icon: '✨' },
      { label: { en: 'A simple daily routine', ar: 'روتين يومي بسيط' }, value: 'simple', icon: '🗂' },
    ],
  },
]

type ResultKey = 'shampoo' | 'mask' | 'serum' | 'routine'

interface Result {
  slug: string
  /** Title override; otherwise the product's catalog name. */
  title?: Text
  subtitle: Text
  description: Text
  cta: Text
  icon: string
  preOrder?: boolean
  benefits: { icon: string; label: Text }[]
}

const RESULTS: Record<ResultKey, Result> = {
  shampoo: {
    slug: 'stemuvita',
    icon: '🌿',
    subtitle: { en: 'Your scalp needs protection at the root.', ar: 'فروة رأسك تحتاج إلى حماية من الجذور.' },
    description: {
      en: 'The Stemuvita Restore & Growth Shampoo is your ideal first step. Grape stem cells protect the follicle, exosomes revitalise the scalp and peptides strengthen the hair to reduce shedding at the root.',
      ar: 'شامبو ستيموفيتا للترميم والنمو هو خطوتك الأولى المثالية. تحمي الخلايا الجذعية من العنب البصيلة، وتنشّط الإكسوسومات فروة الرأس، وتقوّي الببتيدات الشعر لتقليل التساقط من الجذور.',
    },
    cta: { en: 'Shop the Shampoo', ar: 'تسوّق الشامبو' },
    benefits: [
      { icon: '🛑', label: { en: 'Reduces shedding', ar: 'يقلّل التساقط' } },
      { icon: '🍇', label: { en: 'Grape stem cells', ar: 'خلايا جذعية من العنب' } },
      { icon: '🌿', label: { en: 'Sulfate-free', ar: 'خالٍ من الكبريتات' } },
    ],
  },
  mask: {
    slug: 'stemuvita-leave-in-mask',
    icon: '✨',
    subtitle: { en: 'Your hair needs repair, shine and frizz control.', ar: 'شعرك يحتاج إلى الترميم واللمعان والتحكّم في التجعّد.' },
    description: {
      en: 'The Stemuvita Leave-In Mask is made for damaged and dry hair. Apply it to damp hair after washing and leave it in — it repairs damaged hair, adds a silky shine and keeps frizz under control.',
      ar: 'ماسك ستيموفيتا بدون غسل مخصّص للشعر التالف والجاف. يوضع على الشعر الرطب بعد الغسل ويُترك، فيرمّم الشعر التالف ويمنحه لمعانًا حريريًا ويحافظ عليه خاليًا من التجعّد.',
    },
    cta: { en: 'Shop the Leave-In Mask', ar: 'تسوّق الماسك' },
    benefits: [
      { icon: '🛠️', label: { en: 'Repairs damage', ar: 'يرمّم التلف' } },
      { icon: '✨', label: { en: 'Silky shine', ar: 'لمعان حريري' } },
      { icon: '🌊', label: { en: 'Anti-frizz', ar: 'مضاد للتجعّد' } },
      { icon: '🌿', label: { en: 'Sulfate-free', ar: 'خالٍ من الكبريتات' } },
    ],
  },
  serum: {
    slug: 'stemuvita-serum',
    icon: '💧',
    preOrder: true,
    subtitle: { en: 'Your hair needs a boost to grow.', ar: 'شعرك يحتاج إلى دفعة ليَنمو.' },
    description: {
      en: 'The new Stemuvita Growth Hair Serum stimulates new growth in thinning areas, reduces shedding of weak hair, nourishes deeply and helps hair grow long and strong.',
      ar: 'سيروم ستيموفيتا الجديد لنمو الشعر يحفّز نمو شعر جديد في المناطق الخفيفة، ويقلّل تساقط الشعر الضعيف، ويغذّيه بعمق، ويساعده على النمو طويلًا وقويًا.',
    },
    cta: { en: 'Pre-order the Serum', ar: 'اطلب السيروم مسبقًا' },
    benefits: [
      { icon: '🌱', label: { en: 'Stimulates growth', ar: 'يحفّز النمو' } },
      { icon: '🛡️', label: { en: 'Strengthens', ar: 'يقوّي' } },
      { icon: '💧', label: { en: 'Nourishes', ar: 'يغذّي' } },
      { icon: '🌿', label: { en: 'Sulfate-free', ar: 'خالٍ من الكبريتات' } },
    ],
  },
  routine: {
    slug: 'stemuvita',
    icon: '✨',
    title: { en: 'The Complete Stemuvita Routine', ar: 'روتين ستيموفيتا المتكامل' },
    subtitle: { en: 'Based on your answers, you need a full-spectrum approach.', ar: 'بناءً على إجاباتك، تحتاج إلى عناية شاملة.' },
    description: {
      en: 'Cleanse with the Restore & Growth Shampoo to protect the scalp, then care with the Leave-In Mask for repair and shine. Add the new Growth Hair Serum — available for pre-order — to support regrowth.',
      ar: 'نظّف بشامبو الترميم والنمو لحماية فروة الرأس، ثم اعتنِ بشعرك بالماسك بدون غسل للترميم واللمعان. وأضف سيروم نمو الشعر الجديد — المتاح للطلب المسبق — لدعم إعادة النمو.',
    },
    cta: { en: 'Shop the Collection', ar: 'تسوّق المجموعة' },
    benefits: [
      { icon: '🌿', label: { en: 'Shampoo', ar: 'شامبو' } },
      { icon: '✨', label: { en: 'Leave-In Mask', ar: 'ماسك بدون غسل' } },
      { icon: '💧', label: { en: 'Growth Serum', ar: 'سيروم النمو' } },
    ],
  },
}

function getResult(answers: Record<number, string>): ResultKey {
  const concern = answers[1]
  const duration = answers[2]
  const hairType = answers[3]
  const history = answers[4]
  const priority = answers[5]

  const score: Record<ResultKey, number> = { shampoo: 0, mask: 0, serum: 0, routine: 0 }

  if (concern === 'shedding') score.shampoo += 3
  if (concern === 'damaged') score.mask += 3
  if (concern === 'growth') score.serum += 3
  if (concern === 'thinning') score.routine += 2

  if (duration === 'long' || duration === 'chronic') score.routine += 2
  if (duration === 'short') score.shampoo += 1

  if (hairType === 'coily' || hairType === 'wavy') score.mask += 1

  if (history === 'failed') score.routine += 2
  if (history === 'first') score.shampoo += 1
  if (history === 'partial') score.serum += 1

  if (priority === 'stop-shed') score.shampoo += 2
  if (priority === 'regrow') score.serum += 2
  if (priority === 'shine') score.mask += 2
  if (priority === 'simple') score.shampoo += 1

  const order: ResultKey[] = ['routine', 'shampoo', 'mask', 'serum']
  return order.reduce((best, k) => (score[k] > score[best] ? k : best), order[0])
}

export default function QuizPage() {
  const { locale, t } = useLanguage()
  const l: L = locale === 'ar' ? 'ar' : 'en'
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [done, setDone] = useState(false)
  const [email, setEmail] = useState('')
  const [emailSent, setEmailSent] = useState(false)
  const [emailLoading, setEmailLoading] = useState(false)

  const current = QUESTIONS[step]
  const progress = (step / QUESTIONS.length) * 100

  function select(value: string) {
    const next = { ...answers, [current.id]: value }
    setAnswers(next)
    if (step < QUESTIONS.length - 1) {
      setTimeout(() => setStep(step + 1), 220)
    } else {
      setTimeout(() => setDone(true), 220)
    }
  }

  if (done) {
    const key = getResult(answers)
    const result = RESULTS[key]
    const title = loc(result.title, l) ?? productText({ slug: result.slug, title: '', description: '' }, l).title
    const href = key === 'routine' ? '/products' : `/products/${result.slug}`

    return (
      <div className="min-h-screen lux-paper flex items-center justify-center px-4 py-20">
        <div className="max-w-lg w-full text-center">
          <div className="flex items-center justify-center mx-auto w-20 h-20 rounded-full lux-forest text-3xl text-[#E7D6A8] mb-6">
            <EmojiIcon emoji={result.icon} strokeWidth={1.4} />
          </div>
          <div><p className="lux-eyebrow mb-4">{t('quiz.result')}</p></div>
          <h1 className="lux-display text-[2.4rem] sm:text-[3rem] text-[var(--sf-text)] mb-4">{title}</h1>
          <p className="text-[var(--sf-text-muted)] text-lg mb-8">{loc(result.subtitle, l)}</p>

          <div className="lux-card p-8 mb-8 text-start">
            <p className="text-[var(--sf-text-muted)] text-sm leading-relaxed mb-6">{loc(result.description, l)}</p>
            <div className={`grid gap-3 mb-6 ${result.benefits.length > 3 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'}`}>
              {result.benefits.map((b) => (
                <div key={b.label.en} className="text-center bg-[var(--sf-ivory)] border border-[var(--sf-gold)]/20 rounded-2xl py-3 px-2">
                  <p className="text-xl mb-1 text-[var(--sf-gold-dark)]"><EmojiIcon emoji={b.icon} /></p>
                  <p className="text-xs text-[var(--sf-text)] font-medium">{loc(b.label, l)}</p>
                </div>
              ))}
            </div>
            {result.preOrder && (
              <p className="text-xs text-[var(--sf-gold-dark)] mb-4 flex items-start gap-1.5">
                <Clock className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" /> {t('quiz.preOrderNote')}
              </p>
            )}
            <Link href={href} className={`lux-btn w-full ${result.preOrder ? 'lux-btn-gold' : 'lux-btn-emerald'}`}>
              {loc(result.cta, l)}
            </Link>
          </div>

          {/* Email capture */}
          {!emailSent ? (
            <div className="mb-6 lux-card p-6 text-start">
              <p className="font-semibold text-[var(--sf-text)] mb-1">{t('quiz.emailCapture')}</p>
              <p className="text-xs text-[var(--sf-text-muted)] mb-4">{t('quiz.emailCaptureDesc')}</p>
              <div className="flex gap-2">
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder={t('quiz.emailPlaceholder')}
                  className="flex-1 border border-[var(--sf-border)] bg-transparent rounded-full px-4 py-2.5 text-sm focus:outline-none focus:border-[var(--sf-gold)] text-[var(--sf-text)]"
                />
                <button
                  disabled={emailLoading || !email.includes('@')}
                  onClick={async () => {
                    setEmailLoading(true)
                    try {
                      await fetch('/api/contact', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          name: 'Quiz Lead',
                          email,
                          message: `Quiz result: ${RESULTS[key].title?.en ?? productText({ slug: result.slug, title: '', description: '' }, 'en').title} | Answers: ${JSON.stringify(answers)}`,
                        }),
                      })
                    } catch {}
                    setEmailSent(true)
                    setEmailLoading(false)
                  }}
                  className="lux-btn lux-btn-emerald !px-6 !py-2.5 disabled:opacity-50"
                >
                  {emailLoading ? t('quiz.sending') : t('quiz.send')}
                </button>
              </div>
            </div>
          ) : (
            <div className="mb-6 bg-[var(--sf-ivory)] rounded-2xl p-4 text-center border border-[var(--sf-gold)]/30">
              <p className="text-sm font-semibold text-[var(--sf-text)]">{t('quiz.emailSent')}</p>
            </div>
          )}

          <button
            onClick={() => { setStep(0); setAnswers({}); setDone(false); setEmail(''); setEmailSent(false) }}
            className="text-sm text-[var(--sf-text-muted)] hover:text-[var(--sf-text)] underline underline-offset-2"
          >
            {t('quiz.retake')}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen lux-paper flex items-center justify-center px-4 py-20">
      <div className="max-w-xl w-full">
        {step === 0 && (
          <div className="text-center mb-12">
            <p className="lux-eyebrow mb-4">{t('quiz.title')}</p>
            <p className="text-[var(--sf-text-muted)]">{t('quiz.subtitle')}</p>
          </div>
        )}

        {/* Progress */}
        <div className="mb-10">
          <div className="flex items-center justify-between mb-3">
            <p className="text-[10px] font-semibold text-[var(--sf-gold-dark)] uppercase tracking-[0.25em]">
              {t('quiz.question', { current: step + 1, total: QUESTIONS.length })}
            </p>
            <p className="text-xs text-[var(--sf-text-muted)]">{t('quiz.progress', { pct: Math.round(progress) })}</p>
          </div>
          <div className="h-px bg-[var(--sf-gold)]/25 overflow-hidden">
            <div className="h-full bg-[var(--sf-gold)] transition-all duration-500" style={{ width: `${progress}%` }} />
          </div>
        </div>

        {/* Question */}
        <div key={step} style={{ animation: 'hero-fade-up 0.4s cubic-bezier(0.16,1,0.3,1) both' }}>
          <h2 className="lux-display text-[2rem] sm:text-[2.6rem] text-[var(--sf-text)] mb-8">{loc(current.question, l)}</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {current.options.map((opt) => {
              const active = answers[current.id] === opt.value
              return (
                <button
                  key={opt.value}
                  onClick={() => select(opt.value)}
                  className={`group flex items-center gap-4 bg-[var(--sf-ivory)] border rounded-2xl px-5 py-4 text-start transition-all hover:border-[var(--sf-gold)] hover:shadow-sm active:scale-[0.98] ${
                    active ? 'border-[var(--sf-gold)] shadow-sm' : 'border-[var(--sf-border)]'
                  }`}
                >
                  <span className="text-xl flex-shrink-0 text-[var(--sf-gold-dark)]"><EmojiIcon emoji={opt.icon} /></span>
                  <span className="text-sm font-medium text-[var(--sf-text)]">{loc(opt.label, l)}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Back */}
        {step > 0 && (
          <button
            onClick={() => setStep(step - 1)}
            className="mt-8 text-sm text-[var(--sf-text-muted)] hover:text-[var(--sf-text)] flex items-center gap-1.5 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" /> {t('quiz.back')}
          </button>
        )}
      </div>
    </div>
  )
}
