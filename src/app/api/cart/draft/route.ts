import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { rateLimit } from '@/lib/rate-limit'
import { normalizeLebanesePhone } from '@/lib/order-pricing'
import { cartForRestore, runCartJobLater, saveCart } from '@/lib/abandoned-carts'

export const dynamic = 'force-dynamic'

const Id = z.string().uuid()
const Body = z.object({
  id: Id.nullish(),
  email: z.string().trim().toLowerCase().max(200).optional(),
  phone: z.string().trim().max(30).optional(),
  name: z.string().trim().max(120).optional(),
  lang: z.enum(['en', 'ar']).default('en'),
  items: z.array(z.object({ productId: z.string().min(1).max(100), quantity: z.number().int().min(1).max(20) })).min(1).max(20),
}).strict()

/** Checkout saves the cart once an e-mail or phone number is typed in. */
export async function POST(req: NextRequest) {
  const rl = await rateLimit(req, 'cart-draft', { limit: 40, windowMs: 10 * 60 * 1000 })
  if (!rl.ok) return NextResponse.json({ error: 'Too many requests' }, { status: 429 })
  const parsed = Body.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Invalid' }, { status: 400 })
  const b = parsed.data
  const email = b.email && z.string().email().safeParse(b.email).success ? b.email : null
  const phone = b.phone ? normalizeLebanesePhone(b.phone) : null
  if (!email && !phone) return NextResponse.json({ ok: true, id: b.id ?? null })
  try {
    const id = await saveCart({ id: b.id, email, phone, name: b.name || null, lang: b.lang, items: b.items })
    await runCartJobLater()
    return NextResponse.json({ ok: true, id })
  } catch (err) {
    console.error('[cart-draft]', err instanceof Error ? err.message : 'error')
    return NextResponse.json({ ok: false }, { status: 500 })
  }
}

/** The link in the reminder e-mail puts these items back into the cart. */
export async function GET(req: NextRequest) {
  const rl = await rateLimit(req, 'cart-restore', { limit: 30, windowMs: 10 * 60 * 1000 })
  if (!rl.ok) return NextResponse.json({ error: 'Too many requests' }, { status: 429 })
  const id = Id.safeParse(req.nextUrl.searchParams.get('id'))
  if (!id.success) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const items = await cartForRestore(id.data)
  if (!items) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json({ items })
}
