'use client'

import { useEffect, useState } from 'react'
import { InvoiceDoc, INVOICE_CSS, type Invoice, type InvoiceStore } from '@/components/invoice/InvoiceDoc'

type Row = Invoice & { link: string }
interface Data { store: InvoiceStore; invoices: Row[]; missing: number }

export default function InvoiceSheet({ ids }: { ids: string[] }) {
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState(ids.length ? '' : 'No orders chosen.')
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!ids.length) return
    fetch(`/api/admin/invoice?ids=${encodeURIComponent(ids.join(','))}`, { cache: 'no-store' })
      .then(async (r) => {
        const d = await r.json().catch(() => ({}))
        if (r.status === 401) throw new Error('Please sign in to the admin first.')
        if (!r.ok) throw new Error(d.error ?? 'Could not load the orders.')
        setData(d)
      })
      .catch((e) => setError(e.message))
  }, [ids])

  useEffect(() => {
    if (data?.invoices.length) document.title = data.invoices.length === 1 ? `Invoice ${data.invoices[0].invoiceNo ?? ''}` : `Invoices (${data.invoices.length})`
  }, [data])

  const one = data?.invoices.length === 1 ? data.invoices[0] : null

  async function email() {
    if (!one) return
    setBusy(true); setNote(null)
    const r = await fetch('/api/admin/invoice', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ orderId: one.id }) })
    const d = await r.json().catch(() => ({}))
    setBusy(false)
    setNote(r.ok ? { ok: true, text: `Sent to ${one.email}` } : { ok: false, text: d.error ?? 'Could not send' })
  }

  async function copy() {
    if (!one) return
    try { await navigator.clipboard.writeText(one.link); setNote({ ok: true, text: 'Link copied. Paste it in WhatsApp.' }) }
    catch { setNote({ ok: false, text: one.link }) }
  }

  const wa = one?.phone ? `https://wa.me/${one.phone.replace(/\D/g, '')}?text=${encodeURIComponent((one.lang === 'ar' ? 'فاتورتك من CELLAVIVA LAB: ' : 'Your CELLAVIVA LAB invoice: ') + one.link)}` : null

  return (
    <div className="invs">
      <style>{INVOICE_CSS}</style>
      <div className="bar">
        <div>
          <b>{data ? `${data.invoices.length} invoice${data.invoices.length === 1 ? '' : 's'}` : 'Invoices'}</b>
          {data && data.missing > 0 && <span className="warn"> · {data.missing} order{data.missing === 1 ? '' : 's'} not found</span>}
          {note ? <p className={note.ok ? 'okmsg' : 'warn'}>{note.text}</p> : <p>Print it, or choose “Save as PDF” as the printer to get a PDF file.</p>}
        </div>
        <div className="btns">
          {one && <button className="sec" onClick={email} disabled={busy || !one.email}>{busy ? 'Sending…' : 'E-mail to customer'}</button>}
          {one && wa && <a className="btn" href={wa} target="_blank" rel="noopener" style={{ background: '#fff', color: '#303030', border: '1px solid #D4D4D4' }}>WhatsApp</a>}
          {one && <button className="sec" onClick={copy}>Copy link</button>}
          <button onClick={() => window.print()} disabled={!data?.invoices.length}>Print / Save as PDF</button>
        </div>
      </div>
      {error && <p className="msg">{error}</p>}
      {!data && !error && <p className="msg">Loading…</p>}
      {data?.invoices.map((inv) => <InvoiceDoc key={inv.id} inv={inv} store={data.store} />)}
    </div>
  )
}
