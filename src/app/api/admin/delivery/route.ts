import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/admin-guard'
import { ensureAdminTables } from '@/lib/admin-tables'
import { paymentKind, setOrderStatus } from '@/lib/order-status'
import { audit } from '@/lib/admin-audit'

const DAY = 864e5

/**
 * Delivery board: open orders plus the last 60 days, with courier details and the
 * cash-on-delivery / Whish reconciliation.
 */
export async function GET(req: NextRequest) {
  const g = await requireAdmin(req, ['orders', 'dashboard'])
  if (!g.ok) return g.res
  await ensureAdminTables()

  const since = new Date(Date.now() - 60 * DAY)
  const orders = await prisma.order.findMany({
    where: { OR: [{ createdAt: { gte: since } }, { status: { in: ['PENDING', 'PROCESSING', 'SHIPPED'] } }, { paymentStatus: 'PENDING', status: { not: 'CANCELLED' } }] },
    orderBy: { createdAt: 'desc' },
    take: 500,
    include: { lineItems: { include: { product: { select: { title: true } } } } },
  })
  const details = orders.length
    ? await prisma.orderDelivery.findMany({ where: { orderId: { in: orders.map(o => o.id) } } }).catch(() => [])
    : []
  const byId = new Map(details.map(d => [d.orderId, d]))
  const msgs = orders.length
    ? await prisma.customerMessage.findMany({ where: { orderId: { in: orders.map(o => o.id) } }, orderBy: { createdAt: 'asc' } }).catch(() => [])
    : []
  const msgsById = new Map<string, { event: string; status: string; error: string | null }[]>()
  for (const m of msgs) {
    const list = msgsById.get(m.orderId) ?? []
    list.push({ event: m.event, status: m.status, error: m.error })
    msgsById.set(m.orderId, list)
  }

  const lateDays = 3
  const lateBefore = Date.now() - lateDays * DAY
  const rows = orders.map(o => {
    const a = (o.shippingAddress ?? {}) as Record<string, string | undefined>
    const d = byId.get(o.id)
    return {
      id: o.id,
      shortId: o.id.slice(0, 8).toUpperCase(),
      customer: o.customerName,
      phone: o.customerPhone ?? a.phone ?? '',
      city: a.city ?? '',
      address: [a.line1 ?? a.address, a.line2, a.city].filter(Boolean).join(', '),
      total: o.total,
      status: o.status,
      payment: o.paymentStatus,
      method: paymentKind(o.stripePaymentId),
      createdAt: o.createdAt.toISOString(),
      items: o.lineItems.map(li => `${li.quantity}× ${li.product.title}`).join(', '),
      courier: d?.courier ?? '',
      tracking: d?.tracking ?? '',
      driverPhone: d?.driverPhone ?? '',
      note: d?.note ?? '',
      cashCollected: d?.cashCollected ?? false,
      paymentRef: d?.paymentRef ?? '',
      shippedAt: d?.shippedAt?.toISOString() ?? null,
      deliveredAt: d?.deliveredAt?.toISOString() ?? null,
      waOptIn: d?.waOptIn !== false,
      lang: d?.lang === 'ar' ? 'ar' : 'en',
      wa: msgsById.get(o.id) ?? [],
      late: (o.status === 'PENDING' || o.status === 'PROCESSING') && o.createdAt.getTime() < lateBefore,
    }
  })

  const live = rows.filter(r => r.status !== 'CANCELLED')
  const sum = (list: typeof rows) => Math.round(list.reduce((s, r) => s + r.total, 0) * 100) / 100
  const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0)
  const cod = live.filter(r => r.method === 'cod')
  const whish = live.filter(r => r.method === 'whish')
  const codOpen = cod.filter(r => r.payment === 'PENDING' && !r.cashCollected)
  const codWithCourier = cod.filter(r => r.payment === 'PENDING' && r.cashCollected)
  const codReceived = cod.filter(r => r.payment === 'PAID' && new Date(r.createdAt) >= monthStart)
  const whishOpen = whish.filter(r => r.payment === 'PENDING')
  const whishReceived = whish.filter(r => r.payment === 'PAID' && new Date(r.createdAt) >= monthStart)
  const late = live.filter(r => r.late)

  return NextResponse.json({
    orders: rows,
    counts: {
      new: live.filter(r => r.status === 'PENDING').length,
      processing: live.filter(r => r.status === 'PROCESSING').length,
      shipped: live.filter(r => r.status === 'SHIPPED').length,
      delivered: live.filter(r => r.status === 'DELIVERED').length,
      codOpen: cod.filter(r => r.payment === 'PENDING').length,
      whishOpen: whishOpen.length,
      late: late.length,
    },
    money: {
      codOpen: sum(codOpen), codOpenCount: codOpen.length,
      codWithCourier: sum(codWithCourier), codWithCourierCount: codWithCourier.length,
      codReceivedMonth: sum(codReceived),
      whishOpen: sum(whishOpen), whishOpenCount: whishOpen.length,
      whishReceivedMonth: sum(whishReceived),
    },
    lateDays,
  })
}

const Patch = z.object({
  id: z.string().min(1).max(64),
  status: z.enum(['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED']).optional(),
  paymentStatus: z.enum(['PENDING', 'PAID', 'REFUNDED', 'FAILED']).optional(),
  courier: z.string().trim().max(80).optional(),
  tracking: z.string().trim().max(80).optional(),
  driverPhone: z.string().trim().max(30).regex(/^[+\d\s()-]*$/).optional(),
  note: z.string().trim().max(500).optional(),
  cashCollected: z.boolean().optional(),
  paymentRef: z.string().trim().max(80).optional(),
}).strict()

export async function PATCH(req: NextRequest) {
  const g = await requireAdmin(req, ['orders'], { autoLog: false })
  if (!g.ok) return g.res
  const parsed = Patch.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  const { id, status, paymentStatus, ...info } = parsed.data

  const exists = await prisma.order.findUnique({ where: { id }, select: { id: true } })
  if (!exists) return NextResponse.json({ error: 'Order not found' }, { status: 404 })

  if (Object.keys(info).length) {
    if (!(await ensureAdminTables())) return NextResponse.json({ error: 'Delivery details are not available right now.' }, { status: 503 })
    const data = {
      ...info,
      ...(info.cashCollected !== undefined ? { cashCollectedAt: info.cashCollected ? new Date() : null } : {}),
    }
    await prisma.orderDelivery.upsert({ where: { orderId: id }, create: { orderId: id, ...data }, update: data })
  }
  if (status || paymentStatus) await setOrderStatus(id, { status, paymentStatus })

  const what = [
    status && `status → ${status.toLowerCase()}`,
    paymentStatus && `payment → ${paymentStatus.toLowerCase()}`,
    info.cashCollected !== undefined && (info.cashCollected ? 'courier collected cash' : 'cash not collected'),
    ...(['courier', 'tracking', 'driverPhone', 'paymentRef', 'note'] as const).filter(k => info[k] !== undefined).map(k => `${k} set`),
  ].filter(Boolean).join(', ')
  await audit(req, { adminId: g.admin.id, adminName: g.admin.username, action: 'Updated · Delivery', target: `#${id.slice(0, 8).toUpperCase()}`, detail: what })
  return NextResponse.json({ ok: true })
}
