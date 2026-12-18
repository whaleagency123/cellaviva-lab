import 'server-only'
import { prisma } from '@/lib/prisma'
import { FALLBACK_PRODUCTS } from '@/lib/catalog'
import { DEFAULT_SETTINGS } from '@/lib/defaults'

/**
 * Brings the store's products in line with the Stemuvita collection in the
 * code (shampoo, leave-in mask, serum pre-order, Duo set):
 * - products are matched by slug and created or updated (title, text,
 *   prices, images, stock from the packing list, status)
 * - the Duo set points at the real ids of shampoo and mask
 * - every other product is hidden (active = false), never deleted, so old
 *   orders keep their products
 * Meant to be run once after switching to the new collection: it resets
 * the stock of the four products to the packing-list numbers.
 */
/**
 * Saved store settings that are kept: real account data and integrations.
 * Everything else that the website's texts and design read (hero, menu,
 * banner, sections, colours, fonts, shipping threshold, footer …) is removed,
 * so the storefront shows the version built in the code again.
 */
const KEEP_SETTINGS = new Set([
  'storeEmail', 'storeVat', 'storeCommercialRegister',
  'socialInstagram', 'socialFacebook', 'socialTikTok', 'socialTwitter',
  'subscriptionsEnabled', 'checkoutShowCountry',
])
const EXTRA_RESET_KEYS = ['sfFontDisplay', 'sfFontBody', 'paymentShippingThreshold', 'paymentShippingFee', 'elementOverrides']

export async function applyStemuvitaCollection(): Promise<{ changed: string[]; hidden: number; settingsReset: number }> {
  const base = FALLBACK_PRODUCTS.filter((p) => !p.isBundle)
  const bundles = FALLBACK_PRODUCTS.filter((p) => p.isBundle)
  const slugs = FALLBACK_PRODUCTS.map((p) => p.slug)
  const idBySlug: Record<string, string> = {}
  const fallbackSlugById = Object.fromEntries(FALLBACK_PRODUCTS.map((p) => [p.id, p.slug]))

  const result = await prisma.$transaction(async (tx) => {
    const changed: string[] = []
    for (const p of [...base, ...bundles]) {
      const bundleProductIds = p.isBundle
        ? (p.bundleProductIds || []).map((id) => idBySlug[fallbackSlugById[id]]).filter(Boolean)
        : []
      if (p.isBundle && bundleProductIds.length !== (p.bundleProductIds || []).length) {
        throw new Error(`Bundle ${p.slug}: products inside are missing`)
      }
      const data = {
        title: p.title,
        description: p.description,
        price: p.price,
        salePrice: p.salePrice ?? null,
        stock: p.isBundle ? 0 : p.stock,
        images: p.images,
        featured: Boolean(p.featured),
        active: p.active,
        comingSoon: Boolean(p.comingSoon),
        isBundle: Boolean(p.isBundle),
        bundleProductIds,
      }
      const saved = await tx.product.upsert({ where: { slug: p.slug }, update: data, create: { slug: p.slug, ...data } })
      idBySlug[p.slug] = saved.id
      changed.push(p.slug)
    }
    const hidden = await tx.product.updateMany({
      where: { slug: { notIn: slugs }, OR: [{ active: true }, { featured: true }, { comingSoon: true }] },
      data: { active: false, featured: false, comingSoon: false },
    })
    const resetKeys = [...Object.keys(DEFAULT_SETTINGS).filter((k) => !KEEP_SETTINGS.has(k)), ...EXTRA_RESET_KEYS]
    const reset = await tx.storeSettings.deleteMany({ where: { key: { in: resetKeys } } })
    // Hide (not delete) sections built in the old page builder: they still carry the old texts.
    const cs = await tx.storeSettings.findUnique({ where: { key: 'customSections' } })
    let sectionsHidden = 0
    if (cs) {
      try {
        const list = JSON.parse(cs.value) as { visible?: boolean }[]
        if (Array.isArray(list)) {
          sectionsHidden = list.filter((x) => x.visible).length
          await tx.storeSettings.update({ where: { key: 'customSections' }, data: { value: JSON.stringify(list.map((x) => ({ ...x, visible: false }))) } })
        }
      } catch { /* leave unreadable data untouched */ }
    }
    return { changed, hidden: hidden.count, settingsReset: reset.count + sectionsHidden }
  })

  return result
}
