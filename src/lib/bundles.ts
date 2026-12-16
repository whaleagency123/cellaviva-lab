/**
 * Bundles (e.g. the Stemuvita Duo): a product with `isBundle` whose
 * `bundleProductIds` name the products inside. Its own price is what the
 * customer pays; the saving is always worked out against the current prices of
 * the products inside, so it stays true when prices change in the admin.
 */
import type { CartItem, Product } from '@/types'

/** The products inside a bundle, looked up in `pool` (in bundle order). */
export function bundleComponents(bundle: Product, pool: Product[]): Product[] {
  const ids = bundle.bundleProductIds ?? []
  return ids.map((id) => pool.find((p) => p.id === id)).filter((p): p is Product => Boolean(p))
}

export interface BundleDeal {
  bundle: Product
  components: Product[]
  /** What the products inside cost when bought one by one. */
  separately: number
  /** What the bundle costs. */
  price: number
  savings: number
  /** Saving in whole percent of `separately`. */
  percent: number
  /** Sets available: the lowest stock among the products inside (a bundle has no stock of its own). */
  stock: number
}

/** Price and saving of a bundle, or null if its products are not all known or it saves nothing. */
export function bundleDeal(bundle: Product, pool: Product[]): BundleDeal | null {
  if (!bundle.isBundle) return null
  const components = bundleComponents(bundle, pool)
  if (components.length === 0 || components.length !== (bundle.bundleProductIds ?? []).length) return null
  const separately = components.reduce((s, p) => s + (p.salePrice ?? p.price), 0)
  const price = bundle.salePrice ?? bundle.price
  const savings = Math.round((separately - price) * 100) / 100
  if (savings <= 0) return null
  const stock = Math.min(...components.map((c) => c.stock))
  return { bundle, components, separately, price, savings, percent: Math.round((savings / separately) * 100), stock }
}

/** Bundles in `pool` that contain the given product, with their deal. */
export function dealsContaining(product: Product, pool: Product[]): BundleDeal[] {
  return pool
    .filter((p) => p.isBundle && p.active && (p.bundleProductIds ?? []).includes(product.id))
    .map((b) => bundleDeal(b, pool))
    .filter((d): d is BundleDeal => d !== null)
}

/** First bundle in `pool` that saves money, with its deal. */
export function firstDeal(pool: Product[]): BundleDeal | null {
  for (const p of pool) {
    if (!p.isBundle || !p.active) continue
    const d = bundleDeal(p, pool)
    if (d) return d
  }
  return null
}

/**
 * Cart suggestion: if the cart holds products that are inside a bundle, offer to
 * swap them for the bundle. Cart items are matched by slug, since a cart may hold
 * fallback products while `pool` comes from the database.
 *  - `complete`: every product of the bundle is in the cart → swap one of each for the bundle.
 *  - `add`: all but one are in the cart → swap them for the bundle, which adds the missing one.
 */
export interface CartUpgrade {
  deal: BundleDeal
  kind: 'complete' | 'add'
  /** Cart items to take one off each. */
  present: CartItem[]
  /** Products the bundle adds that are not in the cart yet. */
  missing: Product[]
  /** What the cart total changes by when the swap is made (negative = cheaper). */
  delta: number
}

export function cartUpgrade(items: CartItem[], pool: Product[]): CartUpgrade | null {
  for (const bundle of pool) {
    if (!bundle.isBundle || !bundle.active) continue
    const deal = bundleDeal(bundle, pool)
    if (!deal || deal.stock <= 0) continue
    const present: CartItem[] = []
    const missing: Product[] = []
    for (const c of deal.components) {
      const item = items.find((i) => i.product.slug === c.slug && i.quantity > 0)
      if (item) present.push(item)
      else missing.push(c)
    }
    if (present.length === 0 || missing.length > 1) continue
    const presentTotal = present.reduce((s, i) => s + (i.product.salePrice ?? i.product.price), 0)
    return {
      deal,
      kind: missing.length === 0 ? 'complete' : 'add',
      present,
      missing,
      delta: Math.round((deal.price - presentTotal) * 100) / 100,
    }
  }
  return null
}
