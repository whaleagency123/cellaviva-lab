import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/admin-guard'
import { audit } from '@/lib/admin-audit'
import { STOCK_CONFIG_KEY, checkStockAlerts, getStockConfig, getStockOverview } from '@/lib/stock-alerts'

export const dynamic = 'force-dynamic'

/** Stock per product with sales pace, days left and warning level, plus the alert set-up. */
export async function GET(req: NextRequest) {
  const g = await requireAdmin(req, ['products', 'dashboard'])
  if (!g.ok) return g.res
  const config = await getStockConfig()
  const rows = await getStockOverview(config)
  const store = await prisma.storeSettings.findUnique({ where: { key: 'storeEmail' } })
  return NextResponse.json({ config, rows, fallbackEmail: store?.value || 'info@cellavivalab.com' })
}

const ConfigSchema = z.object({
  enabled: z.boolean(),
  threshold: z.number().int().min(0).max(100000),
  leadDays: z.number().int().min(0).max(365),
  emails: z.array(z.string().trim().toLowerCase().email().max(200)).max(10),
}).strict()

/** Save the alert set-up, then check right away with the new level. */
export async function POST(req: NextRequest) {
  const g = await requireAdmin(req, 'products', { autoLog: false })
  if (!g.ok) return g.res
  const parsed = ConfigSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid settings' }, { status: 400 })
  const value = JSON.stringify(parsed.data)
  await prisma.storeSettings.upsert({ where: { key: STOCK_CONFIG_KEY }, create: { key: STOCK_CONFIG_KEY, value }, update: { value } })
  const c = parsed.data
  await audit(req, { adminId: g.admin.id, adminName: g.admin.username, action: 'Updated · Stock alerts', detail: `${c.enabled ? 'On' : 'Off'} · below ${c.threshold} units or ${c.leadDays} days · ${c.emails.length || 'shop'} e-mail${c.emails.length === 1 ? '' : 's'}` })
  const { sent } = await checkStockAlerts()
  return NextResponse.json({ ok: true, config: c, alerted: sent })
}

const RestockSchema = z.object({ id: z.string().min(1).max(100), add: z.number().int().min(-100000).max(100000).refine((n) => n !== 0) }).strict()

/** Book a delivery of new stock (or a correction with a negative number). */
export async function PATCH(req: NextRequest) {
  const g = await requireAdmin(req, 'products', { autoLog: false })
  if (!g.ok) return g.res
  const parsed = RestockSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Enter a whole number of units' }, { status: 400 })
  const { id, add } = parsed.data
  const p = await prisma.product.findUnique({ where: { id }, select: { title: true, stock: true, isBundle: true } })
  if (!p) return NextResponse.json({ error: 'Product not found' }, { status: 404 })
  if (p.isBundle) return NextResponse.json({ error: 'Bundles have no stock of their own' }, { status: 400 })
  if (p.stock + add < 0) return NextResponse.json({ error: `Only ${p.stock} in stock` }, { status: 400 })
  const updated = await prisma.product.update({ where: { id }, data: { stock: { increment: add } }, select: { stock: true } })
  await audit(req, { adminId: g.admin.id, adminName: g.admin.username, action: add > 0 ? 'Restocked' : 'Stock corrected', target: p.title, detail: `${add > 0 ? '+' : ''}${add} → ${updated.stock} units` })
  await checkStockAlerts()
  return NextResponse.json({ ok: true, stock: updated.stock })
}
