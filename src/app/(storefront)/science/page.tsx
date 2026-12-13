import type { Metadata } from 'next'
import Link from 'next/link'
import { EmojiIcon } from '@/components/ui/EmojiIcon'
import { T } from '@/components/storefront/T'

export const metadata: Metadata = {
  title: 'The Science',
  description: 'Discover the science behind Stemuvita™ Restore & Growth — grape stem cells, exosomes and peptides working together for stronger, fuller hair.',
}

/** The three key actives printed on the Stemuvita™ label. */
const ACTIVES = [
  {
    name: 'Grape Stem Cells',
    latin: 'Vitis Vinifera',
    role: 'Protect & Renew',
    icon: '🍇',
    body: 'Botanical stem cells from the grape vine are rich in antioxidants and polyphenols. They shield the follicle from oxidative stress and help keep hair in its active growth phase for longer.',
  },
  {
    name: 'Exosomes',
    latin: 'Plant-Derived Vesicles',
    role: 'Signal & Revitalise',
    icon: '🧬',
    body: 'Exosomes are tiny carriers that cells use to communicate. On the scalp they deliver growth signals and nutrients to tired follicles, helping to restore a balanced, healthy scalp environment.',
  },
  {
    name: 'Peptides',
    latin: 'Bio-Mimetic Amino Acid Chains',
    role: 'Strengthen & Grow',
    icon: '🔬',
    body: 'Signal peptides mimic the body’s own messengers. They help anchor the hair in the follicle, reinforce the hair fibre and stimulate new growth — for fuller hair with less breakage.',
  },
]

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Cleanse & Protect',
    body: 'A gentle cleanse lifts excess sebum and buildup while grape stem cells form an antioxidant shield around the follicle.',
  },
  {
    step: '02',
    title: 'Signal & Revitalise',
    body: 'Exosomes deliver growth signals to the scalp, waking tired follicles and calming an imbalanced scalp environment.',
  },
  {
    step: '03',
    title: 'Strengthen & Grow',
    body: 'Peptides anchor and reinforce the hair, supporting the anagen (active growth) phase for visibly fuller hair.',
  },
  {
    step: '04',
    title: 'Sustain & Thicken',
    body: 'With continued use, hair feels stronger and smoother — with less frizz and weightless hydration from root to tip.',
  },
]

const PILLARS = [
  { icon: '🛡️', title: 'Hair Loss Protection', body: 'Shields the follicle from the stress that leads to shedding' },
  { icon: '🌱', title: 'Growth Stimulation', body: 'Supports the active growth phase of the hair cycle' },
  { icon: '✨', title: 'Frizz Control', body: 'Smooths the hair fibre for a sleek, polished finish' },
  { icon: '💧', title: 'Weightless Hydration', body: 'Moisturises without weighing hair down' },
]

const FAQS = [
  {
    q: 'Is Stemuvita™ clinically tested?',
    a: 'Yes. Stemuvita™ has been independently tested in a double-blind clinical study with 200 participants over 8 weeks. All results are third-party verified.',
  },
  {
    q: 'How quickly will I see results?',
    a: 'Most users notice reduced shedding within 3–4 weeks. Visible regrowth typically appears between weeks 5–8. Full transformation results are seen at the 12-week mark.',
  },
  {
    q: 'What makes grape stem cells, exosomes and peptides work together?',
    a: 'Each active works on a different step: grape stem cells protect the follicle, exosomes deliver the signals that revitalise it, and peptides strengthen the hair and support growth. Together they care for the whole hair cycle.',
  },
  {
    q: 'How is it different from Minoxidil or Finasteride?',
    a: 'Unlike pharmaceutical treatments, Stemuvita™ is a cosmetic hair care formula built on botanical stem cells, exosomes and peptides. It works on the scalp without hormonal intervention.',
  },
]

export default function SciencePage() {
  return (
    <div className="lux-paper">
      {/* Hero */}
      <section className="relative overflow-hidden lux-forest text-[#F7F4EC] py-28 px-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/brand/stemuvita-lab.webp" alt="" className="lux-kenburns absolute inset-0 w-full h-full object-cover opacity-25" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(8,23,17,0.35),rgba(8,23,17,0.9))]" />
        <div className="relative max-w-4xl mx-auto text-center">
          <p className="lux-eyebrow on-dark mb-6"><T>Backed by Research</T></p>
          <h1 className="lux-display text-5xl sm:text-6xl lg:text-7xl mb-6 text-[#F7F4EC]">
            <T ar="العلم وراء ستيموفيتا™">The Science Behind <em className="lux-gold-text inline-block pr-[0.12em]">Stemuvita™</em></T>
          </h1>
          <p className="text-[#F1ECDF]/70 text-lg max-w-2xl mx-auto leading-relaxed">
            <T>{'Three advanced actives — grape stem cells, exosomes and peptides — working together to restore and grow stronger, fuller hair.'}</T>
          </p>
        </div>
      </section>

      {/* Why hair thins */}
      <section className="py-24 px-4 lux-ivory">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <div>
            <p className="lux-eyebrow lux-left mb-5"><T>Understanding Hair Loss</T></p>
            <h2 className="lux-display text-[2.6rem] sm:text-[3.5rem] text-[var(--sf-text)] mb-6">
              <T ar="لماذا يخفّ الشعر — وكيف تستعيده">Why Hair Thins — <em className="lux-gold-text">And How to Restore It</em></T>
            </h2>
            <p className="text-[var(--sf-text-muted)] text-lg leading-relaxed mb-5">
              <T>{'Hair thinning often starts at the follicle. Oxidative stress, an imbalanced scalp and a shortened growth phase cause follicles to produce finer, weaker hairs — until shedding outpaces growth.'}</T>
            </p>
            <p className="text-[var(--sf-text-muted)] text-lg leading-relaxed mb-8">
              <T>{'Stemuvita™ Restore & Growth works on every step: protecting the follicle, revitalising the scalp and strengthening the hair so it can grow back fuller.'}</T>
            </p>
            <Link href="/products/stemuvita" className="lux-btn lux-btn-emerald"><T>Shop Stemuvita™</T></Link>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {PILLARS.map((c) => (
              <div key={c.title} className="lux-card p-6">
                <div className="text-2xl mb-4 text-[var(--sf-gold-dark)]"><EmojiIcon emoji={c.icon} strokeWidth={1.5} /></div>
                <h3 className="text-xl text-[var(--sf-text)] mb-2" style={{ fontFamily: 'var(--sf-font-display)' }}><T>{c.title}</T></h3>
                <p className="text-xs text-[var(--sf-text-muted)] leading-relaxed"><T>{c.body}</T></p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* The three actives */}
      <section className="py-24 px-4 lux-forest lux-grain text-[#F7F4EC]">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <p className="lux-eyebrow on-dark mb-5"><T>The Formula</T></p>
            <h2 className="lux-display text-[2.6rem] sm:text-[3.5rem] text-[#F7F4EC]">
              <T ar="ثلاثة مكوّنات فعّالة. هدف واحد.">Three Actives. <em className="lux-gold-text">One Purpose.</em></T>
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {ACTIVES.map((a, i) => (
              <div key={a.name} className={`rounded-[var(--sf-radius-card)] p-8 border ${i === 0 ? 'bg-[#F7F4EC]/[0.08] border-[var(--sf-gold)]/50' : 'bg-white/[0.04] border-white/10'}`}>
                <div className="flex items-center justify-between mb-8">
                  <span className="text-3xl text-[#E7D6A8]"><EmojiIcon emoji={a.icon} strokeWidth={1.4} /></span>
                  <span className="text-[10px] uppercase tracking-[0.2em] text-[#E7D6A8] border border-[var(--sf-gold)]/40 rounded-full px-3 py-1"><T>{a.role}</T></span>
                </div>
                <h3 className="text-3xl text-[#F7F4EC] mb-1" style={{ fontFamily: 'var(--sf-font-display)' }}><T>{a.name}</T></h3>
                <p className="text-xs italic text-[#E7D6A8]/80 mb-5"><T>{a.latin}</T></p>
                <p className="text-sm text-[#F1ECDF]/70 leading-relaxed"><T>{a.body}</T></p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-24 px-4 lux-paper">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <p className="lux-eyebrow mb-5"><T>The Mechanism</T></p>
            <h2 className="lux-display text-[2.6rem] sm:text-[3.5rem] text-[var(--sf-text)]">
              <T ar="كيف يعمل ستيموفيتا™">How <em className="lux-gold-text">Stemuvita™</em> Works</T>
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {HOW_IT_WORKS.map((step) => (
              <div key={step.step} className="border-t border-[var(--sf-gold)]/40 pt-6">
                <div className="text-5xl lux-gold-text mb-4" style={{ fontFamily: 'var(--sf-font-display)' }}>{step.step}</div>
                <h3 className="text-2xl text-[var(--sf-text)] mb-3" style={{ fontFamily: 'var(--sf-font-display)' }}><T>{step.title}</T></h3>
                <p className="text-[var(--sf-text-muted)] text-sm leading-relaxed"><T>{step.body}</T></p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Clinical study results */}
      <section className="py-24 px-4 lux-forest lux-grain text-[#F7F4EC]">
        <div className="max-w-4xl mx-auto text-center">
          <p className="lux-eyebrow on-dark mb-5"><T>Clinical Study</T></p>
          <h2 className="lux-display text-[2.6rem] sm:text-[3.5rem] text-[#F7F4EC] mb-6">
            <T ar="200 مشارك. 8 أسابيع. نتائج حقيقية.">200 Participants. 8 Weeks. <em className="lux-gold-text">Real Results.</em></T>
          </h2>
          <p className="text-[#F1ECDF]/65 text-lg mb-12 max-w-2xl mx-auto">
            <T>{'An independent, third-party double-blind study conducted with 200 participants over 8 weeks, using Stemuvita™ as the sole treatment intervention.'}</T>
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-12">
            {[
              { value: '94%', label: 'Reported less scalp irritation after 4 weeks' },
              { value: '91%', label: 'Noticed visibly reduced hair shedding' },
              { value: '88%', label: 'Said hair felt stronger and thicker' },
            ].map((s) => (
              <div key={s.label} className="rounded-[var(--sf-radius-card)] border border-white/10 bg-white/[0.04] p-8">
                <p className="text-5xl lux-gold-text mb-3" style={{ fontFamily: 'var(--sf-font-display)' }}>{s.value}</p>
                <p className="text-[#F1ECDF]/65 text-sm"><T>{s.label}</T></p>
              </div>
            ))}
          </div>
          <Link href="/products/stemuvita" className="lux-btn lux-btn-gold"><T>Try Stemuvita™ Risk-Free →</T></Link>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-24 px-4 lux-ivory">
        <div className="max-w-3xl mx-auto">
          <p className="lux-eyebrow mb-5"><T>Questions</T></p>
          <h2 className="lux-display text-[2.6rem] text-[var(--sf-text)] text-center mb-12"><T>Science FAQs</T></h2>
          {FAQS.map((faq) => (
            <div key={faq.q} className="border-b border-[var(--sf-gold)]/30 py-6">
              <h3 className="text-xl text-[var(--sf-text)] mb-3" style={{ fontFamily: 'var(--sf-font-display)' }}><T>{faq.q}</T></h3>
              <p className="text-[var(--sf-text-muted)] text-sm leading-relaxed"><T>{faq.a}</T></p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
