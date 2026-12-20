import { NextRequest, NextResponse } from 'next/server'
import { verifyCode } from '@/lib/verification'
import { getAllAdmins, updateAdminPassword } from '@/lib/admin-users'
import { rateLimit } from '@/lib/rate-limit'
import { audit } from '@/lib/admin-audit'

export async function POST(request: NextRequest) {
  const rl = await rateLimit(request, 'admin-reset-password', { limit: 10, windowMs: 15 * 60 * 1000 })
  if (!rl.ok) {
    return NextResponse.json({ error: 'Too many attempts. Please try again later.' }, { status: 429, headers: { 'Retry-After': String(rl.retryAfter) } })
  }

  const { token, code, newPassword } = await request.json()

  if (!token || !code || !newPassword) {
    return NextResponse.json({ error: 'Missing fields' }, { status: 400 })
  }
  if (typeof newPassword !== 'string' || newPassword.length < 10) {
    return NextResponse.json({ error: 'Password must be at least 10 characters' }, { status: 400 })
  }

  // Login-code tokens belong to the login only.
  if (typeof token !== 'string' || token.startsWith('mfa-')) {
    return NextResponse.json({ error: 'Invalid or expired code' }, { status: 400 })
  }
  const entry = await verifyCode(token, code)
  if (!entry) {
    return NextResponse.json({ error: 'Invalid or expired code' }, { status: 400 })
  }

  const admins = await getAllAdmins()
  const user = admins.find(u => u.email.toLowerCase() === entry.email.toLowerCase())
  if (!user) {
    return NextResponse.json({ error: 'Admin not found' }, { status: 404 })
  }

  await updateAdminPassword(user.id, newPassword)
  await audit(request, { adminId: user.id, adminName: user.username, action: 'Password reset by e-mail code', detail: 'All sessions signed out' })
  return NextResponse.json({ ok: true })
}
