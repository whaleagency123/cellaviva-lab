import { cn } from '@/lib/utils'

/** Building blocks for the admin pages, in the brand's green-on-cream look. */

export function Page({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn('px-4 py-5 sm:px-6 lg:px-8 lg:py-8 max-w-[1400px] mx-auto space-y-6', className)}>{children}</div>
}

export function PageHeader({ title, subtitle, actions, eyebrow }: { title: string; subtitle?: React.ReactNode; actions?: React.ReactNode; eyebrow?: string }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#9A7A43] mb-1">{eyebrow}</p>}
        <h1 className="text-[30px] sm:text-[34px] leading-tight text-[#10231A]">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-[#566A5D]">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function Card({ children, className, title, action }: { children: React.ReactNode; className?: string; title?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className={cn('rounded-2xl border border-[#E6DFCF] bg-white p-5 shadow-[0_1px_2px_rgba(16,35,26,.04),0_10px_30px_-18px_rgba(16,35,26,.18)]', className)}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#1F4D3A]">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

export function Stat({ label, value, hint, icon: Icon, tone = 'green', pulse }: {
  label: string
  value: React.ReactNode
  hint?: React.ReactNode
  icon?: React.ElementType
  tone?: 'green' | 'gold' | 'red' | 'blue' | 'ink'
  pulse?: boolean
}) {
  const tones = {
    green: 'bg-[#E4EBE1] text-[#1F4D3A]',
    gold: 'bg-[#F4ECD8] text-[#9A7A43]',
    red: 'bg-[#FBE9E7] text-[#B3261E]',
    blue: 'bg-[#E6EEF8] text-[#1D4ED8]',
    ink: 'bg-[#0F2E22] text-[#F1ECDF]',
  }
  return (
    <div className="rounded-2xl border border-[#E6DFCF] bg-white p-4 sm:p-5 shadow-[0_1px_2px_rgba(16,35,26,.04)]">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[12px] font-medium text-[#566A5D]">{label}</p>
        {Icon && (
          <span className={cn('relative flex h-8 w-8 items-center justify-center rounded-xl', tones[tone])}>
            <Icon className="h-4 w-4" />
            {pulse && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#22a06b] ring-2 ring-white animate-pulse" />}
          </span>
        )}
      </div>
      <p className="mt-2 text-[26px] font-semibold tracking-tight text-[#10231A] tabular-nums">{value}</p>
      {hint && <p className="mt-0.5 text-[12px] text-[#64766a]">{hint}</p>}
    </div>
  )
}

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="inline-flex rounded-xl border border-[#E6DFCF] bg-white p-1">
      {options.map(o => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition-colors',
            value === o.value ? 'bg-[#1F4D3A] text-[#FBF9F3]' : 'text-[#566A5D] hover:bg-[#F4F0E6]',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** Horizontal bars for "top N" lists. */
export function BarList({ rows, empty = 'No data yet' }: { rows: { name: string; visitors: number }[]; empty?: string }) {
  const max = Math.max(1, ...rows.map(r => r.visitors))
  if (!rows.length) return <p className="py-6 text-center text-sm text-[#8e9a90]">{empty}</p>
  return (
    <ul className="space-y-2">
      {rows.map(r => (
        <li key={r.name} className="relative flex items-center justify-between gap-3 overflow-hidden rounded-lg px-3 py-2 text-sm">
          <span className="absolute inset-y-0 left-0 rounded-lg bg-[#E4EBE1]" style={{ width: `${(r.visitors / max) * 100}%` }} />
          <span className="relative truncate text-[#10231A]" dir="auto">{r.name}</span>
          <span className="relative tabular-nums font-semibold text-[#1F4D3A]">{r.visitors}</span>
        </li>
      ))}
    </ul>
  )
}

export function Badge({ children, tone = 'neutral' }: { children: React.ReactNode; tone?: 'neutral' | 'green' | 'gold' | 'red' | 'blue' | 'violet' }) {
  const tones = {
    neutral: 'bg-[#F1ECE0] text-[#53675a]',
    green: 'bg-[#E4EBE1] text-[#1F4D3A]',
    gold: 'bg-[#F4ECD8] text-[#8a6a33]',
    red: 'bg-[#FBE9E7] text-[#B3261E]',
    blue: 'bg-[#E6EEF8] text-[#1D4ED8]',
    violet: 'bg-[#F0EAF8] text-[#6D28D9]',
  }
  return <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11.5px] font-medium whitespace-nowrap', tones[tone])}>{children}</span>
}

export const btn = {
  primary: 'inline-flex items-center justify-center gap-2 rounded-xl bg-[#1F4D3A] px-4 py-2 text-sm font-semibold text-[#FBF9F3] hover:bg-[#163A2B] disabled:opacity-50 transition-colors',
  ghost: 'inline-flex items-center justify-center gap-2 rounded-xl border border-[#DDD5C2] bg-white px-3.5 py-2 text-sm font-medium text-[#10231A] hover:bg-[#F4F0E6] disabled:opacity-50 transition-colors',
  input: 'w-full rounded-xl border border-[#DDD5C2] bg-white px-3 py-2 text-sm text-[#10231A] placeholder:text-[#9aa59c] focus:outline-none focus:border-[#2E6B4F] focus:ring-2 focus:ring-[#2E6B4F]/15',
}
