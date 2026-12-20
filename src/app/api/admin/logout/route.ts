import { NextRequest, NextResponse } from 'next/server'
import { ADMIN_COOKIE, LEGACY_ADMIN_COOKIES } from '@/lib/admin-session'
import { getAdminUser } from '@/lib/permissions'
import { audit } from '@/lib/admin-audit'

export async function POST(req: NextRequest) {
  const me = await getAdminUser()
  if (me) await audit(req, { adminId: me.id, adminName: me.username, action: 'Signed out' })
  const response = NextResponse.json({ ok: true })
  response.cookies.set(ADMIN_COOKIE, '', { maxAge: 0, path: '/' })
  for (const name of LEGACY_ADMIN_COOKIES) response.cookies.set(name, '', { maxAge: 0, path: '/' })
  return response
}
