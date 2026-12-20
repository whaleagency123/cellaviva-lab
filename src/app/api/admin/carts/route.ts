import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/admin-guard'
import { audit } from '@/lib/admin-audit'
import { ensureAdminTables } from '@/lib/admin-tables'
import {
  ABANDONED_AFTER_MIN, CART_CONFIG_KEY, type CartLine,
  getCartConfig, runCartJob, sendReminder,
} from '@/lib/abandoned-carts'

export const dynamic = 'force-dynamic'
const DAY = 86400_000

type State = 'in_checkout' | 'abandoned' | 'reminded' | 'recovered' | 'stopped' | 'handled'

/** Abandoned checkouts of the last 30 days, with recovery figures and the reminder set-up. */
export async function GET(req: NextRequest) {
  const g = await requireAdmin(req, ['orders', 'customers'])
  if (!g.ok) return g.res
  const config = await getCartConfig()
  if (!(await ensureAdminTables())) return NextResponse.json({ config, carts: [], stats: null })
  // Send what is due now (the job is also started by shop traffic).
  await runCartJob().catch(() => undefined)

  const since = new Date(Date.now() - 30 * DAY)
  const rows = await prisma.abandonedCart.findMany({ where: { updatedAt: { gte: since } }, orderBy: { updatedAt: 'desc' }, take: 300 })
  const freshBefore = Date.now() - ABANDONED_AFTER_MIN * 60_000
  const carts = rows.map((c) => {
    const state: State =
      c.status === 'recovered' ? 'recovered'
        : c.status === 'stopped' ? 'stopped'
        : c.status === 'reminded' ? 'reminded'
        : c.status === 'handled' ? 'handled'
        : c.updatedAt.getTime() > freshBefore ? 'in_checkout' : 'abandoned'
    return {
      id: c.id, state, email: c.email, phone: c.phone, name: c.name, lang: c.lang,
      items: (c.items as CartLine[]).map((l) => ({ title: l.title, quantity: l.quantity })),
      value: c.value, updatedAt: c.updatedAt.toISOString(),
      reminderSentAt: c.reminderSentAt?.toISOString() ?? null,
      recoveredOrder: c.recoveredOrderId ? `#${c.recoveredOrderId.slice(0, 8).toUpperCase()}` : null,
      byReminder: Boolean(c.reminderSentAt && c.recoveredAt && c.recoveredAt >= c.reminderSentAt),
    }
  })
  const left = carts.filter((c) => c.state !== 'recovered' && c.state !== 'in_checkout')
  const recovered = carts.filter((c) => c.state === 'recovered')
  const started = carts.filter((c) => c.state !== 'in_checkout')
  const sum = (list: typeof carts) => Math.round(list.reduce((s, c) => s + c.value, 0) * 100) / 100
  return NextResponse.json({
    config,
    carts,
    stats: {
      abandoned: left.length,
      abandonedValue: sum(left),
      recovered: recovered.length,
      recoveredValue: sum(recovered),
      byReminder: recovered.filter((c) => c.byReminder).length,
      byReminderValue: sum(recovered.filter((c) => c.byReminder)),
      reminders: carts.filter((c) => c.reminderSentAt).length,
      rate: started.length ? Math.round((recovered.length / started.length) * 100) : 0,
    },
  })
}

const ConfigSchema = z.object({
  enabled: z.boolean(),
  delayHours: z.number().min(0.5).max(72),
  discountCode: z.string().trim().toUpperCase().max(50),
}).strict()

/** Save the reminder set-up. A discount code must exist and be active. */
export async function POST(req: NextRequest) {
  const g = await requireAdmin(req, 'orders', { autoLog: false })
  if (!g.ok) return g.res
  const parsed = ConfigSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid settings' }, { status: 400 })
  const c = parsed.data
  if (c.discountCode) {
    const code = await prisma.discountCode.findUnique({ where: { code: c.discountCode }, select: { active: true, expiresAt: true } })
    if (!code || !code.active || (code.expiresAt && code.expiresAt < new Date())) {
      return NextResponse.json({ error: `The discount code ${c.discountCode} does not exist or is not active` }, { status: 400 })
    }
  }
  const value = JSON.stringify(c)
  await prisma.storeSettings.upsert({ where: { key: CART_CONFIG_KEY }, create: { key: CART_CONFIG_KEY, value }, update: { value } })
  await audit(req, { adminId: g.admin.id, adminName: g.admin.username, action: 'Updated · Cart reminders', detail: `${c.enabled ? 'On' : 'Off'} · after ${c.delayHours} h${c.discountCode ? ` · code ${c.discountCode}` : ''}` })
  return NextResponse.json({ ok: true, config: c })
}

const ActionSchema = z.object({ action: z.enum(['remind', 'handled', 'reopen']), id: z.string().uuid() }).strict()

/** Send the reminder now, or mark a cart as taken care of (e.g. after a WhatsApp chat). */
export async function PUT(req: NextRequest) {
  const g = await requireAdmin(req, 'orders', { autoLog: false })
  if (!g.ok) return g.res
  const parsed = ActionSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  const { action, id } = parsed.data
  const cart = await prisma.abandonedCart.findUnique({ where: { id }, select: { email: true, phone: true, status: true } })
  if (!cart) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const who = { adminId: g.admin.id, adminName: g.admin.username, target: cart.email ?? cart.phone ?? id.slice(0, 8) }

  if (action === 'remind') {
    const r = await sendReminder(id)
    await audit(req, { ...who, action: 'Cart reminder sent', detail: r.ok ? 'e-mail' : r.error })
    return r.ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: r.error }, { status: 409 })
  }
  if (cart.status === 'recovered' || cart.status === 'stopped') return NextResponse.json({ error: 'This cart is closed' }, { status: 409 })
  await prisma.abandonedCart.update({ where: { id }, data: { status: action === 'handled' ? 'handled' : 'open' } })
  await audit(req, { ...who, action: action === 'handled' ? 'Cart marked as handled' : 'Cart reopened' })
  return NextResponse.json({ ok: true })
}
