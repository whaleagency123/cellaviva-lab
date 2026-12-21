import 'server-only'
import { prisma } from './prisma'
import { ensureAdminTables } from './admin-tables'
import { paymentKind } from './order-status'
import { getStockOverview } from './stock-alerts'
import { getBatchOverview } from './batches'
import { DEFAULT_SETTINGS } from './settings'
import { emailConfigured, escapeHtml, sendAdminEmail, wrapAdminEmail } from './email'

/**
 * A short e-mail every morning: yesterday's sales (Beirut time) compared with the day
 * before and the same day last week, plus what needs doing today. Sent once a day,
 * after the chosen hour, started by the daily cron or by shop traffic.
 */

export const REPORT_KEY = 'dailyReport:config'
const SENT_KEY = 'dailyReport:lastSent'
export type ReportConfig = { enabled: boolean; hour: number; emails: string[] }
export const DEFAULT_REPORT: ReportConfig = { enabled: true, hour: 8, emails: [] }
const TZ = 'Asia/Beirut'
const DAY = 86_400_000
const SITE = 'https://www.cellavivalab.com'

export async function getReportConfig(): Promise<ReportConfig> {
  const row = await prisma.storeSettings.findUnique({ where: { key: REPORT_KEY } })
  try {
    const v = row ? (JSON.parse(row.value) as Partial<ReportConfig>) : {}
    return {
      enabled: typeof v.enabled === 'boolean' ? v.enabled : DEFAULT_REPORT.enabled,
      hour: Number.isInteger(v.hour) && v.hour! >= 0 && v.hour! <= 23 ? v.hour! : DEFAULT_REPORT.hour,
      emails: Array.isArray(v.emails) ? v.emails.filter((e) => typeof e === 'string') : [],
    }
  } catch {
    return DEFAULT_REPORT
  }
}

async function recipients(cfg: ReportConfig) {
  if (cfg.emails.length) return cfg.emails
  const row = await prisma.storeSettings.findUnique({ where: { key: 'storeEmail' } })
  return [row?.value || DEFAULT_SETTINGS.storeEmail]
}

function beirut(at: number) {
  const p = new Intl.DateTimeFormat('en-US', { timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date(at))
  const g = (t: string) => Number(p.find((x) => x.type === t)?.value)
  return { ymd: `${g('year')}-${String(g('month')).padStart(2, '0')}-${String(g('day')).padStart(2, '0')}`, hour: g('hour'), offsetMin: (Date.UTC(g('year'), g('month') - 1, g('day'), g('hour'), g('minute')) - Math.floor(at / 60000) * 60000) / 60000 }
}
/** Start of a Beirut calendar day as a UTC timestamp. */
function dayStart(ymd: string) {
  const guess = Date.parse(ymd + 'T00:00:00Z')
  return guess - beirut(guess - 3 * 3600_000).offsetMin * 60000
}
const shift = (ymd: string, n: number) => new Date(Date.parse(ymd + 'T00:00:00Z') + n * DAY).toISOString().slice(0, 10)
const money = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const r2 = (n: number) => Math.round(n * 100) / 100

type Sale = { id: string; total: number; createdAt: Date; customerEmail: string; customerPhone: string | null; stripePaymentId: string | null; lineItems: { productId: string; quantity: number; price: number; product: { title: string } | null }[] }
const isSale = { status: { not: 'CANCELLED' as const }, paymentStatus: { notIn: ['REFUNDED' as const, 'FAILED' as const] } }

/** The numbers for one Beirut day (default: yesterday). */
export async function buildReport(ymd?: string) {
  await ensureAdminTables()
  const day = ymd ?? shift(beirut(Date.now()).ymd, -1)
  const from = dayStart(shift(day, -7)), to = dayStart(shift(day, 1))
  const orders: Sale[] = await prisma.order.findMany({
    where: { createdAt: { gte: new Date(from), lt: new Date(to) }, ...isSale },
    select: { id: true, total: true, createdAt: true, customerEmail: true, customerPhone: true, stripePaymentId: true, lineItems: { select: { productId: true, quantity: true, price: true, product: { select: { title: true } } } } },
  })
  const on = (d: string) => orders.filter((o) => o.createdAt.getTime() >= dayStart(d) && o.createdAt.getTime() < dayStart(shift(d, 1)))
  const sum = (list: Sale[]) => r2(list.reduce((s, o) => s + o.total, 0))
  const today = on(day), prev = on(shift(day, -1)), lastWeek = on(shift(day, -7))
  const week = Array.from({ length: 7 }, (_, i) => { const d = shift(day, i - 6); return { day: d, revenue: sum(on(d)), orders: on(d).length } })

  const byMethod: Record<string, { orders: number; revenue: number }> = {}
  for (const o of today) { const k = paymentKind(o.stripePaymentId); byMethod[k] ??= { orders: 0, revenue: 0 }; byMethod[k].orders++; byMethod[k].revenue = r2(byMethod[k].revenue + o.total) }
  const prod = new Map<string, { title: string; units: number; revenue: number }>()
  for (const o of today) for (const l of o.lineItems) { const p = prod.get(l.productId) ?? { title: l.product?.title ?? 'Product', units: 0, revenue: 0 }; p.units += l.quantity; p.revenue = r2(p.revenue + l.quantity * l.price); prod.set(l.productId, p) }

  // New vs returning: has the e-mail or phone bought before this day?
  const emails = [...new Set(today.map((o) => o.customerEmail.toLowerCase()))]
  const phones = [...new Set(today.map((o) => o.customerPhone).filter(Boolean) as string[])]
  const earlier = await prisma.order.findMany({ where: { createdAt: { lt: new Date(dayStart(day)) }, ...isSale, OR: [{ customerEmail: { in: emails, mode: 'insensitive' } }, { customerPhone: { in: phones } }] }, select: { customerEmail: true, customerPhone: true } })
  const seen = new Set([...earlier.map((e) => e.customerEmail.toLowerCase()), ...earlier.map((e) => e.customerPhone).filter(Boolean) as string[]])
  const returning = today.filter((o) => seen.has(o.customerEmail.toLowerCase()) || (o.customerPhone && seen.has(o.customerPhone))).length

  const [visitors, toShip, codOpen, openReturns, carts, stock, batches] = await Promise.all([
    prisma.analyticsEvent.findMany({ where: { createdAt: { gte: new Date(dayStart(day)), lt: new Date(to) } }, distinct: ['visitor'], select: { visitor: true } }).then((v) => v.length).catch(() => 0),
    prisma.order.count({ where: { status: { in: ['PENDING', 'PROCESSING'] }, paymentStatus: { notIn: ['FAILED', 'REFUNDED'] } } }),
    prisma.order.findMany({ where: { status: { not: 'CANCELLED' }, paymentStatus: 'PENDING', stripePaymentId: { startsWith: 'COD-' } }, select: { total: true, status: true } }),
    prisma.orderReturn.count({ where: { status: { in: ['REQUESTED', 'APPROVED'] } } }).catch(() => 0),
    prisma.abandonedCart.findMany({ where: { status: 'open', createdAt: { gte: new Date(dayStart(day)), lt: new Date(to) } }, select: { value: true } }).catch(() => []),
    getStockOverview().catch(() => []),
    getBatchOverview().catch(() => null),
  ])
  const delivered = codOpen.filter((o) => o.status === 'DELIVERED')
  return {
    day,
    revenue: sum(today), orders: today.length, aov: today.length ? r2(sum(today) / today.length) : 0,
    prevRevenue: sum(prev), lastWeekRevenue: sum(lastWeek), week,
    byMethod, topProducts: [...prod.values()].sort((a, b) => b.units - a.units).slice(0, 5),
    newCustomers: today.length - returning, returning, visitors,
    conversion: visitors ? Math.round((today.length / visitors) * 1000) / 10 : null,
    todo: {
      toShip, openReturns,
      cashWithCouriers: r2(delivered.reduce((s, o) => s + o.total, 0)), cashWithCouriersOrders: delivered.length,
      abandoned: carts.length, abandonedValue: r2(carts.reduce((s, c) => s + c.value, 0)),
      expiring: (batches?.attention ?? []).map((b) => ({ title: b.productTitle, code: b.code, units: b.left, expiresOn: b.expiresOn!, expired: b.status === 'expired' })),
      lowStock: stock.filter((s) => s.level === 'low' || s.level === 'out').map((s) => ({ title: s.title, stock: s.stock, level: s.level })),
    },
  }
}
export type Report = Awaited<ReturnType<typeof buildReport>>

function change(now: number, before: number) {
  if (!before) return now ? '<span style="color:#1F8A4C">new</span>' : '–'
  const p = Math.round(((now - before) / before) * 100)
  return `<span style="color:${p >= 0 ? '#1F8A4C' : '#B3261E'}">${p >= 0 ? '▲' : '▼'} ${Math.abs(p)}%</span>`
}

/** The e-mail: subject and HTML body. */
export function renderReport(r: Report) {
  const dayName = new Date(r.day + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
  const METHOD: Record<string, string> = { cod: 'Cash on delivery', whish: 'Whish', card: 'Card', admin: 'Manual', other: 'Other' }
  const max = Math.max(1, ...r.week.map((w) => w.revenue))
  const cell = 'padding:8px 0;border-bottom:1px solid #eee'
  const todo = [
    r.todo.toShip && `<b>${r.todo.toShip}</b> order${r.todo.toShip > 1 ? 's' : ''} to pack and send`,
    r.todo.cashWithCouriersOrders && `<b>${money(r.todo.cashWithCouriers)}</b> cash with couriers (${r.todo.cashWithCouriersOrders} delivered order${r.todo.cashWithCouriersOrders > 1 ? 's' : ''})`,
    r.todo.openReturns && `<b>${r.todo.openReturns}</b> return${r.todo.openReturns > 1 ? 's' : ''} waiting for a decision`,
    r.todo.abandoned && `<b>${r.todo.abandoned}</b> unfinished checkout${r.todo.abandoned > 1 ? 's' : ''} yesterday worth ${money(r.todo.abandonedValue)}`,
    ...r.todo.expiring.map((b) => `<b>${escapeHtml(b.title)}</b>${b.code ? ` (batch ${escapeHtml(b.code)})` : ''}: ${b.units} units ${b.expired ? '<span style="color:#B3261E">expired</span> – write them off' : `expire ${b.expiresOn}`}`),
    ...r.todo.lowStock.map((s) => `<b>${escapeHtml(s.title)}</b>: ${s.level === 'out' ? '<span style="color:#B3261E">sold out</span>' : `${s.stock} left`}`),
  ].filter(Boolean)
  const subject = `CELLAVIVA · ${dayName}: ${money(r.revenue)} from ${r.orders} order${r.orders === 1 ? '' : 's'}`
  const body = `
    <p style="margin:0;color:#777;font-size:13px;text-transform:uppercase;letter-spacing:.08em">Daily report · ${escapeHtml(dayName)}</p>
    <table width="100%" cellpadding="0" cellspacing="0" style="margin:14px 0 6px"><tr>
      <td style="width:50%;vertical-align:top"><p style="margin:0;color:#777;font-size:12px">Revenue</p><p style="margin:2px 0 0;font-size:30px;font-weight:800;color:#10231A">${money(r.revenue)}</p></td>
      <td style="width:25%;vertical-align:top"><p style="margin:0;color:#777;font-size:12px">Orders</p><p style="margin:2px 0 0;font-size:22px;font-weight:700;color:#10231A">${r.orders}</p></td>
      <td style="width:25%;vertical-align:top"><p style="margin:0;color:#777;font-size:12px">Avg. order</p><p style="margin:2px 0 0;font-size:22px;font-weight:700;color:#10231A">${money(r.aov)}</p></td>
    </tr></table>
    <p style="margin:0 0 18px;font-size:13px;color:#555">${change(r.revenue, r.prevRevenue)} vs the day before (${money(r.prevRevenue)}) · ${change(r.revenue, r.lastWeekRevenue)} vs same day last week (${money(r.lastWeekRevenue)})</p>

    <table width="100%" cellpadding="0" cellspacing="0" style="font-size:13px;color:#10231A">
      <tr><td style="${cell}">Visitors</td><td style="${cell};text-align:right">${r.visitors}${r.conversion !== null ? ` · ${r.conversion}% bought` : ''}</td></tr>
      <tr><td style="${cell}">Customers</td><td style="${cell};text-align:right">${r.newCustomers} new · ${r.returning} returning</td></tr>
      ${Object.entries(r.byMethod).map(([k, v]) => `<tr><td style="${cell}">${METHOD[k] ?? k}</td><td style="${cell};text-align:right">${v.orders} · ${money(v.revenue)}</td></tr>`).join('')}
    </table>

    ${r.topProducts.length ? `<h3 style="margin:22px 0 6px;font-size:15px;color:#10231A">Best sellers</h3>
    <table width="100%" cellpadding="0" cellspacing="0" style="font-size:13px;color:#10231A">${r.topProducts.map((p) => `<tr><td style="${cell}">${escapeHtml(p.title)}</td><td style="${cell};text-align:right">${p.units}× · ${money(p.revenue)}</td></tr>`).join('')}</table>` : ''}

    <h3 style="margin:22px 0 6px;font-size:15px;color:#10231A">Last 7 days</h3>
    <table width="100%" cellpadding="0" cellspacing="0" style="font-size:12px;color:#555">${r.week.map((w) => `<tr>
      <td style="padding:3px 8px 3px 0;white-space:nowrap;width:70px">${new Date(w.day + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', timeZone: 'UTC' })}</td>
      <td style="padding:3px 0"><div style="height:10px;border-radius:5px;background:#2E5B41;width:${Math.max(2, Math.round((w.revenue / max) * 100))}%"></div></td>
      <td style="padding:3px 0 3px 8px;text-align:right;white-space:nowrap;width:110px">${money(w.revenue)} · ${w.orders}</td></tr>`).join('')}</table>

    <h3 style="margin:22px 0 6px;font-size:15px;color:#10231A">Today</h3>
    ${todo.length ? `<ul style="margin:0;padding-left:18px;font-size:13px;color:#10231A;line-height:1.8">${todo.map((t) => `<li>${t}</li>`).join('')}</ul>` : '<p style="margin:0;font-size:13px;color:#555">Nothing waiting.</p>'}

    <p style="margin:24px 0 0"><a href="${SITE}/admin" style="display:inline-block;background:#2E5B41;color:#fff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:600">Open the admin</a></p>
    <p style="margin:16px 0 0;color:#999;font-size:12px">Sent every morning. Change the time or the recipients in Admin → Daily report.</p>`
  return { subject, body, html: wrapAdminEmail(body) }
}

export async function sendReport(to?: string[], ymd?: string) {
  const cfg = await getReportConfig()
  const r = await buildReport(ymd)
  const { subject, body } = renderReport(r)
  const list = to ?? (await recipients(cfg))
  await sendAdminEmail(list, subject, body)
  return { to: list, subject, configured: emailConfigured() }
}

/** Send yesterday's report once per day, after the chosen hour (Beirut). Safe to call often. */
export async function runDailyReportIfDue(now = Date.now()) {
  const cfg = await getReportConfig()
  if (!cfg.enabled) return { sent: false, why: 'off' }
  const b = beirut(now)
  if (b.hour < cfg.hour) return { sent: false, why: 'too early' }
  // Claim today's send: only one caller wins, even when cron and traffic arrive together.
  const prev = await prisma.storeSettings.findUnique({ where: { key: SENT_KEY } })
  if (prev?.value === b.ymd) return { sent: false, why: 'already sent' }
  let won = false
  if (!prev) won = await prisma.storeSettings.create({ data: { key: SENT_KEY, value: b.ymd } }).then(() => true).catch(() => false)
  else won = (await prisma.storeSettings.updateMany({ where: { key: SENT_KEY, value: prev.value }, data: { value: b.ymd } })).count === 1
  if (!won) return { sent: false, why: 'already sent' }
  try {
    await sendReport()
    return { sent: true }
  } catch (e) {
    // Let a later call try again.
    await prisma.storeSettings.updateMany({ where: { key: SENT_KEY, value: b.ymd }, data: { value: prev?.value ?? '' } })
    console.error('[daily-report]', e instanceof Error ? e.message : e)
    return { sent: false, why: 'error' }
  }
}
