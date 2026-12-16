import { NextResponse } from 'next/server'
import { ADMIN_COOKIE, LEGACY_ADMIN_COOKIES } from '@/lib/admin-session'

export async function POST() {
  const response = NextResponse.json({ ok: true })
  response.cookies.set(ADMIN_COOKIE, '', { maxAge: 0, path: '/' })
  for (const name of LEGACY_ADMIN_COOKIES) response.cookies.set(name, '', { maxAge: 0, path: '/' })
  return response
}
