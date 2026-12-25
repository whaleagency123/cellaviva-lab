import type { MetadataRoute } from 'next'
import { prisma } from '@/lib/prisma'
import { COLLECTION_ORDER } from '@/lib/catalog'
import { BLOG_BODY_AR } from '@/lib/blog-ar'

const BASE = process.env.NEXTAUTH_URL ?? 'https://www.cellavivalab.com'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // No lastModified here: a date that changes on every request makes Google ignore all of them.
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: BASE, changeFrequency: 'weekly',  priority: 1.0 },
    { url: `${BASE}/products`, changeFrequency: 'daily',   priority: 0.9 },
    { url: `${BASE}/blog`, changeFrequency: 'weekly',  priority: 0.7 },
    { url: `${BASE}/about`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${BASE}/contact`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${BASE}/science`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${BASE}/quiz`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${BASE}/subscribe`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${BASE}/privacy`, changeFrequency: 'yearly',  priority: 0.3 },
    { url: `${BASE}/imprint`, changeFrequency: 'yearly',  priority: 0.3 },
    { url: `${BASE}/terms`, changeFrequency: 'yearly',  priority: 0.3 },
    { url: `${BASE}/returns`, changeFrequency: 'yearly',  priority: 0.3 },
  ]

  // Dynamic product pages
  const products = await prisma.product.findMany({
    where: { active: true },
    select: { slug: true, updatedAt: true },
  }).catch(() => [])

  // The collection pages exist even before the products are in the database.
  const productSlugs = new Map<string, Date | undefined>(COLLECTION_ORDER.map((slug) => [slug, undefined]))
  for (const p of products) productSlugs.set(p.slug, p.updatedAt)

  const productRoutes: MetadataRoute.Sitemap = [...productSlugs].map(([slug, updatedAt]) => ({
    url:              `${BASE}/products/${slug}`,
    lastModified:     updatedAt,
    changeFrequency:  'weekly',
    priority:         0.8,
  }))

  // Dynamic blog posts
  const posts = await prisma.blogPost.findMany({
    where: { published: true },
    select: { slug: true, updatedAt: true },
  }).catch(() => [])

  // Built-in articles (the ones with an Arabic version) plus any published in the admin.
  const postSlugs = new Map<string, Date>(Object.keys(BLOG_BODY_AR).map((slug) => [slug, new Date('2026-05-10')]))
  for (const p of posts) postSlugs.set(p.slug, p.updatedAt)

  const blogRoutes: MetadataRoute.Sitemap = [...postSlugs].map(([slug, updatedAt]) => ({
    url:             `${BASE}/blog/${slug}`,
    lastModified:    updatedAt,
    changeFrequency: 'monthly',
    priority:        0.6,
  }))

  return [...staticRoutes, ...productRoutes, ...blogRoutes]
}
