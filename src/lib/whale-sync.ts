import { prisma } from '@/lib/prisma'

/**
 * Reports an order to Whale OS:
 *  1. inventory (Supabase RPC `shop_sync_order`) and
 *  2. the order itself — customer, items, total, payment, status — for the
 *     E-Commerce area and the CRM (RPC `shop_upsert_order`).
 *
 * Whale OS books only the difference to what it has already booked for this
 * order, so calling this again is safe: a new order is booked as a sale, a
 * cancelled or refunded order is booked back as a return, and a repeat call
 * changes nothing. Bundles are sent as the products they contain.
 *
 * Never throws and never blocks an order: if Whale OS is not configured or not
 * reachable, the shop works as before and a note is added to the order.
 *
 * Env: WHALE_SUPABASE_URL, WHALE_SUPABASE_ANON_KEY (public), WHALE_SHOP_TOKEN (secret).
 */
type SyncLine = { slug: string; status: string; sku?: string; stock?: number }

const TIMEOUT_MS = 5000

export async function syncOrderToWhale(orderId: string): Promise<void> {
  const url = process.env.WHALE_SUPABASE_URL
  const anonKey = process.env.WHALE_SUPABASE_ANON_KEY
  const token = process.env.WHALE_SHOP_TOKEN
  if (!url || !anonKey || !token) return

  try {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: {
        id: true,
        status: true,
        paymentStatus: true,
        customerName: true,
        customerEmail: true,
        customerPhone: true,
        shippingAddress: true,
        stripePaymentId: true,
        discountCode: true,
        discountAmount: true,
        total: true,
        source: true,
        createdAt: true,
        lineItems: {
          select: {
            quantity: true,
            price: true,
            product: { select: { slug: true, title: true, isBundle: true, bundleProductIds: true } },
          },
        },
      },
    })
    if (!order) return

    // Bundles → the products they contain
    const bundleIds = order.lineItems.flatMap((li) =>
      li.product.isBundle ? li.product.bundleProductIds : [],
    )
    const bundleParts = bundleIds.length
      ? await prisma.product.findMany({ where: { id: { in: bundleIds } }, select: { id: true, slug: true } })
      : []
    const slugById = new Map(bundleParts.map((p) => [p.id, p.slug]))

    const lines: { slug: string; qty: number }[] = []
    for (const li of order.lineItems) {
      const p = li.product
      if (p.isBundle && p.bundleProductIds.length > 0) {
        for (const id of p.bundleProductIds) {
          const slug = slugById.get(id)
          if (slug) lines.push({ slug, qty: li.quantity })
        }
      } else {
        lines.push({ slug: p.slug, qty: li.quantity })
      }
    }

    const cancelled = order.status === 'CANCELLED' || order.paymentStatus === 'REFUNDED'
    const shortId = order.id.slice(0, 8).toUpperCase()

    const base = url.replace(/\/$/, '')
    const headers = {
      'Content-Type': 'application/json',
      apikey: anonKey,
      Authorization: `Bearer ${anonKey}`,
    }

    // The order for the E-Commerce area (failures here never touch the stock booking)
    const address = (order.shippingAddress ?? {}) as Record<string, unknown>
    const orderRes = await fetch(`${base}/rest/v1/rpc/shop_upsert_order`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        p_token: token,
        p_order: {
          ref: order.id,
          label: `#${shortId}`,
          customer_name: order.customerName,
          customer_email: order.customerEmail,
          customer_phone: order.customerPhone,
          address: {
            address: String(address.address ?? address.line1 ?? ''),
            city: String(address.city ?? ''),
            country: String(address.country ?? ''),
            postalCode: String(address.postalCode ?? address.postal_code ?? ''),
          },
          items: order.lineItems.map((li) => ({
            name: li.product.title,
            slug: li.product.slug,
            qty: li.quantity,
            price: li.price,
          })),
          discount_code: order.discountCode,
          discount_amount: order.discountAmount ?? 0,
          total: order.total,
          currency: 'USD',
          status: order.status.toLowerCase(),
          payment_status: order.paymentStatus.toLowerCase(),
          payment_method: paymentMethodOf(order.stripePaymentId),
          source: order.source.toLowerCase(),
          ordered_at: order.createdAt.toISOString(),
        },
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: 'no-store',
    }).catch((e: unknown) => e as Error)
    if (orderRes instanceof Error || !orderRes.ok) {
      const detail = orderRes instanceof Error
        ? orderRes.message
        : ((await orderRes.json().catch(() => null)) as { message?: string } | null)?.message ?? `HTTP ${orderRes.status}`
      await noteOnOrder(order.id, `Bestellung nicht an Whale OS gemeldet: ${detail}`)
    }

    const res = await fetch(`${base}/rest/v1/rpc/shop_sync_order`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        p_token: token,
        p_order_ref: order.id,
        p_order_label: `#${shortId}`,
        p_state: cancelled ? 'cancelled' : 'active',
        p_lines: lines,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: 'no-store',
    })

    if (!res.ok) {
      const detail = await res.json().catch(() => null) as { message?: string } | null
      await noteOnOrder(order.id, `Lager (Whale OS) nicht aktualisiert: ${detail?.message ?? `HTTP ${res.status}`}`)
      return
    }

    const data = (await res.json()) as { lines?: SyncLine[] }
    const problems = (data.lines ?? []).filter((l) => l.status !== 'ok' && l.status !== 'unchanged')
    if (problems.length) {
      const text = problems
        .map((l) =>
          l.status === 'not_enough_stock'
            ? `${l.slug}: zu wenig Bestand in Whale OS (${l.stock ?? 0})`
            : `${l.slug}: in Whale OS keinem Lagerartikel zugeordnet`,
        )
        .join('; ')
      await noteOnOrder(order.id, `Lager (Whale OS) teilweise nicht gebucht – ${text}`)
    }
  } catch (err) {
    console.warn('[whale-sync]', orderId, err instanceof Error ? err.message : err)
    await noteOnOrder(orderId, 'Lager (Whale OS) nicht erreichbar – Bestellung bitte später erneut speichern').catch(() => {})
  }
}

/** How the customer paid, read from the reference the checkout stored. */
function paymentMethodOf(ref: string | null): 'card' | 'whish' | 'cod' | 'admin' | 'other' {
  if (!ref) return 'other'
  if (ref.startsWith('COD-')) return 'cod'
  if (ref.startsWith('WHISH-')) return 'whish'
  if (ref.startsWith('ADMIN-')) return 'admin'
  if (ref.startsWith('pi_') || ref.startsWith('cs_')) return 'card'
  return 'other'
}

/** Reports every order once more — e.g. after connecting the shop to Whale OS. */
export async function syncAllOrdersToWhale(): Promise<number> {
  const orders = await prisma.order.findMany({ select: { id: true }, orderBy: { createdAt: 'asc' } })
  for (const o of orders) await syncOrderToWhale(o.id)
  return orders.length
}

async function noteOnOrder(orderId: string, text: string) {
  const current = await prisma.order.findUnique({ where: { id: orderId }, select: { notes: true } })
  if (!current) return
  const line = `${new Date().toISOString()} | ${text.slice(0, 500)}`
  await prisma.order.update({
    where: { id: orderId },
    data: { notes: current.notes ? `${current.notes}\n${line}` : line },
  })
}
