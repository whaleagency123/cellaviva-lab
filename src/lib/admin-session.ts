/**
 * Signed admin sessions.
 *
 * The admin cookie holds `v1.<payload>.<signature>`, where the payload is the
 * admin's user id and an expiry time, and the signature is an HMAC-SHA256 over
 * the payload with a server-only secret. A cookie cannot be forged or edited
 * without that secret, and it stops working when it expires.
 *
 * Uses Web Crypto only, so it runs both in the proxy (edge) and in route handlers.
 */

export const ADMIN_COOKIE = 'admin_session'
// 3 days: long enough for daily work from the phone, short enough that a lost
// device or copied cookie stops working soon. "Sign out everywhere" ends all sessions at once.
export const ADMIN_SESSION_MAX_AGE = 60 * 60 * 24 * 3 // in seconds

/** Cookies of the old login, cleared on login and logout. */
export const LEGACY_ADMIN_COOKIES = ['admin_user_id'] as const

export interface AdminSession {
  uid: string
  exp: number // unix seconds
  iat: number // unix seconds, 0 for tokens from before this field existed
}

const enc = new TextEncoder()
const dec = new TextDecoder()

function getSecret(): string | null {
  const s = process.env.ADMIN_SESSION_SECRET || process.env.NEXTAUTH_SECRET
  return s && s.length >= 16 ? s : null
}

function toB64url(bytes: Uint8Array): string {
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromB64url(s: string): Uint8Array<ArrayBuffer> | null {
  try {
    const b64 = s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)
    const bin = atob(b64)
    const out = new Uint8Array(new ArrayBuffer(bin.length))
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
    return out
  } catch {
    return null
  }
}

async function hmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify'])
}

/** True when a session secret is configured (needed to log in). */
export function adminSessionConfigured(): boolean {
  return getSecret() !== null
}

/** Create a signed session token for an admin user. Throws if no secret is configured. */
export async function createAdminSessionToken(uid: string, maxAgeSeconds = ADMIN_SESSION_MAX_AGE): Promise<string> {
  const secret = getSecret()
  if (!secret) throw new Error('ADMIN_SESSION_SECRET or NEXTAUTH_SECRET (16+ characters) must be set')
  const now = Math.floor(Date.now() / 1000)
  const payload: AdminSession = { uid, exp: now + maxAgeSeconds, iat: now }
  const body = toB64url(enc.encode(JSON.stringify(payload)))
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', await hmacKey(secret), enc.encode(`v1.${body}`)))
  return `v1.${body}.${toB64url(sig)}`
}

/** Verify a session token. Returns the session, or null if it is missing, forged or expired. */
export async function verifyAdminSessionToken(token: string | null | undefined): Promise<AdminSession | null> {
  if (!token) return null
  const secret = getSecret()
  if (!secret) return null

  const parts = token.split('.')
  if (parts.length !== 3 || parts[0] !== 'v1') return null
  const [, body, sigPart] = parts
  const sig = fromB64url(sigPart)
  const bodyBytes = fromB64url(body)
  if (!sig || !bodyBytes) return null

  // crypto.subtle.verify compares in constant time.
  const ok = await crypto.subtle.verify('HMAC', await hmacKey(secret), sig, enc.encode(`v1.${body}`))
  if (!ok) return null

  try {
    const data = JSON.parse(dec.decode(bodyBytes)) as Partial<AdminSession>
    if (typeof data.uid !== 'string' || !data.uid || typeof data.exp !== 'number') return null
    if (data.exp <= Math.floor(Date.now() / 1000)) return null
    return { uid: data.uid, exp: data.exp, iat: typeof data.iat === 'number' ? data.iat : 0 }
  } catch {
    return null
  }
}

/** Cookie options for the admin session. */
export function adminCookieOptions(maxAge = ADMIN_SESSION_MAX_AGE) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge,
  }
}
