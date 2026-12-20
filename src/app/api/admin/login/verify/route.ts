import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { rateLimit } from '@/lib/rate-limit'
import { consumeChallenge } from '@/lib/admin-mfa'
import {
  ADMIN_COOKIE,
  LEGACY_ADMIN_COOKIES,
  adminCookieOptions,
  createAdminSessionToken,
} from '@/lib/admin-session'
import { audit } from '@/lib/admin-audit'

/** Second login step: the 6-digit code from the e-mail. Sets the admin session. */
export async function POST(request: NextRequest) {
  const rl = await rateLimit(request, 'admin-login-code', { limit: 10, windowMs: 15 * 60 * 1000 })
  if (!rl.ok) {
    return NextResponse.json(
      { error: 'Too many attempts. Please try again in 15 minutes.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfter) } },
    )
  }

  const body = await request.json().catch(() => ({}))
  const code = typeof body.code === 'string' ? body.code.replace(/\s/g, '') : ''
  const result = await consumeChallenge('login', body.token, code)
  if (!result) {
    await audit(request, { action: 'Login failed', detail: 'Wrong or expired login code' })
    return NextResponse.json({ error: 'Wrong or expired code. Sign in again to get a new one.' }, { status: 401 })
  }

  const user = await prisma.adminUser.findUnique({ where: { id: result.adminId } })
  if (!user) {
    return NextResponse.json({ error: 'Wrong or expired code. Sign in again to get a new one.' }, { status: 401 })
  }

  await audit(request, { adminId: user.id, adminName: user.username, action: 'Signed in', detail: 'Password + e-mail code' })
  const response = NextResponse.json({ ok: true })
  response.cookies.set(ADMIN_COOKIE, await createAdminSessionToken(user.id), adminCookieOptions())
  for (const name of LEGACY_ADMIN_COOKIES) response.cookies.set(name, '', { maxAge: 0, path: '/' })
  return response
}
