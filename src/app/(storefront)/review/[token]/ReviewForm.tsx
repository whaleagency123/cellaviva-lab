'use client'

import { useState } from 'react'
import { loc } from '@/lib/i18n/texts'

type P = { slug: string; title: string; image: string | null; done: boolean }

const T = {
  en: {
    title: 'How do you like your products?', intro: (n: string) => `Hi ${n}, thank you for your order. Rate each product and, if you like, tell other customers why.`,
    already: 'Already reviewed – thank you!', placeholder: 'What did you like? How did your hair feel? (optional)',
    name: 'Name shown with your review', send: 'Send my review', sending: 'Sending…', pick: 'Choose at least one star rating.',
    thanks: 'Thank you! Your review will appear on the website after a short check.', error: 'Something went wrong. Please try again.',
    stopQ: 'Stop review requests?', stopText: 'We will not ask you for reviews by e-mail again.', stopBtn: 'Yes, stop them', stopped: 'Done. You will not get review requests by e-mail any more.',
    stars: ['Poor', 'Fair', 'Good', 'Very good', 'Excellent'],
  },
  ar: {
    title: 'كيف وجدت منتجاتك؟', intro: (n: string) => `مرحباً ${n}، شكراً لطلبك. قيّم كل منتج، وإن أردت أخبر الزبائن الآخرين لماذا.`,
    already: 'تم التقييم – شكراً لك!', placeholder: 'ماذا أعجبك؟ كيف أصبح شعرك؟ (اختياري)',
    name: 'الاسم الذي يظهر مع تقييمك', send: 'أرسل تقييمي', sending: 'جارٍ الإرسال…', pick: 'اختر تقييماً بالنجوم لمنتج واحد على الأقل.',
    thanks: 'شكراً لك! سيظهر تقييمك على الموقع بعد مراجعة قصيرة.', error: 'حدث خطأ. يرجى المحاولة مرة أخرى.',
    stopQ: 'إيقاف طلبات التقييم؟', stopText: 'لن نطلب منك التقييم بالبريد الإلكتروني مرة أخرى.', stopBtn: 'نعم، أوقفها', stopped: 'تم. لن تصلك طلبات تقييم بالبريد بعد الآن.',
    stars: ['ضعيف', 'مقبول', 'جيد', 'جيد جداً', 'ممتاز'],
  },
}

export default function ReviewForm({ token, lang, name, products, stop }: { token: string; lang: 'en' | 'ar'; name: string; products: P[]; stop: boolean }) {
  const t = loc(T, lang)
  const open = products.filter((p) => !p.done)
  const [rating, setRating] = useState<Record<string, number>>({})
  const [body, setBody] = useState<Record<string, string>>({})
  const [author, setAuthor] = useState(name)
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'stopped'>('idle')
  const [error, setError] = useState('')

  async function post(payload: object) {
    const r = await fetch('/api/reviews/order', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token, ...payload }) })
    const d = await r.json().catch(() => ({}))
    if (!r.ok) throw new Error(d.error || t.error)
  }

  async function send() {
    const reviews = open.filter((p) => rating[p.slug]).map((p) => ({ productSlug: p.slug, rating: rating[p.slug], body: body[p.slug] ?? '' }))
    if (!reviews.length) { setError(t.pick); return }
    setState('sending'); setError('')
    try { await post({ authorName: author.trim() || name, reviews }); setState('done') }
    catch (e) { setError(e instanceof Error ? e.message : t.error); setState('idle') }
  }

  async function stopRequests() {
    setState('sending'); setError('')
    try { await post({ optOut: true }); setState('stopped') }
    catch (e) { setError(e instanceof Error ? e.message : t.error); setState('idle') }
  }

  const box = 'mx-auto w-full max-w-xl rounded-2xl border border-[#E6DFCF] bg-white p-6 sm:p-8'
  return (
    <main dir={lang === 'ar' ? 'rtl' : 'ltr'} lang={lang} className="min-h-[70vh] bg-[#F7F4EC] px-4 py-12 text-[#10231A]">
      {stop ? (
        <div className={box}>
          {state === 'stopped' ? <p>{t.stopped}</p> : <>
            <h1 className="text-2xl font-semibold">{t.stopQ}</h1>
            <p className="mt-2 text-[#566A5D]">{t.stopText}</p>
            <button onClick={stopRequests} disabled={state === 'sending'} className="mt-6 rounded-xl bg-[#1F4D3A] px-5 py-3 font-semibold text-white disabled:opacity-50">{t.stopBtn}</button>
          </>}
          {error && <p className="mt-3 text-sm text-[#B3261E]">{error}</p>}
        </div>
      ) : state === 'done' || !open.length ? (
        <div className={box}><h1 className="text-2xl font-semibold">{t.title}</h1><p className="mt-3 text-[#566A5D]">{state === 'done' ? t.thanks : t.already}</p></div>
      ) : (
        <div className={box}>
          <h1 className="text-2xl font-semibold">{t.title}</h1>
          <p className="mt-2 text-[#566A5D]">{t.intro(name)}</p>
          <div className="mt-6 space-y-6">
            {products.map((p) => (
              <div key={p.slug} className="border-t border-[#EEE8DA] pt-5">
                <div className="flex items-center gap-3">
                  {p.image && <img src={p.image} alt="" className="h-14 w-14 rounded-xl object-cover" />}
                  <p className="font-semibold">{p.title}</p>
                </div>
                {p.done ? <p className="mt-2 text-sm text-[#566A5D]">{t.already}</p> : <>
                  <div className="mt-3 flex items-center gap-1" dir="ltr" role="radiogroup" aria-label={p.title}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button key={n} type="button" role="radio" aria-checked={rating[p.slug] === n} aria-label={t.stars[n - 1]}
                        onClick={() => setRating((r) => ({ ...r, [p.slug]: n }))}
                        className={`text-3xl leading-none ${(rating[p.slug] ?? 0) >= n ? 'text-[#B08D4A]' : 'text-[#D9D2C1]'}`}>★</button>
                    ))}
                    {rating[p.slug] ? <span className="ms-2 text-sm text-[#566A5D]">{t.stars[rating[p.slug] - 1]}</span> : null}
                  </div>
                  <textarea value={body[p.slug] ?? ''} onChange={(e) => setBody((b) => ({ ...b, [p.slug]: e.target.value }))} maxLength={2000} rows={3}
                    placeholder={t.placeholder} className="mt-3 w-full rounded-xl border border-[#D9D2C1] bg-white p-3 text-sm outline-none focus:border-[#1F4D3A]" />
                </>}
              </div>
            ))}
          </div>
          <label className="mt-6 block text-sm text-[#566A5D]">{t.name}
            <input value={author} onChange={(e) => setAuthor(e.target.value)} maxLength={100} className="mt-1 block w-full rounded-xl border border-[#D9D2C1] p-3 text-[#10231A] outline-none focus:border-[#1F4D3A]" />
          </label>
          {error && <p className="mt-3 text-sm text-[#B3261E]">{error}</p>}
          <button onClick={send} disabled={state === 'sending'} className="mt-6 w-full rounded-xl bg-[#1F4D3A] px-5 py-3 font-semibold text-white disabled:opacity-50">{state === 'sending' ? t.sending : t.send}</button>
        </div>
      )}
    </main>
  )
}
