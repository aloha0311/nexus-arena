import { useRef } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { schools } from '../../lib/data'
import { cn } from '../../lib/utils'

/** 高校竞技生态星座：高校节点以网络形式围绕 NEXUS 核心。 */
export function CampusConstellation({ className }: { className?: string }) {
  const reduce = useReducedMotion()
  const id = useRef(`campus-${Math.random().toString(36).slice(2, 9)}`).current
  const positions = [
    [94, 92], [206, 54], [112, 214], [250, 176], [332, 82],
    [430, 156], [522, 92], [468, 250], [360, 292], [220, 300],
    [94, 330], [540, 332],
  ]
  const top = schools.slice(0, positions.length)
  const center = [318, 198]

  return (
    <div className={cn('relative aspect-[16/10] w-full', className)}>
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[46%] w-[46%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan/[0.1] blur-[60px]" />
      <svg viewBox="0 0 640 400" className="relative h-full w-full" role="img" aria-label="NEXUS 高校竞技生态网络">
        <defs>
          <radialGradient id={`${id}-halo`} cx="50%" cy="50%" r="50%">
            <stop stopColor="var(--art-purple, #725BFF)" stopOpacity="0.35" />
            <stop offset="1" stopColor="var(--art-blue, #00D9FF)" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${id}-arc`} x1="80" y1="40" x2="560" y2="360" gradientUnits="userSpaceOnUse">
            <stop stopColor="var(--art-purple, #725BFF)" stopOpacity="0.5" />
            <stop offset="0.6" stopColor="var(--art-blue, #00D9FF)" stopOpacity="0.3" />
            <stop offset="1" stopColor="var(--art-mint, #00DCA6)" stopOpacity="0.2" />
          </linearGradient>
          <filter id={`${id}-glow`} x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur stdDeviation="4" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>

        <g stroke="var(--art-violet, #8F7EFF)" strokeWidth="0.4" opacity="0.35">
          {Array.from({ length: 12 }).map((_, i) => <line key={`v${i}`} x1={i * 58} y1="0" x2={i * 58} y2="400" />)}
          {Array.from({ length: 7 }).map((_, i) => <line key={`h${i}`} x1="0" y1={i * 58} x2="640" y2={i * 58} />)}
        </g>

        <circle cx={center[0]} cy={center[1]} r="170" fill={`url(#${id}-halo)`} />
        <circle cx={center[0]} cy={center[1]} r="128" fill="none" stroke="var(--art-purple, #725BFF)" strokeOpacity="0.2" strokeDasharray="3 7" />

        {positions.map(([x, y], i) => {
          const mx = (x + center[0]) / 2 + (i % 2 === 0 ? 26 : -26)
          const my = (y + center[1]) / 2 - 20
          return (
            <path
              key={i}
              d={`M${x} ${y} Q ${mx} ${my} ${center[0]} ${center[1]}`}
              fill="none"
              stroke={`url(#${id}-arc)`}
              strokeWidth={i < 4 ? 1.1 : 0.6}
              strokeOpacity={i < 4 ? 0.8 : 0.45}
            />
          )
        })}

        {positions.map(([x, y], i) => (
          <g key={i}>
            <motion.circle
              cx={x}
              cy={y}
              r={i < 4 ? 4.5 : 3}
              fill={i < 4 ? 'var(--art-blue, #00D9FF)' : 'var(--art-violet, #8F7EFF)'}
              filter={i < 4 ? `url(#${id}-glow)` : undefined}
              animate={reduce ? undefined : { opacity: [0.55, 1, 0.55] }}
              transition={{ repeat: Infinity, duration: 3 + (i % 4), delay: i * 0.25 }}
            />
            <circle cx={x} cy={y} r={i < 4 ? 11 : 7} fill="none" stroke={i < 4 ? 'var(--art-blue, #00D9FF)' : 'var(--art-violet, #8F7EFF)'} strokeOpacity="0.2" />
            <text
              x={x + (x > center[0] ? 10 : -10)}
              y={y + (y > center[1] ? 14 : -9)}
              textAnchor={x > center[0] ? 'start' : 'end'}
              fontFamily="JetBrains Mono, monospace"
              fontSize="7"
              letterSpacing="0.8"
              fill="var(--art-caption, #93A4BC)"
            >
              {top[i]?.short}
            </text>
          </g>
        ))}

        <g>
          <circle cx={center[0]} cy={center[1]} r="46" fill="var(--art-campus-face, rgba(8,13,24,.7))" stroke="var(--art-violet, #8F7EFF)" strokeOpacity="0.55" />
          <polygon points="318,160 358,183 358,225 318,248 278,225 278,183" fill="none" stroke="var(--art-blue, #00D9FF)" strokeOpacity="0.5" />
          <path d="M306 228v-42l2 0 20 28v-28" fill="none" stroke="var(--art-highlight, #C9C1FF)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" filter={`url(#${id}-glow)`} />
          <text x={center[0]} y={center[1] + 66} textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="7.5" letterSpacing="2" fill="var(--art-violet, #8F7EFF)">
            NEXUS / CAMPUS NETWORK
          </text>
        </g>

        <g fontFamily="JetBrains Mono, monospace" fontSize="7.5" letterSpacing="1.4" fill="var(--art-label, #7C8CA6)">
          <text x="28" y="28">128 UNIVERSITIES</text>
          <text x="486" y="380">SEASON 2025–26</text>
        </g>
      </svg>
    </div>
  )
}