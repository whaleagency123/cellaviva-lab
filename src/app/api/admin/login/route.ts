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
import { createChallenge, isMfaEnabled, maskEmail } from '@/lib/admin-mfa'
import { emailConfigured, explainMailError, sendAdminCodeEmail } from '@/lib/email'
import { audit } from '@/lib/admin-audit'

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
    // The typed e-mail is logged only when it belongs to an admin.
    await audit(request, { adminId: user?.id, adminName: user?.username, action: 'Login failed', detail: user ? 'Wrong password' : 'Unknown e-mail' })
    return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 })
  }

  // Login codes on: no session yet, only a code by e-mail. The session is set by
  // /api/admin/login/verify once the code is right.
  if (await isMfaEnabled(user.id)) {
    if (!emailConfigured() && process.env.NODE_ENV === 'production') {
      return NextResponse.json({ error: 'Login codes cannot be sent right now. Please try again later.' }, { status: 503 })
    }
    const challenge = await createChallenge('login', user.id, user.email)
    try {
      await sendAdminCodeEmail(user.email, challenge.code, user.username, 'login')
    } catch (err) {
      console.error('[admin-login] code e-mail failed:', explainMailError(err))
      return NextResponse.json({ error: 'Login codes cannot be sent right now. Please try again later.' }, { status: 503 })
    }
    await audit(request, { adminId: user.id, adminName: user.username, action: 'Login code sent', detail: maskEmail(user.email) })
    return NextResponse.json({ mfaRequired: true, token: challenge.token, sentTo: maskEmail(user.email) })
  }

  await audit(request, { adminId: user.id, adminName: user.username, action: 'Signed in', detail: 'Password only (login codes off)' })
  const response = NextResponse.json({ ok: true })
  response.cookies.set(ADMIN_COOKIE, await createAdminSessionToken(user.id), adminCookieOptions())
  for (const name of LEGACY_ADMIN_COOKIES) response.cookies.set(name, '', { maxAge: 0, path: '/' })
  return response
}
