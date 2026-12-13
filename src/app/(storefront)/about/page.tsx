import type { Metadata } from 'next'
import Link from 'next/link'
import { EmojiIcon } from '@/components/ui/EmojiIcon'
import { T } from '@/components/storefront/T'

export const metadata: Metadata = {
  title: 'About CELLAVIVA | Our Story & Mission',
  description: 'CELLAVIVA was founded to bring plant-based, science-backed hair care to people who deserve better. Learn about our mission, ingredients, and clinical research.',
  openGraph: { title: 'About CELLAVIVA', description: 'Our story, mission, and the science behind plant-based hair care.', type: 'website' },
}

export default function AboutPage() {
  return (
    <main className="bg-[var(--sf-bg)] min-h-screen">
      {/* Hero */}
      <section className="bg-[var(--sf-dark-bg)] text-white py-24 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-[var(--sf-primary)] font-semibold text-sm uppercase tracking-widest mb-4"><T>{"Our Story"}</T></p>
          <h1 className="text-5xl sm:text-6xl font-light leading-tight mb-6" style={{ fontFamily: 'var(--sf-font-display)' }}>
            <T ar="مدعوم بالعلم. بقوة الطبيعة.">Science-Backed.<br />Nature-Powered.</T>
          </h1>
          <p className="text-white/60 text-lg max-w-2xl mx-auto leading-relaxed">
            <T>{"CELLAVIVA was founded by a team of trichologists, plant scientists, and product developers united by one mission: to end hair loss without harsh chemicals."}</T>
          </p>
        </div>
      </section>

      {/* Mission */}
      <section className="py-20 px-4">
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <div>
            <p className="text-[var(--sf-primary)] font-semibold text-sm uppercase tracking-widest mb-3"><T>{"Our Mission"}</T></p>
            <h2 className="text-4xl font-light text-[var(--sf-text)] mb-5" style={{ fontFamily: 'var(--sf-font-display)' }}>
              <T>{"Hair health shouldn't require a chemistry degree"}</T>
            </h2>
            <p className="text-[var(--sf-text-muted)] leading-relaxed mb-4">
              <T>{"We spent 4 years in our Dublin lab developing the Stemuvita™ formula — a clinically validated blend of botanical stem cell activators that target the root cause of hair loss at the follicle level."}</T>
            </p>
            <p className="text-[var(--sf-text-muted)] leading-relaxed">
              <T>{"No sulfates. No parabens. No hormone disruptors. Just pure plant science, rigorously tested and proven to work for over 12,000 customers worldwide."}</T>
            </p>
          </div>
          <div className="bg-[var(--sf-accent-light)] rounded-[var(--sf-radius-card)] p-12 text-center">
            <div className="text-8xl mb-4"><EmojiIcon emoji="🌿" /></div>
            <p className="text-[var(--sf-primary-dark)] font-bold text-xl"><T>{"Founded in Dublin, 2022"}</T></p>
            <p className="text-[var(--sf-text-muted)] text-sm mt-2"><T ar="مسجّلة في أيرلندا · رقم ضريبة القيمة المضافة: IE3456789A">Registered in Ireland · VAT: IE3456789A</T></p>
          </div>
        </div>
      </section>

      {/* Clinical Study */}
      <section className="py-20 px-4 bg-white">
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-[var(--sf-primary)] font-semibold text-sm uppercase tracking-widest mb-3"><T>{"Clinical Proof"}</T></p>
          <h2 className="text-4xl font-light text-[var(--sf-text)] mb-8" style={{ fontFamily: 'var(--sf-font-display)' }}>
            <T>{"Tested. Proven. Published."}</T>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-10">
            {[
              { stat: '91%', label: 'reduction in shedding after 8 weeks' },
              { stat: '94%', label: 'of users saw visible new growth' },
              { stat: '12K+', label: 'satisfied customers worldwide' },
            ].map(s => (
              <div key={s.stat} className="bg-[var(--sf-bg)] rounded-[var(--sf-radius-card)] p-8">
                <p className="text-5xl font-black text-[var(--sf-primary)] mb-2">{s.stat}</p>
                <p className="text-[var(--sf-text-muted)] text-sm"><T>{s.label}</T></p>
              </div>
            ))}
          </div>
          <p className="text-[var(--sf-text-muted)] text-sm max-w-xl mx-auto">
            <T>{"Independent double-blind clinical trial conducted at University College Dublin (2023–2024), n=148 participants, 8-week protocol."}</T>
          </p>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4 bg-[var(--sf-dark-section)] text-white text-center">
        <h2 className="text-4xl font-light mb-4" style={{ fontFamily: 'var(--sf-font-display)' }}><T>{"Ready to start your journey?"}</T></h2>
        <p className="text-white/60 mb-8 max-w-md mx-auto"><T>{"Join thousands of people who have reclaimed their confidence with CELLAVIVA."}</T></p>
        <div className="flex flex-wrap gap-3 justify-center">
          <Link href="/products/stemuvita" className="bg-[var(--sf-primary)] text-white font-semibold px-8 py-3.5 rounded-[var(--sf-radius-btn)] text-sm hover:bg-[var(--sf-primary-dark)] transition-colors">
            <T>{"Shop Now"}</T>
          </Link>
          <Link href="/contact" className="border border-white/30 text-white font-semibold px-8 py-3.5 rounded-[var(--sf-radius-btn)] text-sm hover:bg-white/10 transition-colors">
            <T>{"Contact Us"}</T>
          </Link>
        </div>
      </section>
    </main>
  )
}
