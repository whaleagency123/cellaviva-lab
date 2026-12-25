import type { Metadata } from 'next'
import { prisma } from '@/lib/prisma'
import { CATALOG } from '@/lib/catalog'
import { metaText } from '@/lib/structured-data'

interface Props {
  params: Promise<{ slug: string }>
  children: React.ReactNode
}

export async function generateMetadata({ params }: Omit<Props, 'children'>): Promise<Metadata> {
  const { slug } = await params

  // Try DB first, fall back to slug-based title
  const product = await prisma.product.findUnique({
    where: { slug },
    select: { title: true, description: true, images: true },
  }).catch(() => null)

  const entry = CATALOG[slug]
  const title = product?.title ?? entry?.title.en ?? slug.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
  const description = metaText(product?.description ?? entry?.description.en ?? 'Plant-based hair care by CELLAVIVA. Scientifically proven results.')

  return {
    // The root layout's title template already appends "| CELLAVIVA".
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'website',
      images: product?.images?.[0] ? [{ url: product.images[0] }] : [],
    },
  }
}

export default function ProductLayout({ children }: Props) {
  return children
}
