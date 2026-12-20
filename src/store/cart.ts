'use client'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { CartItem, Product } from '@/types'
import { trackAddToCart } from '@/lib/pixels'

interface CartState {
  items: CartItem[]
  isOpen: boolean
  /** Adds to the cart. Opens the drawer unless `open: false` (e.g. while the fly-to-cart animation runs). */
  addItem: (product: Product, qty?: number, opts?: { open?: boolean }) => void
  removeItem: (productId: string) => void
  updateQty: (productId: string, qty: number) => void
  clearCart: () => void
  /** Replace the cart (link from the cart reminder e-mail). */
  restoreItems: (items: CartItem[]) => void
  openCart: () => void
  closeCart: () => void
  total: () => number
  itemCount: () => number
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,

      addItem: (product, qty = 1, opts) => {
        const open = opts?.open ?? true
        trackAddToCart({ id: product.id, name: product.title, price: product.salePrice ?? product.price, qty })
        set((state) => {
          const existing = state.items.find((i) => i.product.id === product.id)
          if (existing) {
            return {
              items: state.items.map((i) =>
                i.product.id === product.id
                  ? { ...i, quantity: i.quantity + qty }
                  : i
              ),
              isOpen: open || state.isOpen,
            }
          }
          return { items: [...state.items, { product, quantity: qty }], isOpen: open || state.isOpen }
        })
      },

      removeItem: (productId) =>
        set((state) => ({
          items: state.items.filter((i) => i.product.id !== productId),
        })),

      updateQty: (productId, qty) =>
        set((state) => ({
          items:
            qty <= 0
              ? state.items.filter((i) => i.product.id !== productId)
              : state.items.map((i) =>
                  i.product.id === productId ? { ...i, quantity: qty } : i
                ),
        })),

      clearCart: () => set({ items: [] }),
      restoreItems: (items) => set({ items }),
      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),

      total: () =>
        get().items.reduce(
          (sum, i) => sum + (i.product.salePrice ?? i.product.price) * i.quantity,
          0
        ),

      itemCount: () => get().items.reduce((sum, i) => sum + i.quantity, 0),
    }),
    { name: 'cellaviva-cart' }
  )
)
