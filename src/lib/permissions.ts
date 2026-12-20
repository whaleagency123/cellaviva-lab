import 'server-only'
import { cookies } from 'next/headers'
import { prisma } from './prisma'
import { PERMISSION_KEYS } from './permissions-shared'
import { ADMIN_COOKIE, verifyAdminSessionToken } from './admin-session'

export type { Permission } from './permissions-shared'
export { PERMISSION_KEYS, PERMISSION_LABELS } from './permissions-shared'
import type { Permission } from './permissions-shared'

export interface AdminUserWithPerms {
  id: string
  username: string
  email: string
  role: string
  permissions: Permission[]
  /** When this session ends (unix seconds). */
  sessionExp: number
  sessionIat: number
}

/** Sessions of an admin issued before this time (unix seconds) are void. */
export const SESSIONS_VALID_FROM_PREFIX = 'adminSess:'

/**
 * The admin signed in on this request, from the signed session cookie.
 * Returns null when the cookie is missing, forged or expired, or the admin no longer exists.
 */
export async function getAdminUser(): Promise<AdminUserWithPerms | null> {
  try {
    const jar = await cookies()
    const session = await verifyAdminSessionToken(jar.get(ADMIN_COOKIE)?.value)
    if (!session) return null

    const [user, validFrom] = await Promise.all([
      prisma.adminUser.findUnique({ where: { id: session.uid } }),
      prisma.storeSettings.findUnique({ where: { key: SESSIONS_VALID_FROM_PREFIX + session.uid } }),
    ])
    if (!user) return null
    // "Sign out everywhere" and password changes void older sessions.
    if (validFrom && session.iat <= Number(validFrom.value)) return null

    const permissions: Permission[] =
      user.role === 'super_admin'
        ? [...PERMISSION_KEYS]
        : (() => { try { return JSON.parse(user.permissions) as Permission[] } catch { return [] } })()

    return { id: user.id, username: user.username, email: user.email, role: user.role, permissions, sessionExp: session.exp, sessionIat: session.iat }
  } catch {
    return null
  }
}

export async function hasPermission(perm: Permission): Promise<boolean> {
  const user = await getAdminUser()
  if (!user) return false
  if (user.role === 'super_admin') return true
  return user.permissions.includes(perm)
}

/** True when the request carries a valid admin session for an existing admin. */
export async function isAdminSession(): Promise<boolean> {
  return (await getAdminUser()) !== null
}

/** End every session of this admin that was issued before now. */
export async function revokeAdminSessions(adminId: string): Promise<void> {
  const value = String(Math.floor(Date.now() / 1000))
  await prisma.storeSettings.upsert({
    where: { key: SESSIONS_VALID_FROM_PREFIX + adminId },
    create: { key: SESSIONS_VALID_FROM_PREFIX + adminId, value },
    update: { value },
  })
}
