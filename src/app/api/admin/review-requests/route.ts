import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/admin-guard'
import { audit } from '@/lib/admin-audit'
import { ensureAdminTables } from '@/lib/admin-tables'
import { getReviewConfig, saveReviewConfig, sendReviewRequest, runReviewRequests } from '@/lib/review-requests'

export const dynamic = 'force-dynamic'

/** Settings, numbers of the last 30 days and the latest requests. */
export async function GET(req: NextRequest) {
  const g = await requireAdmin(req, 'reviews')
  if (!g.ok) return g.res
  const config = await getReviewConfig()
  if (!(await ensureAdminTables())) return NextResponse.json({ config, stats: { sent: 0, reviewed: 0, failed: 0 }, recent: [] })
  const [stats] = await prisma.$queryRaw<{ sent: number; reviewed: number; failed: number }[]>`
    SELECT COUNT(*) FILTER (WHERE "status" IN ('sent', 'reviewed'))::int AS "sent",
           COUNT(*) FILTER (WHERE "reviewed_at" IS NOT NULL)::int AS "reviewed",
           COUNT(*) FILTER (WHERE "status" = 'failed')::int AS "failed"
    FROM "review_requests" WHERE "created_at" > NOW() - INTERVAL '30 days'`
  const recent = await prisma.$queryRaw<{ order_id: string; created_at: Date; status: string; email_status: string | null; whatsapp_status: string | null; error: string | null; reviewed_at: Date | null; customer: string | null }[]>`
    SELECT r.*, o."customerName" AS "customer" FROM "review_requests" r LEFT JOIN "Order" o ON o."id" = r."order_id"
    ORDER BY r."created_at" DESC LIMIT 15`
  return NextResponse.json({
    config,
    stats,
    recent: recent.map((r) => ({
      orderId: r.order_id, number: r.order_id.slice(0, 10).toUpperCase(), customer: r.customer ?? '—', at: r.created_at,
      status: r.status, email: r.email_status, whatsapp: r.whatsapp_status, error: r.error, reviewed: Boolean(r.reviewed_at),
    })),
  })
}

const Put = z.object({ enabled: z.boolean(), days: z.number().int().min(1).max(30), email: z.boolean(), whatsapp: z.boolean() }).strict()

export async function PUT(req: NextRequest) {
  const g = await requireAdmin(req, 'reviews', { autoLog: false })
  if (!g.ok) return g.res
  const parsed = Put.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Invalid settings' }, { status: 400 })
  const config = await saveReviewConfig(parsed.data)
  await audit(req, { adminId: g.admin.id, adminName: g.admin.username, action: 'Review requests changed', detail: `${config.enabled ? 'on' : 'off'} · after ${config.days} days · ${[config.email && 'e-mail', config.whatsapp && 'WhatsApp'].filter(Boolean).join(' + ') || 'no channel'}` })
  return NextResponse.json({ ok: true, config })
}

const Post = z.union([
  z.object({ action: z.literal('run') }).strict(),
  z.object({ action: z.literal('send'), orderId: z.string().min(1).max(100) }).strict(),
])

export async function POST(req: NextRequest) {
  const g = await requireAdmin(req, 'reviews', { autoLog: false })
  if (!g.ok) return g.res
  const parsed = Post.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  const who = { adminId: g.admin.id, adminName: g.admin.username }
  if (parsed.data.action === 'run') {
    const r = await runReviewRequests()
    await audit(req, { ...who, action: 'Review requests sent', detail: `${r.sent} sent` })
    return NextResponse.json({ ok: true, sent: r.sent })
  }
  const order = await prisma.order.findUnique({ where: { id: parsed.data.orderId }, select: { status: true } })
  if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 })
  if (order.status !== 'DELIVERED') return NextResponse.json({ error: 'Only delivered orders can be asked for a review' }, { status: 409 })
  const r = await sendReviewRequest(parsed.data.orderId, { force: true })
  await audit(req, { ...who, action: 'Review request sent', target: `#${parsed.data.orderId.slice(0, 10).toUpperCase()}`, detail: r.status + (r.error ? ` · ${r.error.slice(0, 100)}` : '') })
  if (r.status === 'duplicate') return NextResponse.json({ error: 'This customer already reviewed or a request is being sent' }, { status: 409 })
  return r.status === 'sent' ? NextResponse.json({ ok: true }) : NextResponse.json({ error: r.error || `Not sent (${r.status})` }, { status: 502 })
}
