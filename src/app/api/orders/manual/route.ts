import { zoneFor } from '@/lib/shipping-zones'
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { rateLimit } from '@/lib/rate-limit'
import { priceOrder, type CartLineInput } from '@/lib/order-pricing'
import { adjustStock } from '@/lib/stock'
import { syncOrderToWhale } from '@/lib/whale-sync'

const PAYMENT_METHODS = new Set(['whish', 'cod'])
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

/** Whish / cash-on-delivery orders: saved as pending, paid outside the site. */
export async function POST(req: NextRequest) {
  const rl = await rateLimit(req, 'manual-order', { limit: 10, windowMs: 60 * 1000 })
  if (!rl.ok) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 })
  }
  try {
    const body = await req.json()
    const customerName  = text(body.customerName, 120)
    const customerEmail = text(body.customerEmail, 200)
    const customerPhone = text(body.customerPhone, 30)
    const address    = text(body.address, 200)
    const city       = text(body.city, 100)
    const country    = text(body.country, 60)
    const postalCode = text(body.postalCode, 30)
    const paymentMethod = text(body.paymentMethod, 20)

    if (!customerName || !customerEmail || !Array.isArray(body.cartItems) || body.cartItems.length === 0) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }
    if (!PAYMENT_METHODS.has(paymentMethod)) {
      return NextResponse.json({ error: 'Invalid payment method' }, { status: 400 })
    }

    // Prices, stock, shipping and discount from the database — the request's
    // shippingAmount and discountAmount are ignored.
    // Cash on delivery only where the shipping zone allows it (Lebanon).
    if (paymentMethod === 'cod' && !zoneFor(country || 'LB')?.cod) {
      return NextResponse.json({ error: 'Cash on delivery is not available for this country' }, { status: 400 })
    }
    const priced = await priceOrder(body.cartItems as CartLineInput[], body.discountCode, country || 'LB')
    if (!priced.ok) {
      return NextResponse.json({ error: priced.error }, { status: priced.status })
    }
    const { total, discountCode, discountAmount } = priced
    const lineItems = priced.lines.map((l) => ({ productId: l.productId, quantity: l.quantity, price: l.price }))

    const order = await prisma.order.create({
      data: {
        customerName,
        customerEmail,
        customerPhone,
        shippingAddress: { address, city, country, postalCode },
        lineItems: { create: lineItems },
        status:        'PENDING',
        paymentStatus: 'PENDING',
        stripePaymentId: `${paymentMethod.toUpperCase()}-${Date.now()}`,
        discountCode,
        discountAmount,
        total,
      },
      include: { lineItems: { include: { product: true } } },
    })

    await adjustStock(lineItems, 'decrement')
    await syncOrderToWhale(order.id)

    if (discountCode) {
      await prisma.discountCode.updateMany({
        where: { code: discountCode, active: true },
        data: { usedCount: { increment: 1 } },
      }).catch(() => {}) // non-fatal
    }

    return NextResponse.json({
      ok: true,
      orderId: order.id,
      total,
      customerName,
      customerPhone,
      customerEmail,
      paymentMethod,
      shippingAddress: { address, city, country, postalCode },
      items: order.lineItems.map(li => ({
        title:    li.product.title,
        preOrder: li.product.active && li.product.comingSoon,
        quantity: li.quantity,
        price:    li.price,
      })),
    })
  } catch (err) {
    console.error('[manual-order]', err)
    return NextResponse.json({ error: 'Failed to create order' }, { status: 500 })
  }
}
