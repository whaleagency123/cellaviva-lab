import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/admin-guard'
import { audit } from '@/lib/admin-audit'
import { ensureAdminTables } from '@/lib/admin-tables'
import { paymentKind } from '@/lib/order-status'
import { beirutMidnight, beirutToday } from '@/lib/courier-settlement'
import { existingInvoiceNumbers } from '@/lib/order-docs'
import { REASONS } from '@/lib/returns'

export const dynamic = 'force-dynamic'

const r2 = (n: number) => Math.round(n * 100) / 100
const METHOD = { cod: 'Cash on delivery', whish: 'Whish', card: 'Card', admin: 'Manual order', other: 'Other' } as const
const REASON: Record<string, string> = REASONS
const csv = (rows: (string | number | null | undefined)[][]) =>
  '﻿' + rows.map((r) => r.map((v) => {
    const s = v == null ? '' : String(v)
    const safe = /^[=+\-@\t\r]/.test(s) && !/^-?\d/.test(s) ? `'${s}` : s // no spreadsheet formulas from customer text
    return /[",\n;]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
  }).join(',')).join('\r\n')

function monthRange(month: string) {
  const [y, m] = month.split('-').map(Number)
  const next = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`
  return { from: new Date(beirutMidnight(`${month}-01`)), to: new Date(beirutMidnight(next)) }
}
const day = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Beirut' }).format(d)

/**
 * One month for the accountant (Beirut time): totals, and with ?csv=orders|returns|couriers
 * the lines as a CSV file that opens in Excel.
 */
export async function GET(req: NextRequest) {
  const g = await requireAdmin(req, ['payments', 'analytics'], { autoLog: false })
  if (!g.ok) return g.res
  const month = req.nextUrl.searchParams.get('month') ?? beirutToday().slice(0, 7)
  if (!/^20\d\d-(0[1-9]|1[0-2])$/.test(month)) return NextResponse.json({ error: 'Choose a month' }, { status: 400 })
  const { from, to } = monthRange(month)
  const ready = await ensureAdminTables()

  const orders = await prisma.order.findMany({
    where: { createdAt: { gte: from, lt: to } },
    orderBy: { createdAt: 'asc' },
    select: {
      id: true, createdAt: true, customerName: true, customerPhone: true, source: true, status: true, paymentStatus: true,
      stripePaymentId: true, total: true, discountCode: true, discountAmount: true,
      lineItems: { select: { quantity: true, price: true } },
    },
  })
  const delivery = ready ? await prisma.orderDelivery.findMany({ where: { orderId: { in: orders.map((o) => o.id) } }, select: { orderId: true, cashCollected: true, courier: true } }) : []
  const del = new Map(delivery.map((d) => [d.orderId, d]))
  const returns = ready ? await prisma.$queryRaw<{ id: string; order_id: string; status: string; reason: string; items: { title: string; quantity: number }[]; refund_amount: number; refunded_at: Date | null; created_at: Date }[]>`
    SELECT "id", "order_id", "status", "reason", "items", "refund_amount", "refunded_at", "created_at" FROM "order_returns"
    WHERE "refunded_at" >= ${from} AND "refunded_at" < ${to} AND "status" = 'REFUNDED' ORDER BY "refunded_at"` : []
  const settlements = ready ? await prisma.$queryRaw<{ id: string; created_at: Date; courier: string; period_from: Date; period_to: Date; orders: number; cash: number; fees: number; net: number; reference: string | null }[]>`
    SELECT "id", "created_at", "courier", "period_from", "period_to", "orders", "cash", "fees", "net", "reference" FROM "courier_settlements"
    WHERE "created_at" >= ${from} AND "created_at" < ${to} ORDER BY "created_at"` : []

  const lines = orders.map((o) => {
    const subtotal = r2(o.lineItems.reduce((s, l) => s + l.price * l.quantity, 0))
    const discount = r2(o.discountAmount ?? 0)
    const method = paymentKind(o.stripePaymentId)
    const paid = o.paymentStatus === 'PAID' || (method === 'cod' && Boolean(del.get(o.id)?.cashCollected))
    const counts = o.status !== 'CANCELLED' && o.paymentStatus !== 'FAILED'
    return { o, subtotal, discount, shipping: r2(Math.max(0, o.total - subtotal + discount)), method, paid, counts }
  })

  const kind = req.nextUrl.searchParams.get('csv')
  if (kind) {
    let body: string
    if (kind === 'orders') {
      const inv = await existingInvoiceNumbers(orders.map((o) => o.id))
      body = csv([
        ['Date', 'Order', 'Invoice', 'Customer', 'Phone', 'Channel', 'Payment method', 'Paid', 'Payment status', 'Order status', 'Counts as sale', 'Products', 'Discount', 'Discount code', 'Delivery', 'Total', 'Courier'],
        ...lines.map((l) => [day(l.o.createdAt), l.o.id.slice(0, 10).toUpperCase(), inv.get(l.o.id) ?? '', l.o.customerName, l.o.customerPhone, l.o.source, METHOD[l.method], l.paid ? 'yes' : 'no', l.o.paymentStatus, l.o.status, l.counts ? 'yes' : 'no', l.subtotal.toFixed(2), l.discount.toFixed(2), l.o.discountCode, l.shipping.toFixed(2), l.o.total.toFixed(2), del.get(l.o.id)?.courier ?? '']),
      ])
    } else if (kind === 'returns') {
      body = csv([
        ['Refunded on', 'Order', 'Reason', 'Products', 'Refund'],
        ...returns.map((r) => [r.refunded_at ? day(r.refunded_at) : '', r.order_id.slice(0, 10).toUpperCase(), REASON[r.reason] ?? r.reason, (r.items ?? []).map((i) => `${i.quantity}x ${i.title}`).join('; '), Number(r.refund_amount).toFixed(2)]),
      ])
    } else if (kind === 'couriers') {
      body = csv([
        ['Settled on', 'Courier', 'Week from', 'Week to', 'Deliveries', 'Cash collected', 'Courier fees', 'Cash handed over', 'Reference'],
        ...settlements.map((s) => [day(s.created_at), s.courier, day(s.period_from), day(new Date(s.period_to.getTime() - 1)), s.orders, s.cash.toFixed(2), s.fees.toFixed(2), s.net.toFixed(2), s.reference]),
      ])
    } else return NextResponse.json({ error: 'Unknown export' }, { status: 400 })
    await audit(req, { adminId: g.admin.id, adminName: g.admin.username, action: 'Accounting exported', detail: `${month} · ${kind}` })
    return new NextResponse(body, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="cellaviva-${month}-${kind}.csv"`, 'Cache-Control': 'no-store' } })
  }

  const sales = lines.filter((l) => l.counts)
  const sum = (a: typeof lines, f: (l: (typeof lines)[number]) => number) => r2(a.reduce((s, l) => s + f(l), 0))
  const byMethod = (['cod', 'whish', 'card', 'admin', 'other'] as const).map((m) => {
    const a = sales.filter((l) => l.method === m)
    return { method: METHOD[m], orders: a.length, total: sum(a, (l) => l.o.total), open: sum(a.filter((l) => !l.paid && l.o.paymentStatus !== 'REFUNDED'), (l) => l.o.total) }
  }).filter((m) => m.orders)
  const revenue = sum(sales, (l) => l.o.total)
  const refunds = r2(returns.reduce((s, r) => s + Number(r.refund_amount), 0))
  const courierFees = r2(settlements.reduce((s, x) => s + x.fees, 0))
  return NextResponse.json({
    month,
    summary: {
      orders: sales.length,
      products: sum(sales, (l) => l.subtotal),
      discounts: sum(sales, (l) => l.discount),
      shipping: sum(sales, (l) => l.shipping),
      revenue,
      refunds,
      courierFees,
      net: r2(revenue - refunds - courierFees),
      open: sum(sales.filter((l) => !l.paid && l.o.paymentStatus !== 'REFUNDED'), (l) => l.o.total),
      cancelled: lines.filter((l) => !l.counts).length,
    },
    byMethod,
    counts: { orders: orders.length, returns: returns.length, settlements: settlements.length },
  })
}
