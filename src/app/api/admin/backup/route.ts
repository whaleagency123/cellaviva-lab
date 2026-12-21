import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdmin } from '@/lib/admin-guard'
import { audit } from '@/lib/admin-audit'
import { rateLimit } from '@/lib/rate-limit'
import { emailConfigured } from '@/lib/email'
import { buildBackup, emailBackup, getBackupConfig, logBackup, recentBackups, saveBackupConfig } from '@/lib/backup'

export const dynamic = 'force-dynamic'
export const maxDuration = 120

/** Settings and history; with ?download=1 the backup file itself. Owner (super admin) only. */
export async function GET(req: NextRequest) {
  const g = await requireAdmin(req, 'super', { autoLog: false })
  if (!g.ok) return g.res
  if (req.nextUrl.searchParams.get('download') === '1') {
    const rl = await rateLimit(req, `backup-download:${g.admin.id}`, { limit: 10, windowMs: 60 * 60_000 })
    if (!rl.ok) return NextResponse.json({ error: 'Too many downloads. Try again later.' }, { status: 429 })
    const b = await buildBackup()
    await logBackup('download', 'ok', b, g.admin.username)
    await audit(req, { adminId: g.admin.id, adminName: g.admin.username, action: 'Backup downloaded', detail: `${b.tables} tables · ${b.rows} rows` })
    return new NextResponse(new Uint8Array(b.gz), {
      headers: { 'Content-Type': 'application/gzip', 'Content-Disposition': `attachment; filename="${b.fileName}"`, 'Cache-Control': 'no-store' },
    })
  }
  const [config, runs] = await Promise.all([getBackupConfig(), recentBackups()])
  return NextResponse.json({ config, runs, emailReady: emailConfigured() })
}

const Put = z.object({
  enabled: z.boolean(),
  weekday: z.number().int().min(0).max(6),
  emails: z.array(z.string().trim().toLowerCase().email().max(200)).max(5),
}).strict()

export async function PUT(req: NextRequest) {
  const g = await requireAdmin(req, 'super', { autoLog: false })
  if (!g.ok) return g.res
  const parsed = Put.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Check the e-mail addresses' }, { status: 400 })
  await saveBackupConfig(parsed.data)
  await audit(req, { adminId: g.admin.id, adminName: g.admin.username, action: 'Backup settings changed', detail: `${parsed.data.enabled ? 'weekly e-mail on' : 'off'} · ${parsed.data.emails.join(', ') || 'shop e-mail'}` })
  return NextResponse.json({ ok: true })
}

export async function POST(req: NextRequest) {
  const g = await requireAdmin(req, 'super', { autoLog: false })
  if (!g.ok) return g.res
  const rl = await rateLimit(req, `backup-email:${g.admin.id}`, { limit: 3, windowMs: 60 * 60_000 })
  if (!rl.ok) return NextResponse.json({ error: 'Too many backups by e-mail. Try again later.' }, { status: 429 })
  const r = await emailBackup()
  await audit(req, { adminId: g.admin.id, adminName: g.admin.username, action: r.ok ? 'Backup e-mailed' : 'Backup e-mail failed', detail: r.error?.slice(0, 120) })
  return r.ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: r.error }, { status: 502 })
}
