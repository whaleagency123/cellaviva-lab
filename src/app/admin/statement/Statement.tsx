'use client'

import { useEffect, useState } from 'react'

interface Row { number: string; customer: string; city: string; tracking: string | null; deliveredAt: string; method: string; total: number; cash: number }
interface Data {
  store: { name: string; phone: string; address: string }
  settlement: { id: string; createdAt: string; courier: string; periodFrom: string; periodTo: string; orders: number; cash: number; fees: number; net: number; fee: number; reference: string | null; note: string | null; adminName: string | null }
  orders: Row[]
}

const money = (n: number) => `$${n.toFixed(2)}`
const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Beirut' })
const METHOD: Record<string, string> = { cod: 'Cash', whish: 'Whish', card: 'Card', admin: 'Manual', other: 'Other' }

export default function Statement({ id }: { id: string }) {
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState(id ? '' : 'No settlement chosen.')

  useEffect(() => {
    if (!id) return
    fetch(`/api/admin/courier-settlements?statement=${encodeURIComponent(id)}`, { cache: 'no-store' })
      .then(async (r) => {
        const d = await r.json().catch(() => ({}))
        if (r.status === 401) throw new Error('Please sign in to the admin first.')
        if (!r.ok) throw new Error(d.error ?? 'Could not load the settlement.')
        setData(d)
        document.title = `Statement ${d.settlement.courier} ${day(d.settlement.periodFrom)}`
      })
      .catch((e) => setError(e.message))
  }, [id])

  const s = data?.settlement
  return (
    <div className="st">
      <style>{CSS}</style>
      <div className="toolbar">
        <div><b>Courier statement</b><p>Print it, or choose “Save as PDF” in the print dialog. Both sides sign.</p></div>
        <button onClick={() => window.print()} disabled={!data}>Print / Save as PDF</button>
      </div>
      {error && <p className="err">{error}</p>}
      {!data && !error && <p className="err">Loading…</p>}
      {data && s && (
        <article className="sheet">
          <header>
            <div>
              <p className="brand">CELLAVIVA <span>LAB</span></p>
              <p className="muted">{[data.store.address, data.store.phone].filter(Boolean).join(' · ')}</p>
            </div>
            <div className="right">
              <p className="label">COURIER SETTLEMENT · تسوية المندوب</p>
              <p className="big"><bdi>{s.courier}</bdi></p>
              <p className="muted">Week {day(s.periodFrom)} – {day(s.periodTo)}</p>
            </div>
          </header>

          <section className="sum">
            <div><p className="label">Deliveries</p><p className="v">{s.orders}</p></div>
            <div><p className="label">Cash collected · المبلغ المحصّل</p><p className="v">{money(s.cash)}</p></div>
            <div><p className="label">Courier fees · أجرة التوصيل</p><p className="v">−{money(s.fees)}</p><p className="muted">{money(s.fee)} × {s.orders}</p></div>
            <div className="net"><p className="label">{s.net >= 0 ? 'Courier pays the shop' : 'Shop pays the courier'}</p><p className="v">{money(Math.abs(s.net))}</p><p className="ar" lang="ar" dir="rtl">{s.net >= 0 ? 'يدفعه المندوب للمتجر' : 'يدفعه المتجر للمندوب'}</p></div>
          </section>

          <table>
            <thead><tr><th>#</th><th>Order</th><th>Delivered</th><th>Customer</th><th>Payment</th><th className="r">Order total</th><th className="r">Cash</th></tr></thead>
            <tbody>
              {data.orders.map((o, i) => (
                <tr key={o.number}>
                  <td className="muted">{i + 1}</td>
                  <td className="mono">#{o.number}{o.tracking && <span className="muted block">{o.tracking}</span>}</td>
                  <td>{day(o.deliveredAt)}</td>
                  <td><bdi>{o.customer}</bdi>{o.city && <span className="muted"> · {o.city}</span>}</td>
                  <td>{METHOD[o.method] ?? o.method}</td>
                  <td className="r">{money(o.total)}</td>
                  <td className="r b">{o.cash ? money(o.cash) : '—'}</td>
                </tr>
              ))}
            </tbody>
            <tfoot><tr><td colSpan={6}>Total cash</td><td className="r b">{money(s.cash)}</td></tr></tfoot>
          </table>

          {(s.reference || s.note) && <p className="note">{s.reference && <><b>Reference:</b> {s.reference} </>}{s.note && <><b>Note:</b> {s.note}</>}</p>}
          <p className="muted small">Settled on {day(s.createdAt)}{s.adminName ? ` by ${s.adminName}` : ''} · Ref. {s.id.slice(0, 8).toUpperCase()}</p>

          <footer>
            <div><span />Shop · المتجر</div>
            <div><span />Courier · المندوب</div>
          </footer>
        </article>
      )}
    </div>
  )
}

const CSS = `
.st{background:#ECE8DD;min-height:100vh;padding:24px 16px 48px;color:#10231A;font-family:var(--font-body,'DM Sans',system-ui,sans-serif)}
.toolbar{max-width:794px;margin:0 auto 16px;display:flex;gap:16px;align-items:center;justify-content:space-between;background:#fff;border:1px solid #E6DFCF;border-radius:14px;padding:12px 16px}
.toolbar p{margin:2px 0 0;font-size:12.5px;color:#566A5D}
.toolbar button{background:#1F4D3A;color:#fff;border:0;border-radius:10px;padding:10px 16px;font-weight:600;cursor:pointer}
.toolbar button:disabled{opacity:.5}
.err{max-width:794px;margin:0 auto;color:#566A5D}
.sheet{max-width:794px;margin:0 auto;background:#fff;padding:44px 48px;border-radius:6px;box-shadow:0 2px 10px rgba(0,0,0,.06)}
header{display:flex;justify-content:space-between;gap:24px;border-bottom:2px solid #1F4D3A;padding-bottom:16px}
.brand{font-family:var(--font-display,Georgia,serif);letter-spacing:.3em;font-size:22px;color:#1F4D3A;margin:0}
.brand span{color:#B08A4E}
.right{text-align:right}
.label{font-size:10.5px;letter-spacing:.12em;text-transform:uppercase;color:#6b7a70;margin:0 0 4px}
.big{font-size:22px;font-weight:700;margin:0}
.muted{color:#6b7a70;font-size:12.5px;margin:2px 0 0}
.block{display:block}
.small{font-size:11.5px;margin-top:10px}
.sum{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:20px 0}
.sum>div{border:1px solid #E6DFCF;border-radius:12px;padding:12px}
.sum .v{font-size:20px;font-weight:700;margin:0;font-variant-numeric:tabular-nums}
.sum .net{background:#F3EBDA;border:1.5px solid #10231A}
.ar{text-align:left;margin:2px 0 0;font-size:12.5px}
table{width:100%;border-collapse:collapse;font-size:12.5px}
th{font-size:10.5px;letter-spacing:.1em;text-transform:uppercase;color:#6b7a70;text-align:left;padding:8px 6px;border-bottom:1px solid #DDD5C2}
td{padding:8px 6px;border-bottom:1px solid #EFEAE0;vertical-align:top}
tfoot td{border-top:2px solid #10231A;border-bottom:0;font-weight:700}
.r{text-align:right;font-variant-numeric:tabular-nums}
.b{font-weight:600}
.mono{font-family:ui-monospace,Menlo,monospace;font-size:11.5px}
.note{background:#F6F2E9;border-radius:10px;padding:10px 12px;font-size:12.5px;margin:14px 0 0}
footer{display:grid;grid-template-columns:1fr 1fr;gap:32px;margin-top:48px;font-size:12px;color:#566A5D}
footer span{display:block;border-top:1.5px solid #10231A;margin-bottom:6px}
tr{break-inside:avoid}
@page{size:A4;margin:12mm}
@media print{html,body{background:#fff!important}.st{background:#fff;padding:0}.toolbar,.err{display:none}.sheet{box-shadow:none;padding:0;max-width:none}}
@media (max-width:640px){.sheet{padding:24px 18px}.sum{grid-template-columns:1fr 1fr}header{flex-direction:column}.right{text-align:left}}
`
