import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/admin-guard'
import { getCustomerValues } from '@/lib/customer-value'

export const dynamic = 'force-dynamic'

/** Customer value, segments, repeat buying and who is due to re-order. */
export async function GET(req: NextRequest) {
  const g = await requireAdmin(req, 'customers')
  if (!g.ok) return g.res
  try {
    const { customers, overview } = await getCustomerValues()
    return NextResponse.json({ overview, customers: customers.slice(0, 500) })
  } catch (err) {
    console.error('[customer-value]', err instanceof Error ? err.message : err)
    return NextResponse.json({ error: 'Could not load customer value' }, { status: 500 })
  }
}
