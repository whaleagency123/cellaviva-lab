'use client'

/**
 * Order confirmed: a gold ring draws itself, then the check, with a soft glow;
 * a few leaves drift down across the screen once. Nothing loops, nothing stays.
 * With reduced motion the finished check is shown and the leaves are left out.
 */

// Fixed positions so server and client render the same thing.
const LEAVES = [
  { left: 8,  delay: 0.1, dur: 6.2, size: 18, hue: 'gold',  sway: 1 },
  { left: 18, delay: 0.9, dur: 7.4, size: 14, hue: 'green', sway: -1 },
  { left: 29, delay: 0.4, dur: 5.8, size: 20, hue: 'green', sway: 1 },
  { left: 41, delay: 1.3, dur: 6.8, size: 15, hue: 'gold',  sway: -1 },
  { left: 52, delay: 0.2, dur: 7.0, size: 22, hue: 'green', sway: 1 },
  { left: 63, delay: 1.0, dur: 6.0, size: 16, hue: 'gold',  sway: -1 },
  { left: 74, delay: 0.6, dur: 7.6, size: 19, hue: 'green', sway: 1 },
  { left: 85, delay: 1.5, dur: 6.4, size: 14, hue: 'gold',  sway: -1 },
  { left: 93, delay: 0.3, dur: 7.2, size: 17, hue: 'green', sway: 1 },
]

function Leaf({ size, hue }: { size: number; hue: 'gold' | 'green' }) {
  const fill = hue === 'gold' ? 'var(--sf-gold)' : 'var(--sf-primary)'
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <path d="M4 20C4 10 10 4 20 4c0 10-6 16-16 16Z" style={{ fill }} opacity="0.85" />
      <path d="M4 20 15 9" style={{ stroke: 'var(--sf-ivory, #F7F4EC)' }} strokeWidth="1" strokeLinecap="round" opacity="0.7" />
    </svg>
  )
}

export function SuccessMark() {
  return (
    <>
      <div className="lux-success-mark relative w-24 h-24 mx-auto mb-6">
        <span className="lux-success-glow absolute inset-0 rounded-full" aria-hidden />
        <svg viewBox="0 0 96 96" className="relative w-full h-full" aria-hidden>
          <circle cx="48" cy="48" r="44" style={{ fill: 'color-mix(in srgb, var(--sf-gold) 10%, transparent)' }} />
          <circle className="lux-success-ring" cx="48" cy="48" r="44" fill="none" style={{ stroke: 'var(--sf-gold)' }} strokeWidth="1.5" pathLength={1} />
          <path className="lux-success-check" d="M30 49.5 42.5 62 67 36" fill="none" style={{ stroke: 'var(--sf-gold-dark)' }} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" pathLength={1} />
        </svg>
      </div>

      <div className="lux-leaves fixed inset-0 z-40 pointer-events-none overflow-hidden" aria-hidden>
        {LEAVES.map((l, i) => (
          <span
            key={i}
            className="lux-leaf absolute -top-10"
            style={{ left: `${l.left}%`, animationDelay: `${l.delay}s`, animationDuration: `${l.dur}s` } as React.CSSProperties}
          >
            <span
              className="lux-leaf-sway block"
              style={{ '--sway': l.sway, animationDelay: `${l.delay}s` } as React.CSSProperties}
            >
              <Leaf size={l.size} hue={l.hue as 'gold' | 'green'} />
            </span>
          </span>
        ))}
      </div>
    </>
  )
}
