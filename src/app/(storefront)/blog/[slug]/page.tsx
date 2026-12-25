import type { Metadata } from 'next'
import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { prisma } from '@/lib/prisma'
import { notFound } from 'next/navigation'
import { EmojiIcon } from '@/components/ui/EmojiIcon'
import { T, LocalDate, ArticleBody } from '@/components/storefront/T'
import { BLOG_BODY_AR } from '@/lib/blog-ar'
import { articleSchema, jsonLd, metaText } from '@/lib/structured-data'

interface Post {
  id: string
  slug: string
  title: string
  excerpt: string
  body: string
  coverEmoji: string
  category: string
  createdAt: string | Date
}

const SEED_POSTS: Post[] = [
  {
    id: 'seed-1',
    slug: 'why-hair-falls-out',
    title: 'Why Is My Hair Falling Out? The 6 Most Common Causes',
    excerpt: 'Experiencing excessive shedding can be alarming, but most cases are treatable.',
    coverEmoji: '🔬',
    category: 'Hair Science',
    createdAt: '2026-05-10T00:00:00Z',
    body: `## The Normal Hair Growth Cycle

Every hair on your head goes through three phases: anagen (growth), catagen (transition), and telogen (resting/shedding). On average, you lose 50–100 hairs per day — this is completely normal. When that number consistently exceeds 100, or you notice visible thinning, it's a sign something has disrupted the cycle.

## The 6 Most Common Causes

### 1. Androgenetic Alopecia (Hereditary Hair Loss)

The most common form of hair loss, affecting roughly 50% of men by age 50 and up to 40% of women by age 70. It's caused by a genetic sensitivity to dihydrotestosterone (DHT), a byproduct of testosterone that shrinks hair follicles over time.

**What works:** Topical actives that protect and revitalise the follicle at the scalp level — such as plant stem cells, exosomes and peptides — offer a gentle, non-hormonal alternative to pharmaceutical treatments.

### 2. Nutritional Deficiencies

Iron deficiency is the leading nutritional cause of hair loss, especially in women. Deficiencies in biotin, zinc, vitamin D, and protein also disrupt the growth cycle. Crash diets are a common culprit.

**What works:** Blood tests can identify deficiencies, and a balanced diet addresses the root cause. On the scalp, peptides (as in Stemuvita) help strengthen the hair fibre while the body catches up.

### 3. Chronic Stress (Telogen Effluvium)

Prolonged stress floods the body with cortisol, which can push a large percentage of hair follicles from the growth phase into the resting phase simultaneously. This typically manifests as sudden, diffuse shedding 2–3 months after the stressful event.

**What works:** Stress management is primary. Topical treatments that stimulate the scalp can help reactivate resting follicles more quickly.

### 4. Hormonal Changes

Pregnancy, postpartum recovery, menopause, thyroid disorders, and polycystic ovarian syndrome (PCOS) all affect the hormones that regulate hair growth. Postpartum shedding is the most dramatic — it often starts 3–4 months after delivery and can last up to a year.

**What works:** In most hormonal cases, hair loss is temporary. Gentle stimulation treatments support faster recovery.

### 5. Scalp Health Issues

Dandruff, seborrheic dermatitis, and scalp inflammation create an environment hostile to hair growth. Buildup of sebum, product residue, and dead skin cells can block follicle openings.

**What works:** Scalp-focused cleansers that remove buildup without stripping the scalp's natural protective barrier. Look for sulfate-free formulas.

### 6. Chemical and Heat Damage

Bleaching, perms, and excessive heat styling weaken the hair shaft and, over time, damage follicles. This type of breakage is often mistaken for hair loss.

**What works:** Reducing heat exposure and switching to gentler, plant-based cleansing systems.

## When to See a Doctor

If hair loss is sudden, patchy (alopecia areata), or accompanied by other symptoms (fatigue, weight changes, brittle nails), see a dermatologist or GP. These can indicate underlying medical conditions.

For the vast majority of cases — gradual thinning, increased shedding, receding hairlines — the answer lies in a consistent, scientifically-formulated scalp care routine.`,
  },
  {
    id: 'seed-2',
    slug: 'plant-stem-cells-hair-growth',
    title: 'Grape Stem Cells, Exosomes & Peptides: The Science Behind Stemuvita',
    excerpt: 'How the three actives in the Stemuvita collection work together for the scalp and hair.',
    coverEmoji: '🌿',
    category: 'Ingredients',
    createdAt: '2026-04-18T00:00:00Z',
    body: `## What Are Plant Stem Cells?

Plant stem cells are the undifferentiated, self-renewing cells found in the meristematic tissue of plants. Unlike human stem cells, they can be ethically extracted and stabilised in cosmetic formulas. What makes them remarkable is their ability to produce powerful bioactive compounds that protect against oxidative stress and activate biological renewal processes.

## The Connection to Human Hair Follicles

Hair follicles contain their own adult stem cell population, housed in a structure called the "bulge." These follicular stem cells are responsible for regenerating the hair follicle with each new growth cycle. As we age — or under chronic stress and DHT exposure — these stem cells become less active, leading to progressively shorter growth cycles and thinner hair.

Plant stem cell extracts are rich in antioxidants and bioactive compounds. In hair care they are used to:

- **Protect the follicle** from oxidative stress, a key driver of premature follicle miniaturisation
- **Support the growth phase** of the hair cycle
- **Care for the scalp** as the environment every hair grows from

## Three Actives, One Purpose

The Stemuvita formula combines grape stem cells with two complementary actives that work on different levels at the same time:

- **Grape stem cells** protect the follicle and support a longer growth phase
- **Exosomes** deliver growth signals that revitalise the scalp
- **Peptides** strengthen the follicles and the hair fibre

Most hair loss treatments on the market rely on chemical inhibitors or mechanical scalp stimulation. Stemuvita takes a different, plant-based route: it focuses on caring for the follicle and the scalp so hair can grow stronger.

## The Stemuvita Collection

- **Restore & Growth Shampoo** — cleanses the scalp and delivers all three actives with every wash
- **Leave-In Mask** — no-rinse care for damaged and dry hair: repair, shine and frizz control
- **Growth Hair Serum** — coming soon and available for pre-order

## What to Expect

Botanical actives require consistent use over time — they're not an overnight solution. Most users notice reduced shedding within 2–4 weeks, improved scalp condition within 4 weeks, and visible new growth at the 6–8 week mark. Full density improvement continues at 3–6 months.`,
  },
  {
    id: 'seed-3',
    slug: 'complete-scalp-routine',
    title: 'The Complete Stemuvita Routine: Shampoo, Leave-In Mask & Growth Serum',
    excerpt: 'Using just a shampoo isn\'t enough if you want real results. Here\'s how to build the full routine.',
    coverEmoji: '🧴',
    category: 'Hair Care',
    createdAt: '2026-03-24T00:00:00Z',
    body: `## Why One Product Isn't Enough

Most people approach hair loss with a single product — usually a shampoo. The problem is that shampoos are rinse-off treatments. However long your cleansing routine, most of the active ingredients wash down the drain before they've had time to penetrate the scalp and do their work.

Leave-in treatments, conversely, have all the time they need — but they land on a scalp that may be blocked with sebum, dead skin cells, and product buildup. Active ingredients can't reach the follicle opening if the surface isn't clear.

The most effective approach is a routine that addresses both problems: a treatment shampoo for the scalp, followed by leave-in care for the hair itself.

## Step 1: The Stemuvita Restore & Growth Shampoo

**What it does:** Removes buildup and delivers a targeted dose of active ingredients *while* cleansing.

**How to use it correctly:**

1. Wet hair thoroughly with warm (not hot) water. Hot water strips the scalp's protective oils and can trigger reflex sebum overproduction.

2. Apply a generous amount directly to the scalp — not the hair length. Most people use shampoo wrong by focusing on the ends. Your scalp is where the work happens.

3. Massage in slow, firm circular motions for a full 2–3 minutes. This isn't about lathering — it's about mechanical stimulation, which increases blood flow to follicles and helps actives penetrate. Set a timer if you have to.

4. Leave in for 60 seconds before rinsing. This contact time is when the grape stem cells, exosomes and peptides are absorbing into the scalp.

5. Rinse thoroughly. Any residue can cause irritation.

**Frequency:** 3–4 times per week. Daily use is fine for most hair types but not necessary for results.

## Step 2: The Stemuvita Leave-In Mask

**What it does:** Intensive no-rinse care for damaged and dry hair. It repairs damaged hair, adds a silky shine and keeps frizz under control — and keeps working long after you step out of the shower.

**How to use it correctly:**

1. Wash your hair with the Restore & Growth Shampoo.

2. Gently towel-dry so the hair is damp, not dripping.

3. Work a small amount through the lengths and ends. Start with less — you can always add more.

4. Do not rinse. Style as usual.

## Step 3: The Stemuvita Growth Hair Serum — Coming Soon

Our new Growth Hair Serum completes the routine. It stimulates new growth in thinning areas, strengthens and protects the hair, nourishes deeply and helps hair grow long and strong.

The serum is not on sale yet, but you can pre-order it now — pre-orders ship first, as soon as it launches.

## The Combined Effect

Each step has its own job: the shampoo cares for the scalp where hair grows, the leave-in mask protects and repairs the hair you already have, and the growth serum will add targeted support for new growth.

Think of it this way: the shampoo prepares the ground, the mask protects every strand.

## Tracking Your Progress

Take a photo of your hairline and crown on day one. Repeat every two weeks under the same lighting. Most people are bad at noticing gradual improvement — the photos will make it undeniable.

Consistent use for 12 weeks is the minimum commitment for fair evaluation. Hair growth is a slow process at the best of times (roughly 1.25cm per month), so patience with the routine is essential.`,
  },
]

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params

  const dbPost = await prisma.blogPost.findUnique({
    where: { slug, published: true },
    select: { title: true, excerpt: true },
  }).catch(() => null)

  const post = dbPost ?? SEED_POSTS.find((p) => p.slug === slug)
  if (!post) return { title: 'Article Not Found' }

  return {
    title: post.title,
    description: metaText(post.excerpt),
    openGraph: {
      title: post.title,
      description: metaText(post.excerpt),
      type: 'article',
    },
  }
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params

  let post: Post | null = SEED_POSTS.find((p) => p.slug === slug) ?? null

  if (!post) {
    try {
      const dbPost = await prisma.blogPost.findUnique({ where: { slug, published: true } })
      if (dbPost) post = { ...dbPost, createdAt: dbPost.createdAt.toISOString() }
    } catch {}
  }

  if (!post) notFound()

  const relatedSeed = SEED_POSTS.filter((p) => p.slug !== slug).slice(0, 2)

  return (
    <div className="min-h-screen bg-[#f8f9f4]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(articleSchema(post)) }} />
      {/* Breadcrumb */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <nav className="flex items-center gap-2 text-xs text-gray-400">
          <Link href="/" className="hover:text-[var(--sf-primary)]"><T>{"Home"}</T></Link>
          <ChevronRight className="w-3 h-3 rtl:rotate-180" />
          <Link href="/blog" className="hover:text-[var(--sf-primary)]"><T>{"Blog"}</T></Link>
          <ChevronRight className="w-3 h-3 rtl:rotate-180" />
          <span className="text-gray-600 font-medium truncate max-w-[200px]"><T>{post.title}</T></span>
        </nav>
      </div>

      {/* Article */}
      <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Header */}
        <header className="mb-10">
          <div className="flex items-center gap-2 mb-4">
            <span className="text-xs font-semibold bg-emerald-100 text-emerald-700 rounded-full px-2.5 py-0.5">
              <T>{post.category}</T>
            </span>
            <span className="text-xs text-gray-400"><LocalDate iso={String(post.createdAt)} /></span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-black text-gray-900 leading-tight mb-6"><T>{post.title}</T></h1>
          <p className="text-xl text-gray-600 leading-relaxed"><T>{post.excerpt}</T></p>
        </header>

        {/* Cover */}
        <div className="aspect-[21/9] bg-gradient-to-br from-[var(--sf-accent-light)] to-[#C9D8C9] rounded-3xl flex items-center justify-center mb-10">
          <span className="text-9xl"><EmojiIcon emoji={post.coverEmoji} /></span>
        </div>

        {/* Body */}
        <ArticleBody en={post.body} ar={BLOG_BODY_AR[post.slug]} />

        {/* CTA */}
        <div className="mt-16 bg-[var(--sf-primary-dark)] rounded-3xl p-8 text-white text-center">
          <p className="text-[var(--sf-gold-dark)] font-semibold text-sm uppercase tracking-widest mb-3"><T>{"Ready to try it?"}</T></p>
          <h3 className="text-2xl font-black mb-3"><T>{"Put the science to work for your hair"}</T></h3>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/products" className="inline-flex items-center justify-center gap-2 bg-[var(--sf-gold)] hover:bg-[var(--sf-primary)] text-white font-bold px-6 py-3 rounded-2xl text-sm transition-colors">
              <T>{"Explore the Collection →"}</T>
            </Link>
            <Link href="/quiz" className="inline-flex items-center justify-center gap-2 bg-white/10 border border-white/20 hover:bg-white/20 text-white font-semibold px-6 py-3 rounded-2xl text-sm transition-colors">
              <T>{"Take the Hair Quiz"}</T>
            </Link>
          </div>
        </div>
      </article>

      {/* Related posts */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <h2 className="text-2xl font-black text-gray-900 mb-6"><T>{"More from the Journal"}</T></h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {relatedSeed.map((related) => (
            <Link key={related.id} href={`/blog/${related.slug}`} className="group bg-white rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition-shadow border border-gray-100 flex gap-4 p-5">
              <div className="w-14 h-14 bg-[var(--sf-accent-light)] rounded-2xl flex-shrink-0 flex items-center justify-center text-3xl">
                <EmojiIcon emoji={related.coverEmoji} />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-black text-gray-900 group-hover:text-[var(--sf-primary)] transition-colors leading-snug line-clamp-2"><T>{related.title}</T></p>
                <p className="text-xs text-gray-400 mt-1"><T>{related.category}</T></p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
