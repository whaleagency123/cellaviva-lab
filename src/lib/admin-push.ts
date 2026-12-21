import 'server-only'
import webpush from 'web-push'
import { prisma } from './prisma'
import { ensureAdminTables } from './admin-tables'
import { paymentKind } from './order-status'

/**
 * Push notifications to the admins' phones (the installed admin app or a browser).
 * The signing keys (VAPID) are made once and kept in the private settings, so
 * nothing has to be set up in Vercel.
 */

const KEY = 'adminPush:vapid' // private: settings route hides "adminPush:"
type Vapid = { publicKey: string; privateKey: string }

export async function getVapid(): Promise<Vapid> {
  const row = await prisma.storeSettings.findUnique({ where: { key: KEY } })
  if (row) return JSON.parse(row.value) as Vapid
  const keys = webpush.generateVAPIDKeys()
  // Two first calls at once: only one pair is kept, both use it.
  await prisma.storeSettings.create({ data: { key: KEY, value: JSON.stringify(keys) } }).catch(() => undefined)
  const kept = await prisma.storeSettings.findUnique({ where: { key: KEY } })
  return JSON.parse(kept!.value) as Vapid
}

export type PushMessage = { title: string; body: string; url: string; tag?: string }

/** Admins allowed to see orders: super admins and anyone with the "orders" right. */
async function orderAdminIds() {
  const admins = await prisma.adminUser.findMany({ select: { id: true, role: true, permissions: true } })
  return admins.filter((a) => {
    if (a.role === 'super_admin') return true
    try { return (JSON.parse(a.permissions) as string[]).includes('orders') } catch { return false }
  }).map((a) => a.id)
}

/** Send to the given admins' devices; devices that are gone are removed. */
export async function pushToAdmins(adminIds: string[], msg: PushMessage) {
  if (!(await ensureAdminTables()) || !adminIds.length) return { sent: 0, failed: 0 }
  const subs = await prisma.adminPushSubscription.findMany({ where: { adminId: { in: adminIds } } })
  if (!subs.length) return { sent: 0, failed: 0 }
  const vapid = await getVapid()
  const payload = JSON.stringify(msg)
  let sent = 0, failed = 0
  await Promise.all(subs.map(async (s) => {
    try {
      await webpush.sendNotification(
        { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        payload,
        { vapidDetails: { subject: 'mailto:info@cellavivalab.com', publicKey: vapid.publicKey, privateKey: vapid.privateKey }, TTL: 60 * 60 * 24, urgency: 'high' },
      )
      sent++
      await prisma.adminPushSubscription.update({ where: { id: s.id }, data: { lastOkAt: new Date() } }).catch(() => undefined)
    } catch (e) {
      failed++
      const code = (e as { statusCode?: number }).statusCode
      if (code === 404 || code === 410) await prisma.adminPushSubscription.delete({ where: { id: s.id } }).catch(() => undefined)
      else console.error('[admin-push]', code ?? (e instanceof Error ? e.message : e))
    }
  }))
  return { sent, failed }
}

const money = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

/** "New order" on every order admin's phone, once per order. */
export async function notifyNewOrder(orderId: string) {
  try {
    if (!(await ensureAdminTables())) return
    const claimed = await prisma.adminPushSent.create({ data: { orderId } }).then(() => true).catch(() => false)
    if (!claimed) return
    const o = await prisma.order.findUnique({
      where: { id: orderId },
      select: { id: true, total: true, customerName: true, stripePaymentId: true, shippingAddress: true, lineItems: { select: { quantity: true } } },
    })
    if (!o) return
    const kind = paymentKind(o.stripePaymentId)
    if (kind === 'admin') return // typed in by an admin, no need to ping the team
    const items = o.lineItems.reduce((n, l) => n + l.quantity, 0)
    const pay = kind === 'cod' ? 'cash on delivery' : kind === 'whish' ? 'Whish' : 'paid by card'
    const city = (o.shippingAddress as { city?: string } | null)?.city
    await pushToAdmins(await orderAdminIds(), {
      title: `New order · ${money(o.total)}`,
      body: `${o.customerName}${city ? `, ${city}` : ''} · ${items} item${items === 1 ? '' : 's'} · ${pay}`,
      url: '/admin/delivery',
      tag: `order-${o.id}`,
    })
  } catch (e) {
    console.error('[admin-push] new order', e instanceof Error ? e.message : e)
  }
}

/** Run after the response is out, so the customer never waits for it. */
export async function notifyNewOrderLater(orderId: string) {
  const run = () => notifyNewOrder(orderId)
  try {
    const { after } = await import('next/server')
    after(run)
  } catch {
    void run()
  }
}
