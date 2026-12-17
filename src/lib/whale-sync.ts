import { prisma } from '@/lib/prisma'

/**
 * Reports an order to the Whale OS inventory (Supabase RPC `shop_sync_order`).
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
        lineItems: {
          select: {
            quantity: true,
            product: { select: { slug: true, isBundle: true, bundleProductIds: true } },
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

    const res = await fetch(`${url.replace(/\/$/, '')}/rest/v1/rpc/shop_sync_order`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
      },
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

async function noteOnOrder(orderId: string, text: string) {
  const current = await prisma.order.findUnique({ where: { id: orderId }, select: { notes: true } })
  if (!current) return
  const line = `${new Date().toISOString()} | ${text.slice(0, 500)}`
  await prisma.order.update({
    where: { id: orderId },
    data: { notes: current.notes ? `${current.notes}\n${line}` : line },
  })
}
