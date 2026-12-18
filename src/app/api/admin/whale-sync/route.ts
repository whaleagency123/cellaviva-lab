import { NextResponse } from 'next/server'
import { isAdminSession as isAdmin } from '@/lib/permissions'
import { syncAllOrdersToWhale } from '@/lib/whale-sync'

/**
 * Sends every order to Whale OS once more — e.g. right after connecting the
 * shop, so older orders appear in the E-Commerce area too. Safe to repeat:
 * Whale OS updates existing orders and books only stock differences.
 */
export async function POST() {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!process.env.WHALE_SHOP_TOKEN) {
    return NextResponse.json({ error: 'Whale OS is not connected (WHALE_SHOP_TOKEN missing)' }, { status: 400 })
  }
  const count = await syncAllOrdersToWhale()
  return NextResponse.json({ ok: true, count })
}
