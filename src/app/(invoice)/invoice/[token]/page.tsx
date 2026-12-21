import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { readOrderToken } from '@/lib/order-links'
import { loadOrderDocs, invoiceNumber } from '@/lib/order-docs'
import { InvoiceDoc, INVOICE_CSS } from '@/components/invoice/InvoiceDoc'
import PrintButton from './PrintButton'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Invoice · CELLAVIVA LAB', robots: { index: false, follow: false } }

/** The customer's invoice, opened from the link in their e-mail or WhatsApp. */
export default async function CustomerInvoice({ params }: { params: Promise<{ token: string }> }) {
  const orderId = await readOrderToken('invoice', (await params).token)
  if (!orderId) notFound()
  const { store, docs } = await loadOrderDocs([orderId])
  const doc = docs[0]
  if (!doc) notFound()
  const inv = { ...doc, invoiceNo: await invoiceNumber(doc.id) }
  const ar = inv.lang === 'ar'
  return (
    <div className="invs">
      <style>{INVOICE_CSS}</style>
      <div className="bar" dir={ar ? 'rtl' : 'ltr'}>
        <div><b>{ar ? 'فاتورتك' : 'Your invoice'}</b><p>{ar ? 'اطبعها أو اختر «حفظ كـ PDF».' : 'Print it, or choose “Save as PDF”.'}</p></div>
        <div className="btns"><PrintButton label={ar ? 'طباعة / حفظ PDF' : 'Print / Save as PDF'} /></div>
      </div>
      <InvoiceDoc inv={inv} store={store} />
    </div>
  )
}
