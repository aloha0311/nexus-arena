export type Difficulty = 'Easy' | 'Medium' | 'Hard'

export type ContestType = 'individual' | 'team' | 'university' | 'ctf'

export type ContestStatus = 'live' | 'upcoming' | 'ended'

export type Verdict =
  | 'Accepted'
  | 'Wrong Answer'
  | 'Time Limit Exceeded'
  | 'Runtime Error'
  | 'Compilation Error'
  | 'Pending'
  | 'Judging'

export type Lang = 'cpp' | 'python' | 'java' | 'javascript'

export interface Example {
  input: string
  output: string
  note?: string
}

export interface Problem {
  id: number
  slug: string
  title: string
  titleEn: string
  difficulty: Difficulty
  category: string
  tags: string[]
  acceptance: number
  submissionCount: number
  solvedCount?: number
  timeLimit: string
  memoryLimit: string
  statement: string
  inputFormat: string
  outputFormat: string
  examples: Example[]
  constraints: string[]
  hints: string[]
  editorial?: string
  daily?: boolean
  status?: 'published' | 'review' | 'draft'
  updatedAt?: number
}

export interface ScheduleItem {
  label: string
  time: string
  desc?: string
  /** 排序与阶段判断使用的绝对时间 */
  at?: number
}

export interface Announcement {
  time: string
  title: string
  body: string
}

export interface Prize {
  place: string
  reward: string
}

export interface Contest {
  id: string
  code: string
  title: string
  subtitle: string
  organizer: string
  type: ContestType
  difficulty: Difficulty
  startAt: number
  endAt: number
  registerBy: number
  participantCount: number
  capacity?: number
  teamSize?: number
  cover: string
  tags: string[]
  description: string
  rules: string[]
  schedule: ScheduleItem[]
  announcements: Announcement[]
  problemIds: number[]
  prizes?: Prize[]
  featured?: boolean
  ctfPreview?: boolean
  paused?: boolean
  /** 允许开赛后报名 */
  lateRegistration?: boolean
  /** 赛前报名的 Rating 系数，例如 1.15 */
  ratingMultiplier?: number
  /** 赛中报名的 Rating 系数，例如 0.75 */
  lateRatingMultiplier?: number
}

export interface Registration {
  contestId: string
  teamName?: string
  at: number
}

export interface Player {
  id: string
  name: string
  handle: string
  school: string
  rating: number
  maxRating?: number
  solved: number
  streak: number
  weeklyGain: number
  monthlyGain: number
  country?: string
  hue: number
  contests?: number
}

export interface Submission {
  id: string
  problemId: number
  problemTitle: string
  status: Verdict
  lang: Lang
  timestamp: number
  runtimeMs?: number
  memoryMb?: number
  contestId?: string
  seed?: boolean
}

export interface Toast {
  id: number
  kind: 'success' | 'error' | 'info' | 'warning'
  title: string
  description?: string
}

export interface AdminLog {
  id: string
  time: number
  actor: string
  action: string
  target: string
  detail?: string
  level: 'info' | 'warning' | 'danger'
}

export interface Team {
  id: string
  name: string
  school: string
  members: string[]
  rating: number
  contests: number
  wins: number
}

export interface School {
  id: string
  name: string
  short: string
  region: string
  members: number
  avgRating: number
  solved: number
  contests: number
  trend: number
}

export interface Tier {
  key: string
  cn: string
  en: string
  min: number
  color: string
  /** 亮色主题下的段位色，保证在浅底上的对比度 */
  lightColor: string
}

export interface JudgeTask {
  id: string
  problemId: number
  problemTitle: string
  player: string
  lang: Lang
  status: Verdict
  submittedAt: number
  runtimeMs?: number
  memoryMb?: number
  node: string
  progress: number
}

export interface AdminUser {
  id: string
  name: string
  handle: string
  school: string
  role: '选手' | '出题人' | '主办方' | '管理员'
  status: '正常' | '禁言' | '封禁'
  rating: number
  joined: string
  hue: number
}

export interface AdminRegistration {
  id: string
  contestId: string
  contestTitle: string
  name: string
  handle: string
  school: string
  team?: string
  at: number
  status: '待审核' | '已通过' | '已拒绝'
}