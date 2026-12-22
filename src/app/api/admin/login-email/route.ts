import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { getAdminUser } from '@/lib/permissions'
import { rateLimit } from '@/lib/rate-limit'
import { verifyPassword } from '@/lib/admin-users'
import { isMfaEnabled, maskEmail } from '@/lib/admin-mfa'
import { audit } from '@/lib/admin-audit'

const Body = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
  currentPassword: z.string().min(1).max(200),
}).strict()

/** The signed-in admin changes the e-mail they sign in with. Works without e-mail sending. */
export async function POST(req: NextRequest) {
  const me = await getAdminUser()
  if (!me) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const rl = await rateLimit(req, `admin-login-email:${me.id}`, { limit: 10, windowMs: 15 * 60 * 1000 })
  if (!rl.ok) return NextResponse.json({ error: 'Too many attempts. Please try again later.' }, { status: 429 })

  const parsed = Body.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Enter a valid e-mail address and your password.' }, { status: 400 })
  const { email, currentPassword } = parsed.data

  // With login codes on, the codes go to this address, so it must be confirmed by a code first.
  if (await isMfaEnabled(me.id)) {
    return NextResponse.json({ error: 'Turn login codes off first, then turn them on again with the new address.' }, { status: 409 })
  }

  const user = await prisma.adminUser.findUnique({ where: { id: me.id } })
  if (!user || !(await verifyPassword(currentPassword, user.passwordHash))) {
    await audit(req, { adminId: me.id, adminName: me.username, action: 'Login e-mail change refused', detail: 'Wrong password' })
    return NextResponse.json({ error: 'Your password is not correct.' }, { status: 400 })
  }

  const taken = await prisma.adminUser.findFirst({
    where: { email: { equals: email, mode: 'insensitive' }, NOT: { id: me.id } },
  })
  if (taken) return NextResponse.json({ error: 'Another admin already uses this e-mail.' }, { status: 409 })

  await prisma.adminUser.update({ where: { id: me.id }, data: { email } })
  await audit(req, { adminId: me.id, adminName: me.username, action: 'Login e-mail changed', detail: `${maskEmail(user.email)} → ${maskEmail(email)}` })
  return NextResponse.json({ ok: true, email })
}
