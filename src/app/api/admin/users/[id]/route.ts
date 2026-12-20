import { NextRequest, NextResponse } from 'next/server'
import { getAllAdmins, deleteAdmin, updateAdminPermissions, updateAdminPassword } from '@/lib/admin-users'
import { requireAdmin } from '@/lib/admin-guard'
import { PERMISSION_KEYS, type Permission } from '@/lib/permissions-shared'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const g = await requireAdmin(req, 'super')
  if (!g.ok) return g.res

  const { id } = await params
  const body = await req.json().catch(() => ({}))

  if (body.permissions !== undefined) {
    if (!Array.isArray(body.permissions)) return NextResponse.json({ error: 'Invalid permissions' }, { status: 400 })
    const perms = body.permissions.filter((p: unknown): p is Permission => (PERMISSION_KEYS as readonly string[]).includes(p as string))
    await updateAdminPermissions(id, perms)
  }
  if (body.password) {
    if (typeof body.password !== 'string' || body.password.length < 10) return NextResponse.json({ error: 'Password must be at least 10 characters' }, { status: 400 })
    await updateAdminPassword(id, body.password)
  }

  return NextResponse.json({ ok: true })
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const g = await requireAdmin(req, 'super')
  if (!g.ok) return g.res
  const me = g.admin

  const { id } = await params
  if (id === me.id) return NextResponse.json({ error: 'Cannot delete your own account' }, { status: 400 })

  const all = await getAllAdmins()
  const target = all.find(u => u.id === id)
  if (target?.role === 'super_admin' && all.filter(u => u.role === 'super_admin').length <= 1) {
    return NextResponse.json({ error: 'Cannot delete the only super admin' }, { status: 400 })
  }

  await deleteAdmin(id)
  return NextResponse.json({ ok: true })
}
