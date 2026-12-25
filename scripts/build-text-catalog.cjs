/**
 * Collects every English/Arabic text pair that is written directly in the
 * storefront pages into src/lib/i18n/text-catalog.json. Admin → Texts lists it.
 *
 * Runs before `next build`. Run it by hand after changing texts in the code:
 *   npm run texts
 */
const ts = require('typescript')
const fs = require('fs')
const path = require('path')

const ROOT = path.join(__dirname, '..')
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8')
const parse = (p) => ts.createSourceFile(p, read(p), ts.ScriptTarget.Latest, true, p.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
const messages = { en: JSON.parse(read('messages/en.json')), ar: JSON.parse(read('messages/ar.json')) }
const msg = (l, k) => k.split('.').reduce((o, p) => (o && typeof o === 'object' ? o[p] : undefined), messages[l])
const isArabic = (s) => /[\u0600-\u06ff]/.test(s)

// File → group shown in the admin (first match wins)
const FILE_GROUPS = [
  [/HeroSection/, 'hero'], [/AnnouncementBar|Header|MobileMenu|LanguageSwitcher|ThemeSwitcher|AuthButton/, 'menu'],
  [/BeforeAfter|CompareSlider/, 'beforeAfter'], [/ResultsTimeline/, 'timeline'], [/MetricsSection|PressLabel|PressSection/, 'metrics'],
  [/IngredientsSection/, 'ingredients'], [/FeaturedProduct/, 'featured'], [/SubscriptionSection/, 'homeSubscribe'],
  [/GuaranteeSection/, 'guarantee'], [/ComparisonTable/, 'comparison'], [/FAQAccordion/, 'faq'], [/TestimonialGrid/, 'reviews'],
  [/Footer|FloatingWhatsApp|CookieConsent/, 'footer'], [/\(storefront\)\/products|components\/product|BundleOffer|HygieneNotice|WishlistButton|CartItemTitle|GalleryStage/, 'shop'],
  [/CartDrawer|\/cart\//, 'cart'], [/checkout/, 'checkout'], [/subscribe/, 'subscribe'], [/about/, 'about'], [/science/, 'science'],
  [/quiz/, 'quiz'], [/contact/, 'contact'], [/blog/, 'blog'], [/imprint/, 'legal'], [/track-order/, 'track'], [/review\//, 'reviews'],
  [/account|login|password/, 'account'],
]
const MESSAGE_GROUPS = {
  hero: 'hero', nav: 'menu', announcement: 'menu', beforeAfter: 'beforeAfter', timeline: 'timeline', metrics: 'metrics', press: 'metrics',
  ingredients: 'ingredients', featuredProduct: 'featured', subscription: 'homeSubscribe', guarantee: 'guarantee', comparison: 'comparison',
  faq: 'faq', testimonials: 'reviews', footer: 'footer', cookie: 'footer', cookies: 'footer', shop: 'shop', product: 'shop', cart: 'cart', checkout: 'checkout', quiz: 'quiz',
}
// Edited together with their English store setting, so not listed a second time.
const SKIP_KEYS = new Set(['hero.heading', 'hero.badge', 'hero.subtext', 'hero.primaryBtn', 'hero.secondaryBtn', 'announcement.text'])
const groupOf = (f) => (FILE_GROUPS.find(([re]) => re.test(f)) || [null, 'other'])[1]

const files = []
const walk = (dir) => {
  for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const p = `${dir}/${e.name}`
    if (e.isDirectory()) { if (!/components\/(admin|invoice)/.test(p)) walk(p) } else if (/\.tsx$/.test(p)) files.push(p)
  }
}
walk('src/app/(storefront)'); walk('src/components')
files.sort()

const AR_DICT = {}
;(function v(n) {
  if (ts.isPropertyAssignment(n) && ts.isStringLiteralLike(n.initializer)) AR_DICT[n.name.text] = n.initializer.text
  ts.forEachChild(n, v)
})(parse('src/lib/i18n/ar-dict.ts'))

const rows = []
const seen = new Set()
const dictUsed = new Set()
const keysPaired = new Set()
function add(g, en, ar, extra) {
  if (!en || !/\p{L}/u.test(en)) return
  const id = `${g}\0${en}\0${ar || ''}`
  if (seen.has(id)) return
  seen.add(id)
  rows.push({ g, en, ar: ar || '', ...extra })
}

const ENT = { amp: '&', apos: "'", quot: '"', nbsp: '\u00a0', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', mdash: '—', ndash: '–', middot: '·', copy: '©', hellip: '…', rarr: '→', larr: '←', '#39': "'" }
/** JSX whitespace rules: line breaks and the indentation around them disappear. */
function jsxText(raw) {
  const lines = raw.split(/\r?\n/)
  return lines.map((l, i) => {
    let s = l
    if (i > 0) s = s.replace(/^[ \t]+/, '')
    if (i < lines.length - 1) s = s.replace(/[ \t]+$/, '')
    return s
  }).filter(Boolean).join(' ').replace(/&(#?\w+);/g, (m, e) => ENT[e] ?? m)
}
/** Same result as plainText() in components/storefront/T.tsx; null when the markup contains variables. */
function flat(children) {
  let out = ''
  for (const c of children) {
    if (ts.isJsxText(c)) out += jsxText(c.text)
    else if (ts.isJsxExpression(c)) {
      if (!c.expression) continue
      if (!ts.isStringLiteralLike(c.expression)) return null
      out += c.expression.text
    } else if (ts.isJsxSelfClosingElement(c)) out += c.tagName.getText() === 'br' ? ' ' : ''
    else {
      const inner = flat(c.children)
      if (inner === null) return null
      out += inner
    }
  }
  return out
}
const flatText = (children) => { const s = flat(children); return s === null ? null : s.replace(/\s+/g, ' ').trim() }

const unwrap = (n) => (ts.isParenthesizedExpression(n) || ts.isAsExpression(n) ? unwrap(n.expression) : n)
const lit = (n) => (n && ts.isStringLiteralLike(unwrap(n)) ? unwrap(n).text : undefined)
const prop = (o, name) => { const p = o.properties.find((x) => ts.isPropertyAssignment(x) && x.name.text === name); return p && unwrap(p.initializer) }

/** { en: …, ar: … } with strings, lists or objects of strings inside. */
function pair(g, en, ar) {
  if (!en || !ar) return
  if (ts.isStringLiteralLike(en) && ts.isStringLiteralLike(ar)) add(g, en.text, ar.text)
  else if (ts.isArrayLiteralExpression(en) && ts.isArrayLiteralExpression(ar)) en.elements.forEach((e, i) => ar.elements[i] && pair(g, unwrap(e), unwrap(ar.elements[i])))
  else if (ts.isObjectLiteralExpression(en) && ts.isObjectLiteralExpression(ar)) {
    for (const p of en.properties) if (ts.isPropertyAssignment(p)) pair(g, unwrap(p.initializer), prop(ar, p.name.text))
  }
}

for (const f of files) {
  const g = groupOf(f)
  const sf = parse(f)
  ;(function v(n) {
    if (ts.isCallExpression(n)) {
      const fn = n.expression.getText()
      if (fn === 'bi' && lit(n.arguments[1]) !== undefined && lit(n.arguments[2])) add(g, lit(n.arguments[1]), lit(n.arguments[2]))
      if (fn === 'tx' && lit(n.arguments[0]) !== undefined && lit(n.arguments[1])) add(g, lit(n.arguments[0]), lit(n.arguments[1]))
      if (fn === 'tr' && lit(n.arguments[0])) { const e = lit(n.arguments[0]); dictUsed.add(e); add(g, e, AR_DICT[e]) }
    }
    if (ts.isConditionalExpression(n)) {
      const a = unwrap(n.whenTrue), b = unwrap(n.whenFalse)
      if (ts.isCallExpression(a)) {
        const fn = a.expression.getText()
        const ar = fn === 't' ? msg('ar', lit(a.arguments[0]) || '') : fn === 'ovText' ? lit(a.arguments[1]) : undefined
        let en
        if (ts.isCallExpression(b) && b.expression.getText() === 'ovText') en = lit(b.arguments[1])
        else if (ts.isJsxElement(b) && b.openingElement.tagName.getText() === 'En') en = flatText(b.children)
        if (en && typeof ar === 'string') {
          add(g, en, ar)
          if (fn === 't') keysPaired.add(lit(a.arguments[0]))
        }
      }
    }
    if (ts.isJsxElement(n) && n.openingElement.tagName.getText() === 'T') {
      const attr = n.openingElement.attributes.properties.find((p) => p.name && p.name.getText() === 'ar')
      const text = flatText(n.children)
      if (text) {
        if (attr) {
          const ini = attr.initializer && (ts.isJsxExpression(attr.initializer) ? attr.initializer.expression : attr.initializer)
          if (lit(ini)) add(g, text, lit(ini))
        } else { dictUsed.add(text); add(g, text, AR_DICT[text]) }
      }
    }
    if (ts.isObjectLiteralExpression(n)) {
      // title + titleAr, body + bodyAr …
      for (const p of n.properties) {
        if (ts.isPropertyAssignment(p) && p.name.text && prop(n, `${p.name.text}Ar`)) pair(g, unwrap(p.initializer), prop(n, `${p.name.text}Ar`))
      }
      if (prop(n, 'en') && prop(n, 'ar')) pair(g, prop(n, 'en'), prop(n, 'ar'))
      else if (prop(n, 'label') && prop(n, 'ar')) pair(g, prop(n, 'label'), prop(n, 'ar'))
      else if (/blog\/\[slug\]/.test(f) && prop(n, 'body') && lit(prop(n, 'body'))) {
        const slug = n.parent && ts.isPropertyAssignment(n.parent) ? n.parent.name.text : lit(prop(n, 'slug'))
        if (slug) add('blog', lit(prop(n, 'body')), '', { slug })
      }
    }
    ts.forEachChild(n, v)
  })(sf)
}

// messages/*.json — only keys that are used somewhere
const allSource = [...files, 'src/lib/i18n/fixed-ar.ts'].map(read).join('\n')
const isUsed = (key) => allSource.includes(`'${key}'`) || allSource.includes(`"${key}"`)
;(function v(o, prefix) {
  for (const [k, val] of Object.entries(o)) {
    const key = prefix ? `${prefix}.${k}` : k
    if (typeof val === 'object') v(val, key)
    else if (isUsed(key) && !keysPaired.has(key) && !SKIP_KEYS.has(key)) add(MESSAGE_GROUPS[key.split('.')[0]] || 'other', val, msg('ar', key))
  }
})(messages.en, '')

// Dictionary texts that reach tr() through a variable: find the file that holds them.
const sources = files.map((f) => [f, read(f)])
const settingsSource = read('src/lib/defaults.ts')
const inSource = (src, s) => [s, s.replace(/'/g, "\\'"), s.replace(/&/g, '&amp;')].some((x) => src.includes(x))
const api = []
const walkApi = (dir) => { for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) { const p = `${dir}/${e.name}`; if (e.isDirectory()) { if (!p.includes('api/admin')) walkApi(p) } else if (p.endsWith('.ts')) api.push(read(p)) } }
walkApi('src/app/api')
for (const f of ['src/lib/order-pricing.ts', 'src/lib/create-order.ts', 'src/lib/shipping-zones.ts']) if (fs.existsSync(path.join(ROOT, f))) api.push(read(f))
for (const [en, ar] of Object.entries(AR_DICT)) {
  if (dictUsed.has(en)) continue
  const hit = sources.find(([, src]) => inSource(src, en))
  if (hit) add(groupOf(hit[0]), en, ar)
  else if (inSource(settingsSource, en)) continue // listed from the store settings
  else if (api.some((src) => inSource(src, en))) add('messages', en, ar)
}

const out = path.join(ROOT, 'src/lib/i18n/text-catalog.json')
fs.writeFileSync(out, JSON.stringify(rows, null, 1) + '\n')
const count = {}
for (const r of rows) count[r.g] = (count[r.g] || 0) + 1
console.log(`text-catalog.json: ${rows.length} texts, ${rows.filter((r) => !isArabic(r.ar) && !r.slug).length} without Arabic`)
if (process.argv.includes('-v')) { console.log(count); console.log(rows.filter((r) => !isArabic(r.ar) && !r.slug).map((r) => `${r.g}: ${r.en.slice(0, 70)}`).join('\n')) }
