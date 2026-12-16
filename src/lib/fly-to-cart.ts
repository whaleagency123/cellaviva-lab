'use client'

/** Fired when a product "lands" in the cart, so the header cart icon can bump. */
export const CART_BUMP_EVENT = 'cellaviva:cart-bump'

function bump() {
  window.dispatchEvent(new Event(CART_BUMP_EVENT))
}

/** The visible header cart button (the one with data-cart-target). */
function findCartTarget(): HTMLElement | null {
  const all = document.querySelectorAll<HTMLElement>('[data-cart-target]')
  for (const el of all) {
    const r = el.getBoundingClientRect()
    if (r.width > 0 && r.height > 0) return el
  }
  return null
}

/**
 * A small round product image flies in an arc from `from` (usually the clicked
 * button) to the header cart icon, then the icon bumps. Resolves when it lands.
 * With reduced motion, or if either end is missing, it only bumps the icon.
 */
export function flyToCart(from: Element | null, imageSrc?: string): Promise<void> {
  return new Promise((resolve) => {
    const target = findCartTarget()
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!from || !target || reduce || typeof document.body.animate !== 'function') {
      bump()
      resolve()
      return
    }

    const a = from.getBoundingClientRect()
    const b = target.getBoundingClientRect()
    const size = 64
    const startX = a.left + a.width / 2 - size / 2
    const startY = a.top + a.height / 2 - size / 2
    const dx = b.left + b.width / 2 - size / 2 - startX
    const dy = b.top + b.height / 2 - size / 2 - startY

    const dot = document.createElement('div')
    dot.setAttribute('aria-hidden', 'true')
    Object.assign(dot.style, {
      position: 'fixed',
      left: `${startX}px`,
      top: `${startY}px`,
      width: `${size}px`,
      height: `${size}px`,
      borderRadius: '9999px',
      overflow: 'hidden',
      zIndex: '9999',
      pointerEvents: 'none',
      background: 'var(--sf-ivory, #F7F4EC)',
      border: '1.5px solid var(--sf-gold, #C5A46D)',
      boxShadow: '0 18px 40px -12px rgba(8, 23, 17, 0.55)',
    } satisfies Partial<CSSStyleDeclaration>)
    if (imageSrc) {
      const img = document.createElement('img')
      img.src = imageSrc
      img.alt = ''
      Object.assign(img.style, { width: '100%', height: '100%', objectFit: 'cover' })
      dot.appendChild(img)
    }
    document.body.appendChild(dot)

    // An arc: rise above the straight line at the halfway point.
    const lift = Math.min(160, Math.max(60, Math.abs(dy) * 0.35))
    const anim = dot.animate(
      [
        { transform: 'translate(0, 0) scale(0.6)', opacity: 0 },
        { transform: 'translate(0, -12px) scale(1)', opacity: 1, offset: 0.12 },
        { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - lift}px) scale(0.75)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${dx}px, ${dy}px) scale(0.22)`, opacity: 0.6 },
      ],
      { duration: 850, easing: 'cubic-bezier(0.45, 0, 0.25, 1)', fill: 'forwards' },
    )
    const done = () => {
      dot.remove()
      bump()
      resolve()
    }
    anim.onfinish = done
    anim.oncancel = done
  })
}
