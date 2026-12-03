import type { ReactNode } from 'react'
import { cn } from '../../lib/utils'

export interface TabItem<K extends string = string> {
  key: K
  label: ReactNode
  count?: number
  icon?: ReactNode
}

export function Tabs<K extends string>({
  tabs,
  value,
  onChange,
  variant = 'pill',
  className,
}: {
  tabs: TabItem<K>[]
  value: K
  onChange: (key: K) => void
  variant?: 'pill' | 'underline'
  className?: string
}) {
  if (variant === 'underline') {
    return (
      <div className={cn('flex items-center gap-6 overflow-x-auto border-b border-line scrollbar-none', className)} role="tablist">
        {tabs.map((tab) => {
          const active = tab.key === value
          return (
            <button
              key={tab.key}
              role="tab"
              aria-selected={active}
              onClick={() => onChange(tab.key)}
              className={cn(
                'relative flex shrink-0 items-center gap-2 pb-3 pt-1 text-[13px] transition',
                active ? 'text-ink' : 'text-muted hover:text-ink',
              )}
            >
              {tab.icon}
              {tab.label}
              {typeof tab.count === 'number' && (
                <span className={cn('rounded px-1 font-mono text-[10px]', active ? 'bg-brand/20 text-brand-300' : 'bg-ghost-strong text-faint')}>
                  {tab.count}
                </span>
              )}
              {active && <span className="absolute inset-x-0 -bottom-px h-[2px] bg-gradient-to-r from-brand to-cyan" />}
            </button>
          )
        })}
      </div>
    )
  }

  return (
    <div className={cn('inline-flex items-center gap-1 rounded-xl border border-line bg-surface/60 p-1', className)} role="tablist">
      {tabs.map((tab) => {
        const active = tab.key === value
        return (
          <button
            key={tab.key}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.key)}
            className={cn(
              'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs transition',
              active ? 'bg-ghost-strong text-ink shadow-sm' : 'text-muted hover:text-ink',
            )}
          >
            {tab.icon}
            {tab.label}
            {typeof tab.count === 'number' && (
              <span className={cn('font-mono text-[10px]', active ? 'text-brand-300' : 'text-faint')}>{tab.count}</span>
            )}
          </button>
        )
      })}
    </div>
  )
}