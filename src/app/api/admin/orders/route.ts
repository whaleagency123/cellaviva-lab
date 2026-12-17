import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { isAdminSession as isAdmin } from '@/lib/permissions'
import { adjustStock } from '@/lib/stock'
import { syncOrderToWhale } from '@/lib/whale-sync'
import type { FulfillmentStatus, PaymentStatus, Prisma } from '@prisma/client'

const FULFILLMENT: FulfillmentStatus[] = ['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED']
const PAYMENT: PaymentStatus[] = ['PENDING', 'AUTHORIZED', 'PAID', 'REFUNDED', 'FAILED']

const orderInclude = { lineItems: { include: { product: { select: { title: true, slug: true } } } } } satisfies Prisma.OrderInclude
type OrderRow = Prisma.OrderGetPayload<{ include: typeof orderInclude }>

/** How the customer paid, read from the reference the checkout stored. */
function paymentMethodOf(ref: string | null) {
  if (!ref) return 'Unknown'
  if (ref.startsWith('COD-')) return 'Cash on delivery'
  if (ref.startsWith('WHISH-')) return 'Whish transfer'
  if (ref.startsWith('ADMIN-')) return 'Created in admin'
  if (ref.startsWith('pi_') || ref.startsWith('cs_')) return 'Card (Stripe)'
  return ref.split('-')[0]
}

/** Internal notes are stored one per line as "ISO-date | text". */
function parseNotes(notes: string | null) {
  if (!notes) return []
  return notes.split('\n').filter(Boolean).map(line => {
    const m = line.match(/^(\d{4}-\d{2}-\d{2}T[^|]+?) \| (.*)$/)
    return m
      ? { text: m[2], date: new Date(m[1]).toLocaleString('en-GB') }
      : { text: line, date: 'Note from the order' }
  })
}

function toDetail(o: OrderRow) {
  const addr = (o.shippingAddress ?? {}) as Record<string, string | undefined>
  const items = o.lineItems.map(li => ({ name: li.product.title, qty: li.quantity, price: li.price, sku: li.product.slug }))
  const subtotal = Math.round(items.reduce((s, i) => s + i.price * i.qty, 0) * 100) / 100
  const discount = o.discountAmount ?? 0
  const shipping = Math.max(0, Math.round((o.total - subtotal + discount) * 100) / 100)
  const timeline = [{ status: 'Order placed', date: o.createdAt.toLocaleString('en-GB') }]
  const paymentLabel: Record<string, string> = { PAID: 'Payment received', REFUNDED: 'Payment refunded', FAILED: 'Payment failed', AUTHORIZED: 'Payment authorized' }
  if (o.paymentStatus !== 'PENDING') timeline.push({ status: paymentLabel[o.paymentStatus] ?? o.paymentStatus, date: o.updatedAt.toLocaleString('en-GB') })
  if (o.status !== 'PENDING') timeline.push({ status: `Order ${o.status.toLowerCase()}`, date: o.updatedAt.toLocaleString('en-GB') })
  return {
    id: o.id,
    shortId: o.id.slice(0, 8).toUpperCase(),
    customer: o.customerName,
    email: o.customerEmail,
    phone: o.customerPhone ?? '',
    date: o.createdAt.toISOString(),
    status: o.status,
    payment: o.paymentStatus,
    total: o.total,
    subtotal,
    shipping,
    discount,
    discountCode: o.discountCode,
    tax: 0,
    shippingAddress: {
      line1: addr.address ?? addr.line1 ?? addr.street ?? '',
      city: addr.city ?? '',
      country: addr.country ?? '',
      zip: addr.postalCode ?? addr.zip ?? addr.postal_code ?? '',
    },
    items,
    timeline,
    notes: parseNotes(o.notes),
    tags: o.discountCode ? [o.discountCode] : [],
    paymentMethod: paymentMethodOf(o.stripePaymentId),
    source: o.source,
  }
}

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  try {
    const orders = await prisma.order.findMany({ orderBy: { createdAt: 'desc' }, include: orderInclude, take: 1000 })
    return NextResponse.json(orders.map(toDetail))
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

/** Update fulfillment or payment status, or add an internal note. */
export async function PATCH(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  try {
    const { id, status, paymentStatus, note } = await req.json()
    if (typeof id !== 'string' || !id) return NextResponse.json({ error: 'Missing order id' }, { status: 400 })
    if (status !== undefined && !FULFILLMENT.includes(status)) return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
    if (paymentStatus !== undefined && !PAYMENT.includes(paymentStatus)) return NextResponse.json({ error: 'Invalid payment status' }, { status: 400 })

    const data: Prisma.OrderUpdateInput = {}
    if (status) data.status = status
    if (paymentStatus) data.paymentStatus = paymentStatus
    if (typeof note === 'string' && note.trim()) {
      const current = await prisma.order.findUnique({ where: { id }, select: { notes: true } })
      if (!current) return NextResponse.json({ error: 'Order not found' }, { status: 404 })
      const line = `${new Date().toISOString()} | ${note.trim().replace(/\s*\n\s*/g, ' ').slice(0, 1000)}`
      data.notes = current.notes ? `${current.notes}\n${line}` : line
    }
    if (Object.keys(data).length === 0) return NextResponse.json({ error: 'Nothing to update' }, { status: 400 })

    const before = status
      ? await prisma.order.findUnique({ where: { id }, select: { status: true, stripePaymentId: true } })
      : null
    if (status && !before) return NextResponse.json({ error: 'Order not found' }, { status: 404 })

    const order = await prisma.order.update({ where: { id }, data, include: orderInclude })

    // Cash on delivery, Whish and admin orders: cancelling puts the items back in
    // stock, un-cancelling takes them out again. Card orders get their stock back
    // from the Stripe refund webhook instead.
    const isCard = /^(pi|cs)_/.test(before?.stripePaymentId ?? '')
    if (before && !isCard && before.status !== status && (before.status === 'CANCELLED' || status === 'CANCELLED')) {
      await adjustStock(order.lineItems, status === 'CANCELLED' ? 'increment' : 'decrement')
    }
    // Whale OS books only the difference, so reporting every status change is safe.
    if (status || paymentStatus) await syncOrderToWhale(order.id)
    return NextResponse.json(toDetail(order))
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await req.json()
    const {
      customerName, customerEmail, customerPhone,
      address, city, country, postalCode,
      cartItems, shippingAmount, paymentMethod,
      source, notes,
    } = body

    if (!customerName || !customerEmail || !cartItems?.length) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const productIds = cartItems.map((i: any) => i.productId)
    const products   = await prisma.product.findMany({ where: { id: { in: productIds } } })
    const productMap = Object.fromEntries(products.map(p => [p.id, p]))

    let subtotal = 0
    const lineItems = cartItems.map((i: any) => {
      const product = productMap[i.productId]
      if (!product) throw new Error(`Product not found: ${i.productId}`)
      const unitPrice = product.salePrice ?? product.price
      subtotal += unitPrice * i.quantity
      return { productId: i.productId, quantity: i.quantity, price: unitPrice }
    })

    const total = Math.max(0, subtotal + (shippingAmount ?? 0))

    const order = await prisma.order.create({
      data: {
        customerName,
        customerEmail,
        customerPhone: customerPhone ?? '',
        shippingAddress: { address, city, country, postalCode },
        lineItems: { create: lineItems },
        status:        'PENDING',
        paymentStatus: 'PENDING',
        stripePaymentId: `ADMIN-${source ?? 'DIRECT'}-${Date.now()}`,
        total,
        source: source ?? 'DIRECT',
        notes:  notes ?? null,
      },
      include: { lineItems: { include: { product: true } } },
    })

    await adjustStock(order.lineItems, 'decrement')
    await syncOrderToWhale(order.id)

    return NextResponse.json({
      ok: true,
      orderId:      order.id,
      total,
      customerName,
      customerEmail,
      customerPhone,
      paymentMethod,
      source,
      shippingAddress: { address, city, country, postalCode },
      items: order.lineItems.map(li => ({
        title:    li.product.title,
        quantity: li.quantity,
        price:    li.price,
      })),
    })
  } catch (err) {
    console.error('[admin-order]', err)
    return NextResponse.json({ error: 'Failed to create order' }, { status: 500 })
  }
}
