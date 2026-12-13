import type { Metadata } from 'next'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Suspense } from 'react'
import { SearchInput } from './SearchInput'
import { ProductCard } from './ProductCard'
import { prisma } from '@/lib/prisma'
import { EmojiIcon } from '@/components/ui/EmojiIcon'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'All Products',
  description: 'Shop the full Stemuvita™ plant-based hair care routine.',
}

const BADGES = ['100% Plant-Based', 'Clinically Tested', 'Cruelty-Free & Vegan', 'Sulfate-Free']

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>
}) {
  const { q } = await searchParams
  const query = (q ?? '').toLowerCase().trim()

  const [dbProducts, comingSoonProducts] = await Promise.all([
    prisma.product.findMany({
      where: { active: true },
      orderBy: [{ featured: 'desc' }, { createdAt: 'asc' }],
    }).catch(() => []),
    prisma.product.findMany({
      where: { active: false, comingSoon: true },
      orderBy: { createdAt: 'desc' },
    }).catch(() => []),
  ])

  const products = query
    ? dbProducts.filter(p =>
        p.title.toLowerCase().includes(query) ||
        p.description.toLowerCase().includes(query))
    : dbProducts

  return (
    <div className="min-h-screen lux-paper">
      <div className="relative overflow-hidden text-white py-24 text-center px-4 bg-[var(--sf-ink)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/brand/stemuvita-flatlay.webp" alt="" className="lux-kenburns absolute inset-0 w-full h-full object-cover opacity-40" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(8,23,17,0.55),rgba(8,23,17,0.92))]" />
        <div className="relative">
        <p className="lux-eyebrow on-dark mb-6">The routine</p>
        <h1 className="lux-display text-[3rem] sm:text-[4.2rem] text-[#F7F4EC] mb-5">All <em className="lux-gold-text">Products</em></h1>
        <p className="text-white/70 max-w-lg mx-auto text-lg">
          Two products. One complete scalp routine. Visible results in 4 weeks.
        </p>
        <div className="flex flex-wrap justify-center gap-3 mt-8">
          {BADGES.map(b => (
            <span key={b} className="inline-block border border-[var(--sf-gold)]/35 rounded-full px-4 py-1.5 text-[10px] uppercase tracking-[0.2em] text-[#F7F4EC]/85">{b}</span>
          ))}
        </div>
        <Suspense><SearchInput defaultValue={q} /></Suspense>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        {products.length === 0 && (
          <div className="text-center py-20">
            <p className="text-2xl font-black text-gray-300 mb-2">No products found</p>
            <p className="text-gray-400 text-sm">Try a different search term.</p>
            <Link href="/products" className="mt-5 inline-block text-sm text-[var(--sf-primary)] hover:underline font-semibold">Clear search</Link>
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {products.map(product => (
            <ProductCard key={product.id} product={product as any} />
          ))}
        </div>

        {/* Coming Soon section */}
        {comingSoonProducts.length > 0 && !query && (
          <div className="mt-16">
            <div className="flex items-center gap-4 mb-8">
              <div className="flex-1 h-px bg-gray-200" />
              <div className="text-center">
                <span className="inline-block text-[var(--sf-gold-dark)] text-[10px] font-semibold uppercase tracking-[0.3em] px-4 py-2 rounded-full border border-[var(--sf-gold)]/40">
                  Coming Soon
                </span>
              </div>
              <div className="flex-1 h-px bg-gray-200" />
            </div>
            <p className="text-center text-gray-500 text-sm mb-8 max-w-md mx-auto">
              New additions to the CELLAVIVA routine are on the way. Stay tuned.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {comingSoonProducts.map(product => (
                <div key={product.id} className="relative bg-white rounded-3xl border border-gray-100 overflow-hidden shadow-sm opacity-80 select-none">
                  {/* Image / placeholder */}
                  <div className="aspect-square bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center relative">
                    {product.images?.[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={product.images[0]} alt={product.title} className="w-full h-full object-cover grayscale-[60%]" />
                    ) : (
                      <span className="text-7xl"><EmojiIcon emoji="🌿" /></span>
                    )}
                    {/* Lock overlay */}
                    <div className="absolute inset-0 bg-white/20 flex items-end justify-center pb-6">
                      <span className="bg-white/90 backdrop-blur-sm text-gray-700 font-bold text-xs px-4 py-2 rounded-full shadow-sm">
                        <EmojiIcon emoji="🔒" /> Not available yet
                      </span>
                    </div>
                  </div>
                  <div className="p-6">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-[var(--sf-gold-dark)] mb-1">Coming Soon</p>
                    <h3 className="text-xl font-black text-gray-900 mb-2">{product.title}</h3>
                    {product.description && (
                      <p className="text-gray-500 text-sm line-clamp-2 mb-4">{product.description}</p>
                    )}
                    <div className="flex items-center gap-3">
                      {product.salePrice && (
                        <span className="text-2xl font-black text-gray-400">${product.salePrice}</span>
                      )}
                      {product.price && (
                        <span className={`font-semibold ${product.salePrice ? 'text-sm text-gray-400 line-through' : 'text-2xl font-black text-gray-400'}`}>
                          ${product.price}
                        </span>
                      )}
                    </div>
                    <button disabled className="mt-4 w-full py-3 rounded-2xl bg-gray-100 text-gray-400 font-bold text-sm cursor-not-allowed">
                      Notify Me When Available
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-12 bg-[var(--sf-dark-bg)] rounded-3xl p-8 sm:p-10 text-white text-center">
          <p className="text-[var(--sf-accent-light)] font-semibold text-sm uppercase tracking-widest mb-3">Best Value</p>
          <h3 className="text-3xl font-black mb-3">Get the Complete Routine</h3>
          <p className="text-white/70 mb-6 max-w-lg mx-auto">
            Use the Hair Cleanse and Scalp Serum together for maximum results.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" variant="accent" asChild>
              <Link href="/products/stemuvita">Shop Hair Cleanse</Link>
            </Button>
            <Button size="lg" className="bg-white/10 backdrop-blur-sm border border-white/30 text-white hover:bg-white/20" asChild>
              <Link href="/products/stemuvita-serum">Shop Scalp Serum</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
