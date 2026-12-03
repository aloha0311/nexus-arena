import { useReducedMotion } from 'framer-motion'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { fmtNum } from '../../lib/utils'

export const chartPalette = {
  brand: '#725BFF',
  cyan: '#00D9FF',
  green: '#00DCA6',
  amber: '#FFB547',
  rose: '#FF537A',
  muted: '#5C6C83',
}

const gridStroke = 'rgba(147,164,188,.09)'
const axisTick = { fill: '#7C8CA6', fontSize: 10, fontFamily: 'JetBrains Mono, monospace' }

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-line-strong bg-surface/95 px-3 py-2 text-ink shadow-[0_20px_50px_-20px_rgba(0,0,0,.35)] backdrop-blur">
      {label !== undefined && <div className="mono-label mb-1.5">{label}</div>}
      {payload.map((p: any) => (
        <div key={p.name} className="flex items-center gap-2 text-[11px] leading-5">
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: p.color || p.payload?.fill }} />
          <span className="text-muted">{p.name}</span>
          <span className="ml-3 font-mono tabular-nums text-ink">{typeof p.value === 'number' ? fmtNum(p.value) : p.value}</span>
        </div>
      ))}
    </div>
  )
}

const legendProps = {
  iconType: 'circle' as const,
  iconSize: 6,
  wrapperStyle: { fontSize: 10, paddingTop: 8 },
  formatter: (value: string) => <span style={{ color: 'rgb(var(--muted))', fontSize: 10 }}>{value}</span>,
}

export function AbilityRadar({
  data,
  height = 250,
  compare = true,
}: {
  data: { subject: string; score: number; fullMark?: number }[]
  height?: number
  compare?: boolean
}) {
  const average: Record<string, number> = {
    '数组/字符串': 69,
    数据结构: 66,
    动态规划: 58,
    图论: 54,
    数学: 64,
    搜索: 61,
  }
  const chartData = data.map((d) => ({ ...d, average: average[d.subject] ?? 60 }))

  return (
    <ResponsiveContainer width="100%" height={height}>
      <RadarChart data={chartData} outerRadius="72%" margin={{ top: 8, right: 24, bottom: 0, left: 24 }}>
        <PolarGrid stroke="rgba(147,164,188,.14)" />
        <PolarAngleAxis dataKey="subject" tick={{ fill: '#93A4BC', fontSize: 10 }} />
        <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
        <Radar
          isAnimationActive={false}
          name="我的能力"
          dataKey="score"
          stroke={chartPalette.brand}
          fill={chartPalette.brand}
          fillOpacity={0.2}
          strokeWidth={2}
          dot={{ r: 2.5, fill: chartPalette.brand, strokeWidth: 0 }}
        />
        {compare && (
          <Radar
            isAnimationActive={false}
            name="平台均线"
            dataKey="average"
            stroke={chartPalette.cyan}
            fill="transparent"
            strokeDasharray="4 4"
            strokeWidth={1.3}
            dot={false}
          />
        )}
        <Tooltip content={<ChartTooltip />} />
        {compare && <Legend {...legendProps} />}
      </RadarChart>
    </ResponsiveContainer>
  )
}

export function RatingArea({
  data,
  height = 220,
  color = chartPalette.brand,
  name = 'Rating',
  domain,
  ticks,
  animate = false,
}: {
  data: { label: string; rating: number }[]
  height?: number
  color?: string
  name?: string
  domain?: [number, number]
  ticks?: number[]
  animate?: boolean
}) {
  const reduceMotion = useReducedMotion()
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="ratingFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.32} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} tick={axisTick} interval={3} dy={4} />
        <YAxis
          domain={domain ?? ['dataMin - 40', 'dataMax + 20']}
          ticks={ticks}
          tickLine={false}
          axisLine={false}
          tick={axisTick}
          width={50}
        />
        <Tooltip content={<ChartTooltip />} cursor={{ stroke: 'rgba(147,164,188,.2)' }} />
        <Area
          type="monotone"
          dataKey="rating"
          name={name}
          stroke={color}
          strokeWidth={2}
          fill="url(#ratingFill)"
          isAnimationActive={animate && !reduceMotion}
          animationDuration={1400}
          activeDot={{ r: 4, strokeWidth: 2, stroke: 'rgb(var(--surface))' }}
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}

export function ActivityBars({
  data,
  height = 200,
}: {
  data: { day: string; ac: number; submit: number }[]
  height?: number
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barGap={2} barCategoryGap="28%">
        <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
        <XAxis dataKey="day" tickLine={false} axisLine={false} tick={axisTick} dy={4} />
        <YAxis tickLine={false} axisLine={false} tick={axisTick} width={38} allowDecimals={false} />
        <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(147,164,188,.05)' }} />
        <Legend {...legendProps} />
        <Bar isAnimationActive={false} dataKey="submit" name="提交" fill={chartPalette.brand} fillOpacity={0.35} radius={[4, 4, 0, 0]} maxBarSize={14} />
        <Bar isAnimationActive={false} dataKey="ac" name="通过" fill={chartPalette.green} radius={[4, 4, 0, 0]} maxBarSize={14} />
      </BarChart>
    </ResponsiveContainer>
  )
}

export function ParticipationArea({
  data,
  height = 230,
}: {
  data: { label: string; users: number; submissions: number }[]
  height?: number
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -14, bottom: 0 }}>
        <defs>
          <linearGradient id="usersFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={chartPalette.cyan} stopOpacity={0.26} />
            <stop offset="100%" stopColor={chartPalette.cyan} stopOpacity={0} />
          </linearGradient>
          <linearGradient id="subsFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={chartPalette.brand} stopOpacity={0.24} />
            <stop offset="100%" stopColor={chartPalette.brand} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} tick={axisTick} interval={2} dy={4} />
        <YAxis tickLine={false} axisLine={false} tick={axisTick} width={44} tickFormatter={(v) => `${v / 1000}k`} />
        <Tooltip content={<ChartTooltip />} cursor={{ stroke: 'rgba(147,164,188,.2)' }} />
        <Area isAnimationActive={false} type="monotone" dataKey="users" name="活跃用户" stroke={chartPalette.cyan} strokeWidth={1.8} fill="url(#usersFill)" />
        <Area isAnimationActive={false} type="monotone" dataKey="submissions" name="提交量" stroke={chartPalette.brand} strokeWidth={1.8} fill="url(#subsFill)" />
      </AreaChart>
    </ResponsiveContainer>
  )
}

const verdictColors: Record<string, string> = {
  Accepted: chartPalette.green,
  'Wrong Answer': chartPalette.rose,
  'Time Limit Exceeded': chartPalette.amber,
  'Runtime Error': '#FF8A5C',
  'Compilation Error': '#64748B',
}

export function VerdictDonut({
  data,
  height = 230,
  centerLabel,
  centerValue,
}: {
  data: { name: string; value: number; short?: string }[]
  height?: number
  centerLabel?: string
  centerValue?: string
}) {
  return (
    <div className="relative">
      <ResponsiveContainer width="100%" height={height}>
        <PieChart>
          <Pie
            isAnimationActive={false}
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius="62%"
            outerRadius="86%"
            paddingAngle={2}
            stroke="#111C30"
            strokeWidth={2}
          >
            {data.map((entry) => (
              <Cell key={entry.name} fill={verdictColors[entry.name] ?? chartPalette.muted} />
            ))}
          </Pie>
          <Tooltip content={<ChartTooltip />} />
          <Legend {...legendProps} />
        </PieChart>
      </ResponsiveContainer>
      {(centerLabel || centerValue) && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pb-8">
          <div className="font-display text-xl font-semibold text-ink">{centerValue}</div>
          <div className="mono-label mt-1">{centerLabel}</div>
        </div>
      )}
    </div>
  )
}

export function MiniArea({ data, color = chartPalette.brand }: { data: { v: number }[]; color?: string }) {
  return (
    <ResponsiveContainer width="100%" height={44}>
      <AreaChart data={data} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id={`mini-${color.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.3} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <Area isAnimationActive={false} type="monotone" dataKey="v" stroke={color} strokeWidth={1.4} fill={`url(#mini-${color.replace('#', '')})`} />
      </AreaChart>
    </ResponsiveContainer>
  )
}

export function RankTrend({
  data,
  height = 170,
}: {
  data: { label: string; rank: number }[]
  height?: number
}) {
  const min = Math.min(...data.map((d) => d.rank)) - 10
  const max = Math.max(...data.map((d) => d.rank)) + 10
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} tick={axisTick} interval={2} dy={4} />
        <YAxis
          reversed
          domain={[max, min]}
          tickLine={false}
          axisLine={false}
          tick={axisTick}
          width={42}
          tickFormatter={(v) => `#${v}`}
        />
        <Tooltip
          content={({ active, payload, label }: any) =>
            active && payload?.length ? (
              <div className="rounded-xl border border-line-strong bg-surface/95 px-3 py-2 text-ink shadow-xl backdrop-blur">
                <div className="mono-label mb-1">{label}</div>
                <div className="flex items-center gap-2 text-[11px]">
                  <span className="h-1.5 w-1.5 rounded-full bg-cyan" />
                  <span className="text-muted">全球排名</span>
                  <span className="ml-2 font-mono text-ink">#{payload[0].value}</span>
                </div>
              </div>
            ) : null
          }
        />
        <Line
          isAnimationActive={false}
          type="monotone"
          dataKey="rank"
          stroke={chartPalette.cyan}
          strokeWidth={2}
          dot={false}
          activeDot={{ r: 4, strokeWidth: 2, stroke: '#0D1525' }}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}