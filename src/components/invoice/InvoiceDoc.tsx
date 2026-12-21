import type { OrderDoc } from '@/lib/order-docs'

/** One A4 invoice, in the customer's language. Used in the admin and on the customer's invoice link. */
export type Invoice = OrderDoc & { invoiceNo: string | null }
export type InvoiceStore = { name: string; phone: string; email: string; address: string }

const T = {
  en: {
    invoice: 'Invoice', no: 'Invoice no.', date: 'Date', order: 'Order', billTo: 'Bill to', from: 'From',
    product: 'Product', qty: 'Qty', unit: 'Unit price', amount: 'Amount',
    subtotal: 'Subtotal', discount: 'Discount', shipping: 'Delivery', total: 'Total',
    payment: 'Payment', method: { cod: 'Cash on delivery', whish: 'Whish', card: 'Card', admin: 'Manual order', other: 'Other' },
    paid: 'Paid', due: 'To be paid on delivery', open: 'Not paid yet', refunded: 'Refunded', cancelled: 'CANCELLED',
    free: 'Free', thanks: 'Thank you for choosing CELLAVIVA LAB.',
  },
  ar: {
    invoice: 'فاتورة', no: 'رقم الفاتورة', date: 'التاريخ', order: 'الطلب', billTo: 'إلى', from: 'من',
    product: 'المنتج', qty: 'الكمية', unit: 'سعر القطعة', amount: 'المبلغ',
    subtotal: 'المجموع الفرعي', discount: 'الخصم', shipping: 'التوصيل', total: 'المجموع',
    payment: 'الدفع', method: { cod: 'الدفع عند الاستلام', whish: 'Whish', card: 'بطاقة', admin: 'طلب يدوي', other: 'أخرى' },
    paid: 'مدفوع', due: 'يُدفع عند الاستلام', open: 'غير مدفوع بعد', refunded: 'تم الاسترداد', cancelled: 'ملغى',
    free: 'مجاني', thanks: 'شكراً لاختيارك CELLAVIVA LAB.',
  },
} as const

const money = (n: number) => `$${n.toFixed(2)}`

export function InvoiceDoc({ inv, store }: { inv: Invoice; store: InvoiceStore }) {
  const ar = inv.lang === 'ar'
  const t = T[inv.lang]
  const date = new Date(inv.date).toLocaleDateString(ar ? 'ar-LB-u-nu-latn' : 'en-GB', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Asia/Beirut' })
  const state = inv.refunded ? t.refunded : inv.paid ? t.paid : inv.method === 'cod' ? t.due : t.open
  return (
    <article className="inv" dir={ar ? 'rtl' : 'ltr'} lang={inv.lang}>
      <header>
        <div>
          <p className="brand" dir="ltr">CELLAVIVA <span>LAB</span></p>
          <p className="muted">{store.address}</p>
          <p className="muted" dir="ltr">{[store.phone, store.email].filter(Boolean).join(' · ')}</p>
        </div>
        <div className="end">
          <p className="title">{t.invoice}</p>
          <p className="num" dir="ltr">{inv.invoiceNo ?? '—'}</p>
          <p className="muted">{t.date}: {date}</p>
          <p className="muted">{t.order}: <span dir="ltr">#{inv.number}</span></p>
        </div>
      </header>
      {inv.cancelled && <p className="cancelled">{t.cancelled}</p>}

      <div className="parties">
        <div>
          <p className="label">{t.billTo}</p>
          <p className="big">{inv.customer}</p>
          {inv.street && <p>{inv.street}</p>}
          {inv.place && <p>{inv.place}</p>}
          <p dir="ltr" className="ltr">{[inv.phone, inv.email].filter(Boolean).join(' · ')}</p>
        </div>
        <div>
          <p className="label">{t.payment}</p>
          <p className="big">{t.method[inv.method]}</p>
          <p className={inv.paid && !inv.refunded ? 'ok' : ''}>{state}</p>
        </div>
      </div>

      <table>
        <thead><tr><th>{t.product}</th><th className="n">{t.qty}</th><th className="n">{t.unit}</th><th className="n">{t.amount}</th></tr></thead>
        <tbody>
          {inv.items.map((i, k) => (
            <tr key={k}><td>{i.title}</td><td className="n">{i.quantity}</td><td className="n" dir="ltr">{money(i.price)}</td><td className="n" dir="ltr">{money(i.total)}</td></tr>
          ))}
        </tbody>
        <tfoot>
          <tr><td colSpan={3}>{t.subtotal}</td><td className="n" dir="ltr">{money(inv.subtotal)}</td></tr>
          {inv.discount > 0 && <tr><td colSpan={3}>{t.discount}{inv.discountCode ? ` (${inv.discountCode})` : ''}</td><td className="n" dir="ltr">−{money(inv.discount)}</td></tr>}
          <tr><td colSpan={3}>{t.shipping}</td><td className="n" dir="ltr">{inv.shipping > 0 ? money(inv.shipping) : t.free}</td></tr>
          <tr className="sum"><td colSpan={3}>{t.total}</td><td className="n" dir="ltr">{money(inv.total)}</td></tr>
        </tfoot>
      </table>
      <p className="thanks">{t.thanks}</p>
    </article>
  )
}

export const INVOICE_CSS = `
.invs{background:#F1F1F1;min-height:100vh;padding:24px 16px 48px;color:#1a1a1a;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Geeza Pro",Arial,sans-serif}
.bar{max-width:794px;margin:0 auto 16px;display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;background:#fff;border:1px solid #E3E3E3;border-radius:12px;padding:12px 16px;font-size:14px}
.bar p{margin:2px 0 0;font-size:12.5px;color:#616161}
.bar .btns{display:flex;gap:8px;flex-wrap:wrap}
.bar button,.bar a.btn{background:#303030;color:#fff;border:0;border-radius:8px;padding:9px 14px;font-weight:600;font-size:13px;cursor:pointer;text-decoration:none;white-space:nowrap}
.bar button.sec{background:#fff;color:#303030;border:1px solid #D4D4D4}
.bar button:disabled{opacity:.5;cursor:default}
.bar .warn{color:#B3261E}
.bar .okmsg{color:#1F6B3A}
.msg{max-width:794px;margin:24px auto;color:#616161}
.inv{max-width:794px;margin:0 auto 20px;background:#fff;border-radius:8px;box-shadow:0 1px 3px rgba(0,0,0,.08);padding:44px 48px;box-sizing:border-box;font-size:13.5px;line-height:1.5}
.inv p{margin:0}
.inv header{display:flex;justify-content:space-between;gap:24px;border-bottom:2px solid #1F4D3A;padding-bottom:16px}
.inv .brand{font-family:Georgia,"Times New Roman",serif;font-size:26px;letter-spacing:.18em;color:#1F4D3A}
.inv .brand span{color:#B08D4A}
.inv .end{text-align:end}
.inv .title{font-size:12px;text-transform:uppercase;letter-spacing:.14em;color:#616161}
.inv[dir=rtl] .title{letter-spacing:0;font-size:15px;font-weight:700;text-transform:none}
.inv .num{font-family:ui-monospace,Menlo,monospace;font-size:22px;font-weight:700;margin:2px 0 4px}
.inv .muted{color:#6b6b6b;font-size:12px;margin-top:2px}
.inv .cancelled{margin-top:14px;padding:10px;border:2px solid #B3261E;color:#B3261E;font-weight:700;text-align:center;letter-spacing:.08em}
.inv .parties{display:grid;grid-template-columns:1.4fr 1fr;gap:24px;margin:22px 0}
.inv .label{font-size:10.5px;text-transform:uppercase;letter-spacing:.12em;color:#6b6b6b;margin-bottom:6px}
.inv[dir=rtl] .label{letter-spacing:0;font-size:12px;text-transform:none}
.inv .big{font-size:15px;font-weight:700}
.inv .ok{color:#1F6B3A;font-weight:600}
.inv .ltr{unicode-bidi:isolate;text-align:start}
.inv table{width:100%;border-collapse:collapse}
.inv th{font-size:10.5px;text-transform:uppercase;letter-spacing:.1em;color:#6b6b6b;text-align:start;border-bottom:1px solid #D9D9D9;padding:6px}
.inv[dir=rtl] th{letter-spacing:0;font-size:12px;text-transform:none}
.inv td{padding:9px 6px;border-bottom:1px solid #EEEEEE;vertical-align:top}
.inv .n{text-align:end;white-space:nowrap}
.inv tfoot td{border:0;padding:4px 6px;color:#4a4a4a}
.inv tfoot td:first-child{text-align:end}
.inv tfoot .sum td{font-size:16px;font-weight:800;color:#1a1a1a;border-top:2px solid #1a1a1a;padding-top:9px}
.inv .thanks{margin-top:36px;text-align:center;font-size:12.5px;color:#616161}
@media (max-width:640px){.inv{padding:24px 18px}.inv .parties{grid-template-columns:1fr}.inv header{flex-direction:column}.inv .end{text-align:start}}
@page{size:A4;margin:12mm}
@media print{
  html,body{background:#fff!important}
  .invs{background:#fff;padding:0;min-height:0}
  .bar,.msg{display:none}
  .inv{box-shadow:none;border-radius:0;margin:0;padding:0;max-width:none;break-after:page;page-break-after:always}
  .inv:last-of-type{break-after:auto;page-break-after:auto}
}
`
