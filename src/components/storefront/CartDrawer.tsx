'use client'
import { useState, useEffect } from 'react'
import { X, Plus, Minus, ShoppingBag, Sparkles, Gift } from 'lucide-react'
import Link from 'next/link'
import { useCartStore } from '@/store/cart'
import { formatPrice } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import type { Product } from '@/types'
import { EmojiIcon } from '@/components/ui/EmojiIcon'
import { useT, useLanguage } from '@/lib/i18n'
import { FALLBACK_PRODUCTS, productText } from '@/lib/catalog'
import { cartUpgrade } from '@/lib/bundles'
import { HygieneNotice } from '@/components/storefront/HygieneNotice'
import { CartItemTitle, CartThumb } from '@/components/storefront/CartItemTitle'

export function CartDrawer() {
  const { items, isOpen, closeCart, removeItem, updateQty, addItem, total } = useCartStore()
  const t = useT()
  const { locale } = useLanguage()
  const ar = locale === 'ar'

  // Fetch live products for upsell suggestions
  const [allProducts, setAllProducts] = useState<Product[]>([])
  useEffect(() => {
    fetch('/api/products')
      .then(r => r.json())
      .then((data: Product[]) => Array.isArray(data) && setAllProducts(data))
      .catch(() => {})
  }, [])

  const cartIds = new Set(items.map((i) => i.product.id))
  const upsell = allProducts.filter((p) => !cartIds.has(p.id) && !p.isBundle).slice(0, 2)
  // Bundle & Save: offer to swap shampoo / mask in the cart for the cheaper Duo set.
  const upgrade = cartUpgrade(items, allProducts.length > 0 ? allProducts : FALLBACK_PRODUCTS)

  function applyUpgrade() {
    if (!upgrade) return
    for (const i of upgrade.present) updateQty(i.product.id, i.quantity - 1)
    addItem(upgrade.deal.bundle, 1)
  }
  const cartTotal = total()
  const freeShippingThreshold = 50
  const remainingForFreeShip = Math.max(0, freeShippingThreshold - cartTotal)

  return (
    <>
      {/* Backdrop */}
      {isOpen && (
        <div className="fixed inset-0 bg-black/40 z-50 backdrop-blur-sm" onClick={closeCart} />
      )}

      {/* Drawer */}
      <div
        className={`fixed top-0 right-0 h-full w-full max-w-md bg-[var(--sf-bg)] z-50 shadow-2xl flex flex-col transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-[var(--sf-primary)]" />
            <h2 className="text-2xl text-[var(--sf-text)]" style={{ fontFamily: 'var(--sf-font-display)' }}>{t('cart.title')} <span className="text-[var(--sf-gold-dark)]">({items.length})</span></h2>
          </div>
          <button onClick={closeCart} className="p-2 text-gray-400 hover:text-gray-600 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free shipping progress */}
        {items.length > 0 && (
          <div className="px-6 py-3 bg-[#f0fdf4] border-b border-[#dcfce7]">
            {remainingForFreeShip > 0 ? (
              <>
                <p className="text-xs font-semibold text-[#15803d] mb-1.5">
                  {t('cart.freeShippingProgress', { amount: formatPrice(remainingForFreeShip) })}
                </p>
                <div className="h-1.5 bg-[#dcfce7] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#22c55e] rounded-full transition-all"
                    style={{ width: `${Math.min(100, (cartTotal / freeShippingThreshold) * 100)}%` }}
                  />
                </div>
              </>
            ) : (
              <p className="text-xs font-semibold text-[var(--sf-primary)]"><EmojiIcon emoji="🎉" /> {t('cart.freeShippingUnlocked')}</p>
            )}
          </div>
        )}

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full gap-4 text-center">
              <ShoppingBag className="w-16 h-16 text-gray-200" />
              <p className="text-gray-500 font-medium">{t('cart.empty')}</p>
              <Button onClick={closeCart} asChild>
                <Link href="/products/stemuvita">{t('cart.shopNow')}</Link>
              </Button>
            </div>
          ) : (
            <>
              {/* Remounts on every open, so the items glide in one after another. */}
              <div key={isOpen ? 'open' : 'closed'} className="space-y-4">
                {items.map(({ product, quantity }, idx) => (
                  <div key={product.id} className="lux-stagger-in flex gap-4 py-4 border-b border-gray-50" style={{ animationDelay: `${120 + idx * 80}ms` }}>
                    <CartThumb product={product} className="w-20 h-20 rounded-xl" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-900"><CartItemTitle product={product} className="block truncate" /></p>
                      <p className="text-sm text-[var(--sf-primary)] font-bold mt-0.5">
                        {formatPrice(product.salePrice ?? product.price)}
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                        <button
                          onClick={() => updateQty(product.id, quantity - 1)}
                          className="w-7 h-7 rounded-full border border-gray-200 flex items-center justify-center hover:bg-gray-50"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="text-sm font-semibold w-6 text-center">{quantity}</span>
                        <button
                          onClick={() => updateQty(product.id, quantity + 1)}
                          className="w-7 h-7 rounded-full border border-gray-200 flex items-center justify-center hover:bg-gray-50"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                        <button onClick={() => removeItem(product.id)} className="ml-auto text-xs text-red-400 hover:text-red-600">
                          {t('cart.remove')}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Bundle & Save */}
              {upgrade && (
                <div className="lux-stagger-in mt-5 rounded-2xl lux-forest text-[#F7F4EC] p-4 flex gap-4 items-center" style={{ animationDelay: `${160 + items.length * 80}ms` }}>
                  <CartThumb product={upgrade.deal.bundle} className="w-16 h-16 rounded-xl" />
                  <div className="flex-1 min-w-0">
                    <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.24em] text-[var(--sf-gold-light)] font-semibold mb-1">
                      <Gift className="w-3.5 h-3.5" /> {ar ? `وفّر ${formatPrice(upgrade.deal.savings)}` : `Save ${formatPrice(upgrade.deal.savings)}`}
                    </p>
                    <p className="text-sm leading-snug">
                      {upgrade.kind === 'complete'
                        ? (ar ? `حوّل الشامبو والماسك إلى ${productText(upgrade.deal.bundle, locale).title} وادفع أقل.` : `Switch your shampoo and mask to ${productText(upgrade.deal.bundle, locale).title} and pay less.`)
                        : (ar
                          ? `أضف ${productText(upgrade.missing[0], locale).title} كمجموعة مقابل ${formatPrice(upgrade.delta)} فقط.`
                          : `Add the ${productText(upgrade.missing[0], locale).title.replace(/^Stemuvita /, '')} as a set for only ${formatPrice(upgrade.delta)} more.`)}
                    </p>
                    <button onClick={applyUpgrade} className="mt-2.5 lux-btn lux-btn-gold text-[var(--sf-ink)] !py-2 !px-4 !text-[10px]">
                      {upgrade.kind === 'complete' ? (ar ? 'التحويل إلى المجموعة' : 'Switch to the set') : (ar ? 'الترقية إلى المجموعة' : 'Upgrade to the set')}
                    </button>
                  </div>
                </div>
              )}

              {/* Upsell section */}
              {upsell.length > 0 && (
                <div className="mt-5 pt-5 border-t border-gray-100">
                  <div className="flex items-center gap-2 mb-3">
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    <p className="text-[10px] font-semibold text-[var(--sf-gold-dark)] uppercase tracking-[0.28em]">{t('cart.completeRoutine')}</p>
                  </div>
                  <div className="space-y-3">
                    {upsell.map((product) => (
                      <div key={product.id} className="flex items-center gap-3 p-3 bg-[var(--sf-ivory)] rounded-2xl border border-[var(--sf-gold)]/20">
                        <CartThumb product={product} className="w-12 h-12 rounded-xl" />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-gray-900 leading-snug"><CartItemTitle product={product} className="block truncate" /></p>
                          <p className="text-xs text-[var(--sf-primary)] font-semibold mt-0.5">
                            {formatPrice(product.salePrice ?? product.price)}
                          </p>
                        </div>
                        <button
                          onClick={() => addItem(product, 1)}
                          className="flex-shrink-0 w-7 h-7 rounded-full bg-[var(--sf-primary)] text-white flex items-center justify-center hover:opacity-90 transition-opacity"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="px-6 py-5 border-t border-gray-100 space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">{t('cart.subtotal')}</span>
              <span className="text-2xl text-[var(--sf-text)]" style={{ fontFamily: 'var(--sf-font-display)' }}>{formatPrice(cartTotal)}</span>
            </div>
            <p className="text-xs text-gray-400 text-center">{t('cart.taxesNote')}</p>
            <Link href="/checkout" onClick={closeCart} className="lux-btn lux-btn-emerald w-full">{t('cart.proceedCheckout')}</Link>
            <Link href="/cart" onClick={closeCart} className="lux-btn lux-btn-ghost w-full text-[var(--sf-text)] border-[var(--sf-gold)]/50">{t('cart.viewCart')}</Link>
            <HygieneNotice variant="line" onNavigate={closeCart} className="pt-1" />
          </div>
        )}
      </div>
    </>
  )
}
