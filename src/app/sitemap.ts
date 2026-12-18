import type { MetadataRoute } from 'next'
import { prisma } from '@/lib/prisma'
import { COLLECTION_ORDER } from '@/lib/catalog'
import { BLOG_BODY_AR } from '@/lib/blog-ar'

const BASE = process.env.NEXTAUTH_URL ?? 'https://www.cellavivalab.com'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: BASE,              lastModified: new Date(), changeFrequency: 'weekly',  priority: 1.0 },
    { url: `${BASE}/products`, lastModified: new Date(), changeFrequency: 'daily',   priority: 0.9 },
    { url: `${BASE}/blog`,     lastModified: new Date(), changeFrequency: 'weekly',  priority: 0.7 },
    { url: `${BASE}/about`,    lastModified: new Date(), changeFrequency: 'monthly', priority: 0.5 },
    { url: `${BASE}/contact`,  lastModified: new Date(), changeFrequency: 'monthly', priority: 0.5 },
    { url: `${BASE}/science`,  lastModified: new Date(), changeFrequency: 'monthly', priority: 0.6 },
    { url: `${BASE}/quiz`,     lastModified: new Date(), changeFrequency: 'monthly', priority: 0.5 },
    { url: `${BASE}/subscribe`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.6 },
    { url: `${BASE}/privacy`,  lastModified: new Date(), changeFrequency: 'yearly',  priority: 0.3 },
    { url: `${BASE}/imprint`,  lastModified: new Date(), changeFrequency: 'yearly',  priority: 0.3 },
    { url: `${BASE}/terms`,    lastModified: new Date(), changeFrequency: 'yearly',  priority: 0.3 },
    { url: `${BASE}/returns`,  lastModified: new Date(), changeFrequency: 'yearly',  priority: 0.3 },
  ]

  // Dynamic product pages
  const products = await prisma.product.findMany({
    where: { active: true },
    select: { slug: true, updatedAt: true },
  }).catch(() => [])

  // The collection pages exist even before the products are in the database.
  const productSlugs = new Map<string, Date>(COLLECTION_ORDER.map((slug) => [slug, new Date()]))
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
