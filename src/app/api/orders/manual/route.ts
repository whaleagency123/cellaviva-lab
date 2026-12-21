import { zoneFor } from '@/lib/shipping-zones'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { rateLimit, rateLimitKey } from '@/lib/rate-limit'
import {
  priceOrder,
  normalizeLebanesePhone,
  discountAlreadyUsedBy,
  claimDiscountUse,
  releaseDiscountUse,
} from '@/lib/order-pricing'
import { adjustStock } from '@/lib/stock'
import { syncOrderToWhale } from '@/lib/whale-sync'
import { notifyLater, saveOrderContactPrefs } from '@/lib/whatsapp'
import { notifyNewOrderLater } from '@/lib/admin-push'
import { markRecovered } from '@/lib/abandoned-carts'

const str = (max: number) => z.string().trim().max(max)

// Only these fields are read. shippingAmount and discountAmount are accepted
// for compatibility with the checkout page but ignored: the server prices the order.
const BodySchema = z.object({
  customerName:  str(120).min(1),
  customerEmail: z.string().trim().toLowerCase().email().max(200),
  customerPhone: str(30),
  address:       str(200).min(1),
  city:          str(100).min(1),
  country:       str(60).default('LB'),
  postalCode:    str(30).default(''),
  paymentMethod: z.enum(['whish', 'cod']),
  cartItems: z.array(z.object({
    productId: z.string().min(1).max(100),
    slug:      z.string().max(120).optional().nullable(),
    quantity:  z.number().int().min(1).max(20),
  })).min(1).max(20),
  discountCode:   z.string().max(50).optional().nullable(),
  shippingAmount: z.number().optional(),
  discountAmount: z.number().optional(),
  lang:           z.enum(['en', 'ar']).optional(),
  whatsappUpdates: z.boolean().optional(),
  cartToken:      z.string().uuid().nullish(),
  // Honeypot: a hidden field people never see. Bots that fill every field fill it.
  website:        z.string().max(200).optional(),
})

/** Whish / cash-on-delivery orders: saved as pending, paid outside the site. */
export async function POST(req: NextRequest) {
  const rl = await rateLimit(req, 'manual-order', { limit: 5, windowMs: 10 * 60 * 1000 })
  if (!rl.ok) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 })
  }
  try {
    const parsed = BodySchema.safeParse(await req.json().catch(() => null))
    if (!parsed.success) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }
    const body = parsed.data
    if (body.website) {
      return NextResponse.json({ error: 'Could not place order' }, { status: 400 })
    }

    const { customerName, customerEmail, address, city, postalCode, paymentMethod } = body
    const country = body.country || 'LB'
    const zone = zoneFor(country)
    if (paymentMethod === 'cod' && !zone?.cod) {
      return NextResponse.json({ error: 'Cash on delivery is not available for this country' }, { status: 400 })
    }
    // Delivery is in Lebanon only: the courier needs a working Lebanese number.
    const customerPhone = normalizeLebanesePhone(body.customerPhone)
    if (!customerPhone) {
      return NextResponse.json({ error: 'Please enter a valid Lebanese phone number' }, { status: 400 })
    }
    // At most 3 orders per phone number per hour, whatever IP they come from.
    const perPhone = await rateLimitKey(`order-phone:${customerPhone}`, { limit: 3, windowMs: 60 * 60 * 1000 })
    if (!perPhone.ok) {
      return NextResponse.json({ error: 'Too many orders for this phone number. Please contact us on WhatsApp.' }, { status: 429 })
    }

    // Prices, stock, shipping and discount from the database.
    const priced = await priceOrder(body.cartItems, body.discountCode, country)
    if (!priced.ok) {
      return NextResponse.json({ error: priced.error }, { status: priced.status })
    }
    const { total, discountCode, discountAmount } = priced
    const lineItems = priced.lines.map((l) => ({ productId: l.productId, quantity: l.quantity, price: l.price }))

    // A discount code works once per customer (phone or e-mail), and only while
    // it is under its usage limit.
    if (discountCode) {
      if (await discountAlreadyUsedBy(discountCode, customerEmail, customerPhone)) {
        return NextResponse.json({ error: 'You have already used this discount code' }, { status: 400 })
      }
      if (!(await claimDiscountUse(discountCode))) {
        return NextResponse.json({ error: 'This discount code has reached its usage limit' }, { status: 400 })
      }
    }

    let order
    try {
      order = await prisma.order.create({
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
    } catch (err) {
      if (discountCode) await releaseDiscountUse(discountCode)
      throw err
    }

    await adjustStock(lineItems, 'decrement')
    await syncOrderToWhale(order.id)
    // "New order" on the team's phones.
    await notifyNewOrderLater(order.id)

    // The checkout is finished: it no longer counts as an abandoned cart.
    try {
      await markRecovered(order.id, { cartId: body.cartToken, email: customerEmail, phone: customerPhone })
    } catch (err) {
      console.error('[manual-order] cart recovered', err instanceof Error ? err.message : 'error')
    }

    // Order updates on WhatsApp: the customer's language and choice go with the order.
    const waOptIn = body.whatsappUpdates !== false
    try {
      await saveOrderContactPrefs(order.id, body.lang ?? 'en', waOptIn)
      if (waOptIn) await notifyLater(order.id, 'received')
    } catch (err) {
      console.error('[manual-order] whatsapp prefs', err instanceof Error ? err.message : 'error')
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
    console.error('[manual-order]', err instanceof Error ? err.message : 'error')
    return NextResponse.json({ error: 'Failed to create order' }, { status: 500 })
  }
}
