import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getStripe } from '@/lib/stripe'
import { prisma } from '@/lib/prisma'
import { rateLimit } from '@/lib/rate-limit'
import { priceOrder } from '@/lib/order-pricing'

const CartItemSchema = z.object({
  productId: z.string().min(1),
  slug: z.string().max(120).optional().nullable(),
  quantity: z.number().int().positive().max(99),
})

const BodySchema = z.object({
  customerName: z.string().min(1).max(120),
  customerEmail: z.string().email(),
  customerPhone: z.string().max(30).optional().default(''),
  cartItems: z.array(CartItemSchema).min(1).max(20),
  // Ignored: shipping and discount are always computed on the server (src/lib/order-pricing.ts).
  shippingAmount: z.number().optional(),
  discountCode: z.string().max(50).optional().nullable(),
  discountAmount: z.number().optional(),
  shippingAddress: z.object({
    address: z.string().max(200).optional().default(''),
    city: z.string().max(100).optional().default(''),
    country: z.string().max(60).optional().default(''),
    postalCode: z.string().max(30).optional().default(''),
  }).optional(),
})

export async function POST(req: NextRequest) {
  const rl = await rateLimit(req, 'payment-intent', { limit: 10, windowMs: 60 * 1000 })
  if (!rl.ok) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 })
  }
  try {
    const raw = await req.json()
    const body = BodySchema.safeParse(raw)
    if (!body.success) {
      return NextResponse.json({ error: 'Invalid request', details: body.error.flatten() }, { status: 400 })
    }

    const { customerName, customerEmail, customerPhone, shippingAddress } = body.data

    // Prices, stock, shipping and discount from the database — never from the request.
    const priced = await priceOrder(body.data.cartItems, body.data.discountCode, shippingAddress?.country || 'LB')
    if (!priced.ok) {
      return NextResponse.json({ error: priced.error }, { status: priced.status })
    }
    const { total, shipping: shippingAmount, discountCode, discountAmount } = priced
    if (total < 0.5) {
      return NextResponse.json({ error: 'The order total is too low for card payment' }, { status: 400 })
    }
    const amountInCents = Math.round(total * 100)
    const cartItemsForMeta = priced.cartItems

    const stripe = getStripe()
    const paymentIntent = await stripe.paymentIntents.create({
      amount: amountInCents,
      currency: 'usd',
      automatic_payment_methods: { enabled: true },
      metadata: {
        customerName,
        customerEmail,
        customerPhone,
        cartItemsJson: JSON.stringify(cartItemsForMeta),
        shippingAmount: String(shippingAmount),
        // Stripe metadata values are limited to 500 characters.
        ...(shippingAddress && { shippingJson: JSON.stringify(shippingAddress).slice(0, 500) }),
        ...(discountCode && { discountCode }),
        ...(discountAmount && { discountAmount: String(discountAmount) }),
      },
    })

    // Increment usage count for validated discount
    if (discountCode) {
      await prisma.discountCode.updateMany({
        where: { code: discountCode.toUpperCase(), active: true },
        data: { usedCount: { increment: 1 } },
      }).catch(() => {}) // non-fatal
    }

    return NextResponse.json({ clientSecret: paymentIntent.client_secret, total })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
