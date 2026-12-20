import 'server-only'
import { NextResponse, type NextRequest } from 'next/server'
import { getAdminUser, type AdminUserWithPerms } from './permissions'
import type { Permission } from './permissions-shared'
import { audit, describeRequest } from './admin-audit'

/**
 * Every /api/admin route starts with this. It checks the signed session AND the
 * admin's rights for that area, so an admin who may only write blog posts cannot
 * call the payments or orders API directly.
 *
 *   const g = await requireAdmin(req, ['orders'])
 *   if (!g.ok) return g.res
 *
 * `need`: one or more permissions (any of them is enough), 'super' for super
 * admins only, or 'any' for every signed-in admin.
 * Changes (POST, PUT, PATCH, DELETE) are written to the activity log.
 */
export type Need = Permission | Permission[] | 'super' | 'any'

type GuardResult =
  | { ok: true; admin: AdminUserWithPerms }
  | { ok: false; res: NextResponse }

export function allows(admin: AdminUserWithPerms, need: Need): boolean {
  if (admin.role === 'super_admin') return true
  if (need === 'any') return true
  if (need === 'super') return false
  const list = Array.isArray(need) ? need : [need]
  return list.some(p => admin.permissions.includes(p))
}

export async function requireAdmin(req: NextRequest | null, need: Need, opts: { autoLog?: boolean } = {}): Promise<GuardResult> {
  const admin = await getAdminUser()
  if (!admin) {
    return { ok: false, res: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) }
  }

  const method = req?.method ?? 'GET'
  const pathname = req?.nextUrl.pathname ?? ''

  if (!allows(admin, need)) {
    await audit(req, {
      adminId: admin.id, adminName: admin.username,
      action: 'Access denied', target: `${method} ${pathname}`.trim(),
    })
    return { ok: false, res: NextResponse.json({ error: 'You do not have permission for this.' }, { status: 403 }) }
  }

  // Routes that log a more precise entry themselves pass autoLog: false.
  if (opts.autoLog !== false && method !== 'GET' && method !== 'HEAD' && pathname) {
    const { action, target } = describeRequest(method, pathname)
    await audit(req, { adminId: admin.id, adminName: admin.username, action, target })
  }
  return { ok: true, admin }
}
