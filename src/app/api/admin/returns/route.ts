import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/admin-guard'
import { audit } from '@/lib/admin-audit'
import { ensureAdminTables } from '@/lib/admin-tables'
import { paymentKind } from '@/lib/order-status'
import { REASONS, STATUSES, ReturnError, createReturn, findOrder, moveReturn, round, type ReturnItem } from '@/lib/returns'

export const dynamic = 'force-dynamic'
const DAY = 86_400_000

/** Returns, the reasons behind them, and refunded orders that have no reason recorded yet. ?order=CODE looks up one order. */
export async function GET(req: NextRequest) {
  const g = await requireAdmin(req, 'returns')
  if (!g.ok) return g.res
  if (!(await ensureAdminTables())) return NextResponse.json({ error: 'Database not ready' }, { status: 503 })

  const code = req.nextUrl.searchParams.get('order')
  if (code !== null) {
    try { return NextResponse.json({ order: await findOrder(code) }) }
    catch (e) { if (e instanceof ReturnError) return NextResponse.json({ error: e.message }, { status: 404 }); throw e }
  }

  const since = new Date(Date.now() - 365 * DAY)
  const since90 = new Date(Date.now() - 90 * DAY)
  const rows = await prisma.orderReturn.findMany({ where: { createdAt: { gte: since } }, orderBy: { createdAt: 'desc' }, take: 300 })
  const orders = new Map((await prisma.order.findMany({
    where: { id: { in: [...new Set(rows.map((r) => r.orderId))] } },
    select: { id: true, customerName: true, customerPhone: true, total: true, stripePaymentId: true },
  })).map((o) => [o.id, o]))

  const recent = rows.filter((r) => r.createdAt >= since90 && r.status !== 'REJECTED')
  const ordersRecent = await prisma.order.count({ where: { createdAt: { gte: since90 }, status: { not: 'CANCELLED' } } })
  const byReason = Object.keys(REASONS).map((key) => ({ key, label: REASONS[key as keyof typeof REASONS], count: recent.filter((r) => r.reason === key).length })).filter((x) => x.count).sort((a, b) => b.count - a.count)
  const prod = new Map<string, { title: string; units: number; reasons: Map<string, number> }>()
  for (const r of recent) for (const it of r.items as ReturnItem[]) {
    const p = prod.get(it.productId) ?? { title: it.title, units: 0, reasons: new Map() }
    p.units += it.quantity
    p.reasons.set(r.reason, (p.reasons.get(r.reason) ?? 0) + it.quantity)
    prod.set(it.productId, p)
  }
  const returnedOrderIds = new Set((await prisma.orderReturn.findMany({ select: { orderId: true } })).map((r) => r.orderId))
  const unrecorded = (await prisma.order.findMany({
    where: { paymentStatus: 'REFUNDED', updatedAt: { gte: new Date(Date.now() - 180 * DAY) } },
    select: { id: true, customerName: true, total: true, updatedAt: true }, orderBy: { updatedAt: 'desc' }, take: 50,
  })).filter((o) => !returnedOrderIds.has(o.id))

  return NextResponse.json({
    reasons: REASONS,
    stats: {
      returns90: recent.length,
      rate90: ordersRecent ? Math.round((new Set(recent.map((r) => r.orderId)).size / ordersRecent) * 1000) / 10 : 0,
      refunded90: round(recent.filter((r) => r.status === 'REFUNDED').reduce((s, r) => s + r.refundAmount, 0)),
      open: rows.filter((r) => ['REQUESTED', 'APPROVED'].includes(r.status) || (r.status === 'RECEIVED' && r.refundAmount > 0)).length,
    },
    byReason,
    byProduct: [...prod.values()].sort((a, b) => b.units - a.units).slice(0, 8).map((p) => {
      const top = [...p.reasons.entries()].sort((a, b) => b[1] - a[1])[0]
      return { title: p.title, units: p.units, topReason: REASONS[top[0] as keyof typeof REASONS] ?? top[0] }
    }),
    unrecorded: unrecorded.map((o) => ({ number: o.id.slice(0, 10).toUpperCase(), customer: o.customerName, total: round(o.total), refundedAt: o.updatedAt.toISOString() })),
    returns: rows.map((r) => {
      const o = orders.get(r.orderId)
      return {
        id: r.id, createdAt: r.createdAt.toISOString(), status: r.status, reason: r.reason, note: r.note, items: r.items,
        refundAmount: r.refundAmount, restock: r.restock, restocked: Boolean(r.restockedAt), refundedAt: r.refundedAt?.toISOString() ?? null,
        adminName: r.adminName, order: { number: r.orderId.slice(0, 10).toUpperCase(), customer: o?.customerName ?? '', phone: o?.customerPhone ?? null, total: o ? round(o.total) : 0, method: paymentKind(o?.stripePaymentId ?? null) },
      }
    }),
  })
}

const Reason = z.enum(Object.keys(REASONS) as [keyof typeof REASONS, ...(keyof typeof REASONS)[]])
const Status = z.enum(STATUSES)
const CreateSchema = z.object({
  order: z.string().trim().min(6).max(40),
  items: z.array(z.object({ productId: z.string().min(1).max(100), quantity: z.number().int().min(0).max(1000) }).strict()).min(1).max(50),
  reason: Reason,
  note: z.string().trim().max(1000).optional(),
  refundAmount: z.number().min(0).max(100000),
  restock: z.boolean(),
  status: Status.default('REQUESTED'),
}).strict()

export async function POST(req: NextRequest) {
  const g = await requireAdmin(req, 'returns', { autoLog: false })
  if (!g.ok) return g.res
  if (!(await ensureAdminTables())) return NextResponse.json({ error: 'Database not ready' }, { status: 503 })
  const parsed = CreateSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Invalid return' }, { status: 400 })
  try {
    const r = await createReturn({ ...parsed.data, adminName: g.admin.username })
    await audit(req, { adminId: g.admin.id, adminName: g.admin.username, action: 'Return recorded', target: `#${r.number}`, detail: `${REASONS[parsed.data.reason]} · ${r.items.map((i) => `${i.quantity}× ${i.title}`).join(', ')} · refund $${parsed.data.refundAmount} · ${parsed.data.status.toLowerCase()}` })
    return NextResponse.json({ ok: true, id: r.id })
  } catch (e) {
    if (e instanceof ReturnError) return NextResponse.json({ error: e.message }, { status: 409 })
    throw e
  }
}

const PatchSchema = z.object({
  id: z.string().uuid(),
  status: Status.optional(),
  note: z.string().trim().max(1000).nullable().optional(),
  refundAmount: z.number().min(0).max(100000).optional(),
}).strict()

export async function PATCH(req: NextRequest) {
  const g = await requireAdmin(req, 'returns', { autoLog: false })
  if (!g.ok) return g.res
  const parsed = PatchSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Invalid change' }, { status: 400 })
  const { id, status, ...patch } = parsed.data
  try {
    const current = await prisma.orderReturn.findUnique({ where: { id }, select: { status: true } })
    if (!current) return NextResponse.json({ error: 'Return not found' }, { status: 404 })
    const r = await moveReturn(id, status ?? (current.status as (typeof STATUSES)[number]), patch)
    await audit(req, { adminId: g.admin.id, adminName: g.admin.username, action: 'Return updated', target: `#${r.orderId.slice(0, 10).toUpperCase()}`, detail: [r.from !== r.to && `${r.from.toLowerCase()} → ${r.to.toLowerCase()}`, patch.refundAmount !== undefined && `refund $${patch.refundAmount}`, patch.note !== undefined && 'note changed'].filter(Boolean).join(' · ') })
    return NextResponse.json({ ok: true })
  } catch (e) {
    if (e instanceof ReturnError) return NextResponse.json({ error: e.message }, { status: 409 })
    throw e
  }
}
