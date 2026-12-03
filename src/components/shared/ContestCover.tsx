import { useRef } from 'react'
import { cn } from '../../lib/utils'

const covers: Record<string, { bg: string; glow: string; accent: string; secondary: string }> = {
  nebula: {
    bg: "linear-gradient(125deg, #191043 0%, #0E1934 52%, #06202E 100%)",
    glow: "radial-gradient(circle at 76% 18%, rgba(0,217,255,.32), transparent 42%), radial-gradient(circle at 18% 88%, rgba(114,91,255,.4), transparent 50%)",
    accent: "#7FE9FF",
    secondary: "#8F7EFF",
  },
  circuit: {
    bg: "linear-gradient(135deg, #071A2B 0%, #0A1B33 50%, #10112C 100%)",
    glow: "radial-gradient(circle at 82% 76%, rgba(0,217,255,.25), transparent 45%)",
    accent: "#00D9FF",
    secondary: "#725BFF",
  },
  aurora: {
    bg: "linear-gradient(140deg, #0A1A2E 0%, #0C2532 55%, #10152E 100%)",
    glow: "radial-gradient(circle at 25% 20%, rgba(0,220,166,.3), transparent 45%), radial-gradient(circle at 75% 70%, rgba(0,217,255,.22), transparent 45%)",
    accent: "#00DCA6",
    secondary: "#00D9FF",
  },
  solar: {
    bg: "linear-gradient(130deg, #2A121A 0%, #251226 50%, #101530 100%)",
    glow: "radial-gradient(circle at 70% 30%, rgba(255,181,71,.34), transparent 45%), radial-gradient(circle at 20% 80%, rgba(255,83,122,.22), transparent 45%)",
    accent: "#FFB547",
    secondary: "#FF537A",
  },
  pulse: {
    bg: "linear-gradient(135deg, #061A22 0%, #0A1D33 55%, #0E1730 100%)",
    glow: "radial-gradient(circle at 30% 30%, rgba(0,220,166,.28), transparent 48%)",
    accent: "#00DCA6",
    secondary: "#725BFF",
  },
  eclipse: {
    bg: "linear-gradient(140deg, #120C22 0%, #091020 55%, #050810 100%)",
    glow: "radial-gradient(circle at 62% 28%, rgba(255,83,122,.24), transparent 38%), radial-gradient(circle at 30% 80%, rgba(114,91,255,.22), transparent 45%)",
    accent: "#FF537A",
    secondary: "#725BFF",
  },
  lattice: {
    bg: "linear-gradient(135deg, #0A1526 0%, #0C1B31 50%, #0A1222 100%)",
    glow: "radial-gradient(circle at 70% 20%, rgba(114,91,255,.28), transparent 46%)",
    accent: "#8F7EFF",
    secondary: "#00D9FF",
  },
  vector: {
    bg: "linear-gradient(140deg, #0B1428 0%, #151238 52%, #082530 100%)",
    glow: "radial-gradient(circle at 78% 24%, rgba(0,217,255,.26), transparent 45%), radial-gradient(circle at 20% 90%, rgba(114,91,255,.3), transparent 48%)",
    accent: "#00D9FF",
    secondary: "#FFB547",
  }
}

function Pattern({ cover, accent, secondary }: { cover: string; accent: string; secondary: string }) {
  const id = useRef(`cv-${Math.random().toString(36).slice(2, 8)}`).current
  switch (cover) {
    case "nebula": return <svg className="absolute inset-0 h-full w-full" viewBox="0 0 400 160" preserveAspectRatio="xMidYMid slice" aria-hidden>
        <defs>
          <linearGradient id={`${id}a`} x1="0" y1="0" x2="400" y2="160">
            <stop stopColor={accent} stopOpacity="0.6" />
            <stop offset="1" stopColor={secondary} stopOpacity="0.08" />
          </linearGradient>
          <radialGradient id={`${id}-planet`} cx="34%" cy="28%" r="78%">
            <stop stopColor="var(--art-planet-top, #D7D2FF)" stopOpacity="0.95" />
            <stop offset="0.28" stopColor="#8F7EFF" stopOpacity="0.9" />
            <stop offset="0.62" stopColor="var(--art-planet-mid, #3A2B8E)" stopOpacity="0.92" />
            <stop offset="1" stopColor="var(--art-planet-base, #070C18)" stopOpacity="0.98" />
          </radialGradient>
          <radialGradient id={`${id}-cloud`} cx="50%" cy="50%" r="50%">
            <stop stopColor={secondary} stopOpacity="0.3" />
            <stop offset="1" stopColor={secondary} stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${id}-cloud2`} cx="50%" cy="50%" r="50%">
            <stop stopColor={accent} stopOpacity="0.22" />
            <stop offset="1" stopColor={accent} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${id}-beam`} x1="0" y1="160" x2="400" y2="0">
            <stop stopColor={accent} stopOpacity="0" />
            <stop offset="0.5" stopColor={accent} stopOpacity="0.16" />
            <stop offset="1" stopColor={secondary} stopOpacity="0" />
          </linearGradient>
          <filter id={`${id}-blur`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="12" />
          </filter>
          <filter id={`${id}-pglow`} x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="4" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <ellipse cx="170" cy="80" rx="180" ry="80" fill={`url(#${id}-cloud)`} filter={`url(#${id}-blur)`} />
        <ellipse cx="340" cy="40" rx="140" ry="70" fill={`url(#${id}-cloud2)`} filter={`url(#${id}-blur)`} />
        <path d="M-40 160 L260 0 L400 0 L100 160 Z" fill={`url(#${id}-beam)`} opacity="0.7" />
        <g transform="translate(318 64) rotate(-18)">
          <ellipse rx="102" ry="26" fill="none" stroke={`url(#${id}a)`} strokeWidth="1.1" />
          <ellipse rx="80" ry="18" fill="none" stroke={accent} strokeOpacity="0.28" strokeWidth="0.7" />
          <ellipse rx="122" ry="34" fill="none" stroke={secondary} strokeOpacity="0.12" strokeWidth="0.6" strokeDasharray="2 5" />
        </g>
        <circle cx="318" cy="62" r="54" fill={`url(#${id}-planet)`} filter={`url(#${id}-pglow)`} />
        <circle cx="318" cy="62" r="54" fill="none" stroke={accent} strokeOpacity="0.55" strokeWidth="0.9" />
        <ellipse cx="298" cy="42" rx="20" ry="10" fill="#fff" opacity="0.14" transform="rotate(-28 298 42)" />
        <circle cx="378" cy="34" r="4.5" fill={accent} opacity="0.9" filter={`url(#${id}-pglow)`} />
        <circle cx="390" cy="104" r="2.6" fill="#fff" opacity="0.7" />
        <circle cx="248" cy="108" r="2.2" fill={secondary} opacity="0.8" />
        {[[40,28,1.2],[86,122,.8],[150,22,1],[204,132,.7],[258,38,1.4],[352,126,.9],[122,68,.7],[16,96,.6],[208,88,.5],[360,18,.8]].map(([i,r,l],o)=><circle cx={i} cy={r} r={l} fill={o%2?accent:"#fff"} opacity={.55} key={o} />)}
        <path d="M30 140 Q 120 96 216 128" fill="none" stroke={accent} strokeOpacity="0.22" strokeWidth="0.8" />
      </svg>;
    case "circuit": return <svg className="absolute inset-0 h-full w-full" viewBox="0 0 400 160" preserveAspectRatio="xMidYMid slice" aria-hidden>
        <g stroke={accent} strokeOpacity="0.22" strokeWidth="0.7" fill="none">
          <path d="M20 40 H110 L130 60 H230 L250 40 H360" />
          <path d="M40 120 H120 L140 100 H220 L240 120 H330 L350 100 H390" />
          <path d="M250 40 V20 H300" />
          <path d="M180 100 V130 H240" />
          <path d="M330 100 V80 H370" />
        </g>
        {[[110,40],[130,60],[230,60],[250,40],[120,120],[140,100],[220,100],[240,120],[180,100],[300,20],[240,130]].map(([i,r],l)=><rect x={i-2} y={r-2} width="4" height="4" fill={l%3===0?secondary:accent} opacity="0.75" rx="0.6" key={l} />)}
        <rect x="300" y="20" width="46" height="60" rx="3" fill="none" stroke={secondary} strokeOpacity="0.18" />
      </svg>;
    case "aurora": return <svg className="absolute inset-0 h-full w-full" viewBox="0 0 400 160" preserveAspectRatio="xMidYMid slice" aria-hidden>
        <defs>
          <linearGradient id={`${id}b`} x1="0" x2="400" y1="0" y2="0">
            <stop stopColor={accent} stopOpacity="0" />
            <stop offset="0.5" stopColor={accent} stopOpacity="0.4" />
            <stop offset="1" stopColor={secondary} stopOpacity="0" />
          </linearGradient>
        </defs>
        {[38,66,94,122].map((i,r)=><path d={`M-20 ${i} C 80 ${i-34+r*4}, 170 ${i+36-r*3}, 260 ${i-10} S 380 ${i+24}, 430 ${i-20}`} fill="none" stroke={r%2?secondary:`url(#${id}b)`} strokeOpacity={.35-r*.05} strokeWidth="1" key={i} />)}
        <path d="M-20 74 C 90 30, 200 110, 430 54" fill="none" stroke={accent} strokeOpacity="0.5" strokeWidth="1.4" />
      </svg>;
    case "solar": return <svg className="absolute inset-0 h-full w-full" viewBox="0 0 400 160" preserveAspectRatio="xMidYMid slice" aria-hidden>
        <g fill="none" stroke={accent} strokeOpacity="0.3">
          <circle cx="310" cy="50" r="14" fill={accent} fillOpacity="0.14" />
          <circle cx="310" cy="50" r="34" strokeOpacity="0.18" />
          <circle cx="310" cy="50" r="58" strokeOpacity="0.12" />
          <circle cx="310" cy="50" r="86" strokeOpacity="0.07" />
        </g>
        <g stroke={secondary} strokeOpacity="0.25" strokeWidth="0.7">
          {Array.from({length:10}).map((i,r)=><line x1={310+Math.cos(r/10*Math.PI*2)*16} y1={50+Math.sin(r/10*Math.PI*2)*16} x2={310+Math.cos(r/10*Math.PI*2)*96} y2={50+Math.sin(r/10*Math.PI*2)*96} key={r} />)}
        </g>
      </svg>;
    case "pulse": return <svg className="absolute inset-0 h-full w-full" viewBox="0 0 400 160" preserveAspectRatio="xMidYMid slice" aria-hidden>
        <g fill="none" stroke={accent}>
          <circle cx="90" cy="80" r="26" strokeOpacity="0.28" />
          <circle cx="90" cy="80" r="48" strokeOpacity="0.18" />
          <circle cx="90" cy="80" r="72" strokeOpacity="0.1" />
        </g>
        <path d="M0 92 H120 l10 -32 14 62 14 -48 12 18 H400" fill="none" stroke={secondary} strokeOpacity="0.55" strokeWidth="1.3" />
        <circle cx="90" cy="80" r="3" fill={accent} />
      </svg>;
    case "eclipse": return <svg className="absolute inset-0 h-full w-full" viewBox="0 0 400 160" preserveAspectRatio="xMidYMid slice" aria-hidden>
        <defs>
          <radialGradient id={`${id}c`}>
            <stop stopColor={accent} stopOpacity="0.5" />
            <stop offset="0.72" stopColor={secondary} stopOpacity="0.2" />
            <stop offset="1" stopColor="#080D18" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="300" cy="52" r="54" fill={`url(#${id}c)`} />
        <circle cx="300" cy="52" r="30" fill="#080D18" stroke={accent} strokeOpacity="0.7" strokeWidth="1.4" />
        <circle cx="300" cy="52" r="30" fill="none" stroke={accent} strokeOpacity="0.25" strokeWidth="5" />
        {Array.from({length:22}).map((i,r)=><circle cx={r*61%380+10} cy={r*37%140+10} r={r%4===0?1.2:.6} fill="#fff" opacity={.18+r%3*.08} key={r} />)}
      </svg>;
    case "lattice": return <svg className="absolute inset-0 h-full w-full" viewBox="0 0 400 160" preserveAspectRatio="xMidYMid slice" aria-hidden>
        <g stroke={accent} strokeOpacity="0.16" strokeWidth="0.7">
          {Array.from({length:16}).map((i,r)=><line x1={260+r*9} y1={0} x2={180+r*9} y2={160} key={`v${r}`} />)}
          {Array.from({length:9}).map((i,r)=><line x1={240} y1={r*20} x2={400} y2={r*20} key={`h${r}`} />)}
        </g>
        <polygon points="60,40 120,80 60,120 0,80" fill="none" stroke={secondary} strokeOpacity="0.4" strokeWidth="1" />
        <polygon points="60,62 98,80 60,98 22,80" fill={secondary} fillOpacity="0.12" stroke={accent} strokeOpacity="0.4" strokeWidth="0.7" />
      </svg>;
    default: return <svg className="absolute inset-0 h-full w-full" viewBox="0 0 400 160" preserveAspectRatio="xMidYMid slice" aria-hidden>
        <g stroke={accent} strokeOpacity="0.35" fill="none" strokeWidth="1.1">
          <path d="M40 120 L120 40 L200 120 L280 40 L360 120" />
          <path d="M120 40 L160 80 L200 40" strokeOpacity="0.18" />
          <path d="M280 40 L320 80 L360 40" strokeOpacity="0.18" />
        </g>
        {[[40,120],[120,40],[200,120],[280,40],[360,120]].map(([i,r],l)=><circle cx={i} cy={r} r="2.2" fill={l%2?secondary:accent} key={l} />)}
        <g stroke={secondary} strokeOpacity="0.25" strokeWidth="0.7" strokeDasharray="3 5">
          <line x1="0" y1="140" x2="400" y2="60" />
          <line x1="0" y1="60" x2="400" y2="140" />
        </g>
      </svg>}}

export function ContestCover({ cover, code, className, children }: {
  cover: string
  code?: string
  className?: string
  children?: React.ReactNode
}) {
  const style = covers[cover] ?? covers.nebula
  const colors = {
    background: style.bg,
    '--cover-accent': style.accent,
    '--cover-secondary': style.secondary,
  } as React.CSSProperties
  return (
    <div className={cn('dark-visual contest-art relative overflow-hidden', className)} style={colors}>
      <div className="contest-cover-glow absolute inset-0" style={{ background: style.glow }} />
      <div className="absolute inset-0 opacity-[0.16] [background-image:linear-gradient(rgba(255,255,255,.12)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.12)_1px,transparent_1px)] [background-size:28px_28px]" />
      <Pattern cover={cover} accent="var(--cover-pattern-accent, var(--cover-accent))" secondary="var(--cover-pattern-secondary, var(--cover-secondary))" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0A1120] via-[#0A1120]/20 to-transparent" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,transparent_38%,rgba(255,255,255,.055)_48%,transparent_58%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(0deg,transparent,transparent_2px,rgba(255,255,255,.014)_3px)]" />
      <div className="pointer-events-none absolute inset-0 opacity-[0.06] [background-image:radial-gradient(#fff_0.6px,transparent_0.6px)] [background-size:5px_5px]" />
      {code && <div className="absolute right-4 top-3 font-display text-[11px] font-medium tracking-[0.32em] text-white/30">{code}</div>}
      {children}
    </div>
  )
}
