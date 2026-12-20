import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { requireAdmin } from '@/lib/admin-guard'
import { applyStemuvitaCollection } from '@/lib/catalog-sync'

/** Admin only: switch the store's products to the Stemuvita collection (see lib/catalog-sync). */
export async function POST(req: NextRequest) {
  const g = await requireAdmin(req, ['products'])
  if (!g.ok) return g.res
  try {
    const result = await applyStemuvitaCollection()
    revalidatePath('/', 'layout')
    return NextResponse.json({ ok: true, ...result })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Failed' }, { status: 500 })
  }
}
