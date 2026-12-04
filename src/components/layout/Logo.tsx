import { useRef } from 'react'
import { cn } from '../../lib/utils'

export function Logo({ size = 34, className }: { size?: number; className?: string }) {
  const idRef = useRef(`logo-${Math.random().toString(36).slice(2, 8)}`)
  const id = idRef.current
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={cn('shrink-0', className)} aria-hidden>
      <defs>
        <linearGradient id={id} x1="4" y1="2" x2="62" y2="62" gradientUnits="userSpaceOnUse">
          <stop stopColor="#60A5FA" />
          <stop offset="0.6" stopColor="#2563EB" />
          <stop offset="1" stopColor="#1D4ED8" />
        </linearGradient>
        <linearGradient id={`${id}-fill`} x1="32" y1="6" x2="32" y2="58" gradientUnits="userSpaceOnUse">
          <stop stopColor="#2563EB" stopOpacity="0.24" />
          <stop offset="1" stopColor="#2563EB" stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <polygon points="32,3 56,17 56,47 32,61 8,47 8,17" fill={`url(#${id}-fill)`} stroke={`url(#${id})`} strokeWidth="2.6" />
      <path d="M22 44V20l6.4 0L42 37.2V20" fill="none" stroke={`url(#${id})`} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="42" cy="20" r="2.6" fill="#60A5FA" />
    </svg>
  )
}