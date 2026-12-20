import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import type { CustomSection } from '@/types'
import { requireAdmin } from '@/lib/admin-guard'

export async function GET(req: NextRequest) {
  const g = await requireAdmin(req, ['builder'])
  if (!g.ok) return g.res
  const row = await prisma.storeSettings.findUnique({ where: { key: 'customSections' } })
  if (!row) return NextResponse.json([])
  try { return NextResponse.json(JSON.parse(row.value)) }
  catch { return NextResponse.json([]) }
}

export async function POST(req: NextRequest) {
  const g = await requireAdmin(req, ['builder'])
  if (!g.ok) return g.res
  const sections: CustomSection[] = await req.json()
  await prisma.storeSettings.upsert({
    where: { key: 'customSections' },
    update: { value: JSON.stringify(sections) },
    create: { key: 'customSections', value: JSON.stringify(sections) },
  })
  return NextResponse.json({ ok: true })
}
