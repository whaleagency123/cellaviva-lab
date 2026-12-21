import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/admin-guard'
import { audit } from '@/lib/admin-audit'
import { emailConfigured } from '@/lib/email'
import { REPORT_KEY, buildReport, getReportConfig, renderReport, sendReport } from '@/lib/daily-report'

export const dynamic = 'force-dynamic'
const Day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)

/** Settings, plus yesterday's report (or ?day=YYYY-MM-DD) as a preview. */
export async function GET(req: NextRequest) {
  const g = await requireAdmin(req, 'analytics')
  if (!g.ok) return g.res
  const day = Day.safeParse(req.nextUrl.searchParams.get('day'))
  const report = await buildReport(day.success ? day.data : undefined)
  const { subject, html } = renderReport(report)
  return NextResponse.json({ config: await getReportConfig(), emailReady: emailConfigured(), report, subject, html })
}

const Config = z.object({
  enabled: z.boolean(),
  hour: z.number().int().min(0).max(23),
  emails: z.array(z.string().trim().email().max(120)).max(10),
}).strict()

export async function PUT(req: NextRequest) {
  const g = await requireAdmin(req, 'settings', { autoLog: false })
  if (!g.ok) return g.res
  const parsed = Config.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid settings' }, { status: 400 })
  const value = JSON.stringify(parsed.data)
  await prisma.storeSettings.upsert({ where: { key: REPORT_KEY }, create: { key: REPORT_KEY, value }, update: { value } })
  await audit(req, { adminId: g.admin.id, adminName: g.admin.username, action: 'Updated · Daily report', detail: `${parsed.data.enabled ? 'on' : 'off'} · ${parsed.data.hour}:00 · ${parsed.data.emails.length || 'shop'} recipient(s)` })
  return NextResponse.json({ ok: true })
}

/** Send the report now (to the saved recipients), e.g. to try it. */
export async function POST(req: NextRequest) {
  const g = await requireAdmin(req, 'analytics', { autoLog: false })
  if (!g.ok) return g.res
  try {
    const r = await sendReport()
    await audit(req, { adminId: g.admin.id, adminName: g.admin.username, action: 'Daily report sent', detail: r.to.join(', ') })
    return NextResponse.json({ ok: true, to: r.to, configured: r.configured })
  } catch (e) {
    console.error('[daily-report] send', e instanceof Error ? e.message : e)
    return NextResponse.json({ error: 'Could not send the e-mail. Check the mail settings (SMTP) in Vercel.' }, { status: 502 })
  }
}
