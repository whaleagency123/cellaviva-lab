import 'server-only'
import { randomBytes } from 'crypto'
import { prisma } from './prisma'
import { generateCode, getCodeEntry, storeCode, verifyCode } from './verification'

/**
 * Two-step admin login: after the password, a 6-digit code sent by e-mail.
 *
 * An admin turns it on under Admin → Login Security by confirming a code sent to
 * a working address, so nobody is locked out by a mailbox that cannot receive mail.
 * The switch is stored per admin in store_settings (`adminMfa:<adminId>`), which the
 * public settings API never shows and the settings editor cannot write.
 *
 * Emergency switch: ADMIN_MFA_DISABLED=true (e.g. in Vercel) turns the code step off
 * for everyone, for when e-mail sending breaks.
 */

export const MFA_SETTING_PREFIX = 'adminMfa:'
const settingKey = (adminId: string) => `${MFA_SETTING_PREFIX}${adminId}`

export type ChallengeKind = 'login' | 'enroll'
// Challenge tokens carry their kind. Invite and reset tokens are plain hex and can
// never start with this prefix, so no flow can use another flow's code.
export const CHALLENGE_TOKEN_PREFIX = 'mfa-'
const tokenPrefix = (kind: ChallengeKind) => `${CHALLENGE_TOKEN_PREFIX}${kind}.`

export function mfaSwitchedOff(): boolean {
  return process.env.ADMIN_MFA_DISABLED === 'true'
}

export async function isMfaEnabled(adminId: string): Promise<boolean> {
  if (mfaSwitchedOff()) return false
  const row = await prisma.storeSettings.findUnique({ where: { key: settingKey(adminId) } })
  return row?.value === 'on'
}

export async function setMfaEnabled(adminId: string, on: boolean): Promise<void> {
  if (on) {
    await prisma.storeSettings.upsert({
      where: { key: settingKey(adminId) },
      create: { key: settingKey(adminId), value: 'on' },
      update: { value: 'on' },
    })
  } else {
    await prisma.storeSettings.deleteMany({ where: { key: settingKey(adminId) } })
  }
}

/** A new code for this admin, valid 10 minutes, five tries. */
export async function createChallenge(
  kind: ChallengeKind,
  adminId: string,
  email: string,
): Promise<{ token: string; code: string }> {
  const token = tokenPrefix(kind) + randomBytes(24).toString('hex')
  const code = generateCode()
  await storeCode(token, { code, email, username: adminId })
  return { token, code }
}

/** The admin and e-mail of a challenge, if the code is right. One use only. */
export async function consumeChallenge(
  kind: ChallengeKind,
  token: unknown,
  code: unknown,
): Promise<{ adminId: string; email: string } | null> {
  if (typeof token !== 'string' || typeof code !== 'string') return null
  if (!token.startsWith(tokenPrefix(kind)) || !/^\d{6}$/.test(code)) return null
  if (!(await getCodeEntry(token))) return null
  const entry = await verifyCode(token, code)
  if (!entry) return null
  return { adminId: entry.username, email: entry.email }
}

/** "jo***@example.com" — enough to recognise the mailbox, not enough to learn it. */
export function maskEmail(email: string): string {
  const [name, domain] = email.split('@')
  if (!domain) return '***'
  return `${name.slice(0, 2)}***@${domain}`
}
