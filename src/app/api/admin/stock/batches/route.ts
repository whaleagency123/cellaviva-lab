import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/admin-guard'
import { audit } from '@/lib/admin-audit'
import { EXPIRY_KEY, getBatchOverview, writeOffBatch } from '@/lib/batches'
import { checkStockAlerts } from '@/lib/stock-alerts'

export const dynamic = 'force-dynamic'

/** Batches with units left, expiry status and stock without a batch. */
export async function GET(req: NextRequest) {
  const g = await requireAdmin(req, ['products', 'dashboard'])
  if (!g.ok) return g.res
  return NextResponse.json(await getBatchOverview())
}

/** Write off what is left of a batch (expired, damaged, recalled). */
export async function POST(req: NextRequest) {
  const g = await requireAdmin(req, 'products', { autoLog: false })
  if (!g.ok) return g.res
  const parsed = z.object({ id: z.string().min(1).max(100) }).strict().safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  try {
    const r = await writeOffBatch(parsed.data.id)
    await audit(req, { adminId: g.admin.id, adminName: g.admin.username, action: 'Batch written off', target: r.title, detail: `${r.units} units${r.code ? ` · batch ${r.code}` : ''}` })
    await checkStockAlerts()
    return NextResponse.json({ ok: true, units: r.units })
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Could not write off'
    return NextResponse.json({ error: msg }, { status: msg === 'Batch not found' ? 404 : 409 })
  }
}

/** How many days before expiry a batch counts as "expires soon". */
export async function PUT(req: NextRequest) {
  const g = await requireAdmin(req, 'products', { autoLog: false })
  if (!g.ok) return g.res
  const parsed = z.object({ warnDays: z.number().int().min(0).max(730) }).strict().safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Enter 0 to 730 days' }, { status: 400 })
  const value = JSON.stringify(parsed.data)
  await prisma.storeSettings.upsert({ where: { key: EXPIRY_KEY }, create: { key: EXPIRY_KEY, value }, update: { value } })
  await audit(req, { adminId: g.admin.id, adminName: g.admin.username, action: 'Updated · Expiry warning', detail: `${parsed.data.warnDays} days before expiry` })
  return NextResponse.json({ ok: true })
}
