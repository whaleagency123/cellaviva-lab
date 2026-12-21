import { prisma } from '@/lib/prisma'
import { ensureAdminTables } from '@/lib/admin-tables'
import { getStoreSettings } from '@/lib/settings'
import { paymentKind } from '@/lib/order-status'

const round = (n: number) => Math.round(n * 100) / 100

/** Everything a packing slip or an invoice shows, for up to 100 orders. */
export async function loadOrderDocs(ids: string[]) {
  const [orders, store] = await Promise.all([
    prisma.order.findMany({
      where: { id: { in: ids } },
      select: {
        id: true, createdAt: true, customerName: true, customerEmail: true, customerPhone: true,
        shippingAddress: true, status: true, paymentStatus: true, stripePaymentId: true,
        total: true, discountCode: true, discountAmount: true, notes: true,
        lineItems: { select: { quantity: true, price: true, product: { select: { title: true } } } },
      },
    }),
    getStoreSettings(),
  ])
  const ready = await ensureAdminTables()
  const delivery = ready ? await prisma.orderDelivery.findMany({ where: { orderId: { in: orders.map((o) => o.id) } } }) : []
  const del = new Map(delivery.map((d) => [d.orderId, d]))
  const pos = new Map(ids.map((id, i) => [id, i]))

  const docs = orders
    .sort((a, b) => (pos.get(a.id) ?? 0) - (pos.get(b.id) ?? 0))
    .map((o) => {
      const a = (o.shippingAddress ?? {}) as Record<string, string | undefined>
      const items = o.lineItems.map((li) => ({ title: li.product.title, quantity: li.quantity, price: li.price, total: round(li.price * li.quantity) }))
      const subtotal = round(items.reduce((s, i) => s + i.total, 0))
      const discount = round(o.discountAmount ?? 0)
      const method = paymentKind(o.stripePaymentId)
      const d = del.get(o.id)
      const paid = o.paymentStatus === 'PAID' || (method === 'cod' && Boolean(d?.cashCollected))
      return {
        id: o.id,
        number: o.id.slice(0, 10).toUpperCase(), // as on the customer's confirmation and e-mails
        date: o.createdAt.toISOString(),
        customer: o.customerName,
        email: o.customerEmail,
        phone: o.customerPhone,
        street: a.address ?? a.line1 ?? '',
        place: [a.city, a.postalCode ?? a.zip, a.country].filter(Boolean).join(', '),
        items,
        subtotal,
        discount,
        discountCode: o.discountCode,
        shipping: round(Math.max(0, o.total - subtotal + discount)),
        total: round(o.total),
        method,
        paid,
        refunded: o.paymentStatus === 'REFUNDED',
        // What the courier must collect at the door.
        collect: method === 'cod' && !paid ? round(o.total) : 0,
        cancelled: o.status === 'CANCELLED',
        courier: d?.courier ?? null,
        tracking: d?.tracking ?? null,
        note: [o.notes, d?.note].filter(Boolean).join(' · ') || null,
        lang: (d?.lang === 'ar' ? 'ar' : 'en') as 'en' | 'ar',
      }
    })

  return {
    store: { name: store.storeName, phone: store.storePhone, email: store.storeEmail, address: store.storeAddress },
    docs,
    missing: ids.length - docs.length,
  }
}
export type OrderDoc = Awaited<ReturnType<typeof loadOrderDocs>>['docs'][number]

/**
 * The order's invoice number, given once and never changed: 1, 2, 3 … in the
 * order invoices are first opened. Shown as CV-000001.
 */
export async function invoiceNumber(orderId: string): Promise<string | null> {
  if (!(await ensureAdminTables())) return null
  for (let i = 0; i < 5; i++) {
    const have = await prisma.$queryRaw<{ number: number }[]>`SELECT "number" FROM "order_invoices" WHERE "order_id" = ${orderId}`
    if (have.length) return fmtInvoice(have[0].number)
    try {
      await prisma.$executeRaw`
        INSERT INTO "order_invoices" ("order_id", "number")
        SELECT ${orderId}, COALESCE(MAX("number"), 0) + 1 FROM "order_invoices"
        ON CONFLICT ("order_id") DO NOTHING`
    } catch {
      // Two invoices took the same number at once: try again.
    }
  }
  return null
}

export const fmtInvoice = (n: number) => `CV-${String(n).padStart(6, '0')}`

/** Invoice numbers already given, for exports (no new numbers are made). */
export async function existingInvoiceNumbers(orderIds: string[]): Promise<Map<string, string>> {
  if (!orderIds.length || !(await ensureAdminTables())) return new Map()
  const rows = await prisma.$queryRaw<{ order_id: string; number: number }[]>`
    SELECT "order_id", "number" FROM "order_invoices" WHERE "order_id" = ANY(${orderIds})`
  return new Map(rows.map((r) => [r.order_id, fmtInvoice(r.number)]))
}
