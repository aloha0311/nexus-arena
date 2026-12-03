import { useId, useMemo } from 'react'
import { cn } from '../../lib/utils'

export function Sparkline({
  values,
  color = '#725BFF',
  width = 96,
  height = 30,
  className,
  fill = true,
  strokeWidth = 1.6,
}: {
  values: number[]
  color?: string
  width?: number
  height?: number
  className?: string
  fill?: boolean
  strokeWidth?: number
}) {
  const rawId = useId().replace(/:/g, '')
  const id = `spark-${rawId}`

  const { line, area } = useMemo(() => {
    if (!values.length) return { line: '', area: '' }
    const min = Math.min(...values)
    const max = Math.max(...values)
    const span = max - min || 1
    const pad = 2
    const pts = values.map((v, i) => {
      const x = (i / Math.max(1, values.length - 1)) * (width - pad * 2) + pad
      const y = height - pad - ((v - min) / span) * (height - pad * 2)
      return [x, y] as const
    })
    const line = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
    const area = `${line} L${width - pad},${height} L${pad},${height} Z`
    return { line, area }
  }, [values, width, height])

  if (!values.length) return null

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className={cn('overflow-visible', className)} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor={color} stopOpacity="0.28" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {fill && <path d={area} fill={`url(#${id})`} />}
      <path d={line} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}