import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { readOrderToken } from '@/lib/order-links'
import ReviewForm from './ReviewForm'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Your review · CELLAVIVA LAB', robots: { index: false, follow: false } }

/** The page a review request links to: one star rating and comment per product in the order. */
export default async function ReviewPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ stop?: string }> }) {
  const { token } = await params
  const orderId = await readOrderToken('review', token)
  if (!orderId) notFound()
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { customerName: true, customerEmail: true, lineItems: { select: { product: { select: { slug: true, title: true, images: true } } } } },
  })
  if (!order) notFound()
  const delivery = await prisma.orderDelivery.findUnique({ where: { orderId }, select: { lang: true } }).catch(() => null)
  const email = (order.customerEmail || `order-${orderId}@reviews.cellavivalab.com`).trim().toLowerCase()
  const seen = new Set<string>()
  const products = order.lineItems.map((l) => l.product).filter((p) => !seen.has(p.slug) && seen.add(p.slug))
  const done = new Set((await prisma.review.findMany({ where: { authorEmail: email, productSlug: { in: products.map((p) => p.slug) } }, select: { productSlug: true } })).map((r) => r.productSlug))
  return (
    <ReviewForm
      token={token}
      lang={delivery?.lang === 'ar' ? 'ar' : 'en'}
      name={order.customerName.split(/\s+/)[0] || order.customerName}
      stop={(await searchParams).stop === '1'}
      products={products.map((p) => ({ slug: p.slug, title: p.title, image: p.images?.[0] ?? null, done: done.has(p.slug) }))}
    />
  )
}
