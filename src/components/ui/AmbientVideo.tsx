'use client'
import { useEffect, useRef } from 'react'

/**
 * Silent, looping background video. Shows the poster until the video can play,
 * plays only while on screen, and stays on the poster for visitors who prefer
 * reduced motion.
 */
export function AmbientVideo({
  src,
  poster,
  className = '',
  eager = false,
}: {
  src: string
  poster: string
  className?: string
  /** Start loading right away (e.g. the hero); otherwise only when near the screen. */
  eager?: boolean
}) {
  const ref = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const v = ref.current
    if (!v) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      v.pause()
      return
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          if (v.preload === 'none') v.preload = 'auto'
          void v.play().catch(() => {})
        } else {
          v.pause()
        }
      },
      { rootMargin: '200px 0px' },
    )
    io.observe(v)
    return () => io.disconnect()
  }, [src])

  return (
    <video
      ref={ref}
      key={src}
      src={src}
      poster={poster}
      muted
      loop
      playsInline
      preload={eager ? 'auto' : 'none'}
      aria-hidden
      className={className}
    />
  )
}
