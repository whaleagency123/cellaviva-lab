import { randomUUID } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import { prisma } from '@/lib/prisma'
import { ensureAdminTables } from '@/lib/admin-tables'
import { isSecretSettingKey } from '@/lib/private-settings'
import { sendBackupEmail, emailConfigured } from '@/lib/email'
import { beirutToday } from '@/lib/courier-settlement'

/**
 * A copy of the shop's data as one gzip JSON file: every table, without
 * passwords, sessions, secrets or visitor tracking. Sent by e-mail once a week
 * and downloadable any time from Admin → Backups.
 */
export type BackupConfig = { enabled: boolean; weekday: number; emails: string[] }
export const BACKUP_CONFIG_KEY = 'backup:config'
export const DEFAULT_BACKUP: BackupConfig = { enabled: true, weekday: 1, emails: [] } // Monday
const MAX_MAIL_BYTES = 18 * 1024 * 1024

// Never copied: sessions, codes, rate limits, push keys, visitor tracking (large, not business data).
const SKIP_TABLES = new Set(['_prisma_migrations', 'admin_sessions', 'sessions', 'Session', 'VerificationToken', 'verification_codes', 'rate_limits', 'admin_push_subscriptions', 'analytics_events', 'backup_runs'])
// Columns blanked in every table.
const SECRET_COLUMN = /pass(word)?|hash|secret|token|^p256dh$|^auth$|otp|code_?hash|api_?key/i

export async function getBackupConfig(): Promise<BackupConfig> {
  const row = await prisma.storeSettings.findUnique({ where: { key: BACKUP_CONFIG_KEY } })
  if (!row) return DEFAULT_BACKUP
  try {
    const s = JSON.parse(row.value) as Partial<BackupConfig>
    return {
      enabled: s.enabled !== false,
      weekday: Number.isInteger(s.weekday) && s.weekday! >= 0 && s.weekday! <= 6 ? s.weekday! : 1,
      emails: Array.isArray(s.emails) ? s.emails.filter((e) => typeof e === 'string').slice(0, 5) : [],
    }
  } catch { return DEFAULT_BACKUP }
}

export async function saveBackupConfig(cfg: BackupConfig) {
  await prisma.storeSettings.upsert({ where: { key: BACKUP_CONFIG_KEY }, create: { key: BACKUP_CONFIG_KEY, value: JSON.stringify(cfg) }, update: { value: JSON.stringify(cfg) } })
}

const json = (_k: string, v: unknown) => (typeof v === 'bigint' ? v.toString() : v)

/** Build the backup file. */
export async function buildBackup() {
  const tables = (await prisma.$queryRaw<{ table_name: string }[]>`
    SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE' ORDER BY table_name`)
    .map((t) => t.table_name).filter((t) => !SKIP_TABLES.has(t) && /^[A-Za-z0-9_]+$/.test(t))
  const data: Record<string, unknown[]> = {}
  let rows = 0
  for (const t of tables) {
    let list = await prisma.$queryRawUnsafe<Record<string, unknown>[]>(`SELECT * FROM "${t}"`)
    if (t === 'store_settings') list = list.filter((r) => !isSecretSettingKey(String(r.key)))
    for (const r of list) for (const k of Object.keys(r)) if (SECRET_COLUMN.test(k) && r[k] != null) r[k] = '[removed]'
    data[t] = list
    rows += list.length
  }
  const created = new Date().toISOString()
  const file = { app: 'CELLAVIVA', kind: 'backup', version: 1, created, tables: Object.keys(data).length, rows, data }
  const gz = gzipSync(Buffer.from(JSON.stringify(file, json)))
  return { gz, fileName: `cellaviva-backup-${beirutToday()}.json.gz`, tables: Object.keys(data).length, rows }
}

export async function logBackup(kind: 'download' | 'email', status: 'ok' | 'failed' | 'too_big', b?: { gz: Buffer; tables: number; rows: number }, detail?: string) {
  if (!(await ensureAdminTables())) return
  await prisma.$executeRaw`INSERT INTO "backup_runs" ("id", "kind", "status", "bytes", "tables", "rows", "detail")
    VALUES (${randomUUID()}, ${kind}, ${status}, ${b?.gz.length ?? null}, ${b?.tables ?? null}, ${b?.rows ?? null}, ${detail ?? null})`
}

const kb = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`)

/** E-mail a backup now. */
export async function emailBackup(to?: string[]): Promise<{ ok: boolean; error?: string }> {
  const cfg = await getBackupConfig()
  let recipients = (to?.length ? to : cfg.emails)
  if (!recipients.length) {
    const s = await prisma.storeSettings.findUnique({ where: { key: 'storeEmail' } })
    recipients = [s?.value || 'info@cellavivalab.com']
  }
  if (!emailConfigured() && process.env.NODE_ENV === 'production') {
    await logBackup('email', 'failed', undefined, 'E-mail sending is not set up')
    return { ok: false, error: 'E-mail sending is not set up yet' }
  }
  const b = await buildBackup()
  if (b.gz.length > MAX_MAIL_BYTES) {
    await logBackup('email', 'too_big', b, `${kb(b.gz.length)} is too big for e-mail`)
    return { ok: false, error: `The backup is ${kb(b.gz.length)}, too big for e-mail. Download it from Admin → Backups.` }
  }
  try {
    await sendBackupEmail(recipients, { fileName: b.fileName, data: b.gz, summary: `${b.tables} tables, ${b.rows.toLocaleString('en')} rows, ${kb(b.gz.length)}.` })
    await logBackup('email', 'ok', b, recipients.join(', '))
    return { ok: true }
  } catch (e) {
    const error = e instanceof Error ? e.message.slice(0, 160) : 'Could not send'
    await logBackup('email', 'failed', b, error)
    return { ok: false, error }
  }
}

/** Once a week, on the chosen day from 03:00 Beirut time, with the shop's background job. */
export async function runBackupIfDue(now = Date.now()) {
  if (!(await ensureAdminTables())) return
  const cfg = await getBackupConfig()
  if (!cfg.enabled) return
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Beirut', weekday: 'short', hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(now))
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(parts.find((p) => p.type === 'weekday')?.value ?? '')
  const hour = Number(parts.find((p) => p.type === 'hour')?.value)
  if (day !== cfg.weekday || hour < 3) return
  // Claim today's run so two requests never send two backups.
  const key = `backup:last:${beirutToday(now)}`
  const claimed = await prisma.$queryRaw<{ key: string }[]>`
    INSERT INTO "store_settings" ("id", "key", "value") VALUES (${randomUUID()}, ${key}, ${new Date(now).toISOString()})
    ON CONFLICT ("key") DO NOTHING RETURNING "key"`
  if (!claimed.length) return
  await emailBackup()
}

export async function recentBackups() {
  if (!(await ensureAdminTables())) return []
  return prisma.$queryRaw<{ id: string; created_at: Date; kind: string; status: string; bytes: number | null; tables: number | null; rows: number | null; detail: string | null }[]>`
    SELECT * FROM "backup_runs" ORDER BY "created_at" DESC LIMIT 12`
}
