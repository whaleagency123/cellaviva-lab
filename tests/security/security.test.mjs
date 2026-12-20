// Security tests for the CELLAVIVA shop. Each test plays an attack against a
// running shop and checks that it is refused.
//
// Run against the local dev server (needs the local database in .env):
//   npm run test:security
// or against another address:
//   BASE_URL=http://localhost:3002 node --test tests/security/
//
// The tests create a few orders and a test discount code in the LOCAL database
// and delete them again at the end. Never point them at the live shop.

import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import pg from 'pg'

const BASE = process.env.BASE_URL ?? 'http://localhost:3002'
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) {
  throw new Error('These tests write test orders: run them only against a local server.')
}

if (!process.env.DATABASE_URL) {
  for (const line of readFileSync(new URL('../../.env', import.meta.url), 'utf8').split('\n')) {
    const m = line.match(/^DATABASE_URL="?([^"]*)"?/)
    if (m) process.env.DATABASE_URL = m[1]
  }
}
const db = new pg.Client({ connectionString: process.env.DATABASE_URL })

const TEST_EMAIL = 'security-test@example.com'
const TEST_CODE = 'SECTEST1'
const SERUM = 'prod_stemuvita_serum_01' // $42, below the free-shipping threshold
let stockBefore = new Map()

async function clearLimits() {
  await db.query(`delete from rate_limits where key like 'manual-order:%' or key like 'order-phone:%'
    or key like 'review-submit:%' or key like 'send-code:%' or key like 'order-track:%' or key like 'payment-intent:%'`)
}

function order(overrides = {}) {
  return {
    customerName: 'Security Test',
    customerEmail: TEST_EMAIL,
    customerPhone: '03 123 456',
    address: 'Test street 1',
    city: 'Saida',
    country: 'LB',
    postalCode: '',
    paymentMethod: 'cod',
    cartItems: [{ productId: SERUM, quantity: 1 }],
    ...overrides,
  }
}

async function post(path, body) {
  const res = await fetch(BASE + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: BASE },
    body: JSON.stringify(body),
  })
  let data = null
  try { data = await res.json() } catch {}
  return { status: res.status, data }
}

before(async () => {
  await db.connect()
  const r = await db.query('select id, stock from "Product"')
  stockBefore = new Map(r.rows.map((x) => [x.id, x.stock]))
  await db.query(`delete from "DiscountCode" where code = $1`, [TEST_CODE])
  await db.query(
    `insert into "DiscountCode" (id, code, type, value, "usageLimit", "usedCount", active, "createdAt")
     values ('sectest_code', $1, 'PERCENTAGE', 10, 2, 0, true, now())`,
    [TEST_CODE],
  )
  await clearLimits()
})

after(async () => {
  // Delete everything the tests created and put the stock back.
  const testOrders = `select id from "Order" where "customerEmail" in ($1, $2)`
  for (const table of ['order_delivery', 'customer_messages']) {
    try { await db.query(`delete from ${table} where order_id in (${testOrders})`, [TEST_EMAIL, 'other-' + TEST_EMAIL]) } catch {}
  }
  await db.query(`delete from "Order" where "customerEmail" in ($1, $2)`, [TEST_EMAIL, 'other-' + TEST_EMAIL])
  await db.query(`delete from "DiscountCode" where code = $1`, [TEST_CODE])
  for (const [id, stock] of stockBefore) await db.query('update "Product" set stock = $2 where id = $1', [id, stock])
  await clearLimits()
  await db.end()
})

test('security headers are sent and the framework is not advertised', async () => {
  const res = await fetch(BASE + '/')
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff')
  assert.equal(res.headers.get('x-frame-options'), 'SAMEORIGIN')
  assert.match(res.headers.get('content-security-policy') ?? '', /frame-ancestors 'self'/)
  assert.match(res.headers.get('content-security-policy') ?? '', /object-src 'none'/)
  assert.ok(res.headers.get('referrer-policy'))
  assert.equal(res.headers.get('x-powered-by'), null)
})

test('the old checkout that took prices from the browser is gone', async () => {
  const r = await post('/api/checkout', { items: [{ price: 0.01, quantity: 1 }] })
  assert.ok(r.status === 404 || r.status === 405, `status ${r.status}`)
})

test('bot order: a filled honeypot field is refused', async () => {
  await clearLimits()
  const r = await post('/api/orders/manual', order({ website: 'http://spam.example' }))
  assert.equal(r.status, 400)
})

test('fake order: a phone number that is not Lebanese is refused', async () => {
  await clearLimits()
  for (const phone of ['12345', '+49 170 1234567', 'abc', '']) {
    const r = await post('/api/orders/manual', order({ customerPhone: phone }))
    assert.equal(r.status, 400, phone)
  }
})

test('cash on delivery outside Lebanon is refused', async () => {
  await clearLimits()
  const r = await post('/api/orders/manual', order({ country: 'AE' }))
  assert.equal(r.status, 400)
})

test('price manipulation: shipping and discount from the request are ignored', async () => {
  await clearLimits()
  const r = await post('/api/orders/manual', order({ shippingAmount: 0, discountAmount: 999 }))
  assert.equal(r.status, 200, JSON.stringify(r.data))
  // $42 serum + $5 shipping in Lebanon, computed on the server.
  assert.equal(r.data.total, 47)
  assert.equal(r.data.customerPhone, '+9613123456') // stored in one normalised form
})

test('unknown fields cannot set prices or status', async () => {
  await clearLimits()
  const r = await post('/api/orders/manual', order({
    cartItems: [{ productId: SERUM, quantity: 1, price: 0.01 }],
    status: 'DELIVERED', paymentStatus: 'PAID', total: 1,
  }))
  assert.equal(r.status, 200)
  assert.equal(r.data.total, 47)
  const row = await db.query('select status, "paymentStatus" from "Order" where id = $1', [r.data.orderId])
  assert.equal(row.rows[0].status, 'PENDING')
  assert.equal(row.rows[0].paymentStatus, 'PENDING')
})

test('order flood: at most 3 orders per phone number per hour', async () => {
  await clearLimits()
  // Each order from a fresh IP window, so only the per-phone limit can stop the 4th.
  for (let i = 1; i <= 3; i++) {
    await db.query(`delete from rate_limits where key like 'manual-order:%'`)
    const r = await post('/api/orders/manual', order({ customerPhone: '81 555 666' }))
    assert.equal(r.status, 200, `order ${i}: ${JSON.stringify(r.data)}`)
  }
  await db.query(`delete from rate_limits where key like 'manual-order:%'`)
  // Same number written differently: still the same customer.
  const fourth = await post('/api/orders/manual', order({ customerPhone: '+961 81 555666' }))
  assert.equal(fourth.status, 429)
})

test('order flood: at most 5 orders per IP in 10 minutes', async () => {
  await clearLimits()
  const phones = ['03 100 001', '03 100 002', '03 100 003', '03 100 004', '03 100 005', '03 100 006']
  const statuses = []
  for (const p of phones) statuses.push((await post('/api/orders/manual', order({ customerPhone: p }))).status)
  assert.deepEqual(statuses, [200, 200, 200, 200, 200, 429])
})

test('discount abuse: one use per customer and the usage limit holds', async () => {
  await clearLimits()
  const first = await post('/api/orders/manual', order({ customerPhone: '70 111 222', discountCode: TEST_CODE }))
  assert.equal(first.status, 200, JSON.stringify(first.data))
  assert.ok(first.data.total < 47)

  await clearLimits()
  const again = await post('/api/orders/manual', order({ customerPhone: '70 111 222', discountCode: TEST_CODE }))
  assert.equal(again.status, 400)
  assert.match(again.data.error, /already used/)

  await clearLimits()
  const second = await post('/api/orders/manual', order({
    customerPhone: '71 222 333', customerEmail: 'other-' + TEST_EMAIL, discountCode: TEST_CODE,
  }))
  assert.equal(second.status, 200)

  await clearLimits()
  const third = await post('/api/orders/manual', order({
    customerPhone: '76 333 444', customerEmail: 'third-' + TEST_EMAIL, discountCode: TEST_CODE,
  }))
  assert.equal(third.status, 400)
  assert.match(third.data.error, /usage limit/)
  const used = await db.query('select "usedCount" from "DiscountCode" where code = $1', [TEST_CODE])
  assert.equal(used.rows[0].usedCount, 2)
})

test('IDOR: another person\'s order cannot be read', async () => {
  const any = await db.query(`select id from "Order" where "customerEmail" = $1 limit 1`, [TEST_EMAIL])
  const id = any.rows[0].id
  const direct = await fetch(`${BASE}/api/orders/${id}`)
  assert.equal(direct.status, 401)
  await clearLimits()
  const track = await post('/api/orders/track', { orderId: id, email: 'someone-else@example.com' })
  assert.equal(track.status, 404)
  const list = await fetch(`${BASE}/api/admin/orders`)
  assert.equal(list.status, 401)
})

test('order status can only be changed by the admin', async () => {
  const any = await db.query(`select id from "Order" where "customerEmail" = $1 limit 1`, [TEST_EMAIL])
  const res = await fetch(`${BASE}/api/orders/${any.rows[0].id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'DELIVERED', paymentStatus: 'PAID' }),
  })
  assert.equal(res.status, 401)
})

test('admin password reset does not reveal which e-mails are admins', async () => {
  await clearLimits()
  const r = await post('/api/admin/send-code', { email: 'nobody-here@example.com', username: 'x', purpose: 'reset' })
  assert.equal(r.status, 200)
  assert.equal(typeof r.data.token, 'string')
})

test('reviews: malformed input is refused', async () => {
  await clearLimits()
  const r = await post('/api/reviews/submit', {
    productSlug: '<script>', authorName: { $ne: null }, authorEmail: 'x', rating: 99, title: 't', body: 'b',
  })
  assert.equal(r.status, 400)
})

test('card payments switched off: no Stripe payment can be started', async () => {
  const s = await (await fetch(BASE + '/api/settings')).json()
  if (s.paymentEnabled !== 'false') return // only meaningful while card payments are off
  await clearLimits()
  const r = await post('/api/payment/intent', {
    customerName: 'X', customerEmail: TEST_EMAIL, cartItems: [{ productId: SERUM, quantity: 1 }],
  })
  assert.equal(r.status, 403)
})

test('payout bank details are not in the public settings', async () => {
  const s = await (await fetch(BASE + '/api/settings')).json()
  assert.deepEqual(Object.keys(s).filter((k) => k.startsWith('payout')), [])
})
