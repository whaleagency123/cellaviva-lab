import type { Metadata } from 'next'
import Link from 'next/link'
import { FlaskConical, ShieldCheck, HandHeart } from 'lucide-react'
import { T } from '@/components/storefront/T'
import { AmbientVideo } from '@/components/ui/AmbientVideo'

export const metadata: Metadata = {
  title: 'About Us',
  description: 'Cellaviva Lab is a biotechnology hub specialising in natural cellular regeneration — the lab behind StemuVita. We care, we share.',
  openGraph: { title: 'About CELLAVIVA LAB', description: 'Laboratory science for the future of regenerative wellness. We care, we share.', type: 'website' },
}

/** Mission pillars, taken from the Cellaviva Lab company profile. */
const PILLARS = [
  {
    Icon: FlaskConical,
    title: 'Innovation',
    titleAr: 'الابتكار',
    body: 'Developing cutting-edge protocols for natural, cell-based care.',
    bodyAr: 'تطوير بروتوكولات متقدّمة للعناية القائمة على الخلايا الطبيعية.',
  },
  {
    Icon: ShieldCheck,
    title: 'Integrity',
    titleAr: 'النزاهة',
    body: 'Maintaining the highest standards in cell processing and storage.',
    bodyAr: 'الالتزام بأعلى المعايير في معالجة الخلايا وتخزينها.',
  },
  {
    Icon: HandHeart,
    title: 'Accessibility',
    titleAr: 'إتاحة الوصول',
    body: 'Sharing our breakthroughs so that “we care, we share” isn’t just a slogan, but a practice.',
    bodyAr: 'مشاركة اكتشافاتنا لتكون «نهتمّ ونشارك» ممارسةً حقيقية لا مجرد شعار.',
  },
]

const STATS = [
  { stat: '91%', label: 'reduction in shedding after 8 weeks' },
  { stat: '94%', label: 'of users saw visible new growth' },
  { stat: '200', label: 'participants in our 8-week clinical study' },
]

export default function AboutPage() {
  return (
    <main className="lux-paper min-h-screen">
      {/* Hero */}
      <section className="relative overflow-hidden lux-forest text-[#F7F4EC] py-28 sm:py-36 px-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/company/lab-scientist.webp" alt="" className="lux-kenburns absolute inset-0 w-full h-full object-cover opacity-30" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(8,23,17,0.35),rgba(8,23,17,0.92))]" />
        <div className="relative max-w-4xl mx-auto text-center">
          <p className="lux-eyebrow on-dark mb-6"><T ar="سيلافيفا لاب · نهتمّ ونشارك">CELLAVIVA LAB · We Care, We Share</T></p>
          <h1 className="lux-display text-5xl sm:text-6xl lg:text-7xl mb-6 text-[#F7F4EC]">
            <T ar="علوم المختبر لمستقبل العافية التجديدية">Laboratory Science for the <em className="lux-gold-text inline-block pr-[0.12em]">Future of Regenerative Wellness</em></T>
          </h1>
          <p className="text-[#F1ECDF]/75 text-lg max-w-2xl mx-auto leading-relaxed">
            <T ar="سيلافيفا لاب مركز للتقنية الحيوية متخصّص في التجديد الخلوي الطبيعي. نحوّل العلم المعقّد إلى حلول عالية الجودة تعيد الحيوية وتعزّز العافية.">
              Cellaviva Lab is a biotechnology hub specialising in natural cellular regeneration. We translate complex science into high-quality solutions that restore and enhance well-being.
            </T>
          </p>
        </div>
      </section>

      {/* Introduction */}
      <section className="py-24 px-4 lux-ivory">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-14 items-center">
          <div>
            <p className="lux-eyebrow lux-left mb-5"><T ar="مقدّمة">Introduction</T></p>
            <h2 className="lux-display text-[2.6rem] sm:text-[3.4rem] text-[var(--sf-text)] mb-6">
              <T ar="حيث يلتقي المختبر بالعافية حول العالم">Where the Laboratory Meets <em className="lux-gold-text">Global Wellness</em></T>
            </h2>
            <p className="text-[var(--sf-text-muted)] text-lg leading-relaxed mb-8">
              <T ar="انطلاقًا من فلسفتنا «نهتمّ ونشارك»، نصل بين المختبر والعافية حول العالم، ونشارك اكتشافاتنا لنصنع مستقبلًا أكثر صحة للجميع.">
                Guided by our core philosophy, “we care, we share”, we bridge the gap between the laboratory and global wellness — sharing our breakthroughs to empower a healthier future for all.
              </T>
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="lux-card p-6">
                <h3 className="text-xl text-[var(--sf-text)] mb-2" style={{ fontFamily: 'var(--sf-font-display)' }}><T ar="تركيزنا">The Focus</T></h3>
                <p className="text-sm text-[var(--sf-text-muted)] leading-relaxed">
                  <T ar="نتخصّص في عزل الخلايا الطبيعية وتطبيقها لاستعادة الوظيفة والحيوية.">We specialise in the isolation and application of natural cells to restore function and vitality.</T>
                </p>
              </div>
              <div className="lux-card p-6">
                <h3 className="text-xl text-[var(--sf-text)] mb-2" style={{ fontFamily: 'var(--sf-font-display)' }}><T ar="فلسفتنا">The Philosophy</T></h3>
                <p className="text-sm text-[var(--sf-text-muted)] leading-relaxed">
                  <T ar="نؤمن بأن أقوى عناية موجودة فينا أصلًا. دورنا أن نطلق هذه الإمكانات بأمان واحترافية.">We believe the most powerful care is already within us. Our role is to unlock that potential safely and professionally.</T>
                </p>
              </div>
            </div>
          </div>
          <div className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/company/lab-microscope.webp" alt="" className="w-full aspect-[4/5] object-cover rounded-[var(--sf-radius-card)] shadow-2xl" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/company/lab-flask.webp" alt="" className="hidden sm:block absolute -bottom-8 -start-8 w-1/2 aspect-square object-cover rounded-[var(--sf-radius-card)] border-4 border-[var(--sf-bg)] shadow-xl" />
          </div>
        </div>
      </section>

      {/* Vision */}
      <section className="py-24 px-4 lux-forest lux-grain text-[#F7F4EC]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-14 items-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/company/lab-room.webp" alt="" className="order-2 lg:order-1 w-full aspect-[4/3] object-cover rounded-[var(--sf-radius-card)] border border-[var(--sf-gold)]/30" />
          <div className="order-1 lg:order-2">
            <p className="lux-eyebrow on-dark lux-left mb-5"><T ar="رؤيتنا">Our Vision</T></p>
            <h2 className="lux-display text-[2.6rem] sm:text-[3.4rem] text-[#F7F4EC] mb-6">
              <T ar="التجديد الطبيعي خيارًا أول">Natural Regeneration as the <em className="lux-gold-text">First Choice</em></T>
            </h2>
            <p className="text-[#F1ECDF]/75 text-lg leading-relaxed mb-8">
              <T ar="أن نقود التحوّل العالمي نحو عناية شخصية قائمة على الخلايا، ليصبح التجديد الطبيعي الخيار الأول لحياة أكثر صحة وحيوية.">
                To lead the global transition toward personalised, cell-based care — making natural regeneration the first choice for a healthier, more vibrant life.
              </T>
            </p>
            <dl className="space-y-5 border-s border-[var(--sf-gold)]/40 ps-6">
              <div>
                <dt className="text-[11px] uppercase tracking-[0.25em] text-[#E7D6A8] mb-1"><T ar="الهدف">Goal</T></dt>
                <dd className="text-[#F1ECDF]/85"><T ar="أن نصبح المعيار الذهبي في التقنية الحيوية الخلوية.">To become the gold standard in cellular biotechnology.</T></dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-[0.25em] text-[#E7D6A8] mb-1"><T ar="الأثر">Impact</T></dt>
                <dd className="text-[#F1ECDF]/85"><T ar="تمكين الناس من التجدّد من الداخل بقدرات أجسامهم الطبيعية.">Empowering people to renew from within, with the body’s own natural strengths.</T></dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* Mission */}
      <section className="py-24 px-4 lux-ivory">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <p className="lux-eyebrow mb-5"><T ar="مهمّتنا">Our Mission</T></p>
            <h2 className="lux-display text-[2.6rem] sm:text-[3.4rem] text-[var(--sf-text)]">
              <T ar="الابتكار والنزاهة وإتاحة الوصول">Innovation, Integrity <em className="lux-gold-text">&amp; Accessibility</em></T>
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {PILLARS.map(({ Icon, title, titleAr, body, bodyAr }, i) => (
              <div key={title} className="lux-card p-8">
                <div className="flex items-center justify-between mb-8">
                  <Icon className="w-8 h-8 text-[var(--sf-gold-dark)]" strokeWidth={1.4} />
                  <span className="text-sm text-[var(--sf-gold-dark)]" style={{ fontFamily: 'var(--sf-font-display)' }}>0{i + 1}</span>
                </div>
                <h3 className="text-2xl text-[var(--sf-text)] mb-3" style={{ fontFamily: 'var(--sf-font-display)' }}><T ar={titleAr}>{title}</T></h3>
                <p className="text-sm text-[var(--sf-text-muted)] leading-relaxed"><T ar={bodyAr}>{body}</T></p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Nature band */}
      <section className="relative overflow-hidden h-[70vh] min-h-[420px] max-h-[720px] flex items-end text-[#F7F4EC]">
        <AmbientVideo src="/videos/birch-forest.mp4" poster="/videos/birch-forest-poster.webp" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(14,34,25,0.05)_0%,rgba(14,34,25,0.25)_45%,rgba(14,34,25,0.85)_100%)]" aria-hidden />
        <div className="relative w-full max-w-6xl mx-auto px-4 pb-14 sm:pb-20">
          <p className="lux-eyebrow on-dark lux-left mb-5"><T ar="متجذّرون في الطبيعة">Rooted in nature</T></p>
          <h2 className="lux-display text-[2.4rem] sm:text-[3.4rem] text-[#F7F4EC] max-w-2xl">
            <T ar="العلم يبدأ من النبات">Science that starts <em className="lux-gold-text">with the plant</em></T>
          </h2>
        </div>
      </section>

      {/* StemuVita — the brand */}
      <section className="py-24 px-4 lux-forest text-[#F7F4EC]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-14 items-center">
          <div>
            <p className="lux-eyebrow on-dark lux-left mb-6"><T ar="نقدّم لكم">Introducing</T></p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/company/logo-stemuvita-white.png" alt="Stemuvita" width={372} height={260} className="h-24 w-auto mb-8" />
            <h2 className="lux-display text-[2.4rem] sm:text-[3rem] text-[#F7F4EC] mb-6">
              <T ar="ستيموفيتا — علامة سيلافيفا لاب">StemuVita — <em className="lux-gold-text">The Brand of Cellaviva Lab</em></T>
            </h2>
            <p className="text-[#F1ECDF]/75 text-lg leading-relaxed mb-6">
              <T ar="تجسّد ستيموفيتا الانسجام التام بين الخلايا الجذعية والحيوية. الفكرة: ترميم خلوي طبيعي.">
                StemuVita represents the perfect harmony between stem cells and vitality. The concept: natural cellular restoration.
              </T>
            </p>
            <p className="text-[#F1ECDF]/75 text-lg leading-relaxed mb-10">
              <T ar="ما يميّزها: على عكس العلاجات الاصطناعية، تركّز ستيموفيتا على مكوّنات طبيعية نشطة حيويًا وعالية النقاء يتعرّف عليها الجسم.">
                The edge: unlike synthetic treatments, StemuVita focuses on high-purity, bio-active natural actives that the body recognises.
              </T>
            </p>
            <Link href="/products" className="lux-btn lux-btn-gold"><T ar="اكتشف المجموعة">Discover the Collection</T></Link>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/company/stemuvita-pins.webp" alt="" className="w-full aspect-square object-cover rounded-[var(--sf-radius-card)] border border-[var(--sf-gold)]/30" />
        </div>
      </section>

      {/* Clinical proof */}
      <section className="py-24 px-4 lux-ivory">
        <div className="max-w-4xl mx-auto text-center">
          <p className="lux-eyebrow mb-5"><T>{"Clinical Proof"}</T></p>
          <h2 className="lux-display text-[2.6rem] sm:text-[3.4rem] text-[var(--sf-text)] mb-12">
            <T>{"Tested. Proven. Published."}</T>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-10">
            {STATS.map(s => (
              <div key={s.stat} className="lux-card p-8">
                <p className="lux-display text-5xl text-[var(--sf-primary)] mb-2">{s.stat}</p>
                <p className="text-[var(--sf-text-muted)] text-sm"><T>{s.label}</T></p>
              </div>
            ))}
          </div>
          <p className="text-[var(--sf-text-muted)] text-sm max-w-xl mx-auto">
            <T>{"Independent double-blind clinical trial conducted at University College Dublin (2023–2024), n=200 participants, 8-week protocol."}</T>
          </p>
        </div>
      </section>

      {/* We care, we share */}
      <section className="relative overflow-hidden lux-forest text-[#F7F4EC] py-28 px-4 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/company/lab-team.webp" alt="" className="absolute inset-0 w-full h-full object-cover opacity-25" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(8,23,17,0.75),rgba(8,23,17,0.92))]" />
        <div className="relative max-w-3xl mx-auto">
          <p className="lux-eyebrow on-dark mb-6"><T ar="نهتمّ، ونشارك">We Care, We Share</T></p>
          <h2 className="lux-display text-[2.4rem] sm:text-[3.2rem] text-[#F7F4EC] mb-6">
            <T ar="لنَبنِ المستقبل معًا">Let’s Build the <em className="lux-gold-text">Future Together</em></T>
          </h2>
          <p className="text-[#F1ECDF]/75 text-lg leading-relaxed mb-6">
            <T ar="مختبرنا باب مفتوح للابتكار والتعاون والنتائج التي تغيّر الحياة. سواء كنت شريكًا أو عميلًا أو صاحب رؤية، ندعوك لتكون جزءًا من رحلتنا.">
              Our lab is an open door for innovation, collaboration and life-changing results. Whether you are a partner, a customer or a visionary, we invite you to be part of our journey.
            </T>
          </p>
          <p className="text-xl italic text-[#E7D6A8] mb-10" style={{ fontFamily: 'var(--sf-font-display)' }}>
            <T ar="«لأن التقدّم الحقيقي لا يتحقّق إلا حين تقترن العناية بشجاعة مشاركة الاكتشافات.»">
              “Because true progress is only achieved when care is coupled with the courage to share breakthroughs.”
            </T>
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            <Link href="/products" className="lux-btn lux-btn-gold"><T>{"Shop Now"}</T></Link>
            <Link href="/contact" className="lux-btn lux-btn-ghost-light"><T>{"Contact Us"}</T></Link>
          </div>
        </div>
      </section>
    </main>
  )
}
