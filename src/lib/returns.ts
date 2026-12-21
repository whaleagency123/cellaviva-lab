import 'server-only'
import { randomUUID } from 'crypto'
import { prisma } from './prisma'
import { adjustStock } from './stock'
import { paymentKind, setOrderStatus } from './order-status'

/**
 * Returns with a reason. Flow: REQUESTED → APPROVED → RECEIVED → REFUNDED, or REJECTED.
 * Goods go back into stock once, when the parcel is received (if chosen). Money is sent
 * back by the team (cash, Whish or the Stripe dashboard); when the refunds of an order
 * reach its total, the order is marked as refunded.
 */

export const REASONS = {
  damaged: 'Arrived damaged or leaking',
  wrong_item: 'Wrong item sent',
  reaction: 'Skin or scalp reaction',
  no_result: 'No visible results',
  not_as_described: 'Not as described',
  refused: 'Refused at the door',
  late: 'Delivery too late',
  changed_mind: 'Changed their mind',
  other: 'Other',
} as const
export type Reason = keyof typeof REASONS
export const STATUSES = ['REQUESTED', 'APPROVED', 'RECEIVED', 'REFUNDED', 'REJECTED'] as const
export type ReturnStatus = (typeof STATUSES)[number]

const NEXT: Record<ReturnStatus, ReturnStatus[]> = {
  REQUESTED: ['APPROVED', 'RECEIVED', 'REFUNDED', 'REJECTED'],
  APPROVED: ['RECEIVED', 'REFUNDED', 'REJECTED'],
  RECEIVED: ['REFUNDED'],
  REFUNDED: [],
  REJECTED: ['REQUESTED'],
}

export type ReturnItem = { productId: string; title: string; quantity: number; price: number }
export class ReturnError extends Error {}
export const round = (n: number) => Math.round(n * 100) / 100

/** An order found by the number the customer sees (first characters of its id). */
export async function findOrder(code: string) {
  const prefix = code.trim().replace(/^#/, '').toLowerCase()
  if (prefix.length < 6 || !/^[a-z0-9]+$/.test(prefix)) throw new ReturnError('Type at least 6 characters of the order number.')
  const found = await prisma.order.findMany({ where: { id: { startsWith: prefix } }, take: 2, include: { lineItems: { include: { product: { select: { title: true } } } } } })
  if (found.length === 0) throw new ReturnError('No order with this number.')
  if (found.length > 1) throw new ReturnError('Several orders start like this. Type more characters.')
  const o = found[0]
  const earlier = await prisma.orderReturn.findMany({ where: { orderId: o.id, status: { not: 'REJECTED' } } })
  const returned = new Map<string, number>()
  for (const r of earlier) for (const it of r.items as ReturnItem[]) returned.set(it.productId, (returned.get(it.productId) ?? 0) + it.quantity)
  const refunded = round(earlier.reduce((s, r) => s + r.refundAmount, 0))
  const nonCard = paymentKind(o.stripePaymentId) !== 'card'
  return {
    id: o.id, number: o.id.slice(0, 10).toUpperCase(), customer: o.customerName, email: o.customerEmail, phone: o.customerPhone,
    createdAt: o.createdAt.toISOString(), status: o.status, payment: o.paymentStatus, method: paymentKind(o.stripePaymentId), total: round(o.total),
    refundable: round(Math.max(0, o.total - refunded)), earlierReturns: earlier.length,
    // A cancelled cash/Whish order already went back into stock when it was cancelled.
    stockAlreadyBack: nonCard && o.status === 'CANCELLED',
    items: o.lineItems.map((l) => ({ productId: l.productId, title: l.product?.title ?? 'Product', price: round(l.price), ordered: l.quantity, left: Math.max(0, l.quantity - (returned.get(l.productId) ?? 0)) })),
  }
}

export async function createReturn(input: { order: string; items: { productId: string; quantity: number }[]; reason: Reason; note?: string; refundAmount: number; restock: boolean; status: ReturnStatus; adminName: string }) {
  const o = await findOrder(input.order)
  const lines: ReturnItem[] = []
  for (const it of input.items) {
    if (it.quantity <= 0) continue
    const line = o.items.find((l) => l.productId === it.productId)
    if (!line) throw new ReturnError('A product is not part of this order.')
    if (it.quantity > line.left) throw new ReturnError(`Only ${line.left} × ${line.title} can still be returned.`)
    lines.push({ productId: line.productId, title: line.title, quantity: it.quantity, price: line.price })
  }
  if (!lines.length) throw new ReturnError('Choose at least one product.')
  if (input.refundAmount > o.refundable + 0.001) throw new ReturnError(`At most $${o.refundable.toFixed(2)} can still be refunded for this order.`)
  const id = randomUUID()
  await prisma.orderReturn.create({
    data: { id, orderId: o.id, status: 'REQUESTED', reason: input.reason, note: input.note || null, items: lines, refundAmount: round(input.refundAmount), restock: input.restock && !o.stockAlreadyBack, adminName: input.adminName },
  })
  if (input.status !== 'REQUESTED') await moveReturn(id, input.status)
  return { id, number: o.number, items: lines }
}

/** Change the status; receiving puts goods back once, refunding may mark the order refunded. */
export async function moveReturn(id: string, to: ReturnStatus, patch: { note?: string | null; refundAmount?: number } = {}) {
  const r = await prisma.orderReturn.findUnique({ where: { id } })
  if (!r) throw new ReturnError('Return not found')
  const from = r.status as ReturnStatus
  if (to !== from && !NEXT[from].includes(to)) throw new ReturnError(`A ${from.toLowerCase()} return cannot be moved to ${to.toLowerCase()}.`)
  if (patch.refundAmount !== undefined && from === 'REFUNDED') throw new ReturnError('The refund is already done.')
  if (patch.refundAmount !== undefined) {
    const order = await prisma.order.findUnique({ where: { id: r.orderId }, select: { total: true } })
    const others = await prisma.orderReturn.aggregate({ where: { orderId: r.orderId, id: { not: id }, status: { not: 'REJECTED' } }, _sum: { refundAmount: true } })
    if (patch.refundAmount > (order?.total ?? 0) - (others._sum.refundAmount ?? 0) + 0.001) throw new ReturnError('The refund is higher than what is left of the order total.')
  }
  const now = new Date()
  await prisma.orderReturn.update({
    where: { id },
    data: {
      status: to, updatedAt: now,
      ...(patch.note !== undefined ? { note: patch.note || null } : {}),
      ...(patch.refundAmount !== undefined ? { refundAmount: round(patch.refundAmount) } : {}),
      ...(to === 'REFUNDED' && from !== 'REFUNDED' ? { refundedAt: now } : {}),
    },
  })
  // Goods back into stock exactly once, when the parcel is in the shop.
  if ((to === 'RECEIVED' || to === 'REFUNDED') && r.restock) {
    const claimed = await prisma.orderReturn.updateMany({ where: { id, restockedAt: null }, data: { restockedAt: now } })
    if (claimed.count === 1) await adjustStock((r.items as ReturnItem[]).map((i) => ({ productId: i.productId, quantity: i.quantity })), 'increment')
  }
  if (to === 'REFUNDED' && from !== 'REFUNDED') {
    const [order, sum] = await Promise.all([
      prisma.order.findUnique({ where: { id: r.orderId }, select: { total: true, paymentStatus: true } }),
      prisma.orderReturn.aggregate({ where: { orderId: r.orderId, status: 'REFUNDED' }, _sum: { refundAmount: true } }),
    ])
    if (order && order.paymentStatus !== 'REFUNDED' && (sum._sum.refundAmount ?? 0) >= order.total - 0.01) await setOrderStatus(r.orderId, { paymentStatus: 'REFUNDED' })
  }
  return { from, to, orderId: r.orderId }
}
