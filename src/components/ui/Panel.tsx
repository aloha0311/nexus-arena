import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '../../lib/utils'

export function Panel({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('panel relative overflow-hidden', className)} {...props}>
      {children}
    </div>
  )
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  className,
}: {
  eyebrow: string
  title: string
  description?: string
  actions?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between', className)}>
      <div>
        <div className="mb-2 flex items-center gap-2">
          <span className="h-px w-6 bg-gradient-to-r from-brand to-cyan" />
          <span className="eyebrow">{eyebrow}</span>
        </div>
        <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[30px]">
          {title}
        </h1>
        {description && <p className="mt-2 max-w-2xl text-[13px] leading-6 text-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function SectionTitle({
  eyebrow,
  title,
  action,
  className,
}: {
  eyebrow?: string
  title: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('mb-4 flex items-end justify-between gap-4', className)}>
      <div>
        {eyebrow && <div className="mono-label mb-1.5">{eyebrow}</div>}
        <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-ink">{title}</h2>
      </div>
      {action}
    </div>
  )
}

export function Stat({
  label,
  value,
  sub,
  icon,
  tone = 'default',
  className,
}: {
  label: string
  value: ReactNode
  sub?: ReactNode
  icon?: ReactNode
  tone?: 'default' | 'brand' | 'cyan' | 'green' | 'amber' | 'rose'
  className?: string
}) {
  const glow = {
    default: 'from-white/[0.04]',
    brand: 'from-brand/[0.12]',
    cyan: 'from-cyan/[0.1]',
    green: 'from-green/[0.1]',
    amber: 'from-amber/[0.1]',
    rose: 'from-rose/[0.1]',
  }[tone]

  return (
    <div className={cn('panel relative p-4', className)}>
      <div className={cn('pointer-events-none absolute -right-6 -top-8 h-24 w-24 rounded-full bg-gradient-to-b to-transparent blur-2xl', glow)} />
      <div className="flex items-start justify-between">
        <span className="mono-label">{label}</span>
        {icon && <span className="text-faint">{icon}</span>}
      </div>
      <div className="mt-2.5 font-display text-[24px] font-semibold leading-none tracking-tight text-ink">{value}</div>
      {sub && <div className="mt-2 text-[11px] text-faint">{sub}</div>}
    </div>
  )
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode
  title: string
  description?: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-col items-center justify-center rounded-2xl border border-dashed border-line-strong px-6 py-14 text-center', className)}>
      {icon && <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl border border-line-strong bg-ghost text-faint">{icon}</div>}
      <div className="text-sm font-medium text-ink">{title}</div>
      {description && <p className="mt-1.5 max-w-sm text-xs leading-5 text-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Progress({
  value,
  max = 100,
  tone = 'brand',
  className,
  height = 'h-1.5',
}: {
  value: number
  max?: number
  tone?: 'brand' | 'cyan' | 'green' | 'amber' | 'rose'
  className?: string
  height?: string
}) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100))
  const bar = {
    brand: 'from-brand to-cyan',
    cyan: 'from-cyan to-brand',
    green: 'from-green to-cyan',
    amber: 'from-amber to-rose',
    rose: 'from-rose to-amber',
  }[tone]
  return (
    <div className={cn('w-full overflow-hidden rounded-full bg-ghost-strong', height, className)}>
      <div
        className={cn('h-full rounded-full bg-gradient-to-r transition-all duration-700', bar)}
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'animate-pulse rounded-lg bg-gradient-to-r from-white/[0.04] via-white/[0.08] to-white/[0.04] bg-[length:200%_100%]',
        className,
      )}
    />
  )
}