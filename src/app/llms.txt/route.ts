import { prisma } from '@/lib/prisma'
import { CATALOG, COLLECTION_ORDER, FALLBACK_PRODUCTS, isPreOrder } from '@/lib/catalog'
import { BLOG_BODY_AR } from '@/lib/blog-ar'
import { getStoreSettings } from '@/lib/settings'
import { SITE_URL } from '@/lib/structured-data'

/** Titles of the built-in articles; articles written in the admin bring their own. */
const ARTICLE_TITLES: Record<string, string> = {
  'why-hair-falls-out': 'Why Is My Hair Falling Out? The 6 Most Common Causes',
  'plant-stem-cells-hair-growth': 'Grape Stem Cells, Exosomes & Peptides: The Science Behind Stemuvita',
  'complete-scalp-routine': 'The Complete Stemuvita Routine: Shampoo, Leave-In Mask & Growth Serum',
}

export const dynamic = 'force-dynamic'

/** Short plain-text summary of the shop for AI assistants (llmstxt.org). Prices come from the database. */
export async function GET() {
  const [s, rows, posts] = await Promise.all([
    getStoreSettings(),
    prisma.product.findMany({ where: { active: true } }).catch(() => []),
    prisma.blogPost.findMany({ where: { published: true }, select: { slug: true, title: true } }).catch(() => []),
  ])

  const source = rows.length ? rows : FALLBACK_PRODUCTS
  const products = COLLECTION_ORDER.flatMap((slug) => {
    const p = source.find((x) => x.slug === slug)
    if (!p) return []
    const size = CATALOG[slug]?.size?.en
    const facts = [size, `$${Number(p.salePrice ?? p.price)}`, isPreOrder(p) ? 'pre-order' : ''].filter(Boolean).join(', ')
    return [`- [${p.title}](${SITE_URL}/products/${slug}): ${facts}. ${p.description}`]
  })

  const titles = new Map<string, string>(Object.keys(BLOG_BODY_AR).map((slug) => [slug, ARTICLE_TITLES[slug] ?? slug.replace(/-/g, ' ')]))
  for (const p of posts) titles.set(p.slug, p.title)
  const articles = [...titles].map(([slug, title]) => `- [${title}](${SITE_URL}/blog/${slug})`)

  const text = [
    '# CELLAVIVA LAB',
    '',
    '> Hair care brand from Saida, Lebanon. Maker of Stemuvita (Arabic: ستيموفيتا), plant-based hair care with grape stem cells, exosomes and peptides.',
    '',
    `- Sold online at ${SITE_URL}, in English and Arabic`,
    '- Formulas are 97% plant-based and sulfate-free',
    `- Contact: ${s.storeEmail}, phone and WhatsApp ${s.storePhone}`,
    '- Cosmetic products, not medicines; they do not replace medical advice',
    '',
    '## Products',
    '',
    ...products,
    '',
    '## About the brand',
    '',
    `- [The Science](${SITE_URL}/science): the three actives and the study results`,
    `- [About](${SITE_URL}/about): the company`,
    `- [Hair quiz](${SITE_URL}/quiz): find a routine`,
    `- [Returns](${SITE_URL}/returns): sealed products within 14 days`,
    `- [Contact](${SITE_URL}/contact)`,
    '',
    '## Articles',
    '',
    ...articles,
    '',
  ].join('\n')

  return new Response(text, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=0, s-maxage=3600' },
  })
}
