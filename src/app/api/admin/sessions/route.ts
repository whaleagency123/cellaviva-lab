import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/admin-guard'
import { revokeAdminSessions } from '@/lib/permissions'
import { ADMIN_COOKIE } from '@/lib/admin-session'

/** "Sign out everywhere": ends every session of the signed-in admin, this one included. */
export async function DELETE(req: NextRequest) {
  const g = await requireAdmin(req, 'any')
  if (!g.ok) return g.res
  await revokeAdminSessions(g.admin.id)
  const res = NextResponse.json({ ok: true })
  res.cookies.set(ADMIN_COOKIE, '', { maxAge: 0, path: '/' })
  return res
}
