import { NextRequest, NextResponse } from 'next/server'
import { getAdminByEmail, verifyPassword } from '@/lib/admin-users'
import { ensureDefaultAdmin } from '@/lib/auth'
import {
  ADMIN_COOKIE,
  LEGACY_ADMIN_COOKIES,
  adminCookieOptions,
  adminSessionConfigured,
  createAdminSessionToken,
} from '@/lib/admin-session'
import { rateLimit } from '@/lib/rate-limit'

export async function POST(request: NextRequest) {
  const rl = await rateLimit(request, 'admin-login', { limit: 10, windowMs: 15 * 60 * 1000 })
  if (!rl.ok) {
    return NextResponse.json(
      { error: 'Too many login attempts. Please try again in 15 minutes.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfter) } },
    )
  }

  if (!adminSessionConfigured()) {
    return NextResponse.json({ error: 'Admin login is not configured on this server.' }, { status: 503 })
  }

  const body = await request.json().catch(() => ({}))
  const email = typeof body.email === 'string' ? body.email.trim() : ''
  const password = typeof body.password === 'string' ? body.password : ''
  if (!email || !password) {
    return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 })
  }

  // First run: create the super admin from ADMIN_EMAIL / ADMIN_PASSWORD, if set.
  await ensureDefaultAdmin()

  const user = await getAdminByEmail(email)
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 })
  }

  const response = NextResponse.json({ ok: true })
  response.cookies.set(ADMIN_COOKIE, await createAdminSessionToken(user.id), adminCookieOptions())
  for (const name of LEGACY_ADMIN_COOKIES) response.cookies.set(name, '', { maxAge: 0, path: '/' })
  return response
}
