import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/admin-guard'

export async function GET(req: NextRequest) {
  const g = await requireAdmin(req, ['reviews'])
  if (!g.ok) return g.res

  const { searchParams } = req.nextUrl
  const page    = Math.max(1, parseInt(searchParams.get('page') ?? '1'))
  const limit   = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') ?? '50')))
  const pending = searchParams.get('pending') === '1'

  try {
    const where = pending ? { approved: false } : {}
    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip:  (page - 1) * limit,
        take:  limit,
      }),
      prisma.review.count({ where }),
    ])
    return NextResponse.json({ reviews, total, page, limit, pages: Math.ceil(total / limit) })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  const g = await requireAdmin(req, ['reviews'])
  if (!g.ok) return g.res
  try {
    const { id, approved } = await req.json()
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })
    await prisma.review.update({ where: { id }, data: { approved: Boolean(approved) } })
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  const g = await requireAdmin(req, ['reviews'])
  if (!g.ok) return g.res
  try {
    const { id } = await req.json()
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })
    await prisma.review.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
