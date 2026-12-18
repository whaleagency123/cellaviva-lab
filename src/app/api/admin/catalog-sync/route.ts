import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { isAdminSession as isAdmin } from '@/lib/permissions'
import { applyStemuvitaCollection } from '@/lib/catalog-sync'

/** Admin only: switch the store's products to the Stemuvita collection (see lib/catalog-sync). */
export async function POST() {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  try {
    const result = await applyStemuvitaCollection()
    revalidatePath('/', 'layout')
    return NextResponse.json({ ok: true, ...result })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Failed' }, { status: 500 })
  }
}
