import { NextRequest, NextResponse } from 'next/server'
import { getAllAdmins, createAdmin } from '@/lib/admin-users'
import { requireAdmin } from '@/lib/admin-guard'
import { PERMISSION_KEYS, type Permission } from '@/lib/permissions-shared'

const ROLES = ['admin', 'super_admin'] as const

export async function GET(req: NextRequest) {
  const g = await requireAdmin(req, 'super')
  if (!g.ok) return g.res
  const all = await getAllAdmins()
  return NextResponse.json(all.map(({ passwordHash: _, ...u }) => u))
}

export async function POST(req: NextRequest) {
  const g = await requireAdmin(req, 'super')
  if (!g.ok) return g.res

  const { username, email, password, role, permissions } = await req.json().catch(() => ({}))

  if (typeof username !== 'string' || typeof email !== 'string' || typeof password !== 'string' || !username.trim() || !email.trim() || !password) {
    return NextResponse.json({ error: 'Username, email and password are required' }, { status: 400 })
  }
  if (password.length < 10) {
    return NextResponse.json({ error: 'Password must be at least 10 characters' }, { status: 400 })
  }
  if (role !== undefined && !ROLES.includes(role)) {
    return NextResponse.json({ error: 'Invalid role' }, { status: 400 })
  }
  const perms: Permission[] = Array.isArray(permissions)
    ? permissions.filter((p): p is Permission => (PERMISSION_KEYS as readonly string[]).includes(p))
    : []

  // Check for existing username/email before attempting create
  const all = await getAllAdmins()
  if (all.some(u => u.username.toLowerCase() === username.trim().toLowerCase())) {
    return NextResponse.json({ error: `Username "${username}" is already taken` }, { status: 409 })
  }
  if (all.some(u => u.email.toLowerCase() === email.trim().toLowerCase())) {
    return NextResponse.json({ error: `Email "${email}" is already registered` }, { status: 409 })
  }

  try {
    const user = await createAdmin(
      username.trim(),
      email.trim().toLowerCase(),
      password,
      role ?? 'admin',
      perms,
    )
    const { passwordHash: _, ...safe } = user
    return NextResponse.json(safe, { status: 201 })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    return NextResponse.json({ error: `Failed to create user: ${message}` }, { status: 500 })
  }
}
