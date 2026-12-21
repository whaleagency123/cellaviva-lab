import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { rateLimit } from '@/lib/rate-limit'
import { readOrderToken } from '@/lib/order-links'
import { markReviewed, optOutOfReviews } from '@/lib/review-requests'

export const dynamic = 'force-dynamic'

const Body = z.union([
  z.object({ token: z.string().min(10).max(400), optOut: z.literal(true) }).strict(),
  z.object({
    token: z.string().min(10).max(400),
    authorName: z.string().trim().min(1).max(100),
    reviews: z.array(z.object({
      productSlug: z.string().regex(/^[a-z0-9-]{1,120}$/),
      rating: z.coerce.number().int().min(1).max(5),
      title: z.string().trim().max(200).optional().default(''),
      body: z.string().trim().max(2000).optional().default(''),
    }).strict()).min(1).max(20),
  }).strict(),
])

const STARS = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent']

/** Reviews written from the link in the review request: verified purchases, approved in the admin. */
export async function POST(req: NextRequest) {
  const rl = await rateLimit(req, 'review-order', { limit: 10, windowMs: 15 * 60_000 })
  if (!rl.ok) return NextResponse.json({ error: 'Too many requests. Please try again later.' }, { status: 429 })
  const parsed = Body.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Please check your review.' }, { status: 400 })
  const orderId = await readOrderToken('review', parsed.data.token)
  if (!orderId) return NextResponse.json({ error: 'This link is not valid.' }, { status: 404 })
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { customerEmail: true, status: true, lineItems: { select: { product: { select: { slug: true } } } } },
  })
  if (!order) return NextResponse.json({ error: 'This link is not valid.' }, { status: 404 })

  if ('optOut' in parsed.data) {
    if (order.customerEmail) await optOutOfReviews(order.customerEmail)
    return NextResponse.json({ ok: true })
  }
  if (order.status === 'CANCELLED') return NextResponse.json({ error: 'This order was cancelled.' }, { status: 409 })

  const bought = new Set(order.lineItems.map((l) => l.product.slug))
  const email = (order.customerEmail || `order-${orderId}@reviews.cellavivalab.com`).trim().toLowerCase()
  const existing = new Set((await prisma.review.findMany({ where: { authorEmail: email, productSlug: { in: [...bought] } }, select: { productSlug: true } })).map((r) => r.productSlug))
  let created = 0
  for (const r of parsed.data.reviews) {
    if (!bought.has(r.productSlug) || existing.has(r.productSlug)) continue
    existing.add(r.productSlug)
    const body = r.body
    const title = r.title || (body ? body.split(/[.!?\n]/)[0].slice(0, 80) : '') || STARS[r.rating]
    await prisma.review.create({
      data: { productSlug: r.productSlug, authorName: parsed.data.authorName, authorEmail: email, rating: r.rating, title, body, verified: true, approved: false },
    })
    created++
  }
  if (created) await markReviewed(orderId)
  return NextResponse.json({ ok: true, created })
}
