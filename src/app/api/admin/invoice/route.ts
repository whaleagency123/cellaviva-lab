import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdmin } from '@/lib/admin-guard'
import { audit } from '@/lib/admin-audit'
import { rateLimit } from '@/lib/rate-limit'
import { loadOrderDocs, invoiceNumber } from '@/lib/order-docs'
import { orderLink } from '@/lib/order-links'
import { sendInvoiceEmail, emailConfigured, explainMailError } from '@/lib/email'

export const dynamic = 'force-dynamic'

const Ids = z.array(z.string().min(1).max(100)).min(1).max(100)

/** Invoices for up to 100 orders. Opening one gives the order its invoice number. */
export async function GET(req: NextRequest) {
  const g = await requireAdmin(req, 'orders')
  if (!g.ok) return g.res
  const parsed = Ids.safeParse((req.nextUrl.searchParams.get('ids') ?? '').split(',').map((s) => s.trim()).filter(Boolean))
  if (!parsed.success) return NextResponse.json({ error: 'Choose 1 to 100 orders' }, { status: 400 })
  const { store, docs, missing } = await loadOrderDocs(parsed.data)
  const invoices = []
  for (const d of docs) invoices.push({ ...d, invoiceNo: await invoiceNumber(d.id), link: await orderLink('invoice', d.id) })
  return NextResponse.json({ store, invoices, missing })
}

const Send = z.object({ orderId: z.string().min(1).max(100) }).strict()

/** E-mail the invoice link to the customer. */
export async function POST(req: NextRequest) {
  const g = await requireAdmin(req, 'orders', { autoLog: false })
  if (!g.ok) return g.res
  const rl = await rateLimit(req, `invoice-email:${g.admin.id}`, { limit: 30, windowMs: 15 * 60_000 })
  if (!rl.ok) return NextResponse.json({ error: 'Too many e-mails. Try again in a few minutes.' }, { status: 429 })
  const parsed = Send.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  const { docs } = await loadOrderDocs([parsed.data.orderId])
  const d = docs[0]
  if (!d) return NextResponse.json({ error: 'Order not found' }, { status: 404 })
  if (!d.email || !z.string().email().safeParse(d.email).success) return NextResponse.json({ error: 'This order has no e-mail address' }, { status: 409 })
  if (!emailConfigured() && process.env.NODE_ENV === 'production') return NextResponse.json({ error: 'E-mail sending is not set up yet (Admin → Login security)' }, { status: 409 })
  const invoiceNo = await invoiceNumber(d.id)
  if (!invoiceNo) return NextResponse.json({ error: 'Could not give an invoice number' }, { status: 500 })
  const link = await orderLink('invoice', d.id)
  try {
    await sendInvoiceEmail(d.email, { name: d.customer, lang: d.lang, orderNo: `#${d.number}`, invoiceNo, total: d.total, link })
  } catch (e) {
    return NextResponse.json({ error: explainMailError(e) }, { status: 502 })
  }
  await audit(req, { adminId: g.admin.id, adminName: g.admin.username, action: 'Sent invoice', target: `Order ${d.number}`, detail: invoiceNo })
  return NextResponse.json({ ok: true, invoiceNo })
}
