import { NextRequest, NextResponse } from 'next/server'
import { runDailyReportIfDue } from '@/lib/daily-report'
import { runCartJob } from '@/lib/abandoned-carts'

export const dynamic = 'force-dynamic'

/**
 * Daily job (Vercel cron, 06:00 UTC). With CRON_SECRET set, only Vercel's cron may call it.
 * Without it the call is still harmless: the report goes out at most once a day, to the shop.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET
  if (secret && req.headers.get('authorization') !== `Bearer ${secret}`) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const report = await runDailyReportIfDue()
  await runCartJob().catch(() => undefined)
  return NextResponse.json({ ok: true, report })
}
