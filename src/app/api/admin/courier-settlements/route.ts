import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/admin-guard'
import { audit } from '@/lib/admin-audit'
import { ensureAdminTables } from '@/lib/admin-tables'
import { paymentKind } from '@/lib/order-status'
import { getStoreSettings } from '@/lib/settings'
import {
  FEES_KEY, SettleError, addDays, beirutToday, getFeeConfig, mondayOf, openForWeek, round, settle, undoSettlement,
} from '@/lib/courier-settlement'

export const dynamic = 'force-dynamic'
const Day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((v) => !Number.isNaN(Date.parse(v + 'T00:00:00Z')), 'Invalid date')

/** A week's open deliveries per courier, past settlements, fees; or one statement (?statement=id). */
export async function GET(req: NextRequest) {
  const g = await requireAdmin(req, 'orders')
  if (!g.ok) return g.res
  if (!(await ensureAdminTables())) return NextResponse.json({ error: 'Database not ready' }, { status: 503 })
  const sp = req.nextUrl.searchParams

  const statementId = sp.get('statement')
  if (statementId) {
    if (!z.string().uuid().safeParse(statementId).success) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const s = await prisma.courierSettlement.findUnique({ where: { id: statementId } })
    if (!s) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const ids = s.orderIds as string[]
    const paid = new Set(s.paidOrderIds as string[])
    const [orders, dels, store] = await Promise.all([
      prisma.order.findMany({ where: { id: { in: ids } }, select: { id: true, customerName: true, total: true, stripePaymentId: true, shippingAddress: true, updatedAt: true } }),
      prisma.orderDelivery.findMany({ where: { orderId: { in: ids } }, select: { orderId: true, deliveredAt: true, tracking: true } }),
      getStoreSettings(),
    ])
    const del = new Map(dels.map((d) => [d.orderId, d]))
    const fee = s.orders ? round(s.fees / s.orders) : 0
    return NextResponse.json({
      store: { name: store.storeName, phone: store.storePhone, address: store.storeAddress },
      settlement: { ...s, createdAt: s.createdAt.toISOString(), periodFrom: s.periodFrom.toISOString(), periodTo: s.periodTo.toISOString(), fee },
      orders: orders.map((o) => {
        const a = (o.shippingAddress ?? {}) as Record<string, string | undefined>
        const d = del.get(o.id)
        return {
          number: o.id.slice(0, 10).toUpperCase(), customer: o.customerName, city: a.city ?? '', tracking: d?.tracking ?? null,
          deliveredAt: (d?.deliveredAt ?? o.updatedAt).toISOString(), method: paymentKind(o.stripePaymentId),
          total: round(o.total), cash: paid.has(o.id) ? round(o.total) : 0,
        }
      }).sort((a, b) => a.deliveredAt.localeCompare(b.deliveredAt)),
    })
  }

  // Default: last week – couriers usually settle the week that just ended.
  const today = beirutToday()
  const parsed = Day.safeParse(sp.get('week') ?? '')
  const monday = mondayOf(parsed.success ? parsed.data : addDays(today, -7))
  const [week, fees, history] = await Promise.all([
    openForWeek(monday),
    getFeeConfig(),
    prisma.courierSettlement.findMany({ orderBy: { createdAt: 'desc' }, take: 40 }),
  ])
  return NextResponse.json({
    week: { ...week, monday, prev: addDays(monday, -7), next: addDays(monday, 7), isCurrent: monday === mondayOf(today), isFuture: monday > mondayOf(today) },
    fees,
    history: history.map((s) => ({
      id: s.id, createdAt: s.createdAt.toISOString(), courier: s.courier, periodFrom: s.periodFrom.toISOString(), periodTo: s.periodTo.toISOString(),
      orders: s.orders, cash: s.cash, fees: s.fees, net: s.net, reference: s.reference, note: s.note, adminName: s.adminName,
    })),
  })
}

const SettleSchema = z.object({
  courier: z.string().trim().min(1).max(80),
  monday: Day,
  orderIds: z.array(z.string().min(1).max(100)).min(1).max(500),
  reference: z.string().trim().max(120).optional(),
  note: z.string().trim().max(500).optional(),
}).strict()

/** Settle: the courier handed over the cash (minus their fees). */
export async function POST(req: NextRequest) {
  const g = await requireAdmin(req, 'orders', { autoLog: false })
  if (!g.ok) return g.res
  const parsed = SettleSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  try {
    const r = await settle({ ...parsed.data, monday: mondayOf(parsed.data.monday), adminName: g.admin.username })
    await audit(req, { adminId: g.admin.id, adminName: g.admin.username, action: 'Courier settled', target: r.courier, detail: `${r.orders} deliveries · cash $${r.cash} − fees $${r.fees} = $${r.net}${parsed.data.reference ? ` · ref ${parsed.data.reference}` : ''}` })
    return NextResponse.json({ ok: true, settlement: r })
  } catch (err) {
    if (err instanceof SettleError) return NextResponse.json({ error: err.message }, { status: 409 })
    console.error('[courier-settle]', err instanceof Error ? err.message : err)
    return NextResponse.json({ error: 'Could not save the settlement' }, { status: 500 })
  }
}

const FeesSchema = z.object({
  defaultFee: z.number().min(0).max(1000),
  couriers: z.array(z.object({ name: z.string().trim().min(1).max(80), fee: z.number().min(0).max(1000) }).strict()).max(30),
}).strict()

/** Courier fees per delivery. */
export async function PUT(req: NextRequest) {
  const g = await requireAdmin(req, 'orders', { autoLog: false })
  if (!g.ok) return g.res
  const parsed = FeesSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid fees' }, { status: 400 })
  const value = JSON.stringify(parsed.data)
  await prisma.storeSettings.upsert({ where: { key: FEES_KEY }, create: { key: FEES_KEY, value }, update: { value } })
  await audit(req, { adminId: g.admin.id, adminName: g.admin.username, action: 'Updated · Courier fees', detail: [`default $${parsed.data.defaultFee}`, ...parsed.data.couriers.map((c) => `${c.name} $${c.fee}`)].join(' · ') })
  return NextResponse.json({ ok: true, fees: parsed.data })
}

/** Undo a settlement made by mistake. */
export async function DELETE(req: NextRequest) {
  const g = await requireAdmin(req, 'orders', { autoLog: false })
  if (!g.ok) return g.res
  const id = z.string().uuid().safeParse(req.nextUrl.searchParams.get('id'))
  if (!id.success) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  try {
    const s = await undoSettlement(id.data)
    await audit(req, { adminId: g.admin.id, adminName: g.admin.username, action: 'Courier settlement undone', target: s.courier, detail: `${s.orders} deliveries · $${s.net}` })
    return NextResponse.json({ ok: true })
  } catch (err) {
    if (err instanceof SettleError) return NextResponse.json({ error: err.message }, { status: 404 })
    throw err
  }
}
