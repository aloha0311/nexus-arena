import { useRef } from 'react'
import { useApp } from '../../lib/store'
import { cn, romanTier, tierOf } from '../../lib/utils'

/** 将 #RRGGBB 转为带透明度的 rgba 字符串，用于主题化的光晕 */
function rgba(hex: string, alpha: number) {
  const n = Number.parseInt(hex.replace('#', ''), 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`
}

/**
 * Rank Sigil — NEXUS 的段位徽章。
 * 六边形竞技徽记，中心罗马数字表示段位层级，颜色随 Rating 段位变化。
 * 底色、描边、文字与光晕跟随暗色 / 亮色主题切换。
 */
export function RankSigil({
  rating,
  size = 96,
  showTier = true,
  className,
  glow = true,
}: {
  rating: number
  size?: number
  showTier?: boolean
  className?: string
  glow?: boolean
}) {
  const { theme } = useApp()
  const isLight = theme === 'light'
  const { tier, index } = tierOf(rating)
  const idRef = useRef(`sig-${Math.random().toString(36).slice(2, 9)}`)
  const id = idRef.current
  const numeral = romanTier(index)

  const accent = isLight ? tier.lightColor : tier.color
  const fillBase = isLight ? '#FFFFFF' : '#080D18'
  const edgeTail = isLight ? '#008FB0' : '#00D9FF'
  const labelColor = isLight ? '#64748B' : '#93A4BC'
  const haloOpacity = isLight ? 0.3 : 0.55
  const innerRingOpacity = isLight ? 0.3 : 0.22
  const glowFilter = glow
    ? `drop-shadow(0 0 ${isLight ? 12 : 18}px ${rgba(accent, isLight ? 0.22 : 0.45)})`
    : undefined

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      className={cn('rank-sigil', className)}
      style={glowFilter ? { filter: glowFilter } : undefined}
      role="img"
      aria-label={`段位 ${tier.cn} ${tier.en}，评级 ${rating}`}
    >
      <defs>
        <linearGradient id={`${id}-edge`} x1="10" y1="0" x2="110" y2="120" gradientUnits="userSpaceOnUse">
          <stop stopColor={accent} stopOpacity="0.95" />
          <stop offset="0.55" stopColor={accent} stopOpacity={isLight ? 0.45 : 0.35} />
          <stop offset="1" stopColor={edgeTail} stopOpacity={isLight ? 0.7 : 0.55} />
        </linearGradient>
        <linearGradient id={`${id}-fill`} x1="60" y1="8" x2="60" y2="112" gradientUnits="userSpaceOnUse">
          <stop stopColor={accent} stopOpacity={isLight ? 0.12 : 0.2} />
          <stop offset="1" stopColor={fillBase} stopOpacity={isLight ? 0.95 : 0.9} />
        </linearGradient>
        <radialGradient id={`${id}-halo`} cx="50%" cy="45%" r="55%">
          <stop stopColor={accent} stopOpacity={isLight ? 0.22 : 0.35} />
          <stop offset="1" stopColor={accent} stopOpacity="0" />
        </radialGradient>
      </defs>

      <circle cx="60" cy="60" r="52" fill={`url(#${id}-halo)`} opacity={haloOpacity} />

      <polygon
        points="60,4 108.5,32 108.5,88 60,116 11.5,88 11.5,32"
        fill={`url(#${id}-fill)`}
        stroke={`url(#${id}-edge)`}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <polygon
        points="60,13 100.8,36.5 100.8,83.5 60,107 19.2,83.5 19.2,36.5"
        fill="none"
        stroke={accent}
        strokeOpacity={innerRingOpacity}
        strokeWidth="1"
      />

      {/* corner ticks */}
      {[
        [60, 4],
        [108.5, 32],
        [108.5, 88],
        [60, 116],
        [11.5, 88],
        [11.5, 32],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="1.6" fill={accent} opacity="0.7" />
      ))}

      <text
        x="60"
        y="64"
        textAnchor="middle"
        fill={accent}
        style={{ fontFamily: 'Space Grotesk Variable, sans-serif', fontWeight: 600, fontSize: 30, letterSpacing: 1 }}
      >
        {numeral}
      </text>
      {showTier && (
        <>
          <text
            x="60"
            y="80"
            textAnchor="middle"
            fill={labelColor}
            style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 6.5, letterSpacing: 1.8 }}
          >
            {tier.en}
          </text>
          <line x1="42" y1="87" x2="78" y2="87" stroke={accent} strokeOpacity="0.35" strokeWidth="0.8" />
          <text
            x="60"
            y="96"
            textAnchor="middle"
            fill={accent}
            fillOpacity="0.75"
            style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 5.5, letterSpacing: 1.5 }}
          >
            NEXUS
          </text>
        </>
      )}
    </svg>
  )
}
