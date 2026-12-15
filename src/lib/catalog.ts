/**
 * The CELLAVIVA collection — product copy in English and Arabic.
 *
 * Prices, stock, images and status live in the database (managed in the
 * admin). This file holds the translated texts, matched to a product by its
 * slug, plus fallback products that are shown when the database has none.
 *
 * Pre-order: a product that is Active *and* marked Coming Soon can be bought
 * now and ships when it launches (admin status "Pre-order").
 */
import type { Product } from '@/types'

export type CatalogLocale = 'en' | 'ar'
type Text<T = string> = Record<CatalogLocale, T>

export interface CatalogEntry {
  title: Text
  tagline: Text
  description: Text
  story: Text
  benefits: Text<string[]>
  ingredients: Text<{ name: string; benefit: string }[]>
  howToUse: Text<string[]>
  faqs: Text<{ q: string; a: string }[]>
  /** Icon shown when the product has no photo yet. */
  icon: string
}

export const CATALOG: Record<string, CatalogEntry> = {
  // ── Shampoo ──────────────────────────────────────────────────────────────
  stemuvita: {
    icon: '🌿',
    title: {
      en: 'Stemuvita Restore & Growth Shampoo',
      ar: 'ستيموفيتا شامبو الترميم والنمو',
    },
    tagline: {
      en: 'Grape Stem Cells · Exosomes · Peptides',
      ar: 'خلايا جذعية من العنب · إكسوسومات · ببتيدات',
    },
    description: {
      en: 'Our signature shampoo with grape stem cells, exosomes and peptides. It gently cleanses the scalp while protecting against hair loss, stimulating growth, controlling frizz and delivering weightless hydration.',
      ar: 'شامبو ستيموفيتا المميّز بالخلايا الجذعية من العنب والإكسوسومات والببتيدات. ينظّف فروة الرأس بلطف، ويحمي من تساقط الشعر، ويحفّز نموه، ويقلّل التجعّد، ويمنح ترطيبًا خفيفًا لا يُثقل الشعر.',
    },
    story: {
      en: 'Unlike conventional shampoos that only clean the hair shaft, Stemuvita delivers grape stem cells, exosomes and peptides directly to the scalp — protecting the follicle, revitalising the scalp and strengthening every strand.',
      ar: 'على عكس الشامبو التقليدي الذي ينظّف ساق الشعرة فقط، يوصل ستيموفيتا الخلايا الجذعية من العنب والإكسوسومات والببتيدات مباشرةً إلى فروة الرأس، ليحمي البصيلة وينشّط فروة الرأس ويقوّي كل شعرة.',
    },
    benefits: {
      en: [
        '91% reduction in hair shedding in 8 weeks',
        'Hair loss protection with grape stem cells, exosomes and peptides',
        'Hair growth stimulation at the follicle',
        'Frizz control support',
        'Weightless hydration for every hair type',
      ],
      ar: [
        'انخفاض تساقط الشعر بنسبة 91٪ خلال 8 أسابيع',
        'حماية من تساقط الشعر بالخلايا الجذعية من العنب والإكسوسومات والببتيدات',
        'تحفيز نمو الشعر من البصيلة',
        'يساعد على التحكّم في التجعّد',
        'ترطيب خفيف لجميع أنواع الشعر',
      ],
    },
    ingredients: {
      en: [
        { name: 'Grape Stem Cells', benefit: 'Protect the follicle and support a longer growth phase' },
        { name: 'Exosomes', benefit: 'Deliver growth signals to revitalise the scalp' },
        { name: 'Peptides', benefit: 'Strengthen follicles and prolong the hair growth phase' },
      ],
      ar: [
        { name: 'الخلايا الجذعية من العنب', benefit: 'تحمي البصيلة وتدعم مرحلة نمو أطول' },
        { name: 'الإكسوسومات', benefit: 'توصل إشارات النمو لتنشيط فروة الرأس' },
        { name: 'الببتيدات', benefit: 'تقوّي البصيلات وتطيل مرحلة نمو الشعر' },
      ],
    },
    howToUse: {
      en: [
        'Wet hair thoroughly with warm water',
        'Apply a generous amount to the scalp and massage in circular motions for 2–3 minutes',
        'Leave in for 60 seconds to let the actives absorb',
        'Rinse thoroughly and finish with the Leave-In Mask for best results',
        'Use 3–4 times per week for optimal results',
      ],
      ar: [
        'بلّل الشعر جيدًا بالماء الدافئ',
        'ضع كمية وفيرة على فروة الرأس ودلّكها بحركات دائرية لمدة 2–3 دقائق',
        'اتركه 60 ثانية لتمتصّ فروة الرأس المكوّنات الفعّالة',
        'اشطفه جيدًا، ثم استخدم ماسك الشعر بدون غسل للحصول على أفضل النتائج',
        'استخدمه 3–4 مرات أسبوعيًا للحصول على نتائج مثالية',
      ],
    },
    faqs: {
      en: [
        { q: 'How long before I see results?', a: 'Most customers notice reduced shedding within 2–4 weeks. Visible new growth typically appears at 6–8 weeks. Clinical results were measured at the 8-week mark.' },
        { q: 'Is it safe for colour-treated hair?', a: 'Yes. The formula is sulfate-free and pH-balanced, making it safe for all hair types including colour-treated, chemically processed and bleached hair.' },
        { q: 'Can I use it with other hair products?', a: 'Yes. For the best results, follow it with the Stemuvita Leave-In Mask as a complete routine.' },
        { q: 'What if it does not work for me?', a: 'We offer a 30-day money-back guarantee. If you are not satisfied for any reason, contact our team and we will issue a full refund — no questions asked.' },
      ],
      ar: [
        { q: 'متى سأرى النتائج؟', a: 'يلاحظ معظم العملاء انخفاض التساقط خلال 2–4 أسابيع، ويظهر النمو الجديد عادةً بين الأسبوع 6 و8. تمّ قياس النتائج السريرية عند الأسبوع الثامن.' },
        { q: 'هل هو آمن للشعر المصبوغ؟', a: 'نعم. التركيبة خالية من الكبريتات ومتوازنة الحموضة، لذا فهي آمنة لجميع أنواع الشعر، بما في ذلك الشعر المصبوغ والمعالج كيميائيًا والمُفتّح.' },
        { q: 'هل يمكنني استخدامه مع منتجات شعر أخرى؟', a: 'نعم. وللحصول على أفضل النتائج، استخدم بعده ماسك ستيموفيتا بدون غسل كروتين متكامل.' },
        { q: 'ماذا لو لم يناسبني؟', a: 'نقدّم ضمان استرداد المبلغ خلال 30 يومًا. إذا لم تكن راضيًا لأي سبب، تواصل مع فريقنا وسنعيد لك المبلغ كاملًا دون أي أسئلة.' },
      ],
    },
  },

  // ── Leave-in mask ───────────────────────────────────────────────────────
  'stemuvita-leave-in-mask': {
    icon: '✨',
    title: {
      en: 'Stemuvita Leave-In Mask',
      ar: 'ستيموفيتا ماسك الشعر بدون غسل',
    },
    tagline: {
      en: 'Repair · Shine · Anti-Frizz',
      ar: 'ترميم · لمعان · مقاومة للتجعّد',
    },
    description: {
      en: 'An intensive leave-in treatment for damaged and dry hair. Apply it to damp hair after washing and leave it in — it repairs damaged hair, adds a silky shine and keeps frizz under control.',
      ar: 'علاج مكثّف بدون غسل للشعر التالف والجاف. يوضع على الشعر الرطب بعد الغسل ويُترك دون غسل، فيرمّم الشعر التالف ويمنحه لمعانًا حريريًا ويحافظ عليه خاليًا من التجعّد.',
    },
    story: {
      en: 'Designed as the next step after the Stemuvita Restore & Growth Shampoo, the Leave-In Mask keeps caring for your hair long after you step out of the shower.',
      ar: 'صُمّم ماسك ستيموفيتا ليكون الخطوة التالية بعد شامبو الترميم والنمو، فيواصل العناية بشعرك طويلًا بعد خروجك من الحمّام.',
    },
    benefits: {
      en: [
        'Intensive care without rinsing — made for damaged and dry hair',
        'Easy to use — apply to damp hair after washing and leave in',
        'Repair & shine — restores damaged hair and adds a silky shine',
        'Anti-frizz — tames unruly hair and prevents frizz',
      ],
      ar: [
        'عناية مكثّفة بدون غسل — مخصّص للشعر التالف والجاف',
        'سهل الاستخدام — يوضع على الشعر الرطب بعد الغسل ويُترك',
        'ترميم ولمعان — يعيد بناء الشعر التالف ويمنحه لمعانًا حريريًا',
        'مضاد للتجعّد — يروّض الشعر الجامح ويمنع التجعّد',
      ],
    },
    ingredients: { en: [], ar: [] },
    howToUse: {
      en: [
        'Wash your hair with the Stemuvita Restore & Growth Shampoo',
        'Gently towel-dry so the hair is damp, not dripping',
        'Work a small amount through the lengths and ends',
        'Do not rinse — style as usual',
      ],
      ar: [
        'اغسل شعرك بشامبو ستيموفيتا للترميم والنمو',
        'جفّف الشعر بلطف بالمنشفة ليصبح رطبًا وليس مبلّلًا',
        'وزّع كمية صغيرة على أطوال الشعر وأطرافه',
        'لا تغسله — صفّف شعرك كالمعتاد',
      ],
    },
    faqs: {
      en: [
        { q: 'Do I need to rinse it out?', a: 'No. The mask is a leave-in treatment — apply it to damp hair after washing and leave it in.' },
        { q: 'Which hair type is it for?', a: 'It is made for damaged and dry hair that needs repair, shine and frizz control.' },
        { q: 'Can I use it together with the shampoo?', a: 'Yes — it is designed as the next step after the Stemuvita Restore & Growth Shampoo.' },
      ],
      ar: [
        { q: 'هل أحتاج إلى غسله؟', a: 'لا. الماسك علاج بدون غسل، يوضع على الشعر الرطب بعد الغسل ويُترك.' },
        { q: 'لأي نوع من الشعر هو؟', a: 'مخصّص للشعر التالف والجاف الذي يحتاج إلى الترميم واللمعان والتحكّم في التجعّد.' },
        { q: 'هل يمكنني استخدامه مع الشامبو؟', a: 'نعم، فقد صُمّم ليكون الخطوة التالية بعد شامبو ستيموفيتا للترميم والنمو.' },
      ],
    },
  },

  // ── Growth hair serum (pre-order) ────────────────────────────────────────
  'stemuvita-serum': {
    icon: '💧',
    title: {
      en: 'Stemuvita Growth Hair Serum',
      ar: 'ستيموفيتا سيروم نمو الشعر',
    },
    tagline: {
      en: 'Regrowth · Strength · Length',
      ar: 'إعادة النمو · القوة · الطول',
    },
    description: {
      en: 'Our new growth serum, coming soon. It stimulates new growth in thinning areas, strengthens and protects the hair, reduces shedding of weak hair, nourishes deeply and helps hair grow long and strong.',
      ar: 'سيروم النمو الجديد، قريبًا. يحفّز نمو شعر جديد في المناطق الخفيفة، ويقوّي الشعر ويحميه، ويقلّل تساقط الشعر الضعيف، ويغذّيه بعمق، ويساعده على النمو طويلًا وقويًا.',
    },
    story: {
      en: 'Be among the first: pre-order now and your bottle ships as soon as the serum launches.',
      ar: 'كن من الأوائل: اطلبه مسبقًا الآن وسيُشحن إليك فور إطلاق السيروم.',
    },
    benefits: {
      en: [
        'Stimulates hair growth — promotes new growth in thinning areas',
        'Strengthens & protects — keeps hair healthy and reduces shedding of weakened hair',
        'Deeply nourishing — supplies the hair with valuable nutrients',
        'Supports length — helps hair grow long and strong',
      ],
      ar: [
        'يحفّز نمو الشعر — يعزّز نمو شعر جديد في المناطق الخفيفة',
        'يقوّي ويحمي — يحافظ على صحة الشعر ويقلّل تساقط الشعر الضعيف',
        'تغذية عميقة — يمدّ الشعر بعناصر مغذّية قيّمة',
        'يدعم طول الشعر — يساعده على النمو طويلًا وقويًا',
      ],
    },
    ingredients: { en: [], ar: [] },
    howToUse: { en: [], ar: [] },
    faqs: {
      en: [
        { q: 'When will my pre-order ship?', a: 'As soon as the serum launches. Pre-orders are shipped first, before the serum goes on regular sale.' },
        { q: 'Do I pay now?', a: 'Yes. Your pre-order is paid at checkout, which reserves your bottle.' },
      ],
      ar: [
        { q: 'متى سيُشحن طلبي المسبق؟', a: 'فور إطلاق السيروم. تُشحن الطلبات المسبقة أولًا، قبل طرح السيروم للبيع العادي.' },
        { q: 'هل أدفع الآن؟', a: 'نعم. يُدفع الطلب المسبق عند إتمام الشراء، وبذلك تُحجز عبوتك.' },
      ],
    },
  },
}

// ── Coming soon (announced, not orderable yet) ───────────────────────────
// Texts from the Cellaviva Lab company profile, worded as cosmetic claims.
Object.assign(CATALOG, {
  'stemuvita-conditioner': teaser({
    icon: '🧴',
    title: { en: 'Stemuvita Conditioner', ar: 'ستيموفيتا بلسم الشعر' },
    tagline: { en: 'Structural Repair & Protection', ar: 'ترميم البنية والحماية' },
    description: {
      en: 'Biomimetic proteins help smooth the hair cuticle where heat or chemicals have damaged it. Detangles instantly and locks in moisture without heavy silicones — for silky hair that is more elastic and less prone to breakage.',
      ar: 'بروتينات مشابهة لبروتينات الشعر الطبيعية تساعد على تنعيم طبقة الشعر الخارجية التي أتلفتها الحرارة أو المواد الكيميائية. يفكّ التشابك فورًا ويحبس الرطوبة دون سيليكونات ثقيلة، لشعر حريري أكثر مرونة وأقل عرضة للتكسّر.',
    },
  }),
})

/** A catalog entry for a teaser product: title, tagline and description only. */
function teaser(e: Pick<CatalogEntry, 'icon' | 'title' | 'tagline' | 'description'>): CatalogEntry {
  const empty = { en: [], ar: [] }
  return { ...e, story: { en: '', ar: '' }, benefits: empty, ingredients: empty, howToUse: empty, faqs: empty }
}

/**
 * Announced products shown as "Coming Soon" teasers in the collection when the
 * database has none. Inactive, so they cannot be bought; no price is shown.
 */
export const FALLBACK_TEASERS: Product[] = [
  ['stemuvita-conditioner', '/images/company/stemuvita-conditioner-cutout.png'],
].map(([slug, image], i) => ({
  id: `teaser_${slug}`,
  slug,
  title: CATALOG[slug].title.en,
  description: CATALOG[slug].description.en,
  price: 0,
  salePrice: null,
  stock: 0,
  images: [image],
  featured: false,
  active: false,
  comingSoon: true,
  createdAt: `2024-02-0${i + 1}T00:00:00Z`,
  updatedAt: `2024-02-0${i + 1}T00:00:00Z`,
}))

/** Order in which the collection is shown. */
export const COLLECTION_ORDER = ['stemuvita', 'stemuvita-leave-in-mask', 'stemuvita-serum']

/**
 * Fallback products, used when the database has no products (e.g. a fresh
 * local setup). Prices and stock here are placeholders — the real values are
 * set in the admin.
 */
export const FALLBACK_PRODUCTS: Product[] = [
  {
    id: 'prod_stemuvita_01',
    slug: 'stemuvita',
    title: CATALOG.stemuvita.title.en,
    description: CATALOG.stemuvita.description.en,
    price: 100,
    salePrice: 49,
    stock: 47,
    images: ['/images/brand/stemuvita-lab.webp', '/images/brand/stemuvita-marble.webp', '/images/brand/stemuvita-flatlay.webp', '/images/brand/stemuvita-model.webp'],
    featured: true,
    active: true,
    comingSoon: false,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  },
  {
    id: 'prod_stemuvita_mask_01',
    slug: 'stemuvita-leave-in-mask',
    title: CATALOG['stemuvita-leave-in-mask'].title.en,
    description: CATALOG['stemuvita-leave-in-mask'].description.en,
    price: 55,
    salePrice: null,
    stock: 50,
    images: [],
    featured: false,
    active: true,
    comingSoon: false,
    createdAt: '2024-01-02T00:00:00Z',
    updatedAt: '2024-01-02T00:00:00Z',
  },
  {
    id: 'prod_stemuvita_serum_01',
    slug: 'stemuvita-serum',
    title: CATALOG['stemuvita-serum'].title.en,
    description: CATALOG['stemuvita-serum'].description.en,
    price: 80,
    salePrice: 42,
    stock: 100,
    images: [],
    featured: false,
    active: true,
    comingSoon: true,
    createdAt: '2024-01-03T00:00:00Z',
    updatedAt: '2024-01-03T00:00:00Z',
  },
]

/** A product that can be bought now but ships when it launches. */
export function isPreOrder(p: Pick<Product, 'active' | 'comingSoon'>): boolean {
  return Boolean(p.active && p.comingSoon)
}

/** Translated texts for a product, falling back to the database values. */
export function productText(p: Pick<Product, 'slug' | 'title' | 'description'>, locale: CatalogLocale) {
  const c = CATALOG[p.slug]
  return {
    title: c?.title[locale] ?? p.title,
    description: c?.description[locale] ?? p.description,
    tagline: c?.tagline[locale] ?? '',
    icon: c?.icon ?? '🌿',
  }
}

/** Sort products in collection order; unknown slugs go last. */
export function sortCollection<T extends Pick<Product, 'slug'>>(items: T[]): T[] {
  const rank = (s: string) => {
    const i = COLLECTION_ORDER.indexOf(s)
    return i === -1 ? COLLECTION_ORDER.length : i
  }
  return [...items].sort((a, b) => rank(a.slug) - rank(b.slug))
}
