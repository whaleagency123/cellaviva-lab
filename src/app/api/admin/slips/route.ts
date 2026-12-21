import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdmin } from '@/lib/admin-guard'
import { loadOrderDocs } from '@/lib/order-docs'

export const dynamic = 'force-dynamic'

const Ids = z.array(z.string().min(1).max(100)).min(1).max(100)

/** Everything a packing slip shows, for up to 100 orders at once. */
export async function GET(req: NextRequest) {
  const g = await requireAdmin(req, 'orders')
  if (!g.ok) return g.res
  const parsed = Ids.safeParse((req.nextUrl.searchParams.get('ids') ?? '').split(',').map((s) => s.trim()).filter(Boolean))
  if (!parsed.success) return NextResponse.json({ error: 'Choose 1 to 100 orders' }, { status: 400 })

  const { store, docs, missing } = await loadOrderDocs(parsed.data)
  return NextResponse.json({
    store,
    slips: docs,
    missing,
  })
}

