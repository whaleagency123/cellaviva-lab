import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/admin-guard'
import { ensureAdminTables } from '@/lib/admin-tables'

/** Activity log, newest first. Super admins see everyone; other admins only themselves. */
export async function GET(req: NextRequest) {
  const g = await requireAdmin(req, 'any')
  if (!g.ok) return g.res
  if (!(await ensureAdminTables())) return NextResponse.json({ entries: [], scope: 'self' })

  const all = g.admin.role === 'super_admin'
  const q = req.nextUrl.searchParams
  const kind = q.get('kind') // 'security' | 'changes' | null
  const take = Math.min(Math.max(Number(q.get('limit')) || 100, 1), 300)

  const where = {
    ...(all ? {} : { adminId: g.admin.id }),
    ...(kind === 'security'
      ? { OR: [{ action: { startsWith: 'Login' } }, { action: { startsWith: 'Signed' } }, { action: { contains: 'denied' } }, { action: { contains: 'Password' } }, { action: { contains: 'login codes' } }, { action: { contains: 'Sessions' } }] }
      : kind === 'changes'
        ? { action: { contains: '·' } }
        : {}),
  }
  const [entries, failed24h, denied24h] = await Promise.all([
    prisma.adminAuditLog.findMany({ where, orderBy: { createdAt: 'desc' }, take }),
    all ? prisma.adminAuditLog.count({ where: { action: 'Login failed', createdAt: { gte: new Date(Date.now() - 864e5) } } }) : 0,
    all ? prisma.adminAuditLog.count({ where: { action: 'Access denied', createdAt: { gte: new Date(Date.now() - 864e5) } } }) : 0,
  ])
  return NextResponse.json({
    scope: all ? 'all' : 'self',
    failed24h,
    denied24h,
    entries: entries.map(e => ({
      id: e.id, at: e.createdAt.toISOString(), admin: e.adminName ?? '—', action: e.action,
      target: e.target, detail: e.detail, network: e.ipPrefix,
    })),
  })
}
