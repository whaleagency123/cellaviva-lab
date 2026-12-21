import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/admin-guard'
import { audit } from '@/lib/admin-audit'
import { STOCK_CONFIG_KEY, checkStockAlerts, getStockConfig, getStockOverview } from '@/lib/stock-alerts'
import { getBatchOverview, receiveBatch } from '@/lib/batches'

export const dynamic = 'force-dynamic'

/** Stock per product with sales pace, days left and warning level, plus the alert set-up. */
export async function GET(req: NextRequest) {
  const g = await requireAdmin(req, ['products', 'dashboard'])
  if (!g.ok) return g.res
  const config = await getStockConfig()
  const rows = await getStockOverview(config)
  const [store, batches] = await Promise.all([prisma.storeSettings.findUnique({ where: { key: 'storeEmail' } }), getBatchOverview()])
  return NextResponse.json({ config, rows, batches, fallbackEmail: store?.value || 'info@cellavivalab.com' })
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

const RestockSchema = z.object({
  id: z.string().min(1).max(100),
  add: z.number().int().min(-100000).max(100000).refine((n) => n !== 0),
  code: z.string().trim().max(60).optional(),
  expiresOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((d) => { const t = Date.parse(d + 'T00:00:00Z'); return !Number.isNaN(t) && new Date(t).toISOString().startsWith(d) }).optional().or(z.literal('')),
  note: z.string().trim().max(200).optional(),
}).strict()

/** Book a delivery of new stock (or a correction with a negative number). */
export async function PATCH(req: NextRequest) {
  const g = await requireAdmin(req, 'products', { autoLog: false })
  if (!g.ok) return g.res
  const parsed = RestockSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.path[0] === 'expiresOn' ? 'Expiry date is not valid' : 'Enter a whole number of units' }, { status: 400 })
  const { id, add, code, expiresOn, note } = parsed.data
  if (add < 0 && (code || expiresOn)) return NextResponse.json({ error: 'A batch needs a positive number of units' }, { status: 400 })
  const p = await prisma.product.findUnique({ where: { id }, select: { title: true, stock: true, isBundle: true } })
  if (!p) return NextResponse.json({ error: 'Product not found' }, { status: 404 })
  if (p.isBundle) return NextResponse.json({ error: 'Bundles have no stock of their own' }, { status: 400 })
  if (p.stock + add < 0) return NextResponse.json({ error: `Only ${p.stock} in stock` }, { status: 400 })
  // Every delivery is recorded as a batch (code and expiry optional), so later
  // stock never gets counted against an older batch.
  let updated: { stock: number }
  try {
    updated = add > 0
      ? await receiveBatch({ productId: id, units: add, code, expiresOn: expiresOn || null, note, adminName: g.admin.username })
      : await prisma.product.update({ where: { id }, data: { stock: { increment: add } }, select: { stock: true } })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Could not save' }, { status: 400 })
  }
  const batchInfo = add > 0 && (code || expiresOn) ? ` · batch ${code || '–'}${expiresOn ? `, expires ${expiresOn}` : ''}` : ''
  await audit(req, { adminId: g.admin.id, adminName: g.admin.username, action: add > 0 ? 'Restocked' : 'Stock corrected', target: p.title, detail: `${add > 0 ? '+' : ''}${add} → ${updated.stock} units${batchInfo}` })
  await checkStockAlerts()
  return NextResponse.json({ ok: true, stock: updated.stock })
}
