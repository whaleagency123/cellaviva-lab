'use client'
import { EmojiIcon } from '@/components/ui/EmojiIcon'

/**
 * Product image, or a branded emerald placeholder while a product has no
 * photo yet (e.g. a pre-order product before its shoot).
 */
export function ProductVisual({
  src, alt, icon, label, className = '',
}: {
  src?: string
  alt: string
  icon: string
  label?: string
  className?: string
}) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} className={`absolute inset-0 w-full h-full object-cover ${className}`} />
  }
  return (
    <div className={`absolute inset-0 lux-forest flex flex-col items-center justify-center text-center p-8 ${className}`}>
      <div className="absolute inset-6 rounded-[calc(var(--sf-radius-card)-0.5rem)] border border-[var(--sf-gold)]/25 pointer-events-none" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/brand/crest-icon-gold.png" alt="" className="h-16 w-auto mb-6 opacity-80" />
      <span className="text-4xl text-[#E7D6A8] mb-4"><EmojiIcon emoji={icon} strokeWidth={1.3} /></span>
      {label && <p className="lux-display text-2xl text-[#F7F4EC] max-w-[16rem]">{label}</p>}
    </div>
  )
}
