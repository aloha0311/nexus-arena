import { useEffect, useState } from 'react'
import { cn, countdownParts } from '../../lib/utils'

export function useNow(active = true, interval = 1000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!active) return
    const t = window.setInterval(() => setNow(Date.now()), interval)
    return () => window.clearInterval(t)
  }, [active, interval])
  return now
}

export function Countdown({
  target,
  className,
  prefix,
  placeholder = '已开始',
}: {
  target: number
  className?: string
  prefix?: string
  placeholder?: string
}) {
  const now = useNow()
  const diff = target - now
  if (diff <= 0) return <span className={className}>{placeholder}</span>
  const { d, h, m, s } = countdownParts(diff)
  return (
    <span className={cn('font-mono tabular-nums', className)}>
      {prefix}
      {d > 0 ? `${d}d ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`}
    </span>
  )
}

export function CountdownCells({
  target,
  label = '距离结束',
  tone = 'rose',
  className,
}: {
  target: number
  label?: string
  tone?: 'rose' | 'cyan' | 'brand'
  className?: string
}) {
  const now = useNow()
  const diff = Math.max(0, target - now)
  const { d, h, m, s } = countdownParts(diff)
  const units = [
    ...(d > 0 ? [{ v: String(d).padStart(2, '0'), l: '天' }] : []),
    { v: String(h).padStart(2, '0'), l: '时' },
    { v: String(m).padStart(2, '0'), l: '分' },
    { v: String(s).padStart(2, '0'), l: '秒' },
  ]
  const color = {
    rose: 'text-rose border-rose/25',
    cyan: 'text-cyan border-cyan/25',
    brand: 'text-brand-300 border-brand/25',
  }[tone]

  return (
    <div className={cn('flex items-center gap-1.5', className)} aria-label={`${label} ${diff} 毫秒`}>
      {units.map((u) => (
        <div key={u.l} className={cn('min-w-[46px] rounded-lg border bg-surface/70 px-2 py-1.5 text-center backdrop-blur', color)}>
          <div className="font-display text-lg font-semibold leading-none tabular-nums">{u.v}</div>
          <div className="mt-1 font-mono text-[9px] tracking-widest text-faint">{u.l}</div>
        </div>
      ))}
    </div>
  )
}