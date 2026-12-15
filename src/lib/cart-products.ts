import { prisma } from '@/lib/prisma'

/**
 * Cart items carry the product id they were added with. Some storefront
 * sections show built-in fallback products (e.g. `featured-stemuvita`) whose
 * ids are not in the database, so look those up by slug instead and return
 * the cart with the real database ids.
 */
export async function resolveCartProductIds<T extends { productId: string; slug?: string | null }>(items: T[]): Promise<T[]> {
  const ids = items.map(i => i.productId)
  const found = await prisma.product.findMany({ where: { id: { in: ids } }, select: { id: true } })
  const known = new Set(found.map(p => p.id))
  const missingSlugs = items.filter(i => !known.has(i.productId) && i.slug).map(i => i.slug as string)
  if (missingSlugs.length === 0) return items
  const bySlug = await prisma.product.findMany({ where: { slug: { in: missingSlugs } }, select: { id: true, slug: true } })
  const slugToId = Object.fromEntries(bySlug.map(p => [p.slug, p.id]))
  return items.map(i => (!known.has(i.productId) && i.slug && slugToId[i.slug]) ? { ...i, productId: slugToId[i.slug] } : i)
}
