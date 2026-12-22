'use client'
import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { ChevronsLeftRight } from 'lucide-react'

interface Props {
  before: string
  after: string
  beforeLabel: string
  afterLabel: string
  /** Read out for the handle. */
  label: string
  rtl: boolean
}

/** Two photos on top of each other with a handle to drag. "Before" sits on the reading side. */
export function CompareSlider({ before, after, beforeLabel, afterLabel, label, rtl }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState(50) // how much of "before" is showing, in %

  const clamp = (n: number) => Math.min(96, Math.max(4, n))
  function follow(e: PointerEvent) {
    const r = box.current?.getBoundingClientRect()
    if (!r) return
    const x = ((e.clientX - r.left) / r.width) * 100
    setPos(clamp(rtl ? 100 - x : x))
  }
  function onKey(e: KeyboardEvent) {
    const step = { ArrowLeft: rtl ? 5 : -5, ArrowRight: rtl ? -5 : 5, Home: -100, End: 100 }[e.key]
    if (step === undefined) return
    e.preventDefault()
    setPos(p => clamp(p + step))
  }

  const chip = 'absolute top-4 rounded-full px-3.5 py-1.5 text-xs font-semibold pointer-events-none'
  return (
    <div
      ref={box}
      onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); follow(e) }}
      onPointerMove={e => { if (e.currentTarget.hasPointerCapture(e.pointerId)) follow(e) }}
      className="relative aspect-square w-full cursor-ew-resize touch-pan-y select-none overflow-hidden rounded-[var(--sf-radius-card)]"
    >
      <img src={after} alt={afterLabel} draggable={false} className="absolute inset-0 h-full w-full object-cover object-[50%_40%]" />
      <img
        src={before}
        alt={beforeLabel}
        draggable={false}
        className="absolute inset-0 h-full w-full object-cover object-[50%_40%]"
        style={{ clipPath: rtl ? `inset(0 0 0 ${100 - pos}%)` : `inset(0 ${100 - pos}% 0 0)` }}
      />

      <span className={`${chip} start-4 bg-white/90 text-[#17281F]`}>{beforeLabel}</span>
      <span className={`${chip} end-4 bg-[#1F4D3A] text-[#F7F4EC]`}>{afterLabel}</span>

      <div className="absolute inset-y-0 w-0.5 bg-white/90" style={{ [rtl ? 'right' : 'left']: `${pos}%` }}>
        <div
          role="slider"
          tabIndex={0}
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(pos)}
          onKeyDown={onKey}
          className="absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#FDFCF8] text-[#1F4D3A] shadow-lg focus:outline-none focus-visible:ring-4 focus-visible:ring-[#C5A46D]"
        >
          <ChevronsLeftRight className="h-5 w-5" />
        </div>
      </div>
    </div>
  )
}
