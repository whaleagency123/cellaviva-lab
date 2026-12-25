import { CATALOG, COLLECTION_ORDER } from '@/lib/catalog'
import type { StoreSettings } from '@/types'

export const SITE_URL = process.env.NEXTAUTH_URL ?? 'https://www.cellavivalab.com'

/** JSON for a script tag: "<" is escaped so text can never close the tag. */
export function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c')
}

/** Cuts a text for a search result at a word, never in the middle of one. */
export function metaText(text: string, max = 158): string {
  const s = text.replace(/\s+/g, ' ').trim()
  if (s.length <= max) return s
  return s.slice(0, s.lastIndexOf(' ', max - 1)).replace(/[\s,;:–—-]+$/, '') + '…'
}

type Facts = Pick<StoreSettings, 'storeEmail' | 'storePhone' | 'socialInstagram' | 'socialFacebook' | 'socialTikTok'>

/** Who runs this shop, for Google and AI search. Contact and profiles come from Admin → Settings. */
export function organizationSchema(s: Facts) {
  const id = `${SITE_URL}/#organization`
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': id,
        name: 'CELLAVIVA LAB',
        alternateName: ['CELLAVIVA', 'Cellaviva Lab', 'Stemuvita', 'ستيموفيتا'],
        url: SITE_URL,
        logo: `${SITE_URL}/favicon-96.png`,
        description: 'Hair care brand from Saida, Lebanon. Maker of Stemuvita: plant-based hair care with grape stem cells, exosomes and peptides.',
        email: s.storeEmail,
        telephone: s.storePhone,
        address: { '@type': 'PostalAddress', addressLocality: 'Saida', addressCountry: 'LB' },
        sameAs: [s.socialInstagram, s.socialFacebook, s.socialTikTok].filter(Boolean),
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: SITE_URL,
        name: 'CELLAVIVA LAB',
        inLanguage: ['en', 'ar'],
        publisher: { '@id': id },
      },
    ],
  }
}

export function articleSchema(p: { slug: string; title: string; excerpt: string; createdAt: string | Date }) {
  const url = `${SITE_URL}/blog/${p.slug}`
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: p.title,
    description: p.excerpt,
    url,
    mainEntityOfPage: url,
    image: `${SITE_URL}/og?title=${encodeURIComponent(p.title)}`,
    datePublished: new Date(p.createdAt).toISOString(),
    author: { '@id': `${SITE_URL}/#organization`, '@type': 'Organization', name: 'CELLAVIVA LAB', url: SITE_URL },
    publisher: { '@id': `${SITE_URL}/#organization`, '@type': 'Organization', name: 'CELLAVIVA LAB' },
  }
}

export function collectionSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'The Stemuvita Collection',
    itemListElement: COLLECTION_ORDER.map((slug, i) => ({
      '@type': 'ListItem', position: i + 1, name: CATALOG[slug]?.title.en, url: `${SITE_URL}/products/${slug}`,
    })),
  }
}
