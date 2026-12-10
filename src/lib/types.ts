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
  /** 草稿 → 待审核 → 已发布 → 已下架 */
  status?: ProblemStatus
  updatedAt?: number
  /** 审核退回原因 */
  reviewNote?: string
  /** 最近一次审核人 */
  reviewedBy?: string
  /** 学生端是否可见 */
  visibleToStudents?: boolean
  /** 题目创建人（教师 id） */
  createdBy?: string
  /** 编辑版本号，赛事引用后保持稳定 */
  version?: number
}

export type ProblemStatus = 'draft' | 'review' | 'published' | 'archived'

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
  /** 报名开始时间；缺省视为立即开放 */
  registerFrom?: number
  registerBy: number
  /** OJ 计分规则；ioi 用于兼容既有赛事。 */
  format?: 'icpc' | 'unlimited' | 'ioi'
  /** 是否允许个人报名 / 队伍报名 */
  allowIndividual?: boolean
  allowTeam?: boolean
  /** 计分配置（ICPC 罚时 / IOI 每题总分） */
  scoring?: { penaltyMinutes: number; problemPoints: number }
  /** false 表示草稿，选手端不可见 */
  published?: boolean
  /** 公开赛：学生可实时查看排行榜与他人提交；false 仅本人可见 */
  isPublic?: boolean
  /** 草稿赛事的创建人 */
  createdBy?: string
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
  /** 暂停时记录的剩余比赛毫秒数，恢复时用于冻结/顺延 */
  pausedRemainingMs?: number
  /** 暂停开始时间 */
  pausedAt?: number
  /** 暂停原因，展示在选手端与操作记录中 */
  pauseReason?: string
  /** 由判题故障触发的紧急暂停 */
  emergencyPaused?: boolean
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
  /** 提交当时的代码快照；旧演示记录可能没有。 */
  code?: string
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
  /** 公有队伍可在组队广场展示；私有队伍仅可通过邀请码加入。 */
  visibility?: 'public' | 'private'
  /** 由队长填写，可留空。 */
  guidanceTeacher?: string
  recruitNote?: string
  members: CompetitionTeamMember[]
  status?: 'recruiting' | 'ready' | 'submitted' | 'locked'
}

export type TeamApplicationStatus = 'pending' | 'approved' | 'rejected'

/** 组队广场的入队申请。邀请码加入不经过队长审核。 */
export interface TeamApplication {
  id: string
  teamId: string
  contestId: string
  applicantId: string
  name: string
  handle: string
  school: string
  contact: string
  expertise: string
  message: string
  status: TeamApplicationStatus
  createdAt: number
  reviewedAt?: number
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

/** ---------------- 教师端 / 管理端一期模型 ---------------- */

/** 教师账号类型：超级管理员拥有全平台权限，普通教师按授权范围操作。 */
export type TeacherRole = 'super' | 'teacher'

export interface Teacher {
  id: string
  name: string
  handle: string
  school: string
  role: TeacherRole
  hue: number
}

/** 功能权限键，与需求清单 3.4.2 / 3.4.3 一一对应。 */
export type ContestPermissionKey =
  /** 赛事创建与编辑（原创建 + 编辑合并） */
  | 'contest.create'
  | 'contest.problems'
  | 'contest.review'
  /** 比赛控制（含紧急暂停） */
  | 'contest.control'
  | 'contest.announce'
  | 'contest.results'

export type ProblemPermissionKey =
  /** 题目创建与编辑（含批量导入） */
  | 'problem.edit'
  | 'problem.review'

/** 平台治理权限：仅超级管理员默认可分配，拥有后可见权限管理模块。 */
export type SystemPermissionKey = 'access.manage'

export type PermissionKey = ContestPermissionKey | ProblemPermissionKey | SystemPermissionKey

/** 权限对资源范围的需求：无需范围 / 需要指定赛事 / 需要指定题库。 */
export type PermissionScope = 'none' | 'contest'

/**
 * 授权模型：功能权限 + 按需附加的资源范围。
 * 创建赛事、题目创建/审核/导入这类权限不需要范围；
 * 赛事管理类权限需要指定赛事，题库管理需要指定题库。
 */
export interface Grant {
  id: string
  teacherId: string
  permissions: PermissionKey[]
  /** 仅供需要赛事范围的权限使用 */
  contestIds: string[]
  grantedBy: string
  grantedAt: number
  revokedAt?: number
}

/** 赛事操作记录（暂停 / 恢复 / 结束 / 公告 / 授权等）。 */
export interface ContestEvent {
  id: string
  contestId: string
  action: string
  detail?: string
  actor: string
  at: number
}

/** 判题服务节点心跳，仅用于基础状态与紧急暂停。 */
export interface JudgeNodeStatus {
  id: string
  online: boolean
  lastHeartbeatAt: number
  note?: string
}

