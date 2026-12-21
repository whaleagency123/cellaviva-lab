import { orderLink } from '@/lib/order-links'
import 'server-only'
import { randomUUID } from 'crypto'
import { prisma } from './prisma'
import { ensureAdminTables } from './admin-tables'

/**
 * Automatic order updates to customers over the WhatsApp Cloud API (Meta).
 *
 * Business-started WhatsApp messages must use templates approved by Meta, so
 * each event below maps to one template, created in Meta in English ("en") and
 * Arabic ("ar") under the same name. The access token and phone number id live
 * only in environment variables, never in the database.
 */

export const WA_EVENTS = ['received', 'confirmed', 'shipped', 'delivered', 'review'] as const
export type WaEvent = (typeof WA_EVENTS)[number]

export type WaConfig = {
  enabled: boolean
  events: Record<WaEvent, boolean>
  templates: Record<WaEvent, string>
}

export const WA_CONFIG_KEY = 'whatsapp:config'

export const DEFAULT_WA_CONFIG: WaConfig = {
  enabled: false,
  events: { received: true, confirmed: true, shipped: true, delivered: true, review: true },
  templates: {
    received: 'cellaviva_order_received',
    confirmed: 'cellaviva_order_confirmed',
    shipped: 'cellaviva_order_shipped',
    delivered: 'cellaviva_order_delivered',
    review: 'cellaviva_review_request',
  },
}

/** The texts to create in Meta (category "Utility"). {{n}} are filled per order. */
export const WA_TEMPLATE_TEXTS: Record<WaEvent, { en: string; ar: string; params: string[] }> = {
  received: {
    en: 'Hi {{1}}, thank you for your order {{2}} at CELLAVIVA LAB. Total: {{3}}. We will contact you shortly to confirm the delivery.',
    ar: 'مرحباً {{1}}، شكراً لطلبك {{2}} من CELLAVIVA LAB. المجموع: {{3}}. سنتواصل معك قريباً لتأكيد التوصيل.',
    params: ['Customer first name', 'Order number', 'Total'],
  },
  confirmed: {
    en: 'Hi {{1}}, your order {{2}} is confirmed and is being packed now. We will let you know when it is on the way.',
    ar: 'مرحباً {{1}}، تم تأكيد طلبك {{2}} ونقوم بتجهيزه الآن. سنخبرك عندما يصبح في الطريق.',
    params: ['Customer first name', 'Order number'],
  },
  shipped: {
    en: 'Good news {{1}}! Your order {{2}} is on the way. Delivery details: {{3}}. Please keep your phone nearby.',
    ar: 'خبر سار {{1}}! طلبك {{2}} في الطريق إليك. تفاصيل التوصيل: {{3}}. يرجى إبقاء هاتفك قريباً.',
    params: ['Customer first name', 'Order number', 'Courier and driver phone'],
  },
  delivered: {
    en: 'Hi {{1}}, your order {{2}} has been delivered. Thank you for choosing CELLAVIVA LAB! Any questions? Just reply to this message.',
    ar: 'مرحباً {{1}}، تم توصيل طلبك {{2}}. شكراً لاختيارك CELLAVIVA LAB! لأي سؤال، رد على هذه الرسالة.',
    params: ['Customer first name', 'Order number'],
  },
  review: {
    en: 'Hi {{1}}, we hope you love your order {{2}}. Would you share your opinion? It takes one minute: {{3}}',
    ar: 'مرحباً {{1}}، نأمل أن يكون طلبك {{2}} قد أعجبك. هل تشاركنا رأيك؟ يستغرق الأمر دقيقة واحدة: {{3}}',
    params: ['Customer first name', 'Order number', 'Review link'],
  },
}

/** True when the token and phone number id are set (values are never exposed). */
export function waConnected(): boolean {
  return Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID)
}

function apiUrl(): string {
  // The base can only be changed outside production (for local tests with a mock).
  const base = process.env.NODE_ENV !== 'production' && process.env.WHATSAPP_API_BASE
    ? process.env.WHATSAPP_API_BASE
    : 'https://graph.facebook.com'
  const version = process.env.WHATSAPP_API_VERSION || 'v23.0'
  return `${base.replace(/\/$/, '')}/${version}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`
}

export async function getWaConfig(): Promise<WaConfig> {
  const row = await prisma.storeSettings.findUnique({ where: { key: WA_CONFIG_KEY } })
  if (!row) return DEFAULT_WA_CONFIG
  try {
    const saved = JSON.parse(row.value) as Partial<WaConfig>
    return {
      enabled: Boolean(saved.enabled),
      events: { ...DEFAULT_WA_CONFIG.events, ...(saved.events ?? {}) },
      templates: { ...DEFAULT_WA_CONFIG.templates, ...(saved.templates ?? {}) },
    }
  } catch {
    return DEFAULT_WA_CONFIG
  }
}

/** "+96171123456" → "96171123456"; null for anything that is not a Lebanese mobile/landline. */
export function waNumber(phone: string | null | undefined): string | null {
  if (!phone) return null
  const d = phone.replace(/[^\d]/g, '')
  const local = d.startsWith('961') ? d.slice(3) : d.replace(/^0/, '')
  return /^\d{7,8}$/.test(local) ? `961${local}` : null
}

export const maskPhone = (n: string) => `…${n.slice(-3)}`
export const orderNo = (id: string) => `#${id.slice(0, 10).toUpperCase()}` // same number the customer sees at checkout and in e-mails

/** Template parameters may not hold line breaks, tabs or long runs of spaces. */
const clean = (s: string, max = 120) => s.replace(/[\r\n\t]+/g, ' ').replace(/\s{4,}/g, '   ').trim().slice(0, max) || '-'

type Prepared = { to: string; lang: 'en' | 'ar'; params: string[] }

async function prepare(orderId: string, event: WaEvent): Promise<Prepared | { skip: string }> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { id: true, customerName: true, customerPhone: true, total: true },
  })
  if (!order) return { skip: 'Order not found' }
  const delivery = await prisma.orderDelivery.findUnique({ where: { orderId } })
  if (delivery?.waOptIn === false) return { skip: 'Customer did not want WhatsApp updates' }
  const to = waNumber(order.customerPhone)
  if (!to) return { skip: 'No valid Lebanese phone number' }

  const lang: 'en' | 'ar' = delivery?.lang === 'ar' ? 'ar' : 'en'
  const first = clean(order.customerName.split(/\s+/)[0] || order.customerName, 40)
  const no = orderNo(order.id)
  let params: string[]
  if (event === 'received') {
    params = [first, no, `$${order.total.toFixed(2)}`]
  } else if (event === 'shipped') {
    const parts: string[] = []
    if (delivery?.courier) parts.push(lang === 'ar' ? `شركة التوصيل ${delivery.courier}` : `courier ${delivery.courier}`)
    if (delivery?.driverPhone) parts.push(lang === 'ar' ? `السائق ${delivery.driverPhone}` : `driver ${delivery.driverPhone}`)
    if (delivery?.tracking) parts.push(lang === 'ar' ? `رقم التتبع ${delivery.tracking}` : `tracking ${delivery.tracking}`)
    const details = parts.length ? parts.join(lang === 'ar' ? '، ' : ', ') : (lang === 'ar' ? 'مندوب التوصيل لدينا' : 'our own courier')
    params = [first, no, clean(details)]
  } else if (event === 'review') {
    params = [first, no, await orderLink('review', order.id)]
  } else {
    params = [first, no]
  }
  return { to, lang, params }
}

/** One call to the WhatsApp Cloud API. */
export async function sendTemplate(to: string, template: string, lang: 'en' | 'ar', params: string[]):
  Promise<{ ok: true; id: string | null } | { ok: false; error: string }> {
  if (!waConnected()) return { ok: false, error: 'WhatsApp is not connected' }
  try {
    const res = await fetch(apiUrl(), {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to,
        type: 'template',
        template: {
          name: template,
          language: { code: lang },
          components: params.length ? [{ type: 'body', parameters: params.map((text) => ({ type: 'text', text })) }] : [],
        },
      }),
      signal: AbortSignal.timeout(10_000),
    })
    const data = (await res.json().catch(() => ({}))) as { messages?: { id?: string }[]; error?: { message?: string; code?: number } }
    if (!res.ok) {
      const e = data.error
      return { ok: false, error: clean(`${e?.code ?? res.status}: ${e?.message ?? 'WhatsApp refused the message'}`, 300) }
    }
    return { ok: true, id: data.messages?.[0]?.id ?? null }
  } catch (err) {
    return { ok: false, error: err instanceof Error && err.name === 'TimeoutError' ? 'WhatsApp did not answer in time' : 'Could not reach WhatsApp' }
  }
}

/**
 * Send the update for this order and event, at most once. A failed message can
 * be tried again (force = admin "send again"); a sent one is never repeated.
 */
export async function notifyCustomer(orderId: string, event: WaEvent, opts: { force?: boolean } = {}):
  Promise<{ status: 'sent' | 'failed' | 'skipped' | 'off' | 'duplicate'; error?: string }> {
  try {
    const cfg = await getWaConfig()
    if (!opts.force && (!cfg.enabled || !cfg.events[event])) return { status: 'off' }
    if (!waConnected()) return { status: 'off', error: 'WhatsApp is not connected' }
    if (!(await ensureAdminTables())) return { status: 'failed', error: 'Database not ready' }

    // Claim the (order, event) pair so two requests never send twice.
    const claimed = await prisma.$queryRaw<{ id: string }[]>`
      INSERT INTO "customer_messages" ("id", "order_id", "event", "status")
      VALUES (${randomUUID()}, ${orderId}, ${event}, 'sending')
      ON CONFLICT ("order_id", "event") DO UPDATE SET "status" = 'sending', "error" = NULL, "created_at" = CURRENT_TIMESTAMP
        WHERE "customer_messages"."status" IN ('failed', 'skipped')
           OR ("customer_messages"."status" = 'sending' AND "customer_messages"."created_at" < CURRENT_TIMESTAMP - INTERVAL '10 minutes')
      RETURNING "id"`
    if (!claimed.length) return { status: 'duplicate' }
    const id = claimed[0].id

    const prep = await prepare(orderId, event)
    if ('skip' in prep) {
      await prisma.customerMessage.update({ where: { id }, data: { status: 'skipped', error: prep.skip } })
      return { status: 'skipped', error: prep.skip }
    }
    const result = await sendTemplate(prep.to, cfg.templates[event], prep.lang, prep.params)
    await prisma.customerMessage.update({
      where: { id },
      data: result.ok
        ? { status: 'sent', toMasked: maskPhone(prep.to), providerId: result.id }
        : { status: 'failed', toMasked: maskPhone(prep.to), error: result.error },
    })
    if (!result.ok) console.error('[whatsapp]', event, result.error)
    return result.ok ? { status: 'sent' } : { status: 'failed', error: result.error }
  } catch (err) {
    console.error('[whatsapp] notify failed', err instanceof Error ? err.message : err)
    return { status: 'failed', error: 'Unexpected error' }
  }
}

/**
 * Send after the response is out, so the admin or customer never waits for
 * WhatsApp. Falls back to a plain background promise outside a request.
 */
export async function notifyLater(orderId: string, event: WaEvent) {
  const run = () => notifyCustomer(orderId, event).then(() => undefined)
  try {
    const { after } = await import('next/server')
    after(run)
  } catch {
    void run()
  }
}

/** Which message, if any, a new fulfilment status triggers. */
export function eventForStatus(status: string): WaEvent | null {
  if (status === 'PROCESSING') return 'confirmed'
  if (status === 'SHIPPED') return 'shipped'
  if (status === 'DELIVERED') return 'delivered'
  return null
}

/** Store the customer's language and WhatsApp choice with the order. */
export async function saveOrderContactPrefs(orderId: string, lang: 'en' | 'ar', waOptIn: boolean) {
  if (!(await ensureAdminTables())) return
  await prisma.orderDelivery.upsert({
    where: { orderId },
    create: { orderId, lang, waOptIn },
    update: { lang, waOptIn },
  })
}
