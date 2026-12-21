import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { getAdminUser } from '@/lib/permissions'
import { rateLimit } from '@/lib/rate-limit'
import { verifyPassword } from '@/lib/admin-users'
import {
  consumeChallenge,
  createChallenge,
  isMfaEnabled,
  maskEmail,
  mfaSwitchedOff,
  setMfaEnabled,
} from '@/lib/admin-mfa'
import { emailConfigured, emailSetupStatus, explainMailError, sendAdminCodeEmail } from '@/lib/email'
import { audit } from '@/lib/admin-audit'

const canSendMail = () => emailConfigured() || process.env.NODE_ENV !== 'production'

/** Login-code status of the signed-in admin. */
export async function GET() {
  const me = await getAdminUser()
  if (!me) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json({
    enabled: await isMfaEnabled(me.id),
    email: me.email,
    emailReady: canSendMail(),
    switchedOff: mfaSwitchedOff(),
    mail: emailSetupStatus(),
  })
}

const Body = z.discriminatedUnion('action', [
  // 1. Send a code to the address that should receive login codes.
  z.object({ action: z.literal('start'), email: z.string().trim().toLowerCase().email().max(200) }).strict(),
  // 2. The code from that mail: turns login codes on (and makes it the login e-mail).
  z.object({ action: z.literal('confirm'), token: z.string().max(200), code: z.string().max(10) }).strict(),
  // Turning it off needs the password, so an open session alone cannot do it.
  z.object({ action: z.literal('disable'), password: z.string().min(1).max(200) }).strict(),
])

export async function POST(req: NextRequest) {
  const me = await getAdminUser()
  if (!me) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const rl = await rateLimit(req, `admin-mfa:${me.id}`, { limit: 10, windowMs: 15 * 60 * 1000 })
  if (!rl.ok) return NextResponse.json({ error: 'Too many attempts. Please try again later.' }, { status: 429 })

  const parsed = Body.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  const body = parsed.data

  if (body.action === 'start') {
    if (mfaSwitchedOff()) {
      return NextResponse.json({ error: 'Login codes are switched off on this server (ADMIN_MFA_DISABLED).' }, { status: 409 })
    }
    if (!canSendMail()) {
      return NextResponse.json({ error: 'E-mail sending is not set up on this server.' }, { status: 503 })
    }
    const taken = await prisma.adminUser.findFirst({
      where: { email: { equals: body.email, mode: 'insensitive' }, NOT: { id: me.id } },
    })
    if (taken) return NextResponse.json({ error: 'Another admin already uses this e-mail.' }, { status: 409 })

    const challenge = await createChallenge('enroll', me.id, body.email)
    try {
      await sendAdminCodeEmail(body.email, challenge.code, me.username, 'enroll')
    } catch (err) {
      const why = explainMailError(err)
      console.error('[admin-mfa] code e-mail failed:', why)
      return NextResponse.json({ error: `The e-mail could not be sent. ${why}` }, { status: 502 })
    }
    return NextResponse.json({ token: challenge.token, sentTo: maskEmail(body.email) })
  }

  if (body.action === 'confirm') {
    const result = await consumeChallenge('enroll', body.token, body.code.replace(/\s/g, ''))
    if (!result || result.adminId !== me.id) {
      return NextResponse.json({ error: 'Wrong or expired code.' }, { status: 400 })
    }
    if (result.email.toLowerCase() !== me.email.toLowerCase()) {
      const taken = await prisma.adminUser.findFirst({
        where: { email: { equals: result.email, mode: 'insensitive' }, NOT: { id: me.id } },
      })
      if (taken) return NextResponse.json({ error: 'Another admin already uses this e-mail.' }, { status: 409 })
      await prisma.adminUser.update({ where: { id: me.id }, data: { email: result.email } })
    }
    await setMfaEnabled(me.id, true)
    await audit(req, { adminId: me.id, adminName: me.username, action: 'Login codes turned on', detail: maskEmail(result.email) })
    return NextResponse.json({ ok: true, enabled: true, email: result.email })
  }

  // disable
  const user = await prisma.adminUser.findUnique({ where: { id: me.id } })
  if (!user || !(await verifyPassword(body.password, user.passwordHash))) {
    await audit(req, { adminId: me.id, adminName: me.username, action: 'Turning off login codes refused', detail: 'Wrong password' })
    return NextResponse.json({ error: 'Wrong password.' }, { status: 401 })
  }
  await setMfaEnabled(me.id, false)
  await audit(req, { adminId: me.id, adminName: me.username, action: 'Login codes turned off' })
  return NextResponse.json({ ok: true, enabled: false })
}
