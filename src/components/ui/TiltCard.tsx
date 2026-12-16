'use client'
import { useRef } from 'react'

/**
 * A card that tilts gently towards the cursor, with a soft light that follows it
 * and a gold sheen that runs along the border on hover (styles: .lux-tilt).
 * Tilt only on devices with a precise pointer; off for reduced motion.
 */
export function TiltCard({
  className = '',
  maxTilt = 6,
  children,
}: {
  className?: string
  maxTilt?: number
  children: React.ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const frame = useRef(0)

  function canTilt() {
    return window.matchMedia('(hover: hover) and (pointer: fine)').matches
      && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  }

  function onMove(e: React.PointerEvent<HTMLDivElement>) {
    const el = ref.current
    if (!el || e.pointerType !== 'mouse' || !canTilt()) return
    const { clientX, clientY } = e
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => {
      const r = el.getBoundingClientRect()
      const x = (clientX - r.left) / r.width  // 0..1
      const y = (clientY - r.top) / r.height  // 0..1
      el.style.setProperty('--ry', `${((x - 0.5) * 2 * maxTilt).toFixed(2)}deg`)
      el.style.setProperty('--rx', `${((0.5 - y) * 2 * maxTilt).toFixed(2)}deg`)
      el.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`)
      el.style.setProperty('--my', `${(y * 100).toFixed(1)}%`)
    })
  }

  function onLeave() {
    const el = ref.current
    if (!el) return
    cancelAnimationFrame(frame.current)
    el.style.setProperty('--rx', '0deg')
    el.style.setProperty('--ry', '0deg')
  }

  return (
    <div ref={ref} className={`lux-tilt ${className}`} onPointerMove={onMove} onPointerLeave={onLeave}>
      {children}
    </div>
  )
}
