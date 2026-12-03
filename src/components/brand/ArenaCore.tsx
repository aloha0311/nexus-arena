import { useRef } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { cn } from '../../lib/utils'

/**
 * NEXUS Arena Core — 品牌 3D 竞技核心。
 * 纯 SVG 构建，无外部素材依赖；由轨道环、竞技徽记、透视地面与遥测 HUD 组成。
 */
export function ArenaCore({ className, hud = true }: { className?: string; hud?: boolean }) {
  const reduce = useReducedMotion()
  const id = useRef(`arena-${Math.random().toString(36).slice(2, 9)}`).current
  const particles = Array.from({ length: 26 }, (_, i) => ({
    x: 40 + ((i * 97) % 560),
    y: 50 + ((i * 61) % 540),
    r: i % 5 === 0 ? 1.8 : i % 3 === 0 ? 1.2 : 0.8,
    o: 0.18 + (i % 4) * 0.12,
    d: 3 + (i % 5),
  }))

  const spin = (duration: number, reverse = false) =>
    reduce
      ? {}
      : {
          animate: { rotate: reverse ? -360 : 360 },
          transition: { repeat: Infinity, duration, ease: 'linear' as const },
        }

  return (
    <div className={cn('relative aspect-square w-full', className)}>
      <div className="pointer-events-none absolute inset-[12%] rounded-full bg-brand/[0.16] blur-[80px]" />
      <div className="pointer-events-none absolute inset-[26%] rounded-full bg-cyan/[0.08] blur-[50px]" />
      <svg viewBox="0 0 640 640" className="relative h-full w-full overflow-visible" role="img" aria-label="NEXUS 竞技核心三维视觉">
        <defs>
          <radialGradient id={`${id}-halo`} cx="50%" cy="46%" r="52%">
            <stop stopColor="var(--art-purple, #725BFF)" stopOpacity="0.5" />
            <stop offset="0.55" stopColor="var(--art-blue, #00D9FF)" stopOpacity="0.12" />
            <stop offset="1" stopColor="var(--art-blue, #00D9FF)" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${id}-sphere`} cx="38%" cy="30%" r="75%">
            <stop stopColor="var(--art-core-top, #2A1B70)" />
            <stop offset="0.55" stopColor="var(--art-core-mid, #101A3C)" />
            <stop offset="1" stopColor="var(--art-core-base, #050A16)" />
          </radialGradient>
          <linearGradient id={`${id}-edge`} x1="180" y1="140" x2="480" y2="470" gradientUnits="userSpaceOnUse">
            <stop stopColor="var(--art-violet, #8F7EFF)" />
            <stop offset="0.55" stopColor="var(--art-purple, #725BFF)" />
            <stop offset="1" stopColor="var(--art-blue, #00D9FF)" />
          </linearGradient>
          <linearGradient id={`${id}-ring`} x1="60" y1="300" x2="580" y2="300" gradientUnits="userSpaceOnUse">
            <stop stopColor="var(--art-purple, #725BFF)" stopOpacity="0" />
            <stop offset="0.25" stopColor="var(--art-violet, #8F7EFF)" stopOpacity="0.55" />
            <stop offset="0.72" stopColor="var(--art-blue, #00D9FF)" stopOpacity="0.4" />
            <stop offset="1" stopColor="var(--art-blue, #00D9FF)" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`${id}-beam`} x1="320" y1="50" x2="320" y2="560" gradientUnits="userSpaceOnUse">
            <stop stopColor="var(--art-blue, #00D9FF)" stopOpacity="0" />
            <stop offset="0.45" stopColor="var(--art-blue, #00D9FF)" stopOpacity="0.35" />
            <stop offset="0.62" stopColor="var(--art-violet, #8F7EFF)" stopOpacity="0.5" />
            <stop offset="1" stopColor="var(--art-purple, #725BFF)" stopOpacity="0" />
          </linearGradient>
          <radialGradient id={`${id}-floor`} cx="50%" cy="50%" r="50%">
            <stop stopColor="var(--art-blue, #00D9FF)" stopOpacity="0.22" />
            <stop offset="0.5" stopColor="var(--art-purple, #725BFF)" stopOpacity="0.09" />
            <stop offset="1" stopColor="#080D18" stopOpacity="0" />
          </radialGradient>
          <filter id={`${id}-glow`} x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id={`${id}-soft`} x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="10" />
          </filter>
        </defs>

        {/* ambient halo */}
        <circle cx="320" cy="300" r="262" fill={`url(#${id}-halo)`} opacity="0.65" />
        <circle cx="320" cy="300" r="190" fill="none" stroke={`url(#${id}-ring)`} strokeWidth="1" opacity="0.5" />

        {/* perspective floor */}
        <ellipse cx="320" cy="512" rx="252" ry="74" fill={`url(#${id}-floor)`} />
        <ellipse cx="320" cy="512" rx="252" ry="74" fill="none" stroke="var(--art-purple, #725BFF)" strokeOpacity="0.22" strokeWidth="1" />
        <ellipse cx="320" cy="512" rx="186" ry="54" fill="none" stroke="var(--art-blue, #00D9FF)" strokeOpacity="0.12" strokeWidth="0.8" />
        <ellipse cx="320" cy="512" rx="118" ry="34" fill="none" stroke="var(--art-violet, #8F7EFF)" strokeOpacity="0.2" strokeWidth="0.7" />
        {Array.from({ length: 14 }).map((_, i) => {
          const angle = (i / 14) * Math.PI * 2
          const x = 320 + Math.cos(angle) * 252
          const y = 512 + Math.sin(angle) * 74
          return <line key={i} x1="320" y1="512" x2={x} y2={y} stroke="var(--art-violet, #8F7EFF)" strokeOpacity="0.07" strokeWidth="0.7" />
        })}

        {/* particles */}
        {particles.map((p, i) => (
          <motion.circle
            key={i}
            cx={p.x}
            cy={p.y}
            r={p.r}
            fill={i % 3 === 0 ? 'var(--art-blue, #00D9FF)' : 'var(--art-highlight, #C9C1FF)'}
            initial={{ opacity: p.o }}
            animate={reduce ? undefined : { opacity: [p.o, p.o + 0.45, p.o] }}
            transition={{ repeat: Infinity, duration: p.d, ease: 'easeInOut' }}
          />
        ))}

        {/* orbit ring A */}
        <motion.g style={{ transformOrigin: '320px 300px' }} {...spin(52)}>
          <ellipse cx="320" cy="300" rx="270" ry="92" fill="none" stroke={`url(#${id}-ring)`} strokeWidth="1.3" transform="rotate(-14 320 300)" />
          <ellipse cx="320" cy="300" rx="252" ry="82" fill="none" stroke="var(--art-purple, #725BFF)" strokeOpacity="0.18" strokeWidth="0.7" strokeDasharray="3 7" transform="rotate(-14 320 300)" />
          {[
            [-14, 0],
            [-14, 130],
            [-14, 250],
          ].map(([rot, deg], i) => {
            const a = (deg * Math.PI) / 180
            const x = 320 + Math.cos(a) * 270
            const y = 300 + Math.sin(a) * 92 - Math.sin(a) * 10
            return (
              <g key={i} filter={`url(#${id}-glow)`}>
                <circle cx={x} cy={y} r="4" fill={i === 1 ? 'var(--art-blue, #00D9FF)' : 'var(--art-violet, #8F7EFF)'} />
                <circle cx={x} cy={y} r="9" fill="none" stroke={i === 1 ? 'var(--art-blue, #00D9FF)' : 'var(--art-violet, #8F7EFF)'} strokeOpacity="0.2" />
              </g>
            )
          })}
        </motion.g>

        {/* orbit ring B */}
        <motion.g style={{ transformOrigin: '320px 300px' }} {...spin(34, true)}>
          <ellipse cx="320" cy="300" rx="212" ry="66" fill="none" stroke="var(--art-blue, #00D9FF)" strokeOpacity="0.22" strokeWidth="1" transform="rotate(26 320 300)" />
          <ellipse cx="320" cy="300" rx="196" ry="58" fill="none" stroke="var(--art-violet, #8F7EFF)" strokeOpacity="0.16" strokeWidth="0.7" strokeDasharray="2 6" transform="rotate(26 320 300)" />
          <g filter={`url(#${id}-glow)`}>
            <circle cx="512" cy="258" r="3.5" fill="var(--art-blue, #00D9FF)" />
            <circle cx="196" cy="368" r="2.6" fill="#FFB547" />
          </g>
        </motion.g>

        {/* orbit ring C */}
        <motion.g style={{ transformOrigin: '320px 300px' }} {...spin(24)}>
          <ellipse cx="320" cy="300" rx="156" ry="44" fill="none" stroke="var(--art-violet, #8F7EFF)" strokeOpacity="0.24" strokeWidth="0.9" transform="rotate(-48 320 300)" />
          <circle cx="430" cy="386" r="2.4" fill="var(--art-mint, #00DCA6)" filter={`url(#${id}-glow)`} />
        </motion.g>

        {/* central monolith */}
        <motion.g
          initial={reduce ? false : { opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
          style={{ transformOrigin: '320px 300px' }}
        >
          <circle cx="320" cy="300" r="110" fill={`url(#${id}-sphere)`} opacity="0.9" />
          <circle cx="320" cy="300" r="110" fill="none" stroke="var(--art-violet, #8F7EFF)" strokeOpacity="0.3" strokeWidth="1" />
          <path d="M320 70V530" stroke={`url(#${id}-beam)`} strokeWidth="1" />
          <polygon
            points="320,178 424,238 424,362 320,422 216,362 216,238"
            fill="var(--art-arena-face, rgba(10,16,32,0.7))"
            stroke={`url(#${id}-edge)`}
            strokeWidth="1.6"
          />
          <polygon
            points="320,196 404,244 404,356 320,404 236,356 236,244"
            fill="none"
            stroke="var(--art-violet, #8F7EFF)"
            strokeOpacity="0.32"
            strokeWidth="0.9"
          />
          <polygon points="320,196 404,244 404,356 320,404 236,356 236,244" fill={`url(#${id}-edge)`} fillOpacity="0.06" />
          {/* N mark */}
          <path
            d="M286 352V248l5 0 44 62V248"
            fill="none"
            stroke={`url(#${id}-edge)`}
            strokeWidth="7"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter={`url(#${id}-glow)`}
          />
          <circle cx="335" cy="248" r="4.5" fill="var(--art-blue, #00D9FF)" filter={`url(#${id}-glow)`} />
          {/* tick marks */}
          {[0, 60, 120, 180, 240, 300].map((deg) => {
            const a = (deg * Math.PI) / 180
            const r1 = 112
            const r2 = 120
            return (
              <line
                key={deg}
                x1={320 + Math.cos(a) * r1}
                y1={300 + Math.sin(a) * r1}
                x2={320 + Math.cos(a) * r2}
                y2={300 + Math.sin(a) * r2}
                stroke="var(--art-violet, #8F7EFF)"
                strokeOpacity="0.6"
                strokeWidth="1.4"
              />
            )
          })}
        </motion.g>

        {/* HUD brackets */}
        {[
          'M30 96V54h42',
          'M610 96V54h-42',
          'M30 544v42h42',
          'M610 544v42h-42',
        ].map((d, i) => (
          <path key={i} d={d} fill="none" stroke="var(--art-blue, #00D9FF)" strokeOpacity="0.35" strokeWidth="1.2" />
        ))}
        <text x="66" y="70" fill="var(--art-label, #7C8CA6)" fontFamily="JetBrains Mono, monospace" fontSize="8" letterSpacing="2">
          NEXUS / CORE
        </text>
        <text x="500" y="70" fill="var(--art-label, #7C8CA6)" fontFamily="JetBrains Mono, monospace" fontSize="8" letterSpacing="2">
          SYNC 99.98%
        </text>
        <text x="66" y="586" fill="var(--art-label, #7C8CA6)" fontFamily="JetBrains Mono, monospace" fontSize="8" letterSpacing="2">
          ORBIT / 04
        </text>
        <text x="506" y="586" fill="var(--art-label, #7C8CA6)" fontFamily="JetBrains Mono, monospace" fontSize="8" letterSpacing="2">
          LIVE / 3
        </text>
      </svg>

      {hud && (
        <>
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.7 }}
            className="absolute left-[4%] top-[20%] rounded-lg border border-line bg-black/30 px-2.5 py-1.5 backdrop-blur-md"
          >
            <div className="flex items-center gap-1.5 font-mono text-[8px] uppercase tracking-[0.16em] text-white/50">
              <span className="h-1 w-1 rounded-full bg-green shadow-[0_0_8px_rgba(0,220,166,.9)]" /> Live arena
            </div>
            <div className="mt-1 font-mono text-[11px] text-white/90">3 matches running</div>
          </motion.div>
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.75, duration: 0.7 }}
            className="absolute right-[3%] top-[34%] rounded-lg border border-line bg-black/30 px-2.5 py-1.5 backdrop-blur-md"
          >
            <div className="font-mono text-[8px] uppercase tracking-[0.16em] text-white/45">judge cluster</div>
            <div className="mt-1 flex items-baseline gap-1 font-mono text-[13px] text-cyan">12<span className="text-[8px] text-white/40">ms</span></div>
          </motion.div>
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.95, duration: 0.7 }}
            className="absolute bottom-[15%] left-[2%] hidden rounded-lg border border-line bg-black/30 px-2.5 py-1.5 backdrop-blur-md sm:block"
          >
            <div className="font-mono text-[8px] uppercase tracking-[0.16em] text-white/45">global rating</div>
            <div className="mt-1 font-display text-[15px] font-semibold text-white">2,412</div>
          </motion.div>
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.1, duration: 0.7 }}
            className="absolute bottom-[9%] right-[5%] rounded-lg border border-line bg-black/30 px-2.5 py-1.5 backdrop-blur-md"
          >
            <div className="font-mono text-[8px] uppercase tracking-[0.16em] text-white/45">season</div>
            <div className="mt-1 font-mono text-[11px] text-white/90">04 / 2025–26</div>
          </motion.div>
        </>
      )}
    </div>
  )
}