import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/admin-guard'
import { ensureAdminTables } from '@/lib/admin-tables'
import { getStoreSettings } from '@/lib/settings'
import { paymentKind } from '@/lib/order-status'

export const dynamic = 'force-dynamic'

const Ids = z.array(z.string().min(1).max(100)).min(1).max(100)

/** Everything a packing slip shows, for up to 100 orders at once. */
export async function GET(req: NextRequest) {
  const g = await requireAdmin(req, 'orders')
  if (!g.ok) return g.res
  const parsed = Ids.safeParse((req.nextUrl.searchParams.get('ids') ?? '').split(',').map((s) => s.trim()).filter(Boolean))
  if (!parsed.success) return NextResponse.json({ error: 'Choose 1 to 100 orders' }, { status: 400 })

  const [orders, store] = await Promise.all([
    prisma.order.findMany({
      where: { id: { in: parsed.data } },
      select: {
        id: true, createdAt: true, customerName: true, customerEmail: true, customerPhone: true,
        shippingAddress: true, status: true, paymentStatus: true, stripePaymentId: true,
        total: true, discountCode: true, discountAmount: true, notes: true,
        lineItems: { select: { quantity: true, price: true, product: { select: { title: true } } } },
      },
    }),
    getStoreSettings(),
  ])
  const delivery = (await ensureAdminTables())
    ? await prisma.orderDelivery.findMany({ where: { orderId: { in: orders.map((o) => o.id) } } })
    : []
  const del = new Map(delivery.map((d) => [d.orderId, d]))
  const order = new Map(parsed.data.map((id, i) => [id, i]))

  const slips = orders
    .sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0))
    .map((o) => {
      const a = (o.shippingAddress ?? {}) as Record<string, string | undefined>
      const items = o.lineItems.map((li) => ({ title: li.product.title, quantity: li.quantity, price: li.price, total: round(li.price * li.quantity) }))
      const subtotal = round(items.reduce((s, i) => s + i.total, 0))
      const discount = round(o.discountAmount ?? 0)
      const method = paymentKind(o.stripePaymentId)
      const d = del.get(o.id)
      const paid = o.paymentStatus === 'PAID' || (method === 'cod' && Boolean(d?.cashCollected))
      return {
        id: o.id,
        number: o.id.slice(0, 10).toUpperCase(), // as on the customer's confirmation and e-mails
        date: o.createdAt.toISOString(),
        customer: o.customerName,
        email: o.customerEmail,
        phone: o.customerPhone,
        street: a.address ?? a.line1 ?? '',
        place: [a.city, a.postalCode ?? a.zip, a.country].filter(Boolean).join(', '),
        items,
        subtotal,
        discount,
        discountCode: o.discountCode,
        shipping: round(Math.max(0, o.total - subtotal + discount)),
        total: round(o.total),
        method,
        paid,
        // What the courier must collect at the door.
        collect: method === 'cod' && !paid ? round(o.total) : 0,
        cancelled: o.status === 'CANCELLED',
        courier: d?.courier ?? null,
        tracking: d?.tracking ?? null,
        note: [o.notes, d?.note].filter(Boolean).join(' · ') || null,
        lang: d?.lang === 'ar' ? 'ar' : 'en',
      }
    })

  return NextResponse.json({
    store: { name: store.storeName, phone: store.storePhone, email: store.storeEmail, address: store.storeAddress },
    slips,
    missing: parsed.data.length - slips.length,
  })
}

const round = (n: number) => Math.round(n * 100) / 100
