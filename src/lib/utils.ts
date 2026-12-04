import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import type { Contest, ContestStatus, Difficulty, Lang, Tier, Verdict } from './types'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

const numberFormatter = new Intl.NumberFormat('en-US')

export const fmtNum = (n: number) => numberFormatter.format(Math.round(n))

export function fmtDate(ts: number) {
  return new Date(ts).toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' })
}

export function fmtTime(ts: number) {
  return new Date(ts).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false })
}

export function fmtDateTime(ts: number) {
  return `${fmtDate(ts)} ${fmtTime(ts)}`
}

export function fmtShortDate(ts: number) {
  const d = new Date(ts)
  return `${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`
}

export function relTime(ts: number, now = Date.now()) {
  const diff = Math.max(0, now - ts)
  const m = Math.floor(diff / 60000)
  if (m < 1) return '刚刚'
  if (m < 60) return `${m} 分钟前`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h} 小时前`
  const d = Math.floor(h / 24)
  if (d < 30) return `${d} 天前`
  return fmtShortDate(ts)
}

export function countdownParts(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000))
  const d = Math.floor(total / 86400)
  const h = Math.floor((total % 86400) / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return { d, h, m, s, total }
}

export function countdownText(ms: number) {
  const { d, h, m, s } = countdownParts(ms)
  if (d > 0) return `${d} 天 ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function contestStatusOf(c: Contest, now = Date.now()): ContestStatus {
  if (now < c.startAt) return 'upcoming'
  if (now < c.endAt) return 'live'
  return 'ended'
}

export type RegistrationState =
  | 'open'
  | 'late-open'
  | 'closed'
  | 'registered-prep'
  | 'registered-live'
  | 'registered-ended'
  | 'live-unregistered-closed'
  | 'pending'
  | 'rejected'
  | 'withdrawn'

/** 选手视角的报名状态：先判断是否已报名，再判断报名窗口。 */
export function registrationStateOf(
  contest: Contest,
  registered: boolean,
  now = Date.now(),
): RegistrationState {
  const status = contestStatusOf(contest, now)
  if (registered) {
    if (status === 'live') return 'registered-live'
    if (status === 'ended') return 'registered-ended'
    return 'registered-prep'
  }
  if (status === 'ended') return 'closed'
  if (now <= contest.registerBy) {
    return status === 'live' ? 'late-open' : 'open'
  }
  return status === 'live' ? 'live-unregistered-closed' : 'closed'
}

export function registrationCopy(contest: Contest, state: RegistrationState) {
  switch (state) {
    case 'open':
      return {
        label: '立即报名',
        detail: `报名截止 ${fmtDateTime(contest.registerBy)} · 赛前报名 Rating ×${contest.ratingMultiplier ?? 1}`,
        tone: 'brand' as const,
      }
    case 'late-open':
      return {
        label: '赛中报名',
        detail: `可在 ${fmtDateTime(contest.registerBy)} 前报名 · 赛中成绩 Rating ×${contest.lateRatingMultiplier ?? 0.75}，不计系数加成`,
        tone: 'amber' as const,
      }
    case 'pending':
      return {
        label: '查看审核进度',
        detail: '报名已提交 · 审核通过后才可进入赛场',
        tone: 'amber' as const,
      }
    case 'rejected':
      return {
        label: '修改后重报',
        detail: '审核未通过 · 请根据原因修改后重新提交',
        tone: 'amber' as const,
      }
    case 'withdrawn':
      return {
        label: '重新报名',
        detail: '报名已撤回 · 截止前仍可重新提交',
        tone: 'brand' as const,
      }
    case 'registered-prep':
      return {
        label: '查看准备事项',
        detail: `已报名 · ${fmtDateTime(contest.startAt)} 开赛`,
        tone: 'green' as const,
      }
    case 'registered-live':
      return {
        label: '进入赛场',
        detail: '已报名 · 比赛进行中',
        tone: 'brand' as const,
      }
    case 'registered-ended':
      return {
        label: '查看战报与补题',
        detail: '已完赛 · 战报与补题已开放',
        tone: 'green' as const,
      }
    case 'live-unregistered-closed':
      return {
        label: '报名已截止',
        detail: '比赛已开始且报名通道关闭，可查看赛题与赛后补题',
        tone: 'neutral' as const,
      }
    default:
      return {
        label: '报名已截止',
        detail: '本场报名通道已关闭',
        tone: 'neutral' as const,
      }
  }
}

/** 返回赛程中「当前阶段」与「下一节点」的下标，用于只强调两处。 */
export function scheduleFocus<T extends { at?: number }>(items: T[], now = Date.now()) {
  const sorted = [...items]
    .map((item, index) => ({ ...item, _index: index }))
    .sort((a, b) => (a.at ?? 0) - (b.at ?? 0))
  let current = -1
  let next = -1
  sorted.forEach((item, i) => {
    if ((item.at ?? 0) <= now) current = i
    if ((item.at ?? 0) > now && next === -1) next = i
  })
  return { sorted, current, next }
}

export function hashString(input: string) {
  let h = 2166136261
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return Math.abs(h)
}

export function mulberry32(seed: number) {
  let a = seed >>> 0
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const difficultyMeta: Record<Difficulty, { label: string; cn: string; color: string; text: string; bg: string; ring: string }> = {
  Easy: {
    label: 'Easy',
    cn: '简单',
    color: '#00DCA6',
    text: 'text-green',
    bg: 'bg-green/10',
    ring: 'border-green/25',
  },
  Medium: {
    label: 'Medium',
    cn: '中等',
    color: '#FFB547',
    text: 'text-amber',
    bg: 'bg-amber/10',
    ring: 'border-amber/25',
  },
  Hard: {
    label: 'Hard',
    cn: '困难',
    color: '#FF537A',
    text: 'text-rose',
    bg: 'bg-rose/10',
    ring: 'border-rose/25',
  },
}

export const verdictMeta: Record<Verdict, { short: string; label: string; text: string; bg: string; border: string; dot: string }> = {
  Accepted: {
    short: 'AC',
    label: '通过',
    text: 'text-green',
    bg: 'bg-green/10',
    border: 'border-green/25',
    dot: 'bg-green',
  },
  'Wrong Answer': {
    short: 'WA',
    label: '答案错误',
    text: 'text-rose',
    bg: 'bg-rose/10',
    border: 'border-rose/25',
    dot: 'bg-rose',
  },
  'Time Limit Exceeded': {
    short: 'TLE',
    label: '超出时间限制',
    text: 'text-amber',
    bg: 'bg-amber/10',
    border: 'border-amber/25',
    dot: 'bg-amber',
  },
  'Runtime Error': {
    short: 'RE',
    label: '运行错误',
    text: 'text-rose',
    bg: 'bg-rose/10',
    border: 'border-rose/25',
    dot: 'bg-rose',
  },
  'Compilation Error': {
    short: 'CE',
    label: '编译错误',
    text: 'text-muted',
    bg: 'bg-ghost',
    border: 'border-line-strong',
    dot: 'bg-muted',
  },
  Pending: {
    short: 'PD',
    label: '等待评测',
    text: 'text-muted',
    bg: 'bg-ghost',
    border: 'border-line-strong',
    dot: 'bg-faint',
  },
  Judging: {
    short: 'JD',
    label: '评测中',
    text: 'text-cyan',
    bg: 'bg-cyan/10',
    border: 'border-cyan/25',
    dot: 'bg-cyan',
  },
}

export const langMeta: Record<Lang, { label: string; prism: string; ext: string }> = {
  c: { label: 'C (GCC)', prism: 'c', ext: 'c' },
  cpp: { label: 'C++17', prism: 'cpp', ext: 'cpp' },
  python: { label: 'Python 3', prism: 'python', ext: 'py' },
  java: { label: 'Java 21', prism: 'java', ext: 'java' },
  javascript: { label: 'JavaScript', prism: 'javascript', ext: 'js' },
}

export const contestTypeMeta: Record<string, { label: string; icon: string }> = {
  individual: { label: '个人赛', icon: 'user' },
  team: { label: '团队赛', icon: 'users' },
  university: { label: '高校赛', icon: 'school' },
  ctf: { label: 'CTF 攻防赛', icon: 'shield' },
}

export const tiers: Tier[] = [
  { key: 'initiate', cn: '启程', en: 'INITIATE', min: 0, color: '#7C8CA5', lightColor: '#5B6B85' },
  { key: 'gale', cn: '疾风', en: 'GALE', min: 1200, color: '#00DCA6', lightColor: '#009170' },
  { key: 'orbit', cn: '星环', en: 'ORBIT', min: 1500, color: '#00D9FF', lightColor: '#008FB0' },
  { key: 'dominion', cn: '主宰', en: 'DOMINION', min: 1900, color: '#725BFF', lightColor: '#5B46E0' },
  { key: 'apex', cn: '巅峰', en: 'APEX', min: 2300, color: '#FFB547', lightColor: '#B06C00' },
  { key: 'legend', cn: '传奇', en: 'LEGEND', min: 2600, color: '#FF537A', lightColor: '#D62454' },
]

export function tierOf(rating: number): { tier: Tier; index: number; next?: Tier; progress: number; toNext: number } {
  let index = 0
  for (let i = 0; i < tiers.length; i++) {
    if (rating >= tiers[i].min) index = i
  }
  const tier = tiers[index]
  const next = tiers[index + 1]
  if (!next) return { tier, index, next: undefined, progress: 100, toNext: 0 }
  const span = next.min - tier.min
  const progress = Math.min(100, Math.max(0, ((rating - tier.min) / span) * 100))
  return { tier, index, next, progress, toNext: next.min - rating }
}

export function romanTier(index: number) {
  return ['I', 'II', 'III', 'IV', 'V', 'VI'][index] ?? 'I'
}

export function initials(name: string) {
  const trimmed = name.trim()
  if (!trimmed) return 'NX'
  if (/[一-龥]/.test(trimmed)) return trimmed.slice(-2)
  return trimmed
    .split(/[\s._-]+/)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() ?? '')
    .join('')
}

export function hueColor(hue: number, lightness = 60) {
  return `hsl(${hue} 72% ${lightness}%)`
}

export function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n))
}

export function downloadText(filename: string, content: string, type = 'text/plain') {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}