import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/admin-guard'
import { audit } from '@/lib/admin-audit'
import { ensureAdminTables } from '@/lib/admin-tables'
import { getVapid, pushToAdmins } from '@/lib/admin-push'

export const dynamic = 'force-dynamic'

/** The public key the browser needs, and how many devices this admin has turned on. */
export async function GET(req: NextRequest) {
  const g = await requireAdmin(req, 'any')
  if (!g.ok) return g.res
  await ensureAdminTables()
  const [{ publicKey }, devices] = await Promise.all([
    getVapid(),
    prisma.adminPushSubscription.findMany({ where: { adminId: g.admin.id }, select: { endpoint: true, device: true, createdAt: true } }),
  ])
  return NextResponse.json({ publicKey, devices: devices.map((d) => ({ endpoint: d.endpoint, device: d.device, since: d.createdAt })) })
}

const Sub = z.object({
  endpoint: z.string().url().max(1000).refine((u) => u.startsWith('https://')),
  keys: z.object({ p256dh: z.string().min(20).max(200), auth: z.string().min(8).max(100) }),
  device: z.string().max(80).optional(),
})

/** Turn notifications on for this device. */
export async function POST(req: NextRequest) {
  const g = await requireAdmin(req, 'any', { autoLog: false })
  if (!g.ok) return g.res
  const parsed = Sub.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'This browser sent an invalid subscription' }, { status: 400 })
  await ensureAdminTables()
  const { endpoint, keys, device } = parsed.data
  await prisma.adminPushSubscription.upsert({
    where: { endpoint },
    create: { endpoint, p256dh: keys.p256dh, auth: keys.auth, adminId: g.admin.id, device },
    update: { p256dh: keys.p256dh, auth: keys.auth, adminId: g.admin.id, device },
  })
  await audit(req, { adminId: g.admin.id, adminName: g.admin.username, action: 'Phone notifications on', detail: device ?? 'device' })
  return NextResponse.json({ ok: true })
}

/** Send a test notification to all of this admin's devices. */
export async function PUT(req: NextRequest) {
  const g = await requireAdmin(req, 'any', { autoLog: false })
  if (!g.ok) return g.res
  const r = await pushToAdmins([g.admin.id], { title: 'CELLAVIVA Admin', body: 'Notifications work. New orders will show up here.', url: '/admin', tag: 'test' })
  if (!r.sent) return NextResponse.json({ error: r.failed ? 'The device did not accept it. Turn notifications off and on again.' : 'No device is turned on yet' }, { status: 409 })
  return NextResponse.json({ ok: true, sent: r.sent })
}

/** Turn notifications off for this device. */
export async function DELETE(req: NextRequest) {
  const g = await requireAdmin(req, 'any', { autoLog: false })
  if (!g.ok) return g.res
  const parsed = z.object({ endpoint: z.string().max(1000) }).safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  await ensureAdminTables()
  const del = await prisma.adminPushSubscription.deleteMany({ where: { endpoint: parsed.data.endpoint, adminId: g.admin.id } })
  if (del.count) await audit(req, { adminId: g.admin.id, adminName: g.admin.username, action: 'Phone notifications off' })
  return NextResponse.json({ ok: true })
}
