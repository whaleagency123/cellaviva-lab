'use client'
import { useRef, useState } from 'react'
import { ProductVisual } from './ProductVisual'

/**
 * Main product image area:
 * - images cross-fade (with a slight settle) when the active image changes
 * - on desktop, hovering zooms in where the cursor is
 * - on touch screens, swiping left/right changes the image (mirrored in RTL)
 * Falls back to the branded placeholder when there are no images.
 */
export function GalleryStage({
  images,
  active,
  onChange,
  alt,
  icon,
  label,
  rtl = false,
}: {
  images?: string[]
  active: number
  onChange: (index: number) => void
  alt: string
  icon: string
  label?: string
  rtl?: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)
  const touch = useRef<{ x: number; y: number } | null>(null)
  const [zooming, setZooming] = useState(false)

  if (!images || images.length === 0) {
    return <ProductVisual alt={alt} icon={icon} label={label} />
  }

  const count = images.length
  const go = (dir: 1 | -1) => onChange((active + dir + count) % count)

  function canZoom() {
    return window.matchMedia('(hover: hover) and (pointer: fine)').matches
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const el = ref.current
    if (!el || e.pointerType !== 'mouse' || !canZoom()) return
    const r = el.getBoundingClientRect()
    el.style.setProperty('--zx', `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}%`)
    el.style.setProperty('--zy', `${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`)
    if (!zooming) setZooming(true)
  }

  function onTouchStart(e: React.TouchEvent) {
    const t = e.touches[0]
    touch.current = { x: t.clientX, y: t.clientY }
  }

  function onTouchEnd(e: React.TouchEvent) {
    const start = touch.current
    touch.current = null
    if (!start || count < 2) return
    const t = e.changedTouches[0]
    const dx = t.clientX - start.x
    const dy = t.clientY - start.y
    // A clear horizontal swipe only, so vertical page scrolling is untouched.
    if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.4) return
    const towardsNext = rtl ? dx > 0 : dx < 0
    go(towardsNext ? 1 : -1)
  }

  return (
    <div
      ref={ref}
      className={`lux-gallery absolute inset-0 ${zooming ? 'is-zooming' : ''}`}
      onPointerMove={onPointerMove}
      onPointerLeave={() => setZooming(false)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {images.map((src, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={src + i}
          src={src}
          alt={i === active ? alt : ''}
          aria-hidden={i !== active}
          draggable={false}
          loading={i === 0 ? 'eager' : 'lazy'}
          className={`lux-gallery-img absolute inset-0 w-full h-full object-cover ${i === active ? 'is-active' : ''}`}
        />
      ))}

      {/* Position dots for touch screens, where the thumbnails may be off-screen */}
      {count > 1 && (
        <div className="lg:hidden absolute bottom-3 inset-x-0 z-10 flex justify-center gap-1.5 pointer-events-none" aria-hidden>
          {images.map((_, i) => (
            <span key={i} className={`h-1.5 rounded-full transition-all duration-500 ${i === active ? 'w-5 bg-[var(--sf-gold)]' : 'w-1.5 bg-white/70'}`} />
          ))}
        </div>
      )}
    </div>
  )
}
