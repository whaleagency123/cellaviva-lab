import 'server-only'
import type { FulfillmentStatus, PaymentStatus, Prisma } from '@prisma/client'
import { prisma } from './prisma'
import { adjustStock } from './stock'
import { syncOrderToWhale } from './whale-sync'
import { ensureAdminTables } from './admin-tables'
import { eventForStatus, notifyLater } from './whatsapp'

export const FULFILLMENT: FulfillmentStatus[] = ['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED']
export const PAYMENT: PaymentStatus[] = ['PENDING', 'AUTHORIZED', 'PAID', 'REFUNDED', 'FAILED']

/** How the customer paid, read from the reference the checkout stored. */
export function paymentKind(ref: string | null): 'cod' | 'whish' | 'card' | 'admin' | 'other' {
  if (!ref) return 'other'
  if (ref.startsWith('COD-')) return 'cod'
  if (ref.startsWith('WHISH-')) return 'whish'
  if (ref.startsWith('ADMIN-')) return 'admin'
  if (ref.startsWith('pi_') || ref.startsWith('cs_')) return 'card'
  return 'other'
}

/**
 * Change an order's fulfilment and/or payment status, with the side effects that
 * belong to it: stock goes back on cancelling (and out again on un-cancelling) for
 * cash, Whish and admin orders, Whale OS is told, and the delivery record notes
 * when the order left and arrived.
 */
export async function setOrderStatus(
  id: string,
  change: { status?: FulfillmentStatus; paymentStatus?: PaymentStatus; extra?: Prisma.OrderUpdateInput },
): Promise<boolean> {
  const before = await prisma.order.findUnique({ where: { id }, select: { status: true, stripePaymentId: true } })
  if (!before) return false

  const data: Prisma.OrderUpdateInput = { ...(change.extra ?? {}) }
  if (change.status) data.status = change.status
  if (change.paymentStatus) data.paymentStatus = change.paymentStatus

  const order = await prisma.order.update({ where: { id }, data, include: { lineItems: true } })

  const isCard = paymentKind(before.stripePaymentId) === 'card'
  if (change.status && !isCard && before.status !== change.status && (before.status === 'CANCELLED' || change.status === 'CANCELLED')) {
    await adjustStock(order.lineItems, change.status === 'CANCELLED' ? 'increment' : 'decrement')
  }

  if (change.status && before.status !== change.status && (change.status === 'SHIPPED' || change.status === 'DELIVERED')) {
    try {
      if (await ensureAdminTables()) {
        const at = new Date()
        const stamp = change.status === 'SHIPPED' ? { shippedAt: at } : { deliveredAt: at }
        await prisma.orderDelivery.upsert({ where: { orderId: id }, create: { orderId: id, ...stamp }, update: stamp })
      }
    } catch (err) {
      console.error('[order-status] delivery stamp failed', err)
    }
  }

  // Tell the customer on WhatsApp (sent after the response, at most once per event).
  if (change.status && before.status !== change.status) {
    const event = eventForStatus(change.status)
    if (event) await notifyLater(id, event)
  }

  // Whale OS books only the difference, so reporting every status change is safe.
  if (change.status || change.paymentStatus) await syncOrderToWhale(order.id)
  return true
}
