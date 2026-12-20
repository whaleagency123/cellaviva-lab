import { NextRequest, NextResponse } from 'next/server'
import { verifyCode } from '@/lib/verification'
import { createAdmin } from '@/lib/admin-users'
import { getAdminUser } from '@/lib/permissions'
import { rateLimit } from '@/lib/rate-limit'

export async function POST(request: NextRequest) {
  const rl = await rateLimit(request, 'admin-verify-code', { limit: 10, windowMs: 15 * 60 * 1000 })
  if (!rl.ok) {
    return NextResponse.json({ error: 'Too many attempts. Please try again later.' }, { status: 429, headers: { 'Retry-After': String(rl.retryAfter) } })
  }

  const { token, code, password } = await request.json()

  if (!token || !code) {
    return NextResponse.json({ error: 'Missing token or code' }, { status: 400 })
  }

  // Login-code tokens belong to the login only.
  if (typeof token !== 'string' || token.startsWith('mfa-')) {
    return NextResponse.json({ error: 'Invalid or expired code' }, { status: 400 })
  }
  const entry = await verifyCode(token, code)
  if (!entry) {
    return NextResponse.json({ error: 'Invalid or expired code' }, { status: 400 })
  }

  if (password) {
    // Creating an admin account needs a signed-in super admin (invites are sent by one).
    const me = await getAdminUser()
    if (me?.role !== 'super_admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    if (typeof password !== 'string' || password.length < 10) {
      return NextResponse.json({ error: 'Password must be at least 10 characters' }, { status: 400 })
    }
    await createAdmin(entry.username, entry.email, password, 'admin')
  }

  return NextResponse.json({ ok: true, email: entry.email, username: entry.username })
}
