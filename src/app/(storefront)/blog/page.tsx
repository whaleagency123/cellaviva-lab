import type { Metadata } from 'next'
import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { EmojiIcon } from '@/components/ui/EmojiIcon'
import { T, LocalDate } from '@/components/storefront/T'

export const revalidate = 3600

export const metadata: Metadata = {
  title: 'Hair Care Blog',
  description: 'Expert guides on hair loss, scalp health, and plant-based hair care from the CELLAVIVA team.',
}

interface Post {
  id: string
  slug: string
  title: string
  excerpt: string
  coverEmoji: string
  category: string
  createdAt: string | Date
}

const SEED_POSTS: Post[] = [
  {
    id: 'seed-1',
    slug: 'why-hair-falls-out',
    title: 'Why Is My Hair Falling Out? The 6 Most Common Causes',
    excerpt: 'Experiencing excessive shedding can be alarming, but most cases are treatable. Here\'s what the science says about the top causes of hair loss in men and women — and what actually works.',
    coverEmoji: '🔬',
    category: 'Hair Science',
    createdAt: '2026-05-10T00:00:00Z',
  },
  {
    id: 'seed-2',
    slug: 'plant-stem-cells-hair-growth',
    title: 'Grape Stem Cells, Exosomes & Peptides: The Science Behind Stemuvita',
    excerpt: 'How the three actives in the Stemuvita collection work together — grape stem cells protect the follicle, exosomes revitalise the scalp and peptides strengthen the hair.',
    coverEmoji: '🌿',
    category: 'Ingredients',
    createdAt: '2026-04-18T00:00:00Z',
  },
  {
    id: 'seed-3',
    slug: 'complete-scalp-routine',
    title: 'The Complete Stemuvita Routine: Shampoo, Leave-In Mask & Growth Serum',
    excerpt: 'Using just a shampoo isn\'t enough if you want real results. Here\'s how to combine the Restore & Growth Shampoo, the Leave-In Mask and the new Growth Hair Serum.',
    coverEmoji: '🧴',
    category: 'Hair Care',
    createdAt: '2026-03-24T00:00:00Z',
  },
]

const CATEGORY_COLORS: Record<string, string> = {
  'Hair Science': 'bg-blue-100 text-blue-700',
  'Ingredients': 'bg-emerald-100 text-emerald-700',
  'Hair Care': 'bg-amber-100 text-amber-700',
  'Results': 'bg-purple-100 text-purple-700',
}

export default async function BlogPage() {
  let posts: Post[] = SEED_POSTS
  try {
    const dbPosts = await prisma.blogPost.findMany({
      where: { published: true },
      orderBy: { createdAt: 'desc' },
      select: { id: true, slug: true, title: true, excerpt: true, coverEmoji: true, category: true, createdAt: true },
    })
    if (dbPosts.length > 0) posts = dbPosts.map((p) => ({ ...p, createdAt: p.createdAt.toISOString() }))
  } catch {}

  return (
    <div className="min-h-screen bg-[#f8f9f4]">
      {/* Hero */}
      <div className="bg-[var(--sf-primary-dark)] text-white py-20 text-center px-4">
        <p className="text-[var(--sf-gold-dark)] font-semibold text-sm uppercase tracking-widest mb-3"><T>{"The CELLAVIVA Journal"}</T></p>
        <h1 className="text-4xl sm:text-5xl font-black mb-4"><T>{"Hair Care Science, Simplified"}</T></h1>
        <p className="text-white/70 max-w-lg mx-auto text-lg">
          <T>{"Expert-backed guides on hair loss, scalp health, and the plant science behind healthy hair."}</T>
        </p>
      </div>

      {/* Posts grid */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {posts.map((post) => (
            <Link
              key={post.id}
              href={`/blog/${post.slug}`}
              className="group bg-white rounded-3xl overflow-hidden shadow-sm hover:shadow-lg transition-shadow border border-gray-100"
            >
              {/* Cover */}
              <div className="aspect-[16/9] bg-gradient-to-br from-[var(--sf-accent-light)] to-[#C9D8C9] flex items-center justify-center">
                <span className="text-7xl"><EmojiIcon emoji={post.coverEmoji} /></span>
              </div>

              {/* Content */}
              <div className="p-6">
                <div className="flex items-center gap-2 mb-3">
                  <span className={`text-xs font-semibold rounded-full px-2.5 py-0.5 ${CATEGORY_COLORS[post.category] ?? 'bg-gray-100 text-gray-600'}`}>
                    <T>{post.category}</T>
                  </span>
                  <span className="text-xs text-gray-400"><LocalDate iso={String(post.createdAt)} /></span>
                </div>
                <h2 className="text-lg font-black text-gray-900 mb-2 group-hover:text-[var(--sf-primary)] transition-colors leading-snug">
                  <T>{post.title}</T>
                </h2>
                <p className="text-sm text-gray-500 line-clamp-2"><T>{post.excerpt}</T></p>
                <p className="mt-4 text-sm font-semibold text-[var(--sf-primary)] group-hover:underline"><T>{"Read more →"}</T></p>
              </div>
            </Link>
          ))}
        </div>

        {/* CTA strip */}
        <div className="mt-16 bg-[var(--sf-primary-dark)] rounded-3xl p-8 text-white text-center">
          <p className="text-[var(--sf-gold-dark)] font-semibold text-sm uppercase tracking-widest mb-3"><T>{"Ready to start?"}</T></p>
          <h3 className="text-2xl font-black mb-3"><T>{"See the products behind the science"}</T></h3>
          <Link href="/products" className="inline-flex items-center gap-2 bg-[var(--sf-gold)] hover:bg-[var(--sf-primary)] text-white font-bold px-7 py-3.5 rounded-2xl text-sm transition-colors">
            <T>{"Explore the Collection →"}</T>
          </Link>
        </div>
      </div>
    </div>
  )
}
