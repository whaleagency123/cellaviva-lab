// Two-step admin login (password + e-mail code). Runs against the LOCAL shop with
// a throwaway test admin that is deleted again at the end. Codes are read from the
// local database, which stands in for the mailbox.
//   npm run test:security

import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { randomBytes, scryptSync } from 'node:crypto'
import pg from 'pg'

const BASE = process.env.BASE_URL ?? 'http://localhost:3002'
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) {
  throw new Error('These tests create a test admin: run them only against a local server.')
}
if (!process.env.DATABASE_URL) {
  for (const line of readFileSync(new URL('../../.env', import.meta.url), 'utf8').split('\n')) {
    const m = line.match(/^DATABASE_URL="?([^"]*)"?/)
    if (m) process.env.DATABASE_URL = m[1]
  }
}
const db = new pg.Client({ connectionString: process.env.DATABASE_URL })

const ADMIN_ID = 'sectest_admin'
const ADMIN_EMAIL = 'mfa-test-admin@example.com'
const CODE_EMAIL = 'mfa-test-codes@example.com'
const PASSWORD = randomBytes(12).toString('hex') // generated for this run only

function hash(pw) {
  const salt = randomBytes(16).toString('hex')
  return `${salt}:${scryptSync(pw, salt, 64).toString('hex')}`
}

async function clearLimits() {
  await db.query(`delete from rate_limits where key like 'admin-%' or key like 'send-code:%' or key like 'verify-fail:%'`)
}

async function api(path, body, cookie) {
  const res = await fetch(BASE + path, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  })
  const setCookie = res.headers.getSetCookie().find((c) => c.startsWith('admin_session=') && !c.startsWith('admin_session=;'))
  let data = null
  try { data = await res.json() } catch {}
  return { status: res.status, data, cookie: setCookie ? setCookie.split(';')[0] : null }
}

async function codeFor(token) {
  const r = await db.query('select code from verification_codes where token = $1', [token])
  return r.rows[0]?.code
}

let session = null

before(async () => {
  await db.connect()
  await db.query('delete from admin_users where id = $1 or email in ($2, $3)', [ADMIN_ID, ADMIN_EMAIL, CODE_EMAIL])
  await db.query(
    `insert into admin_users (id, username, email, "passwordHash", role, permissions, "createdAt")
     values ($1, 'mfa-test', $2, $3, 'admin', '[]', now())`,
    [ADMIN_ID, ADMIN_EMAIL, hash(PASSWORD)],
  )
  await clearLimits()
})

after(async () => {
  await db.query('delete from admin_users where id = $1', [ADMIN_ID])
  await db.query('delete from store_settings where key = $1', [`adminMfa:${ADMIN_ID}`])
  await db.query(`delete from verification_codes where username = $1`, [ADMIN_ID])
  await db.query(`delete from store_settings where key = $1`, [`adminSess:${ADMIN_ID}`])
  try { await db.query(`delete from admin_audit_log where admin_id = $1 or (admin_id is null and action = 'Login failed')`, [ADMIN_ID]) } catch {}
  await clearLimits()
  await db.end()
})

test('without login codes the password alone signs in', async () => {
  const r = await api('/api/admin/login', { email: ADMIN_EMAIL, password: PASSWORD })
  assert.equal(r.status, 200)
  assert.ok(r.cookie, 'session cookie')
  session = r.cookie
})

test('turning login codes on needs a confirmed code', async () => {
  const start = await api('/api/admin/mfa', { action: 'start', email: CODE_EMAIL }, session)
  assert.equal(start.status, 200, JSON.stringify(start.data))
  assert.equal(start.data.sentTo, 'mf***@example.com')

  const wrong = await api('/api/admin/mfa', { action: 'confirm', token: start.data.token, code: '000000' }, session)
  assert.equal(wrong.status, 400)
  const status = await api('/api/admin/mfa', null, session)
  assert.equal(status.data.enabled, false)

  const code = await codeFor(start.data.token)
  const ok = await api('/api/admin/mfa', { action: 'confirm', token: start.data.token, code }, session)
  assert.equal(ok.status, 200)
  assert.equal(ok.data.email, CODE_EMAIL) // the confirmed address becomes the login e-mail
  assert.equal((await api('/api/admin/mfa', null, session)).data.enabled, true)
})

test('the switch is neither public nor writable through the settings editor', async () => {
  const pub = await (await fetch(BASE + '/api/settings')).json()
  assert.equal(Object.keys(pub).some((k) => k.startsWith('adminMfa:')), false)
  await api('/api/settings', { [`adminMfa:${ADMIN_ID}`]: 'off' }, session)
  const row = await db.query('select value from store_settings where key = $1', [`adminMfa:${ADMIN_ID}`])
  assert.equal(row.rows[0].value, 'on')
})

test('with login codes on, the password alone gives no session', async () => {
  await clearLimits()
  const r = await api('/api/admin/login', { email: CODE_EMAIL, password: PASSWORD })
  assert.equal(r.status, 200)
  assert.equal(r.data.mfaRequired, true)
  assert.equal(r.cookie, null)
  assert.equal(r.data.code, undefined) // the code is never in the answer
})

test('a wrong code is refused, five wrong codes burn the code', async () => {
  await clearLimits()
  const r = await api('/api/admin/login', { email: CODE_EMAIL, password: PASSWORD })
  const real = await codeFor(r.data.token)
  const wrongCode = real === '111111' ? '222222' : '111111'
  for (let i = 0; i < 5; i++) {
    const v = await api('/api/admin/login/verify', { token: r.data.token, code: wrongCode })
    assert.equal(v.status, 401)
    assert.equal(v.cookie, null)
  }
  const late = await api('/api/admin/login/verify', { token: r.data.token, code: real })
  assert.equal(late.status, 401, 'the right code no longer works after five wrong tries')
})

test('the right code signs in, once', async () => {
  await clearLimits()
  const r = await api('/api/admin/login', { email: CODE_EMAIL, password: PASSWORD })
  const code = await codeFor(r.data.token)
  const v = await api('/api/admin/login/verify', { token: r.data.token, code })
  assert.equal(v.status, 200)
  assert.ok(v.cookie)
  session = v.cookie
  const again = await api('/api/admin/login/verify', { token: r.data.token, code })
  assert.equal(again.status, 401)
})

test('a login code cannot be used for password reset or invites', async () => {
  await clearLimits()
  const r = await api('/api/admin/login', { email: CODE_EMAIL, password: PASSWORD })
  const code = await codeFor(r.data.token)
  const reset = await api('/api/admin/reset-password', { token: r.data.token, code, newPassword: 'x'.repeat(12) })
  assert.equal(reset.status, 400)
  const invite = await api('/api/admin/verify-code', { token: r.data.token, code })
  assert.equal(invite.status, 400)
})

test('turning login codes off needs the password', async () => {
  const wrong = await api('/api/admin/mfa', { action: 'disable', password: 'not-the-password' }, session)
  assert.equal(wrong.status, 401)
  const ok = await api('/api/admin/mfa', { action: 'disable', password: PASSWORD }, session)
  assert.equal(ok.status, 200)
  assert.equal((await api('/api/admin/mfa', null, session)).data.enabled, false)
})

