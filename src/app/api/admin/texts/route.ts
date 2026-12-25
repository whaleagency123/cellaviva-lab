import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath, revalidateTag } from 'next/cache'
import { requireAdmin } from '@/lib/admin-guard'
import { listTexts, saveTexts, TEXT_GROUPS, type TextChange } from '@/lib/text-catalog'

const MAX_LENGTH = 30_000

export async function GET(req: NextRequest) {
  const g = await requireAdmin(req, ['settings'])
  if (!g.ok) return g.res
  return NextResponse.json({ groups: TEXT_GROUPS, rows: await listTexts() })
}

export async function POST(req: NextRequest) {
  const g = await requireAdmin(req, ['settings'])
  if (!g.ok) return g.res
  const body = (await req.json().catch(() => null)) as { changes?: unknown } | null
  const list = Array.isArray(body?.changes) ? body.changes : null
  const text = (v: unknown) => v === undefined || (typeof v === 'string' && v.length <= MAX_LENGTH)
  const valid = list && list.length > 0 && list.length <= 500
    && list.every((c) => c && typeof c === 'object' && typeof c.id === 'string' && text(c.en) && text(c.ar))
  if (!valid) return NextResponse.json({ error: 'Nothing to save, or a text is too long.' }, { status: 400 })
  try {
    const saved = await saveTexts(list as TextChange[])
    revalidateTag('store-settings', { expire: 0 })
    revalidatePath('/', 'layout')
    return NextResponse.json({ saved, rows: await listTexts() })
  } catch (err) {
    console.error('[texts] save failed', err)
    return NextResponse.json({ error: 'Could not save. Please try again.' }, { status: 500 })
  }
}
