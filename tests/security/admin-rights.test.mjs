// Admin rights, sessions, activity log and visitor tracking. Runs against the LOCAL
// shop with throwaway admins that are deleted again at the end.
//   npm run test:security

import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { randomBytes, scryptSync } from 'node:crypto'
import pg from 'pg'

const BASE = process.env.BASE_URL ?? 'http://localhost:3002'
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) {
  throw new Error('These tests create test admins: run them only against a local server.')
}
if (!process.env.DATABASE_URL) {
  for (const line of readFileSync(new URL('../../.env', import.meta.url), 'utf8').split('\n')) {
    const m = line.match(/^DATABASE_URL="?([^"]*)"?/)
    if (m) process.env.DATABASE_URL = m[1]
  }
}
const db = new pg.Client({ connectionString: process.env.DATABASE_URL })

const BLOG = { id: 'sectest_blog_admin', email: 'rights-blog@example.com', perms: '["blog"]', role: 'admin' }
const SUPER = { id: 'sectest_super_admin', email: 'rights-super@example.com', perms: '[]', role: 'super_admin' }
const PASSWORD = randomBytes(12).toString('hex') // generated for this run only
const TRACK_PATH = '/sectest-tracking-page'

function hash(pw) {
  const salt = randomBytes(16).toString('hex')
  return `${salt}:${scryptSync(pw, salt, 64).toString('hex')}`
}

async function req(path, { method = 'GET', body, cookie, headers = {} } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const setCookie = res.headers.getSetCookie().find((c) => c.startsWith('admin_session=') && !c.startsWith('admin_session=;'))
  let data = null
  try { data = await res.json() } catch {}
  return { status: res.status, data, cookie: setCookie ? setCookie.split(';')[0] : null }
}

async function login(email) {
  const r = await req('/api/admin/login', { method: 'POST', body: { email, password: PASSWORD } })
  assert.equal(r.status, 200, `login ${email}`)
  return r.cookie
}

async function cleanup() {
  const ids = [BLOG.id, SUPER.id]
  await db.query('delete from admin_users where id = any($1)', [ids])
  await db.query(`delete from store_settings where key = any($1)`, [ids.flatMap(id => [`adminMfa:${id}`, `adminSess:${id}`])])
  await db.query(`delete from rate_limits where key like 'admin-%'`)
  await db.query(`delete from store_settings where key = 'payoutIBAN' and value = 'SECTEST'`)
  try { await db.query('delete from admin_audit_log where admin_id = any($1)', [ids]) } catch {}
  try { await db.query('delete from analytics_events where path = $1', [TRACK_PATH]) } catch {}
}

let blog, superSession

before(async () => {
  await db.connect()
  await cleanup()
  for (const a of [BLOG, SUPER]) {
    await db.query(
      `insert into admin_users (id, username, email, "passwordHash", role, permissions, "createdAt")
       values ($1, $2, $3, $4, $5, $6, now())`,
      [a.id, a.id, a.email, hash(PASSWORD), a.role, a.perms],
    )
  }
  blog = await login(BLOG.email)
  superSession = await login(SUPER.email)
})

after(async () => {
  await cleanup()
  await db.end()
})

const ADMIN_APIS = [
  '/api/admin/orders', '/api/admin/payments', '/api/admin/customers', '/api/admin/products', '/api/admin/stats',
  '/api/admin/discounts', '/api/admin/reviews', '/api/admin/pixels', '/api/admin/plugins', '/api/admin/appearance',
  '/api/admin/custom-sections', '/api/admin/element-overrides', '/api/admin/subscriptions', '/api/admin/users',
  '/api/admin/delivery', '/api/admin/live', '/api/admin/audit', '/api/admin/blog', '/api/admin/whatsapp', '/api/admin/stock', '/api/admin/carts', '/api/admin/customer-value', '/api/admin/slips', '/api/admin/courier-settlements', '/api/admin/returns', '/api/admin/daily-report', '/api/admin/stock/batches', '/api/admin/push', '/api/admin/email-test', '/api/admin/invoice', '/api/admin/review-requests', '/api/admin/backup', '/api/admin/accounting',
]

test('every admin API refuses requests without a session', async () => {
  for (const path of ADMIN_APIS) {
    const r = await req(path)
    assert.equal(r.status, 401, path)
  }
})

test('an admin with blog rights only cannot reach orders, payments, customers or users', async () => {
  for (const path of ['/api/admin/orders', '/api/admin/payments', '/api/admin/customers', '/api/admin/delivery', '/api/admin/live', '/api/admin/users', '/api/admin/pixels', '/api/admin/whatsapp', '/api/admin/stock', '/api/admin/carts', '/api/admin/customer-value', '/api/admin/slips', '/api/admin/courier-settlements', '/api/admin/returns', '/api/admin/daily-report', '/api/admin/stock/batches']) {
    const r = await req(path, { cookie: blog })
    assert.equal(r.status, 403, path)
  }
  const changeOrder = await req('/api/admin/orders', { method: 'PATCH', cookie: blog, body: { id: 'x', status: 'SHIPPED' } })
  assert.equal(changeOrder.status, 403)
  const ok = await req('/api/admin/blog', { cookie: blog })
  assert.equal(ok.status, 200)
})

test('the settings editor cannot change payout bank details', async () => {
  const r = await req('/api/settings', { method: 'POST', cookie: superSession, body: { payoutIBAN: 'SECTEST' } })
  assert.equal(r.status, 200)
  const row = await db.query(`select 1 from store_settings where key = 'payoutIBAN' and value = 'SECTEST'`)
  assert.equal(row.rowCount, 0)
})

test('only a super admin can create admins, with known roles and rights only', async () => {
  const denied = await req('/api/admin/users', { method: 'POST', cookie: blog, body: { username: 'x', email: 'x@example.com', password: 'y'.repeat(12) } })
  assert.equal(denied.status, 403)
  const badRole = await req('/api/admin/users', { method: 'POST', cookie: superSession, body: { username: 'sectest-x', email: 'sectest-x@example.com', password: 'y'.repeat(12), role: 'owner' } })
  assert.equal(badRole.status, 400)
})

test('denied requests and sign-ins land in the activity log, without full IP addresses', async () => {
  const r = await req('/api/admin/audit?limit=300', { cookie: superSession })
  assert.equal(r.status, 200)
  const mine = r.data.entries.filter((e) => [BLOG.id, SUPER.id].includes(e.admin))
  assert.ok(mine.some((e) => e.action === 'Access denied'), 'access denied logged')
  assert.ok(mine.some((e) => e.action === 'Signed in'), 'sign-in logged')
  for (const e of mine) if (e.network) assert.match(e.network, /(\.x|::\/48|^local)$/)
  // Other admins only see their own entries.
  const own = await req('/api/admin/audit', { cookie: blog })
  assert.equal(own.data.scope, 'self')
  assert.ok(own.data.entries.every((e) => e.admin === BLOG.id))
})

test('"sign out everywhere" ends existing sessions', async () => {
  const second = await login(BLOG.email)
  const out = await req('/api/admin/sessions', { method: 'DELETE', cookie: blog })
  assert.equal(out.status, 200)
  // Both sessions are void now, this one and the one on the "other device".
  assert.equal((await req('/api/admin/me', { cookie: blog })).status, 401)
  assert.equal((await req('/api/admin/me', { cookie: second })).status, 401)
  // Signing in again works.
  await new Promise((r) => setTimeout(r, 1100))
  blog = await login(BLOG.email)
  assert.equal((await req('/api/admin/me', { cookie: blog })).status, 200)
})

test('visitor tracking: bad input is refused and no IP address is stored', async () => {
  const bad = await req('/api/track', { method: 'POST', body: { sid: 'x', type: 'pageview', path: 'nope' }, headers: { 'User-Agent': 'Mozilla/5.0 test' } })
  assert.equal(bad.status, 400)
  const bot = await req('/api/track', { method: 'POST', body: { sid: 'abcdefgh1234', type: 'pageview', path: TRACK_PATH }, headers: { 'User-Agent': 'Googlebot/2.1' } })
  assert.equal(bot.status, 204)
  const ok = await req('/api/track', {
    method: 'POST',
    body: { sid: 'sectest-sid-123456', type: 'pageview', path: TRACK_PATH, ref: 'l.instagram.com' },
    headers: { 'User-Agent': 'Mozilla/5.0 (iPhone) test', 'X-Forwarded-For': '203.0.113.77' },
  })
  assert.equal(ok.status, 204)
  const row = await db.query('select * from analytics_events where path = $1', [TRACK_PATH])
  assert.equal(row.rowCount, 1, 'only the real visit is stored, not the bot')
  const stored = JSON.stringify(row.rows[0])
  assert.ok(!stored.includes('203.0.113'), 'no IP stored')
  assert.ok(!stored.includes('sectest-sid'), 'raw visitor id not stored')
  assert.equal(row.rows[0].referrer, 'instagram')
  assert.equal(row.rows[0].device, 'mobile')
})
