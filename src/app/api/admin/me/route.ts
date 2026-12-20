import { NextResponse } from 'next/server'
import { getAdminUser } from '@/lib/permissions'
import { isMfaEnabled } from '@/lib/admin-mfa'

export async function GET() {
  const user = await getAdminUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json({
    id:          user.id,
    username:    user.username,
    email:       user.email,
    role:        user.role,
    permissions: user.permissions,
    mfaEnabled:  await isMfaEnabled(user.id),
    sessionExpiresAt: new Date(user.sessionExp * 1000).toISOString(),
    sessionStartedAt: user.sessionIat ? new Date(user.sessionIat * 1000).toISOString() : null,
  })
}
