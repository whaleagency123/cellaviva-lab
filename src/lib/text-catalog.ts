import 'server-only'
import { createHash } from 'crypto'
import { prisma } from './prisma'
import { fetchStoreSettings } from './settings'
import { DEFAULT_SETTINGS } from './defaults'
import { CATALOG } from './catalog'
import { BLOG_BODY_AR } from './blog-ar'
import { LEGAL_PLACEHOLDERS, privacyDoc, returnsDoc, termsDoc, type LegalDoc } from './legal'
import { AR_DICT } from './i18n/ar-dict'
import { COPYRIGHT_AR, NAV_MESSAGE_KEYS, STORE_TAGLINE_AR } from './i18n/fixed-ar'
import { NO_OVERRIDES, type TextOverrides } from './i18n/texts'
import inline from './i18n/text-catalog.json'
import arMessages from '../../messages/ar.json'
import type { StoreSettings } from '@/types'

/**
 * The list behind Admin → Texts: every text of the storefront with its English
 * and Arabic wording and where a change is saved.
 *
 * Texts from the code are saved in the `textOverrides` setting. English texts
 * that already live in the database (store settings, products, blog posts) are
 * written back there, so the other admin pages show the same wording.
 */

export const TEXT_GROUPS: { id: string; label: string; section: string }[] = [
  { id: 'hero', label: 'Hero (top of home page)', section: 'Home page' },
  { id: 'menu', label: 'Banner & menu', section: 'Home page' },
  { id: 'beforeAfter', label: 'Before & after', section: 'Home page' },
  { id: 'timeline', label: 'Results timeline', section: 'Home page' },
  { id: 'metrics', label: 'Stats', section: 'Home page' },
  { id: 'ingredients', label: 'Ingredients', section: 'Home page' },
  { id: 'featured', label: 'Featured product', section: 'Home page' },
  { id: 'homeSubscribe', label: 'Subscribe & save', section: 'Home page' },
  { id: 'guarantee', label: 'Guarantee', section: 'Home page' },
  { id: 'comparison', label: 'Comparison table', section: 'Home page' },
  { id: 'faq', label: 'FAQ', section: 'Home page' },
  { id: 'reviews', label: 'Reviews', section: 'Home page' },
  { id: 'footer', label: 'Footer & cookies', section: 'Home page' },
  ...Object.entries(CATALOG).map(([slug, c]) => ({ id: `product:${slug}`, label: c.title.en, section: 'Products' })),
  { id: 'products', label: 'Other products', section: 'Products' },
  { id: 'shop', label: 'Shop & product pages', section: 'Products' },
  { id: 'cart', label: 'Cart', section: 'Order' },
  { id: 'checkout', label: 'Checkout', section: 'Order' },
  { id: 'subscribe', label: 'Subscribe page', section: 'Order' },
  { id: 'track', label: 'Track order', section: 'Order' },
  { id: 'messages', label: 'Error messages', section: 'Order' },
  { id: 'about', label: 'About', section: 'Pages' },
  { id: 'science', label: 'The Science', section: 'Pages' },
  { id: 'quiz', label: 'Quiz', section: 'Pages' },
  { id: 'contact', label: 'Contact', section: 'Pages' },
  { id: 'blog', label: 'Blog', section: 'Pages' },
  { id: 'account', label: 'Account & login', section: 'Pages' },
  { id: 'privacy', label: 'Privacy policy', section: 'Legal' },
  { id: 'terms', label: 'Terms', section: 'Legal' },
  { id: 'returns', label: 'Returns', section: 'Legal' },
  { id: 'legal', label: 'Imprint', section: 'Legal' },
  { id: 'other', label: 'Other', section: 'Other' },
]

type Path = (string | number)[]
type Target =
  | { type: 'setting'; key: keyof StoreSettings; path: Path }
  | { type: 'product'; slug: string; field: 'title' | 'description' }
  | { type: 'blog'; id: string; field: 'title' | 'excerpt' | 'body' | 'category' }

export interface TextRow {
  id: string
  group: string
  label?: string
  /** Wording shown on the website now. */
  en: string
  ar: string
  /** Built-in wording, when there is one to go back to. */
  enDefault?: string
  arDefault?: string
  enChanged: boolean
  arChanged: boolean
}
interface Row extends TextRow {
  enKey: string
  arKey: string
  target?: Target
  /** Arabic is found through the English wording, so it moves along when the English changes. */
  arFollowsEn?: boolean
}

const hash = (s: string) => createHash('sha1').update(s).digest('hex').slice(0, 14)
const has = (o: Record<string, string>, k: string) => Object.prototype.hasOwnProperty.call(o, k)
const message = (key: string) => key.split('.').reduce<unknown>((o, p) => (o as Record<string, unknown> | undefined)?.[p], arMessages) as string

const SETTING_GROUPS: [keyof StoreSettings, string, string][] = [
  ['heroBadgeText', 'hero', 'Small line above the heading'], ['heroHeading', 'hero', 'Heading'], ['heroSubtext', 'hero', 'Description'],
  ['heroPrimaryBtnText', 'hero', 'First button'], ['heroSecondaryBtnText', 'hero', 'Second button'], ['marqueeItems', 'hero', 'Scrolling line'],
  ['announcementText', 'menu', 'Banner (separate with •)'], ['navLinks', 'menu', 'Menu'],
  ['beforeAfterCases', 'beforeAfter', 'Story'], ['timeline', 'timeline', 'Step'], ['metrics', 'metrics', 'Number'],
  ['ingredients', 'ingredients', 'Ingredient'], ['subscriptionPerks', 'homeSubscribe', 'Benefit'], ['guaranteeCards', 'guarantee', 'Card'],
  ['comparisonRows', 'comparison', 'Row'], ['faqItems', 'faq', 'FAQ'],
  ['storeTagline', 'footer', 'Text under the logo'], ['copyrightText', 'footer', 'Copyright line'],
]
/** Settings with their own Arabic wording, independent of the English one. */
const FIXED_AR: Partial<Record<keyof StoreSettings, string>> = {
  heroBadgeText: message('hero.badge'), heroHeading: message('hero.heading'), heroSubtext: message('hero.subtext'),
  heroPrimaryBtnText: message('hero.primaryBtn'), heroSecondaryBtnText: message('hero.secondaryBtn'),
  announcementText: message('announcement.text'), storeTagline: STORE_TAGLINE_AR, copyrightText: COPYRIGHT_AR,
}
const NOT_TEXT = /^(id|icon|href|style|value|.*Image|image|color|date)$/

function strings(value: unknown, path: Path = []): { path: Path; text: string }[] {
  if (typeof value === 'string') return /\p{L}/u.test(value) ? [{ path, text: value }] : []
  if (Array.isArray(value)) return value.flatMap((v, i) => strings(v, [...path, i]))
  if (value && typeof value === 'object') return Object.entries(value).flatMap(([k, v]) => (NOT_TEXT.test(k) ? [] : strings(v, [...path, k])))
  return []
}

export async function readTextOverrides(): Promise<TextOverrides> {
  const row = await prisma.storeSettings.findUnique({ where: { key: 'textOverrides' } })
  try { return { ...NO_OVERRIDES, ...(row ? JSON.parse(row.value) : {}) } } catch { return NO_OVERRIDES }
}

async function buildRows(ov: TextOverrides, settings: StoreSettings): Promise<Row[]> {
  const rows: Row[] = []
  const seen = new Set<string>()

  function push(r: { idKey: string; group: string; label?: string; en: string; ar: string; target?: Target; follows?: boolean }) {
    const own = r.follows && has(ov.ar, r.en)
    const arKey = own || !r.ar ? r.en : r.ar
    const dedupe = `${r.group}\0${r.en}\0${arKey}`
    if (seen.has(dedupe) && !r.target) return
    seen.add(dedupe)
    rows.push({
      id: hash(r.idKey), group: r.group, label: r.label,
      en: ov.en[r.en] ?? r.en,
      ar: ov.ar[arKey] ?? r.ar,
      enDefault: r.target && r.target.type !== 'product' ? undefined : r.en,
      arDefault: r.ar || undefined,
      enChanged: has(ov.en, r.en), arChanged: has(ov.ar, arKey),
      enKey: r.en, arKey, target: r.target, arFollowsEn: r.follows,
    })
  }

  for (const [key, group, label] of SETTING_GROUPS) {
    for (const { path, text } of strings(settings[key] ?? DEFAULT_SETTINGS[key])) {
      const fixed = FIXED_AR[key] ?? (key === 'navLinks' && NAV_MESSAGE_KEYS[text] ? message(NAV_MESSAGE_KEYS[text]) : undefined)
      const field = typeof path[path.length - 1] === 'string' ? ` · ${path[path.length - 1]}` : ''
      push({
        idKey: `setting:${key}:${path.join('.')}`, group, en: text,
        label: path.length ? `${label} ${Number(path[0]) + 1}${field}` : label,
        ar: fixed ?? AR_DICT[text] ?? '', follows: !FIXED_AR[key], target: { type: 'setting', key, path },
      })
    }
  }

  const products = await prisma.product.findMany({ select: { slug: true, title: true, description: true } })
  const inDb = new Set(products.map((p) => p.slug))
  for (const [slug, c] of Object.entries(CATALOG)) {
    const group = `product:${slug}`
    const one = (label: string, t: { en: string; ar: string } | undefined, field?: 'title' | 'description') => {
      if (t?.en) push({ idKey: `static:${t.en}\0${t.ar}`, group, label, en: t.en, ar: t.ar, target: field && inDb.has(slug) ? { type: 'product', slug, field } : undefined })
    }
    const list = <T,>(label: string, t: { en: T[]; ar: T[] }, get: (x: T) => [string, string][]) =>
      t.en.forEach((x, i) => {
        const ar = t.ar[i] ? get(t.ar[i]) : []
        get(x).forEach(([part, en], j) => one(`${label} ${i + 1}${part}`, { en, ar: ar[j]?.[1] ?? '' }))
      })
    one('Name', c.title, 'title'); one('Short line', c.tagline); one('Description', c.description, 'description'); one('Details', c.story); one('Size', c.size)
    list('Benefit', c.benefits, (x) => [['', x]])
    list('Ingredient', c.ingredients, (x) => [[' · name', x.name], [' · benefit', x.benefit]])
    list('How to use', c.howToUse, (x) => [['', x]])
    list('FAQ', c.faqs, (x) => [[' · question', x.q], [' · answer', x.a]])
  }
  for (const p of products.filter((x) => !CATALOG[x.slug])) {
    for (const field of ['title', 'description'] as const) {
      if (p[field]) push({ idKey: `product:${p.slug}:${field}`, group: 'products', label: `${p.title} · ${field}`, en: p[field], ar: '', follows: true, target: { type: 'product', slug: p.slug, field } })
    }
  }

  const posts = await prisma.blogPost.findMany({ orderBy: { createdAt: 'desc' }, select: { id: true, slug: true, title: true, excerpt: true, body: true, category: true } })
  for (const p of posts) {
    for (const field of ['title', 'excerpt', 'category', 'body'] as const) {
      const body = field === 'body'
      if (p[field]) push({ idKey: `blog:${p.id}:${field}`, group: 'blog', label: `${p.title.slice(0, 40)} · ${field}`, en: p[field], ar: (body ? BLOG_BODY_AR[p.slug] : AR_DICT[p[field]]) ?? '', follows: !(body && BLOG_BODY_AR[p.slug]), target: { type: 'blog', id: p.id, field } })
    }
  }

  const legal = (group: string, doc: LegalDoc) => {
    const walk = (v: unknown): void => {
      if (Array.isArray(v)) v.forEach(walk)
      else if (v && typeof v === 'object') {
        const t = v as { en?: unknown; ar?: unknown }
        if (typeof t.en === 'string' && typeof t.ar === 'string') push({ idKey: `static:${t.en}\0${t.ar}`, group, en: t.en, ar: t.ar })
        else Object.values(v).forEach(walk)
      }
    }
    walk(doc)
  }
  legal('privacy', privacyDoc(LEGAL_PLACEHOLDERS)); legal('terms', termsDoc(LEGAL_PLACEHOLDERS)); legal('returns', returnsDoc(LEGAL_PLACEHOLDERS))

  const postSlugs = new Set(posts.map((p) => p.slug))
  for (const r of inline as { g: string; en: string; ar: string; slug?: string }[]) {
    if (r.slug && postSlugs.has(r.slug)) continue
    const ar = r.slug ? BLOG_BODY_AR[r.slug] ?? '' : r.ar
    push({ idKey: `static:${r.en}\0${ar}`, group: r.g, label: r.slug ? 'Article' : undefined, en: r.en, ar })
  }
  return rows
}

const publicRow = ({ id, group, label, en, ar, enDefault, arDefault, enChanged, arChanged }: Row): TextRow => ({ id, group, label, en, ar, enDefault, arDefault, enChanged, arChanged })

export async function listTexts(): Promise<TextRow[]> {
  return (await buildRows(await readTextOverrides(), await fetchStoreSettings())).map(publicRow)
}

function setPath(root: unknown, path: Path, value: string): unknown {
  if (!path.length) return value
  const copy = (Array.isArray(root) ? [...root] : { ...(root as object) }) as Record<string | number, unknown>
  copy[path[0]] = setPath(copy[path[0]], path.slice(1), value)
  return copy
}

/**
 * A name or description changed under Admin → Products. The website reads the
 * wording of collection products from the catalog, so it is saved as a text change too.
 */
export async function productTextsChanged(before: { slug: string; title: string; description: string }, after: { title: string; description: string }) {
  const c = CATALOG[before.slug]
  if (!c || (before.title === after.title && before.description === after.description)) return
  const saved = await readTextOverrides()
  const en = { ...saved.en }
  for (const field of ['title', 'description'] as const) {
    if (before[field] === after[field]) continue
    if (after[field] === c[field].en) delete en[c[field].en]
    else en[c[field].en] = after[field]
  }
  const value = JSON.stringify({ ...saved, en })
  await prisma.storeSettings.upsert({ where: { key: 'textOverrides' }, create: { key: 'textOverrides', value }, update: { value } })
}

export interface TextChange { id: string; en?: string; ar?: string }

/** Saves the changes; an emptied field goes back to the built-in text. */
export async function saveTexts(changes: TextChange[]): Promise<number> {
  const saved = await readTextOverrides()
  const ov: TextOverrides = { en: { ...saved.en }, ar: { ...saved.ar } }
  const settings = { ...(await fetchStoreSettings()) }
  const byId = new Map<string, Row>()
  for (const r of await buildRows(saved, settings)) if (!byId.has(r.id) || r.target) byId.set(r.id, r)

  const settingKeys = new Set<keyof StoreSettings>()
  const writes: (() => Promise<unknown>)[] = []
  let count = 0

  for (const c of changes) {
    const r = byId.get(c.id)
    if (!r) continue
    count++
    const en = c.en?.trim()
    const ar = c.ar?.trim()
    let arKey = r.arKey

    if (en !== undefined && en !== r.en) {
      const t = r.target
      if (t?.type === 'product' && CATALOG[t.slug]) {
        // Shown from the catalog; the database copy is used for orders, e-mails and search engines.
        if (!en || en === r.enKey) delete ov.en[r.enKey]
        else ov.en[r.enKey] = en
        writes.push(() => prisma.product.update({ where: { slug: t.slug }, data: { [t.field]: en || r.enKey } }))
      } else if (t) {
        if (!en) continue
        if (t.type === 'setting') {
          (settings as Record<string, unknown>)[t.key] = setPath(settings[t.key], t.path, en)
          settingKeys.add(t.key)
        } else if (t.type === 'product') writes.push(() => prisma.product.update({ where: { slug: t.slug }, data: { [t.field]: en } }))
        else writes.push(() => prisma.blogPost.update({ where: { id: t.id }, data: { [t.field]: en } }))
        if (r.arFollowsEn) {
          arKey = en
          if (r.ar) ov.ar[en] = r.ar
        }
      } else if (!en || en === r.enKey) delete ov.en[r.enKey]
      else ov.en[r.enKey] = en
    }

    if (ar !== undefined && ar !== r.ar) {
      if (!ar || (ar === r.arDefault && arKey === r.arDefault)) delete ov.ar[arKey]
      else ov.ar[arKey] = ar
    }
  }

  const put = (key: string, value: string) => prisma.storeSettings.upsert({ where: { key }, create: { key, value }, update: { value } })
  for (const key of settingKeys) {
    const v = settings[key]
    await put(key, typeof v === 'string' ? v : JSON.stringify(v))
  }
  for (const w of writes) await w()
  await put('textOverrides', JSON.stringify(ov))
  return count
}
