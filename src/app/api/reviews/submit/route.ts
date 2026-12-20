import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { rateLimit } from '@/lib/rate-limit'
import { z } from 'zod'

const ReviewSchema = z.object({
  productSlug: z.string().regex(/^[a-z0-9-]{1,120}$/),
  authorName:  z.string().trim().min(1).max(100),
  authorEmail: z.string().trim().toLowerCase().email().max(200),
  rating:      z.coerce.number().int().min(1).max(5),
  title:       z.string().trim().min(1).max(200),
  body:        z.string().trim().min(1).max(2000),
})

export async function POST(req: NextRequest) {
  const rl = await rateLimit(req, 'review-submit', { limit: 3, windowMs: 60 * 60 * 1000 })
  if (!rl.ok) {
    return NextResponse.json({ error: 'Too many requests. Please try again later.' }, { status: 429 })
  }

  try {
    const parsed = ReviewSchema.safeParse(await req.json().catch(() => null))
    if (!parsed.success) {
      return NextResponse.json({ error: 'All fields are required' }, { status: 400 })
    }
    const { productSlug, authorName, authorEmail, rating, title, body: reviewBody } = parsed.data

    const review = await prisma.review.create({
      data: {
        productSlug,
        authorName,
        authorEmail,
        rating,
        title,
        body:        reviewBody,
        approved:    false, // requires admin approval before going live
      },
    })

    return NextResponse.json(
      { success: true, id: review.id, message: 'Thank you! Your review is pending approval.' },
      { status: 201 },
    )
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
