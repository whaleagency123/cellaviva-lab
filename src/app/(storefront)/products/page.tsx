import type { Metadata } from 'next'
import { prisma } from '@/lib/prisma'
import { CATALOG, FALLBACK_PRODUCTS, FALLBACK_TEASERS, sortCollection } from '@/lib/catalog'
import { firstDeal } from '@/lib/bundles'
import { getStoreSettings } from '@/lib/settings'
import { collectionSchema, jsonLd } from '@/lib/structured-data'
import type { Product } from '@/types'
import { CollectionView } from './CollectionView'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'The Collection',
  description: 'Shop the Stemuvita collection: Restore & Growth Shampoo, Leave-In Mask and the new Growth Hair Serum for pre-order — with the Conditioner coming soon.',
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>
}) {
  const { q } = await searchParams
  const query = (q ?? '').toLowerCase().trim()

  const [dbProducts, comingSoonProducts, settings] = await Promise.all([
    prisma.product.findMany({
      where: { active: true },
      orderBy: [{ featured: 'desc' }, { createdAt: 'asc' }],
    }).catch(() => []),
    prisma.product.findMany({
      where: { active: false, comingSoon: true },
      orderBy: { createdAt: 'desc' },
    }).catch(() => []),
    getStoreSettings(),
  ])

  // Without any products in the database (fresh setup), show the built-in collection.
  const source: Product[] = dbProducts.length > 0
    ? (JSON.parse(JSON.stringify(dbProducts)) as Product[])
    : FALLBACK_PRODUCTS

  // Search matches the stored text as well as the English and Arabic catalog copy.
  const matches = (p: Product) => {
    const c = CATALOG[p.slug]
    const haystack = [p.title, p.description, c?.title.en, c?.title.ar, c?.tagline.en, c?.tagline.ar]
    return haystack.some(h => h?.toLowerCase().includes(query))
  }
  // Bundles get their own "Bundle & Save" card instead of a place in the grid.
  const products = sortCollection(source).filter(p => !p.isBundle && (!query || matches(p)))
  const deal = query ? null : firstDeal(source)

  // Announced products: from the admin if any are set up, otherwise the built-in ones.
  const teasers: Product[] = comingSoonProducts.length > 0
    ? (JSON.parse(JSON.stringify(comingSoonProducts)) as Product[])
    : FALLBACK_TEASERS

  return (
    <>
      <script type="application/ld+json">{jsonLd(collectionSchema())}</script>
      <CollectionView
        products={products}
        teasers={teasers}
        deal={deal}
        query={q ?? ''}
        whatsapp={settings.storeWhatsapp || settings.storePhone}
      />
    </>
  )
}
