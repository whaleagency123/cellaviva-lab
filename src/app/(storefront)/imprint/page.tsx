import type { Metadata } from 'next'
import Link from 'next/link'
import { T } from '@/components/storefront/T'
import { getStoreSettings } from '@/lib/settings'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Imprint',
  description: 'Legal notice and company information for CELLAVIVA LAB.',
}

/**
 * Legal notice. Company details come from the store settings (Admin →
 * Settings): address, e-mail, phone, commercial register number and VAT ID.
 * Empty fields are not shown.
 */
export default async function ImprintPage() {
  const s = await getStoreSettings()

  const rows: { label: string; ar: string; value: React.ReactNode }[] = [
    { label: 'Company', ar: 'الشركة', value: 'CELLAVIVA LAB' },
    { label: 'Brand', ar: 'العلامة التجارية', value: 'Stemuvita' },
    ...(s.storeAddress ? [{ label: 'Address', ar: 'العنوان', value: <T>{s.storeAddress}</T> }] : []),
    ...(s.storeEmail ? [{ label: 'E-mail', ar: 'البريد الإلكتروني', value: <a href={`mailto:${s.storeEmail}`} className="underline decoration-[var(--sf-gold)]/50 underline-offset-4 hover:text-[var(--sf-gold-dark)]">{s.storeEmail}</a> }] : []),
    ...(s.storePhone ? [{ label: 'Phone', ar: 'الهاتف', value: <a href={`tel:${s.storePhone.replace(/\s/g, '')}`} dir="ltr" className="hover:text-[var(--sf-gold-dark)]">{s.storePhone}</a> }] : []),
    ...(s.storeCommercialRegister ? [{ label: 'Commercial Register', ar: 'السجل التجاري', value: <T ar={`رقم ${s.storeCommercialRegister}`}>{`No. ${s.storeCommercialRegister}`}</T> }] : []),
    ...(s.storeVat ? [{ label: 'VAT ID', ar: 'الرقم الضريبي', value: s.storeVat }] : []),
    { label: 'Website', ar: 'الموقع الإلكتروني', value: <a href="https://www.cellavivalab.com" className="hover:text-[var(--sf-gold-dark)]" dir="ltr">www.cellavivalab.com</a> },
  ]

  return (
    <main className="lux-paper min-h-screen">
      <section className="lux-forest text-[#F7F4EC] py-20 px-4 text-center">
        <p className="lux-eyebrow on-dark mb-5"><T ar="معلومات قانونية">Legal</T></p>
        <h1 className="lux-display text-4xl sm:text-5xl text-[#F7F4EC]"><T ar="بيانات الناشر">Imprint</T></h1>
      </section>

      <section className="max-w-3xl mx-auto px-4 py-16">
        <h2 className="lux-display text-2xl text-[var(--sf-text)] mb-6"><T ar="معلومات عن مزوّد الخدمة">Information about the provider</T></h2>
        <dl className="lux-card divide-y divide-[var(--sf-border)]">
          {rows.map(r => (
            <div key={r.label} className="grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-6 px-6 py-4">
              <dt className="text-[11px] uppercase tracking-[0.2em] text-[var(--sf-gold-dark)] sm:pt-0.5"><T ar={r.ar}>{r.label}</T></dt>
              <dd className="sm:col-span-2 text-[var(--sf-text)]">{r.value}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-12 space-y-8 text-[var(--sf-text-muted)] leading-relaxed">
          <div>
            <h3 className="text-xl text-[var(--sf-text)] mb-2" style={{ fontFamily: 'var(--sf-font-display)' }}><T ar="المسؤولية عن المحتوى">Liability for content</T></h3>
            <p>
              <T ar="نعدّ محتوى هذا الموقع بعناية كبيرة، لكننا لا نضمن دقته واكتماله وحداثته في جميع الأوقات. المعلومات المتعلقة بالمنتجات لا تحلّ محلّ الاستشارة الطبية.">
                We prepare the content of this website with great care, but cannot guarantee that it is accurate, complete and up to date at all times. Product information does not replace medical advice.
              </T>
            </p>
          </div>
          <div>
            <h3 className="text-xl text-[var(--sf-text)] mb-2" style={{ fontFamily: 'var(--sf-font-display)' }}><T ar="المسؤولية عن الروابط">Liability for links</T></h3>
            <p>
              <T ar="قد يحتوي موقعنا على روابط لمواقع خارجية لا نملك تأثيرًا على محتواها. يتحمّل مزوّد الصفحة المرتبطة أو مشغّلها المسؤولية عن محتواها دائمًا.">
                Our website may contain links to external websites whose content we cannot influence. The provider or operator of a linked page is always responsible for its content.
              </T>
            </p>
          </div>
          <div>
            <h3 className="text-xl text-[var(--sf-text)] mb-2" style={{ fontFamily: 'var(--sf-font-display)' }}><T ar="حقوق النشر">Copyright</T></h3>
            <p>
              <T ar="جميع النصوص والصور والشعارات على هذا الموقع محميّة بحقوق النشر لصالح سيلافيفا لاب، ولا يجوز استخدامها دون إذن كتابي مسبق.">
                All texts, images and logos on this website are protected by copyright in favour of CELLAVIVA LAB and may not be used without prior written permission.
              </T>
            </p>
          </div>
          <p className="text-sm">
            <T ar="للاستفسارات القانونية تواصل معنا عبر">For legal enquiries, please reach us via our</T>{' '}
            <Link href="/contact" className="text-[var(--sf-gold-dark)] underline underline-offset-4"><T ar="صفحة الاتصال">contact page</T></Link>.
          </p>
        </div>
      </section>
    </main>
  )
}
