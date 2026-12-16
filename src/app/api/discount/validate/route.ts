import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { rateLimit } from '@/lib/rate-limit'
import { discountAmountFor, discountProblem } from '@/lib/order-pricing'

export async function POST(req: NextRequest) {
  const rl = await rateLimit(req, 'discount-validate', { limit: 20, windowMs: 60 * 1000 })
  if (!rl.ok) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 })
  }

  try {
    const { code, orderTotal } = await req.json()

    if (!code || typeof code !== 'string') {
      return NextResponse.json({ error: 'Code is required' }, { status: 400 })
    }

    const base = typeof orderTotal === 'number' && Number.isFinite(orderTotal) && orderTotal > 0 ? orderTotal : 0
    const discount = await prisma.discountCode.findUnique({
      where: { code: code.toUpperCase().trim() },
    })

    // Same rules as checkout (src/lib/order-pricing.ts), which recomputes the amount itself.
    const problem = discountProblem(discount, base)
    if (problem) {
      return NextResponse.json({ error: problem }, { status: !discount || !discount.active ? 404 : 400 })
    }

    const discountAmount = discountAmountFor(discount!, base)

    return NextResponse.json({
      valid: true,
      code: discount!.code,
      type: discount!.type,
      value: discount!.value,
      discountAmount,
    })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
