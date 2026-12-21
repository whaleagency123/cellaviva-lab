import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/admin-guard'
import { audit } from '@/lib/admin-audit'
import { ensureAdminTables } from '@/lib/admin-tables'
import {
  DEFAULT_WA_CONFIG, WA_CONFIG_KEY, WA_EVENTS, WA_TEMPLATE_TEXTS,
  getWaConfig, maskPhone, notifyCustomer, orderNo, sendTemplate, waConnected, waNumber,
} from '@/lib/whatsapp'

export const dynamic = 'force-dynamic'

/** Set-up, template texts and the latest messages. Never returns the token. */
export async function GET(req: NextRequest) {
  const g = await requireAdmin(req, ['settings', 'orders'])
  if (!g.ok) return g.res
  const config = await getWaConfig()
  let messages: { id: string; createdAt: Date; orderId: string; orderNo: string; event: string; status: string; toMasked: string | null; error: string | null }[] = []
  if (await ensureAdminTables()) {
    const rows = await prisma.customerMessage.findMany({ orderBy: { createdAt: 'desc' }, take: 60 })
    messages = rows.map((m) => ({ id: m.id, createdAt: m.createdAt, orderId: m.orderId, orderNo: orderNo(m.orderId), event: m.event, status: m.status, toMasked: m.toMasked, error: m.error }))
  }
  const since = new Date(Date.now() - 30 * 86400_000)
  const sent30 = messages.filter((m) => m.status === 'sent' && m.createdAt >= since).length
  const failed30 = messages.filter((m) => m.status === 'failed' && m.createdAt >= since).length
  return NextResponse.json({ connected: waConnected(), config, defaults: DEFAULT_WA_CONFIG, texts: WA_TEMPLATE_TEXTS, messages, sent30, failed30 })
}

const templateName = z.string().trim().regex(/^[a-z0-9_]{1,512}$/, 'Template names use only a–z, 0–9 and _')
const ConfigSchema = z.object({
  enabled: z.boolean(),
  events: z.object(Object.fromEntries(WA_EVENTS.map((e) => [e, z.boolean()])) as Record<(typeof WA_EVENTS)[number], z.ZodBoolean>).strict(),
  templates: z.object(Object.fromEntries(WA_EVENTS.map((e) => [e, templateName])) as Record<(typeof WA_EVENTS)[number], typeof templateName>).strict(),
}).strict()

/** Save the set-up (on/off, which events, template names). */
export async function POST(req: NextRequest) {
  const g = await requireAdmin(req, 'settings', { autoLog: false })
  if (!g.ok) return g.res
  const parsed = ConfigSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid settings' }, { status: 400 })
  const value = JSON.stringify(parsed.data)
  await prisma.storeSettings.upsert({ where: { key: WA_CONFIG_KEY }, create: { key: WA_CONFIG_KEY, value }, update: { value } })
  const on = WA_EVENTS.filter((e) => parsed.data.events[e]).join(', ') || 'none'
  await audit(req, { adminId: g.admin.id, adminName: g.admin.username, action: 'Updated · WhatsApp', detail: `${parsed.data.enabled ? 'On' : 'Off'} · events: ${on}` })
  return NextResponse.json({ ok: true, config: parsed.data })
}

const ActionSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('test'), phone: z.string().max(30), event: z.enum(WA_EVENTS), lang: z.enum(['en', 'ar']) }).strict(),
  z.object({ action: z.literal('resend'), orderId: z.string().min(1).max(100), event: z.enum(WA_EVENTS) }).strict(),
])

/** Send a test message to a number, or send a failed order update again. */
export async function PUT(req: NextRequest) {
  const raw = await req.json().catch(() => null)
  const parsed = ActionSchema.safeParse(raw)
  const g = await requireAdmin(req, parsed.success && parsed.data.action === 'resend' ? 'orders' : 'settings', { autoLog: false })
  if (!g.ok) return g.res
  if (!parsed.success) return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  if (!waConnected()) return NextResponse.json({ error: 'WhatsApp is not connected yet' }, { status: 400 })
  const who = { adminId: g.admin.id, adminName: g.admin.username }

  if (parsed.data.action === 'test') {
    const to = waNumber(parsed.data.phone)
    if (!to) return NextResponse.json({ error: 'Please enter a valid Lebanese number' }, { status: 400 })
    const { event, lang } = parsed.data
    const cfg = await getWaConfig()
    const sample = { received: ['Test', '#TEST0001', '$49.00'], confirmed: ['Test', '#TEST0001'], shipped: ['Test', '#TEST0001', lang === 'ar' ? 'مندوب التوصيل لدينا' : 'our own courier'], delivered: ['Test', '#TEST0001'], review: ['Test', '#TEST0001', 'https://www.cellavivalab.com'] }[event]
    const r = await sendTemplate(to, cfg.templates[event], lang, sample)
    await audit(req, { ...who, action: 'WhatsApp test sent', target: maskPhone(to), detail: `${event} · ${lang} · ${r.ok ? 'sent' : r.error}` })
    return r.ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: r.error }, { status: 502 })
  }

  const { orderId, event } = parsed.data
  const r = await notifyCustomer(orderId, event, { force: true })
  await audit(req, { ...who, action: 'WhatsApp sent again', target: orderNo(orderId), detail: `${event} · ${r.status}${r.error ? ` · ${r.error}` : ''}` })
  if (r.status === 'sent') return NextResponse.json({ ok: true })
  if (r.status === 'duplicate') return NextResponse.json({ error: 'This message was already sent' }, { status: 409 })
  return NextResponse.json({ error: r.error ?? 'Not sent' }, { status: 502 })
}
