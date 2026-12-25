import 'server-only'
import type { NextRequest } from 'next/server'
import { prisma } from './prisma'
import { ensureAdminTables } from './admin-tables'

/**
 * Activity log of admin actions: who did what, when. Stores only a shortened IP
 * address ("203.0.113.x"), enough to spot a strange network, not to identify a
 * person. Entries older than 180 days are removed.
 */

const KEEP_DAYS = 180

/** "203.0.113.x" / "2001:db8:85a3::/48" — the network, not the device. */
export function ipPrefix(req: Pick<NextRequest, 'headers'> | null | undefined): string | null {
  const raw = req?.headers.get('x-forwarded-for')?.split(',')[0].trim() || req?.headers.get('x-real-ip') || ''
  if (!raw) return null
  if (raw === '::1' || raw === '127.0.0.1' || raw === '::ffff:127.0.0.1') return 'local'
  if (raw.startsWith('::ffff:')) return ipPrefix({ headers: new Headers({ 'x-real-ip': raw.slice(7) }) })
  if (raw.includes('.') && !raw.includes(':')) {
    const p = raw.split('.')
    return p.length === 4 ? `${p[0]}.${p[1]}.${p[2]}.x` : null
  }
  if (raw.includes(':')) {
    const groups = raw.split(':').filter(Boolean).slice(0, 3)
    return groups.length ? `${groups.join(':')}::/48` : null
  }
  return null
}

export interface AuditEntry {
  adminId?: string | null
  adminName?: string | null
  action: string
  target?: string | null
  detail?: string | null
}

export async function audit(req: Pick<NextRequest, 'headers'> | null, e: AuditEntry): Promise<void> {
  try {
    if (!(await ensureAdminTables())) return
    await prisma.adminAuditLog.create({
      data: {
        adminId: e.adminId ?? null,
        adminName: e.adminName?.slice(0, 80) ?? null,
        action: e.action.slice(0, 120),
        target: e.target?.slice(0, 200) ?? null,
        detail: e.detail?.slice(0, 500) ?? null,
        ipPrefix: ipPrefix(req),
      },
    })
    // Housekeeping now and then.
    if (Math.random() < 0.02) {
      await prisma.adminAuditLog.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - KEEP_DAYS * 864e5) } } })
    }
  } catch (err) {
    console.error('[audit] could not write entry', err)
  }
}

/** Readable names for the admin API areas, used for automatic entries. */
const AREA: Record<string, string> = {
  orders: 'Orders', payments: 'Payments', products: 'Products', customers: 'Customers',
  discounts: 'Discounts', reviews: 'Reviews', pixels: 'Channels & pixels', appearance: 'Appearance', texts: 'Website texts',
  plugins: 'Plugins', 'custom-sections': 'Section library', 'element-overrides': 'Page builder',
  blog: 'Blog', subscriptions: 'Subscriptions', upload: 'File upload', 'catalog-sync': 'Catalog sync',
  'whale-sync': 'Whale OS sync', users: 'Admin users', delivery: 'Delivery', settings: 'Store settings',
  mfa: 'Login security', sessions: 'Sessions',
}
const VERB: Record<string, string> = { POST: 'Created / ran', PUT: 'Updated', PATCH: 'Updated', DELETE: 'Deleted' }

/** "Updated · Orders" from "PATCH /api/admin/orders". */
export function describeRequest(method: string, pathname: string): { action: string; target: string | null } {
  const parts = pathname.replace(/^\/api\/(admin\/)?/, '').split('/').filter(Boolean)
  const area = AREA[parts[0]] ?? parts[0] ?? 'Admin'
  return { action: `${VERB[method] ?? method} · ${area}`, target: parts[1] ?? null }
}
