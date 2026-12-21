import { cn } from '@/lib/utils'

/** Building blocks for the admin pages: a plain, quiet look like a commerce back office. */

export function Page({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn('px-4 py-5 sm:px-6 lg:px-8 lg:py-6 max-w-[1200px] mx-auto space-y-4', className)}>{children}</div>
}

/** Title row. `eyebrow` and `subtitle` are kept for compatibility; only a short subtitle is shown. */
export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: React.ReactNode; actions?: React.ReactNode; eyebrow?: string }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-[20px] font-semibold leading-7 text-[#303030]">{title}</h1>
        {subtitle && <p className="mt-0.5 max-w-2xl text-[13px] text-[#616161]">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function Card({ children, className, title, action }: { children: React.ReactNode; className?: string; title?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className={cn('rounded-xl bg-white p-4 shadow-[0_1px_0_rgba(26,26,26,.07),0_0_0_1px_rgba(26,26,26,.07)]', className)}>
      {(title || action) && (
        <div className="mb-3 flex items-center justify-between gap-3">
          {title && <h2 className="text-[14px] font-semibold text-[#303030]">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

export function Stat({ label, value, hint, pulse }: {
  label: string
  value: React.ReactNode
  hint?: React.ReactNode
  icon?: React.ElementType
  tone?: 'green' | 'gold' | 'red' | 'blue' | 'ink'
  pulse?: boolean
}) {
  return (
    <div className="rounded-xl bg-white p-4 shadow-[0_1px_0_rgba(26,26,26,.07),0_0_0_1px_rgba(26,26,26,.07)]">
      <p className="flex items-center gap-1.5 text-[13px] font-medium text-[#616161]">
        {pulse && <span className="h-2 w-2 rounded-full bg-[#29845A] animate-pulse" />}
        {label}
      </p>
      <p className="mt-1 text-[20px] font-semibold text-[#303030] tabular-nums">{value}</p>
      {hint && <p className="mt-0.5 text-[12px] text-[#8A8A8A]">{hint}</p>}
    </div>
  )
}

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="inline-flex rounded-lg bg-[#F1F1F1] p-0.5">
      {options.map(o => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'rounded-md px-3 py-1 text-[13px] font-medium transition-colors',
            value === o.value ? 'bg-white text-[#303030] shadow-[0_1px_0_rgba(0,0,0,.08),0_0_0_1px_rgba(0,0,0,.06)]' : 'text-[#616161] hover:text-[#303030]',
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
  if (!rows.length) return <p className="py-6 text-center text-[13px] text-[#8A8A8A]">{empty}</p>
  return (
    <ul className="space-y-1">
      {rows.map(r => (
        <li key={r.name} className="relative flex items-center justify-between gap-3 overflow-hidden rounded-md px-2.5 py-1.5 text-[13px]">
          <span className="absolute inset-y-0 left-0 rounded-md bg-[#F1F1F1]" style={{ width: `${(r.visitors / max) * 100}%` }} />
          <span className="relative truncate text-[#303030]" dir="auto">{r.name}</span>
          <span className="relative tabular-nums font-medium text-[#303030]">{r.visitors}</span>
        </li>
      ))}
    </ul>
  )
}

export function Badge({ children, tone = 'neutral' }: { children: React.ReactNode; tone?: 'neutral' | 'green' | 'gold' | 'red' | 'blue' | 'violet' }) {
  const tones = {
    neutral: 'bg-[#E3E3E3] text-[#616161]',
    green: 'bg-[#AFFEBF] text-[#014B40]',
    gold: 'bg-[#FFD6A4] text-[#5E4200]',
    red: 'bg-[#FEDAD9] text-[#8E0B21]',
    blue: 'bg-[#E0F0FF] text-[#00527C]',
    violet: 'bg-[#EAE5FF] text-[#4F2F9E]',
  }
  return <span className={cn('inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[12px] font-medium whitespace-nowrap', tones[tone])}>{children}</span>
}

export const btn = {
  primary: 'inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#303030] px-3 py-1.5 text-[13px] font-semibold text-[#fff] shadow-[inset_0_-1px_0_rgba(0,0,0,.4),0_1px_0_rgba(0,0,0,.2)] hover:bg-[#1A1A1A] disabled:opacity-50 transition-colors',
  ghost: 'inline-flex items-center justify-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-[13px] font-semibold text-[#303030] shadow-[0_1px_0_rgba(0,0,0,.08),inset_0_0_0_1px_rgba(0,0,0,.13)] hover:bg-[#F7F7F7] disabled:opacity-50 transition-colors',
  input: 'w-full rounded-lg border border-[#8A8A8A]/60 bg-white px-3 py-1.5 text-[13px] text-[#303030] placeholder:text-[#8A8A8A] focus:outline-none focus:border-[#303030] focus:ring-2 focus:ring-[#005BD3]/30',
}
