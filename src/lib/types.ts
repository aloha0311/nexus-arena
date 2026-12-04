export type Difficulty = 'Easy' | 'Medium' | 'Hard'

/** individual / team 为一期赛制；university 兼容旧数据；ctf 仅保留代码，学生端隐藏。 */
export type ContestType = 'individual' | 'team' | 'university' | 'ctf'

export type ContestStatus = 'live' | 'upcoming' | 'ended'

/** 赛事来源：官方举办 / 老师带队 / 老师自办 */
export type ContestSource = 'official' | 'teacher-led' | 'teacher-hosted'

/** 正式赛 / 模拟赛 */
export type ContestForm = 'official' | 'simulation'

/** 报名方式：直接报名 / 需审核 */
export type RegistrationMode = 'auto' | 'manual'

export type Verdict =
  | 'Accepted'
  | 'Wrong Answer'
  | 'Time Limit Exceeded'
  | 'Runtime Error'
  | 'Compilation Error'
  | 'Pending'
  | 'Judging'

export type Lang = 'c' | 'cpp' | 'python' | 'java' | 'javascript'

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
  /** 兼容旧字段，等同 teamMax */
  teamSize?: number
  teamMin?: number
  teamMax?: number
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
  /** 赛事来源，缺省按官方举办处理 */
  source?: ContestSource
  /** 正式赛或模拟赛，缺省按正式赛处理 */
  form?: ContestForm
  /** 审核方式，缺省按直接报名处理 */
  registrationMode?: RegistrationMode
  /** 老师带队 / 老师自办赛事展示 */
  guidanceTeacher?: string
  /** 是否计入 Rating，模拟赛固定 false */
  rated?: boolean
}

/** 报名状态机 */
export type RegistrationStatus = 'pending' | 'approved' | 'rejected' | 'withdrawn' | 'completed'

/** 报名时保存的学籍资料快照，姓名 / 学校等注册信息自动复用。 */
export interface RegistrationProfile {
  name: string
  school: string
  studentNo: string
  college: string
  major: string
  grade: string
  phone: string
  email: string
}

export interface Registration {
  id: string
  contestId: string
  contestTitle: string
  playerId: string
  handle: string
  /** 兼容后台展示 */
  name: string
  school: string
  profile: RegistrationProfile
  type: 'individual' | 'team'
  teamId?: string
  teamName?: string
  teammateNames?: string[]
  at: number
  updatedAt: number
  status: RegistrationStatus
  reviewMode: RegistrationMode
  rejectReason?: string
  /** 模拟赛不占正式赛事名额，不计 Rating */
  simulation?: boolean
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
  studentNo?: string
  college?: string
  major?: string
  grade?: string
  phone?: string
  email?: string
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
  status: '待审核' | '已通过' | '已拒绝' | '已撤回'
  registrationType?: 'individual' | 'team'
  profile?: RegistrationProfile
  contestSource?: ContestSource
  registrationMode?: RegistrationMode
  rejectReason?: string
  reviewedAt?: number
  reviewedBy?: string
}

export interface CompetitionTeamMember {
  playerId: string
  name: string
  handle: string
  school: string
  role: 'leader' | 'member'
  joinedAt: number
}

export interface CompetitionTeam {
  id: string
  contestId: string
  name: string
  leaderId: string
  inviteCode: string
  createdAt: number
  members: CompetitionTeamMember[]
  status?: 'recruiting' | 'ready' | 'submitted' | 'locked'
}

export interface AppNotification {
  id: string
  kind: 'registration' | 'team' | 'contest' | 'system'
  title: string
  body: string
  at: number
  read: boolean
  href?: string
  contestId?: string
}
/** 教师端发布赛事配置后，学生端消费的稳定接口契约。 */
export interface ContestConfigDTO {
  contestId: string
  title: string
  source: ContestSource
  form: ContestForm
  type: Extract<ContestType, 'individual' | 'team'>
  registrationMode: RegistrationMode
  guidanceTeacher?: string
  registerBy: number
  startAt: number
  endAt: number
  capacity?: number
  teamMin: number
  teamMax: number
  rated: boolean
  published: boolean
}

/** 教师端处理报名后回写学生端的状态变更。 */
export interface RegistrationReviewDTO {
  registrationId: string
  contestId: string
  status: RegistrationStatus
  rejectReason?: string
  reviewedBy: string
  reviewedAt: number
}

/** 组队变更事件，教师端可只订阅不直接修改学生队伍。 */
export interface TeamChangeDTO {
  teamId: string
  contestId: string
  action: 'created' | 'member-joined' | 'member-left' | 'member-removed' | 'captain-transferred' | 'disbanded' | 'submitted' | 'locked'
  playerId: string
  at: number
}
