import { useRef } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { cn } from '../../lib/utils'

/** AI 神经网络主视觉：节点、连接脉冲与中央推理核心。 */
export function NeuralCore({ className }: { className?: string }) {
  const reduce = useReducedMotion()
  const id = useRef(`neural-${Math.random().toString(36).slice(2, 9)}`).current
  const nodes = [
    [78, 120], [150, 58], [142, 210], [238, 128], [246, 300], [330, 70],
    [342, 220], [332, 372], [438, 136], [448, 286], [530, 88], [546, 218], [556, 348],
  ]
  const edges = [
    [0, 3], [1, 3], [2, 3], [2, 4], [3, 5], [3, 6], [4, 6], [4, 7],
    [5, 6], [6, 8], [6, 9], [7, 9], [8, 9], [8, 10], [8, 11], [9, 11], [9, 12], [11, 12],
  ]
  const pulses = [[3, 6], [6, 8], [6, 9], [2, 4], [8, 11], [4, 7]]

  return (
    <div className={cn('relative aspect-[4/3] w-full', className)}>
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[60%] w-[60%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand/[0.2] blur-[70px]" />
      <svg viewBox="0 0 640 440" className="relative h-full w-full" role="img" aria-label="NEXUS 神经网络推理核心">
        <defs>
          <radialGradient id={`${id}-core`} cx="50%" cy="45%" r="55%">
            <stop stopColor="var(--art-violet, #8F7EFF)" stopOpacity="0.5" />
            <stop offset="0.5" stopColor="var(--art-blue, #00D9FF)" stopOpacity="0.12" />
            <stop offset="1" stopColor="var(--art-blue, #00D9FF)" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${id}-line`} x1="60" y1="40" x2="580" y2="400" gradientUnits="userSpaceOnUse">
            <stop stopColor="var(--art-purple, #725BFF)" stopOpacity="0.55" />
            <stop offset="0.6" stopColor="var(--art-blue, #00D9FF)" stopOpacity="0.32" />
            <stop offset="1" stopColor="var(--art-mint, #00DCA6)" stopOpacity="0.28" />
          </linearGradient>
          <linearGradient id={`${id}-arc`} x1="160" y1="100" x2="500" y2="340" gradientUnits="userSpaceOnUse">
            <stop stopColor="var(--art-violet, #8F7EFF)" stopOpacity="0.5" />
            <stop offset="1" stopColor="var(--art-blue, #00D9FF)" stopOpacity="0.1" />
          </linearGradient>
          <filter id={`${id}-glow`} x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="5" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>

        <g opacity="0.4" stroke="var(--art-violet, #8F7EFF)" strokeWidth="0.5" strokeDasharray="2 8">
          {Array.from({ length: 9 }).map((_, i) => <line key={`v${i}`} x1={i * 80} y1="0" x2={i * 80} y2="440" />)}
          {Array.from({ length: 6 }).map((_, i) => <line key={`h${i}`} x1="0" y1={i * 80} x2="640" y2={i * 80} />)}
        </g>

        <circle cx="320" cy="220" r="176" fill={`url(#${id}-core)`} />
        <circle cx="320" cy="220" r="116" fill="none" stroke="var(--art-violet, #8F7EFF)" strokeOpacity="0.22" strokeWidth="1" />
        <circle cx="320" cy="220" r="78" fill="none" stroke="var(--art-blue, #00D9FF)" strokeOpacity="0.24" strokeWidth="0.8" strokeDasharray="4 6" />

        {edges.map(([a, b], i) => {
          const [x1, y1] = nodes[a]
          const [x2, y2] = nodes[b]
          return (
            <path
              key={i}
              d={`M${x1} ${y1} Q ${(x1 + x2) / 2 + 14} ${(y1 + y2) / 2 - 18} ${x2} ${y2}`}
              fill="none"
              stroke={`url(#${id}-line)`}
              strokeWidth="0.9"
            />
          )
        })}

        {pulses.map(([a, b], i) => {
          const [x1, y1] = nodes[a]
          const [x2, y2] = nodes[b]
          const mx = (x1 + x2) / 2 + 14
          const my = (y1 + y2) / 2 - 18
          return (
            <motion.circle
              key={i}
              r="2.6"
              fill="var(--art-blue, #00D9FF)"
              filter={`url(#${id}-glow)`}
              initial={{ offsetDistance: '0%' }}
              animate={reduce ? undefined : { opacity: [0, 1, 1, 0] }}
              transition={{ repeat: Infinity, duration: 3 + i * 0.4, delay: i * 0.5, ease: 'easeInOut' }}
              style={{ offsetPath: `path('M${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}')` } as never}
            />
          )
        })}

        {nodes.map(([x, y], i) => {
          const hot = i === 6 || i === 8 || i === 9
          return (
            <g key={i}>
              <motion.circle
                cx={x}
                cy={y}
                r={hot ? 5 : 3}
                fill={hot ? 'var(--art-violet, #8F7EFF)' : 'var(--art-blue, #00D9FF)'}
                filter={hot ? `url(#${id}-glow)` : undefined}
                initial={{ opacity: 0.5 }}
                animate={reduce ? undefined : { opacity: [0.5, 1, 0.5] }}
                transition={{ repeat: Infinity, duration: 2.6 + (i % 4), delay: i * 0.2 }}
              />
              <circle cx={x} cy={y} r={hot ? 11 : 7} fill="none" stroke={hot ? 'var(--art-violet, #8F7EFF)' : 'var(--art-blue, #00D9FF)'} strokeOpacity="0.18" />
            </g>
          )
        })}

        {/* inference core */}
        <g>
          <polygon points="320,150 380,184 380,256 320,290 260,256 260,184" fill="var(--art-neural-face, rgba(8,13,24,.72))" stroke="var(--art-violet, #8F7EFF)" strokeOpacity="0.55" strokeWidth="1.2" />
          <polygon points="320,164 366,190 366,250 320,276 274,250 274,190" fill="none" stroke="var(--art-blue, #00D9FF)" strokeOpacity="0.3" strokeWidth="0.7" />
          <path d="M306 250v-52l3 0 22 32v-32" fill="none" stroke="var(--art-highlight, #C9C1FF)" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" filter={`url(#${id}-glow)`} />
          <motion.circle
            cx="320"
            cy="220"
            r="46"
            fill="none"
            stroke="var(--art-blue, #00D9FF)"
            strokeOpacity="0.25"
            strokeWidth="0.8"
            animate={reduce ? undefined : { rotate: 360 }}
            transition={{ repeat: Infinity, duration: 18, ease: 'linear' }}
            style={{ transformOrigin: '320px 220px' }}
            strokeDasharray="2 9"
          />
        </g>

        <g fontFamily="JetBrains Mono, monospace" fontSize="8" letterSpacing="1.6" fill="var(--art-label, #7C8CA6)">
          <text x="42" y="34">CONTEXT / 04</text>
          <text x="512" y="34">INFERENCE / LOCAL</text>
          <text x="42" y="414">GRAPH / 13 NODES</text>
          <text x="480" y="414">LATENCY / 12 MS</text>
        </g>
      </svg>
    </div>
  )
}