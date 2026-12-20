import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/admin-guard'

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const g = await requireAdmin(req, ['reviews'])
  if (!g.ok) return g.res
  const { id } = await params
  try {
    const body = await req.json()
    const updated = await prisma.review.update({
      where: { id },
      data: {
        ...(body.approved !== undefined && { approved: body.approved }),
        ...(body.verified !== undefined && { verified: body.verified }),
      },
    })
    return NextResponse.json(updated)
  } catch (err: any) {
    if (err.code === 'P2025') return NextResponse.json({ error: 'Not found' }, { status: 404 })
    void err
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const g = await requireAdmin(_req, ['reviews'])
  if (!g.ok) return g.res
  const { id } = await params
  try {
    await prisma.review.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (err: any) {
    if (err.code === 'P2025') return NextResponse.json({ error: 'Not found' }, { status: 404 })
    void err
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
