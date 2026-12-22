import { NextRequest, NextResponse } from 'next/server'
import { randomBytes } from 'crypto'
import { generateCode, storeCode } from '@/lib/verification'
import { sendVerificationEmail, sendPasswordResetEmail, explainMailError } from '@/lib/email'
import { getAllAdmins } from '@/lib/admin-users'
import { rateLimit } from '@/lib/rate-limit'
import { getAdminUser } from '@/lib/permissions'

export async function POST(request: NextRequest) {
  const rl = await rateLimit(request, 'send-code', { limit: 5, windowMs: 15 * 60 * 1000 })
  if (!rl.ok) {
    return NextResponse.json(
      { error: 'Too many requests. Please try again later.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfter) } },
    )
  }

  const body = await request.json().catch(() => ({}))
  const { purpose } = body
  let { email, username } = body

  if (typeof email !== 'string' || !email || !purpose || (purpose !== 'reset' && !username)) {
    return NextResponse.json({ error: 'Missing fields' }, { status: 400 })
  }

  // For reset: only an existing admin gets an e-mail, but the answer looks the
  // same either way, so the form cannot be used to find out admin e-mail addresses.
  if (purpose === 'reset') {
    const admins = await getAllAdmins()
    const user = admins.find(u => u.email.toLowerCase() === String(email).toLowerCase())
    if (!user) {
      return NextResponse.json({ token: randomBytes(16).toString('hex') })
    }
    // The mail is built from the stored account, never from what the form sent.
    email = user.email
    username = user.username
  }

  if (purpose !== 'reset' && purpose !== 'invite') {
    return NextResponse.json({ error: 'Invalid purpose' }, { status: 400 })
  }

  // For invite: only a signed-in super admin may invite, and the email must not already be taken
  if (purpose === 'invite') {
    const me = await getAdminUser()
    if (me?.role !== 'super_admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const admins = await getAllAdmins()
    if (admins.some(u => u.email.toLowerCase() === email.toLowerCase())) {
      return NextResponse.json({ error: 'An admin with this email already exists' }, { status: 409 })
    }
    if (admins.some(u => u.username.toLowerCase() === username.toLowerCase())) {
      return NextResponse.json({ error: 'Username is already taken' }, { status: 409 })
    }
  }

  const code = generateCode()
  const token = randomBytes(16).toString('hex')
  await storeCode(token, { code, email, username })

  try {
    if (purpose === 'reset') {
      await sendPasswordResetEmail(email, code, username)
    } else {
      await sendVerificationEmail(email, code, username)
    }
  } catch (err) {
    console.error('[send-code] e-mail failed:', explainMailError(err))
    // Same answer as for an unknown address, so the form gives nothing away.
    if (purpose === 'reset') return NextResponse.json({ token })
    // Still return token in dev so flow can continue
    if (!process.env.SMTP_HOST) {
      return NextResponse.json({ token })
    }
    return NextResponse.json({ error: 'Failed to send email' }, { status: 500 })
  }

  return NextResponse.json({ token })
}
