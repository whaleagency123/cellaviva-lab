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
}

/**
 * The admin signed in on this request, from the signed session cookie.
 * Returns null when the cookie is missing, forged or expired, or the admin no longer exists.
 */
export async function getAdminUser(): Promise<AdminUserWithPerms | null> {
  try {
    const jar = await cookies()
    const session = await verifyAdminSessionToken(jar.get(ADMIN_COOKIE)?.value)
    if (!session) return null

    const user = await prisma.adminUser.findUnique({ where: { id: session.uid } })
    if (!user) return null

    const permissions: Permission[] =
      user.role === 'super_admin'
        ? [...PERMISSION_KEYS]
        : (() => { try { return JSON.parse(user.permissions) as Permission[] } catch { return [] } })()

    return { id: user.id, username: user.username, email: user.email, role: user.role, permissions }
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
