import type { Metadata } from 'next'
import { prisma } from '@/lib/prisma'
import { CATALOG, FALLBACK_PRODUCTS, sortCollection } from '@/lib/catalog'
import type { Product } from '@/types'
import { CollectionView } from './CollectionView'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'The Collection',
  description: 'Shop the Stemuvita™ collection: Restore & Growth Shampoo, Leave-In Mask and the new Growth Hair Serum — available for pre-order.',
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>
}) {
  const { q } = await searchParams
  const query = (q ?? '').toLowerCase().trim()

  const [dbProducts, comingSoonProducts] = await Promise.all([
    prisma.product.findMany({
      where: { active: true },
      orderBy: [{ featured: 'desc' }, { createdAt: 'asc' }],
    }).catch(() => []),
    prisma.product.findMany({
      where: { active: false, comingSoon: true },
      orderBy: { createdAt: 'desc' },
    }).catch(() => []),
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
  const products = sortCollection(source).filter(p => !query || matches(p))

  return (
    <CollectionView
      products={products}
      teasers={JSON.parse(JSON.stringify(comingSoonProducts)) as Product[]}
      query={q ?? ''}
    />
  )
}
