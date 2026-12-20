import 'server-only'
import type { DiscountCode } from '@prisma/client'
import { prisma } from './prisma'
import { resolveCartProductIds } from './cart-products'
import { getShippingConfig } from './shipping'
import { zoneFor, shippingCost, NOT_DELIVERED_ERROR } from './shipping-zones'

/**
 * The one place where an order's money is worked out on the server.
 *
 * The browser only says *what* is ordered (product, quantity) and which
 * discount code was entered. Prices, shipping and the discount amount are
 * always computed here from the database, so a changed request cannot lower
 * what the customer pays.
 */

export interface CartLineInput {
  productId: string
  slug?: string | null
  quantity: number
}

export interface PricedLine {
  productId: string
  title: string
  quantity: number
  price: number
}

export type PricingResult =
  | {
      ok: true
      lines: PricedLine[]
      /** Cart items with database ids, as stored in Stripe metadata. */
      cartItems: { productId: string; quantity: number }[]
      itemsTotal: number
      shipping: number
      discountCode: string | null
      discountAmount: number
      total: number
    }
  | { ok: false; error: string; status: number }

const round2 = (n: number) => Math.round(n * 100) / 100

/** Why a discount code cannot be used for an order of `base`, or null if it can. */
export function discountProblem(d: DiscountCode | null, base: number): string | null {
  if (!d || !d.active) return 'Invalid or expired discount code'
  if (d.expiresAt && d.expiresAt < new Date()) return 'This discount code has expired'
  if (d.usageLimit !== null && d.usedCount >= d.usageLimit) return 'This discount code has reached its usage limit'
  if (d.minOrder !== null && base < d.minOrder) return `Minimum order of $${d.minOrder.toFixed(2)} required`
  return null
}

/** The amount a valid discount code takes off an order of `base` (items + shipping). */
export function discountAmountFor(d: DiscountCode, base: number): number {
  const amount = d.type === 'PERCENTAGE' ? round2((base * d.value) / 100) : d.value
  return round2(Math.min(Math.max(amount, 0), base))
}

export async function priceOrder(items: CartLineInput[], code?: string | null, country = 'LB'): Promise<PricingResult> {
  // Only countries the shop delivers to (see lib/shipping-zones).
  const zone = zoneFor(country)
  if (!zone) return { ok: false, error: NOT_DELIVERED_ERROR, status: 400 }
  if (!Array.isArray(items) || items.length === 0 || items.length > 20) {
    return { ok: false, error: 'Your cart is empty', status: 400 }
  }
  for (const i of items) {
    if (typeof i?.productId !== 'string' || !i.productId || !Number.isInteger(i.quantity) || i.quantity < 1 || i.quantity > 99) {
      return { ok: false, error: 'Invalid cart', status: 400 }
    }
  }

  // Same product twice in the request → one line with the summed quantity.
  const resolved = await resolveCartProductIds(items)
  const qtyById = new Map<string, number>()
  for (const i of resolved) qtyById.set(i.productId, (qtyById.get(i.productId) ?? 0) + i.quantity)
  const ids = [...qtyById.keys()]

  const products = await prisma.product.findMany({
    where: { id: { in: ids }, active: true },
    select: { id: true, title: true, price: true, salePrice: true, stock: true, isBundle: true, bundleProductIds: true },
  })
  if (products.length !== ids.length) {
    return { ok: false, error: 'One or more products are unavailable', status: 400 }
  }
  const byId = new Map(products.map((p) => [p.id, p]))

  // Stock: a bundle has none of its own and uses the products inside, so count
  // what every line needs from each real product, then check it once.
  const componentIds = [...new Set(products.flatMap((p) => (p.isBundle ? p.bundleProductIds : [])))].filter((id) => !byId.has(id))
  const extra = componentIds.length
    ? await prisma.product.findMany({ where: { id: { in: componentIds } }, select: { id: true, title: true, stock: true } })
    : []
  const stockById = new Map<string, { title: string; stock: number }>([
    ...products.map((p) => [p.id, { title: p.title, stock: p.stock }] as const),
    ...extra.map((p) => [p.id, { title: p.title, stock: p.stock }] as const),
  ])
  const needed = new Map<string, number>()
  for (const [id, qty] of qtyById) {
    const p = byId.get(id)!
    const targets = p.isBundle && p.bundleProductIds.length > 0 ? p.bundleProductIds : [id]
    for (const t of targets) needed.set(t, (needed.get(t) ?? 0) + qty)
  }
  for (const [id, qty] of needed) {
    const s = stockById.get(id)
    if (!s || s.stock < qty) {
      return { ok: false, error: `Insufficient stock for "${s?.title ?? byId.get(id)?.title ?? 'a product'}"`, status: 400 }
    }
  }

  const lines: PricedLine[] = ids.map((id) => {
    const p = byId.get(id)!
    return { productId: id, title: p.title, quantity: qtyById.get(id)!, price: p.salePrice ?? p.price }
  })
  const itemsTotal = round2(lines.reduce((s, l) => s + l.price * l.quantity, 0))
  if (itemsTotal <= 0) return { ok: false, error: 'Could not determine order total', status: 400 }

  const shipping = round2(shippingCost(zone, itemsTotal, await getShippingConfig()))

  let discountCode: string | null = null
  let discountAmount = 0
  const entered = typeof code === 'string' ? code.trim().toUpperCase() : ''
  if (entered) {
    const d = await prisma.discountCode.findUnique({ where: { code: entered } })
    const problem = discountProblem(d, itemsTotal + shipping)
    // Never charge a different amount than the customer saw: reject instead of dropping the code.
    if (problem) return { ok: false, error: problem, status: 400 }
    discountCode = d!.code
    discountAmount = discountAmountFor(d!, itemsTotal + shipping)
  }

  const total = round2(Math.max(0, itemsTotal + shipping - discountAmount))
  return {
    ok: true,
    lines,
    cartItems: lines.map((l) => ({ productId: l.productId, quantity: l.quantity })),
    itemsTotal,
    shipping,
    discountCode,
    discountAmount,
    total,
  }
}

/**
 * A Lebanese phone number in the form +961XXXXXXX(X), or null if it is not one.
 * Accepts the usual ways people type it: "03 123 456", "70-123456",
 * "+961 3 123456", "00961 71 123 456".
 */
export function normalizeLebanesePhone(input: unknown): string | null {
  if (typeof input !== 'string') return null
  let d = input.replace(/[\s\-().]/g, '')
  if (!/^\+?\d{6,15}$/.test(d)) return null
  d = d.replace(/^\+/, '')
  if (d.startsWith('00961')) d = d.slice(5)
  else if (d.startsWith('961')) d = d.slice(3)
  d = d.replace(/^0/, '')
  return /^\d{7,8}$/.test(d) ? `+961${d}` : null
}

/** True if this customer (same phone or e-mail) already has an order with this code. */
export async function discountAlreadyUsedBy(code: string, email: string, phone: string): Promise<boolean> {
  const or: { customerEmail?: { equals: string; mode: 'insensitive' }; customerPhone?: string }[] = []
  if (email) or.push({ customerEmail: { equals: email, mode: 'insensitive' } })
  if (phone) or.push({ customerPhone: phone })
  if (or.length === 0) return false
  const n = await prisma.order.count({
    where: { discountCode: code, status: { not: 'CANCELLED' }, OR: or },
  })
  return n > 0
}

/**
 * Counts one use of a discount code, only while it is under its usage limit.
 * Atomic, so two orders at the same moment cannot both take the last use.
 */
export async function claimDiscountUse(code: string): Promise<boolean> {
  const res = await prisma.discountCode.updateMany({
    where: {
      code,
      active: true,
      OR: [{ usageLimit: null }, { usedCount: { lt: prisma.discountCode.fields.usageLimit } }],
    },
    data: { usedCount: { increment: 1 } },
  })
  return res.count === 1
}

export async function releaseDiscountUse(code: string): Promise<void> {
  await prisma.discountCode.updateMany({
    where: { code, usedCount: { gt: 0 } },
    data: { usedCount: { decrement: 1 } },
  }).catch(() => {})
}
