import type { LucideIcon } from 'lucide-react'
import { AnimatedNumber } from '../brand/AnimatedNumber'
import { cn } from '../../lib/utils'

export interface MetricItem {
  label: string
  value: number | string
  sub?: string
  delta?: string
  icon?: LucideIcon
  tone?: string
  suffix?: string
  decimals?: number
}

export function MetricsBand({ items, className }: { items: MetricItem[]; className?: string }) {
  const cols = items.length <= 3 ? 'sm:grid-cols-3' : items.length === 4 ? 'sm:grid-cols-4' : 'sm:grid-cols-5'
  return (
    <div className={cn('panel mb-4 overflow-hidden', className)}>
      <div className={cn('grid grid-cols-2', cols)}>
        {items.map((item, i) => {
          const Icon = item.icon
          return (
            <div
              key={item.label}
              className={cn(
                'flex items-center gap-3 px-4 py-3.5',
                i > 0 && 'sm:border-l sm:border-line',
                i % 2 === 1 && 'border-l border-line',
                i >= 2 && 'border-t border-line sm:border-t-0',
              )}
            >
              {Icon ? (
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-ghost">
                  <Icon className={cn('h-4 w-4', item.tone ?? 'text-muted')} strokeWidth={1.8} />
                </span>
              ) : null}
              <div className="min-w-0">
                <div className="mono-label truncate">{item.label}</div>
                <div className="mt-1 flex items-baseline gap-1">
                  <span className="font-display text-[18px] font-semibold leading-none text-ink">
                    {typeof item.value === 'number' ? (
                      <AnimatedNumber value={item.value} suffix={item.suffix ?? ''} decimals={item.decimals ?? 0} />
                    ) : (
                      <>{item.value}{item.suffix}</>
                    )}
                  </span>
                  {item.delta && <span className="font-mono text-[8.5px] text-green">{item.delta}</span>}
                </div>
                {item.sub && <div className="mt-1 truncate text-[8.5px] text-faint">{item.sub}</div>}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}