'use client'

import { useEffect, useState } from 'react'

interface Slip {
  id: string; number: string; date: string; customer: string; email: string; phone: string | null; street: string; place: string
  items: { title: string; quantity: number; price: number; total: number }[]
  subtotal: number; discount: number; discountCode: string | null; shipping: number; total: number
  method: 'cod' | 'whish' | 'card' | 'admin' | 'other'; paid: boolean; collect: number; cancelled: boolean
  courier: string | null; tracking: string | null; note: string | null; lang: 'en' | 'ar'
}
interface Data { store: { name: string; phone: string; email: string; address: string }; slips: Slip[]; missing: number }

const money = (n: number) => `$${n.toFixed(2)}`
const METHOD: Record<Slip['method'], string> = { cod: 'Cash on delivery', whish: 'Whish', card: 'Card', admin: 'Manual order', other: 'Other' }

export default function SlipSheet({ ids }: { ids: string[] }) {
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState(ids.length ? '' : 'No orders chosen.')

  useEffect(() => {
    if (!ids.length) return
    fetch(`/api/admin/slips?ids=${encodeURIComponent(ids.join(','))}`, { cache: 'no-store' })
      .then(async (r) => {
        const d = await r.json().catch(() => ({}))
        if (r.status === 401) throw new Error('Please sign in to the admin first.')
        if (!r.ok) throw new Error(d.error ?? 'Could not load the orders.')
        setData(d)
      })
      .catch((e) => setError(e.message))
  }, [ids])

  useEffect(() => {
    if (data?.slips.length) document.title = data.slips.length === 1 ? `Packing slip ${data.slips[0].number}` : `Packing slips (${data.slips.length})`
  }, [data])

  return (
    <div className="slips">
      <style>{CSS}</style>
      <div className="toolbar">
        <div>
          <b>{data ? `${data.slips.length} packing slip${data.slips.length === 1 ? '' : 's'}` : 'Packing slips'}</b>
          {data && data.missing > 0 && <span className="warn"> · {data.missing} order{data.missing === 1 ? '' : 's'} not found</span>}
          <p>Print them, or choose “Save as PDF” as the printer to get a PDF file.</p>
        </div>
        <button onClick={() => window.print()} disabled={!data?.slips.length}>Print / Save as PDF</button>
      </div>

      {error && <p className="msg">{error}</p>}
      {!data && !error && <p className="msg">Loading…</p>}

      {data?.slips.map((s) => (
        <article key={s.id} className="slip">
          <header>
            <div>
              <p className="brand">CELLAVIVA <span>LAB</span></p>
              <p className="muted">{[data.store.address, data.store.phone, data.store.email].filter(Boolean).join(' · ')}</p>
            </div>
            <div className="right">
              <p className="title">Packing slip</p>
              <p className="num">#{s.number}</p>
              <p className="muted">{new Date(s.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
            </div>
          </header>

          {s.cancelled && <p className="cancelled">CANCELLED – do not ship</p>}

          <section className="grid">
            <div className="box">
              <p className="label">Deliver to · <span lang="ar">التوصيل إلى</span></p>
              <p className="big"><bdi>{s.customer}</bdi></p>
              {s.phone && <p className="big" dir="ltr">{s.phone}</p>}
              <p><bdi>{s.street || '—'}</bdi></p>
              {s.place && <p><bdi>{s.place}</bdi></p>}
              <p className="muted">{s.email}</p>
            </div>
            <div className={s.collect > 0 ? 'box collect' : 'box'}>
              <p className="label">Payment · <span lang="ar">الدفع</span></p>
              {s.collect > 0 ? (
                <>
                  <p className="amount">{money(s.collect)}</p>
                  <p><b>Collect in cash</b></p>
                  <p lang="ar" dir="rtl" className="ar">المبلغ المطلوب تحصيله نقداً</p>
                </>
              ) : (
                <>
                  <p className="amount">{s.paid ? 'Paid' : 'Not paid yet'}</p>
                  <p>{METHOD[s.method]} · <b>nothing to collect</b></p>
                  <p lang="ar" dir="rtl" className="ar">لا يوجد مبلغ للتحصيل</p>
                </>
              )}
              {(s.courier || s.tracking) && <p className="muted">{[s.courier, s.tracking && `Tracking ${s.tracking}`].filter(Boolean).join(' · ')}</p>}
            </div>
          </section>

          <table>
            <thead><tr><th className="check" /><th>Product</th><th className="n">Qty</th><th className="n">Price</th><th className="n">Total</th></tr></thead>
            <tbody>
              {s.items.map((i, k) => (
                <tr key={k}><td className="check"><span /></td><td><bdi>{i.title}</bdi></td><td className="n qty">{i.quantity}</td><td className="n">{money(i.price)}</td><td className="n">{money(i.total)}</td></tr>
              ))}
            </tbody>
            <tfoot>
              <tr><td colSpan={4}>Subtotal</td><td className="n">{money(s.subtotal)}</td></tr>
              {s.discount > 0 && <tr><td colSpan={4}>Discount{s.discountCode ? ` (${s.discountCode})` : ''}</td><td className="n">−{money(s.discount)}</td></tr>}
              <tr><td colSpan={4}>Delivery</td><td className="n">{s.shipping ? money(s.shipping) : 'Free'}</td></tr>
              <tr className="sum"><td colSpan={4}>Total</td><td className="n">{money(s.total)}</td></tr>
            </tfoot>
          </table>
          <p className="muted small">{s.items.reduce((n, i) => n + i.quantity, 0)} item(s) in this parcel</p>

          {s.note && <p className="note"><b>Note:</b> <bdi>{s.note}</bdi></p>}

          <footer>
            <div className="sign"><span>Packed by</span></div>
            <div className="sign"><span>Received by customer · <span lang="ar">استلمه الزبون</span></span></div>
          </footer>
          <p className="thanks">
            {s.lang === 'ar'
              ? <span lang="ar" dir="rtl">شكراً لاختيارك CELLAVIVA LAB 🌿 لأي سؤال راسلنا على واتساب {data.store.phone}</span>
              : <>Thank you for choosing CELLAVIVA LAB 🌿 Questions? Message us on WhatsApp {data.store.phone}</>}
          </p>
        </article>
      ))}
    </div>
  )
}

const CSS = `
.slips{background:#ECE8DD;min-height:100vh;padding:24px 16px 48px;color:#10231A;font-family:var(--font-body,'DM Sans',system-ui,sans-serif)}
.toolbar{max-width:794px;margin:0 auto 16px;display:flex;gap:16px;align-items:center;justify-content:space-between;background:#fff;border:1px solid #E6DFCF;border-radius:14px;padding:12px 16px}
.toolbar p{margin:2px 0 0;font-size:12.5px;color:#566A5D}
.toolbar .warn{color:#B3261E;font-size:13px}
.toolbar button{background:#1F4D3A;color:#fff;border:0;border-radius:10px;padding:10px 16px;font-weight:600;cursor:pointer;white-space:nowrap}
.toolbar button:disabled{opacity:.5;cursor:default}
.msg{max-width:794px;margin:24px auto;color:#566A5D}
.slip{max-width:794px;margin:0 auto 20px;background:#fff;border-radius:6px;box-shadow:0 2px 12px rgba(16,35,26,.08);padding:40px 44px;box-sizing:border-box}
.slip p{margin:0}
.slip header{display:flex;justify-content:space-between;gap:24px;border-bottom:2px solid #1F4D3A;padding-bottom:14px}
.brand{font-family:var(--font-display,'Cormorant Garamond',serif);font-size:28px;letter-spacing:.18em;color:#1F4D3A}
.brand span{color:#B08D4A}
.right{text-align:right}
.title{font-size:12px;text-transform:uppercase;letter-spacing:.14em;color:#566A5D}
.num{font-family:ui-monospace,monospace;font-size:22px;font-weight:700}
.muted{color:#6b7a70;font-size:12px;margin-top:3px!important}
.small{margin-top:6px!important}
.cancelled{margin-top:14px!important;padding:10px;border:2px solid #B3261E;color:#B3261E;font-weight:700;text-align:center;letter-spacing:.08em}
.grid{display:grid;grid-template-columns:1.3fr 1fr;gap:14px;margin:18px 0}
.box{border:1px solid #D9D2C1;border-radius:10px;padding:12px 14px;font-size:13px;line-height:1.45}
.box.collect{border:2px solid #10231A;background:#F4ECD8}
.label{font-size:10.5px;text-transform:uppercase;letter-spacing:.12em;color:#6b7a70;margin-bottom:6px!important}
.big{font-size:16px;font-weight:700}
.amount{font-size:26px;font-weight:800;letter-spacing:-.01em}
table{width:100%;border-collapse:collapse;font-size:13px}
th{font-size:10.5px;text-transform:uppercase;letter-spacing:.1em;color:#6b7a70;text-align:left;border-bottom:1px solid #D9D2C1;padding:6px 6px}
td{padding:8px 6px;border-bottom:1px solid #EEE8DA;vertical-align:top}
.n{text-align:right;white-space:nowrap}
.qty{font-weight:700;font-size:15px}
.check{width:22px}
.check span{display:inline-block;width:13px;height:13px;border:1.5px solid #10231A;border-radius:3px}
tfoot td{border:0;padding:4px 6px;color:#455a4d}
tfoot .sum td{font-size:15px;font-weight:800;color:#10231A;border-top:2px solid #10231A;padding-top:8px}
.ar{text-align:left}
.note{margin-top:14px!important;padding:10px 12px;background:#F7F4EC;border-radius:8px;font-size:13px}
footer{display:grid;grid-template-columns:1fr 1fr;gap:28px;margin-top:36px}
.sign{border-top:1px solid #10231A;padding-top:6px;font-size:11.5px;color:#566A5D}
.thanks{margin-top:22px!important;text-align:center;font-size:12px;color:#566A5D}
@media (max-width:640px){.slip{padding:22px 18px}.grid{grid-template-columns:1fr}.toolbar{flex-direction:column;align-items:stretch}}
@page{size:A4;margin:12mm}
@media print{
  html,body{background:#fff!important}
  .slips{background:#fff;padding:0;min-height:0}
  .toolbar,.msg{display:none}
  .slip{box-shadow:none;border-radius:0;margin:0;padding:0;max-width:none;break-after:page;page-break-after:always}
  .slip:last-of-type{break-after:auto;page-break-after:auto}
  .box.collect{-webkit-print-color-adjust:exact;print-color-adjust:exact}
}
`
