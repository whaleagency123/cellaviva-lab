import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { getAdminUser } from '@/lib/permissions'
import { rateLimit } from '@/lib/rate-limit'
import { updateAdminPassword, verifyPassword } from '@/lib/admin-users'
import { audit } from '@/lib/admin-audit'

const Body = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: z.string().max(200),
}).strict()

/** The signed-in admin changes their own password. Ends every session, this one included. */
export async function POST(req: NextRequest) {
  const me = await getAdminUser()
  if (!me) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const rl = await rateLimit(req, `admin-password:${me.id}`, { limit: 10, windowMs: 15 * 60 * 1000 })
  if (!rl.ok) return NextResponse.json({ error: 'Too many attempts. Please try again later.' }, { status: 429 })

  const parsed = Body.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  const { currentPassword, newPassword } = parsed.data

  if (newPassword.length < 10) {
    return NextResponse.json({ error: 'The new password must be at least 10 characters.' }, { status: 400 })
  }

  // The current password is asked for, so an open session alone cannot take over the account.
  const user = await prisma.adminUser.findUnique({ where: { id: me.id } })
  if (!user || !(await verifyPassword(currentPassword, user.passwordHash))) {
    await audit(req, { adminId: me.id, adminName: me.username, action: 'Password change refused', detail: 'Wrong current password' })
    return NextResponse.json({ error: 'Your current password is not correct.' }, { status: 400 })
  }
  if (newPassword === currentPassword) {
    return NextResponse.json({ error: 'Choose a password that is different from the current one.' }, { status: 400 })
  }

  await updateAdminPassword(me.id, newPassword)
  await audit(req, { adminId: me.id, adminName: me.username, action: 'Password changed', detail: 'All sessions signed out' })
  return NextResponse.json({ ok: true })
}
