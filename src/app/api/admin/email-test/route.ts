import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdmin } from '@/lib/admin-guard'
import { audit } from '@/lib/admin-audit'
import { rateLimit } from '@/lib/rate-limit'
import { emailSetupStatus, sendTestEmail } from '@/lib/email'

export const dynamic = 'force-dynamic'

/** What is set up for e-mail sending (no secrets). */
export async function GET(req: NextRequest) {
  const g = await requireAdmin(req, 'any', { autoLog: false })
  if (!g.ok) return g.res
  return NextResponse.json(emailSetupStatus())
}

/** Send a test e-mail and say exactly why it failed, if it did. */
export async function POST(req: NextRequest) {
  const g = await requireAdmin(req, 'any', { autoLog: false })
  if (!g.ok) return g.res
  const rl = await rateLimit(req, `email-test:${g.admin.id}`, { limit: 5, windowMs: 15 * 60 * 1000 })
  if (!rl.ok) return NextResponse.json({ error: 'Too many tests. Try again in a few minutes.' }, { status: 429 })
  const parsed = z.object({ to: z.string().trim().toLowerCase().email().max(200) }).safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Enter a valid e-mail address.' }, { status: 400 })
  const r = await sendTestEmail(parsed.data.to)
  await audit(req, { adminId: g.admin.id, adminName: g.admin.username, action: r.ok ? 'Test e-mail sent' : 'Test e-mail failed', detail: r.ok ? undefined : r.error.slice(0, 120) })
  return r.ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: r.error }, { status: 502 })
}
