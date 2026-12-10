import type {
  AdminRegistration,
  Contest,
  ContestEvent,
  Difficulty,
  Grant,
  JudgeNodeStatus,
  PermissionKey,
  Problem,
  Submission,
  Teacher,
} from './types'
import { hashString, mulberry32 } from './utils'
import { scoreContestSubmissions } from './score'

/**
 * 教师端一期数据与规则。
 *
 * 需求见《管理端教师端功能清单 v1.2》：
 * - 赛事：草稿 / 待开始 / 进行中 / 已暂停 / 已结束
 * - 报名：未开放 / 报名中 / 已截止；报名记录 待审核 / 已通过 / 已拒绝 / 已撤销
 * - 题目：草稿 / 待审核 / 已发布 / 已下架
 * - 权限：功能权限 + 资源范围（指定赛事、指定题库）
 */

export const currentTeacher: Teacher = {
  id: 't1',
  name: '林知远',
  handle: 'nova',
  school: '上海交通大学',
  role: 'super',
  hue: 258,
}

export const seedTeachers: Teacher[] = [
  currentTeacher,
  { id: 't2', name: '陈思远', handle: 'kepler', school: '上海交通大学', role: 'teacher', hue: 208 },
  { id: 't3', name: '温故', handle: 'echo', school: '北京邮电大学', role: 'teacher', hue: 238 },
  { id: 't4', name: '沈叙白', handle: 'aurora', school: '清华大学', role: 'teacher', hue: 268 },
  { id: 't5', name: '唐未', handle: 'lambda', school: '中国科学技术大学', role: 'teacher', hue: 172 },
]

export const permissionGroups: {
  group: string
  items: { key: PermissionKey; label: string; description: string }[]
}[] = [
  {
    group: '赛事权限',
    items: [
      { key: 'contest.create', label: '赛事创建与编辑', description: '创建赛事并修改其基本信息与比赛规则' },
      { key: 'contest.problems', label: '题目配置', description: '为指定赛事添加、移除和调整题目' },
      { key: 'contest.review', label: '报名审核', description: '审核指定赛事的个人及队伍报名' },
      { key: 'contest.control', label: '比赛控制', description: '控制指定赛事的开始、暂停、恢复、结束，含紧急暂停' },
      { key: 'contest.announce', label: '公告管理', description: '为指定赛事发布公告' },
      { key: 'contest.results', label: '成绩查看', description: '查看及导出指定赛事的成绩' },
    ],
  },
  {
    group: '平台治理权限',
    items: [
      { key: 'access.manage', label: '权限管理', description: '查看并分配教师的功能权限与资源范围' },
    ],
  },
  {
    group: '题目与题库权限',
    items: [
      { key: 'problem.edit', label: '题目创建与编辑', description: '创建、修改、批量导入题目' },
      { key: 'problem.review', label: '题目审核与发布', description: '审核、发布、下架题目' },
    ],
  },
]

/**
 * 权限是否需要资源范围：
 * - 创建赛事、题目创建/审核/导入：全局权限，不需要范围
 * - 其他赛事权限：需要指定赛事
 * - 题库管理：需要指定题库
 */
export const permissionScope: Record<PermissionKey, 'none' | 'contest'> = {
  'contest.create': 'none',
  'contest.problems': 'contest',
  'contest.review': 'contest',
  'contest.control': 'contest',
  'contest.announce': 'contest',
  'contest.results': 'contest',
  'problem.edit': 'none',
  'problem.review': 'none',
  'access.manage': 'none',
}

/** 只能由超级管理员授予/撤销的权限（防止普通教师自我提权）。 */
export const SUPER_ONLY_PERMISSIONS: PermissionKey[] = ['access.manage', 'contest.create']

export const permissionLabel: Record<PermissionKey, string> = Object.fromEntries(
  permissionGroups.flatMap((g) => g.items.map((i) => [i.key, i.label])),
) as Record<PermissionKey, string>

export const seedGrants: Grant[] = [
  {
    id: 'grant-1',
    teacherId: 't2',
    permissions: ['contest.create', 'contest.review', 'contest.announce', 'contest.results'],
    contestIds: ['nexus-open-r2', 'univ-east-2025'],
    grantedBy: '林知远',
    grantedAt: Date.now() - 7 * 86_400_000,
  },
  {
    id: 'grant-2',
    teacherId: 't3',
    permissions: ['problem.edit', 'problem.review'],
    contestIds: [],
    grantedBy: '林知远',
    grantedAt: Date.now() - 3 * 86_400_000,
  },
]

/** 教师端读取的赛事状态。草稿在选手端不可见。 */
export type AdminContestStatus = 'draft' | 'upcoming' | 'live' | 'paused' | 'ended'

export const adminContestStatusLabel: Record<AdminContestStatus, string> = {
  draft: '草稿',
  upcoming: '待开始',
  live: '进行中',
  paused: '已暂停',
  ended: '已结束',
}

export function adminContestStatusOf(contest: Contest, now = Date.now()): AdminContestStatus {
  if (contest.published === false) return 'draft'
  // 草稿之外的赛事若尚未到报名开始时间，仍按待开始展示
  if (contest.paused && now < contest.endAt) return 'paused'
  if (now < contest.startAt) return 'upcoming'
  if (now < contest.endAt) return 'live'
  return 'ended'
}

/** 学生端可见的赛事：已发布，且不是 CTF / 高校赛历史兼容类型。 */
export function studentVisibleContests(contests: Contest[]): Contest[] {
  return contests.filter((c) => c.published !== false && c.type !== 'ctf' && c.type !== 'university')
}

/** 报名窗口状态。 */
export type RegistrationWindow = '未开放' | '报名中' | '已截止'

export function registrationWindowOf(contest: Contest, now = Date.now()): RegistrationWindow {
  if (contest.registerFrom && now < contest.registerFrom) return '未开放'
  if (now <= contest.registerBy) return '报名中'
  return '已截止'
}

export const contestFormatLabel = { icpc: 'ACM 扣分制', unlimited: '无限提交制', ioi: 'IOI' } as const

/** 历史赛事缺少显式配置时，按 ICPC 个人赛补全。 */
export function normalizeContest(contest: Contest): Contest {
  const isTeam = contest.type === 'team' || contest.type === 'university'
  return {
    ...contest,
    format: contest.format ?? (contest.tags.includes('IOI') ? 'ioi' : 'icpc'),
    published: contest.published ?? true,
    isPublic: contest.isPublic ?? true,
    registerFrom: contest.registerFrom ?? contest.startAt - 7 * 86_400_000,
    allowIndividual: contest.allowIndividual ?? !isTeam,
    allowTeam: contest.allowTeam ?? isTeam,
    scoring: contest.scoring ?? { penaltyMinutes: 20, problemPoints: 100 },
    createdBy: contest.createdBy ?? 't1',
  }
}

export interface TeacherContest extends Contest {
  format: NonNullable<Contest['format']>
  published: boolean
  registerFrom: number
  allowIndividual: boolean
  allowTeam: boolean
  scoring: { penaltyMinutes: number; problemPoints: number }
  createdBy: string
}

export const isTeacherContest = (c: Contest): c is TeacherContest => Boolean(c.format && c.scoring)

/** 题目状态展示。 */
export const problemStatusLabel = {
  draft: '草稿',
  review: '待审核',
  published: '已发布',
  archived: '已下架',
} as const

export const problemStatusTone = {
  draft: 'neutral',
  review: 'amber',
  published: 'green',
  archived: 'rose',
} as const

export function statusOfProblem(p: Problem): NonNullable<Problem['status']> {
  return p.status ?? 'published'
}

export const seedJudgeNodes: JudgeNodeStatus[] = [
  { id: 'nexus-judge-01', online: true, lastHeartbeatAt: Date.now() - 8_000 },
  { id: 'nexus-judge-02', online: true, lastHeartbeatAt: Date.now() - 11_000 },
  { id: 'nexus-judge-03', online: true, lastHeartbeatAt: Date.now() - 9_000 },
  { id: 'nexus-judge-04', online: false, lastHeartbeatAt: Date.now() - 9 * 60_000, note: '心跳超时' },
]

export const seedContestEvents: ContestEvent[] = [
  { id: 'ev-1', contestId: 'nexus-open-r2', action: '发布赛事公告', detail: '评测队列扩容完成', actor: '林知远', at: Date.now() - 26 * 60_000 },
  { id: 'ev-2', contestId: 'univ-east-2025', action: '通过报名', detail: '交大夜航 · 3 名队员', actor: '陈思远', at: Date.now() - 2 * 3_600_000 },
  { id: 'ev-3', contestId: 'nexus-open-r2', action: '开始比赛', actor: '林知远', at: Date.now() - 73 * 60_000 },
]

/** ---------------- 榜单 ---------------- */

export interface ResultRow {
  rank: number
  key: string
  name: string
  handle: string
  school: string
  type: 'individual' | 'team'
  solved: number
  penalty: number
  score: number
  problemScores: number[]
  problemSolved: boolean[]
}

/**
 * 按已通过报名的选手生成成绩榜。
 * ACM：通过数 + 罚时；无限提交：通过数；历史 IOI：每题得分之和。
 */
export function buildResults(
  contest: Contest,
  registrations: AdminRegistration[],
  problemCount: number,
  actual?: { handle: string; submissions: Submission[] },
): ResultRow[] {
  const approved = registrations.filter((r) => r.contestId === contest.id && r.status === '已通过')
  const byTeam = new Map<string, AdminRegistration[]>()
  const rows: ResultRow[] = []
  approved.forEach((r) => {
    const isTeam = r.registrationType === 'team' && r.team
    if (isTeam) {
      byTeam.set(r.team!, [...(byTeam.get(r.team!) ?? []), r])
    }
  })
  const seenTeams = new Set<string>()
  approved.forEach((r) => {
    const isTeam = r.registrationType === 'team' && r.team
    if (isTeam) {
      if (seenTeams.has(r.team!)) return
      seenTeams.add(r.team!)
      const members = byTeam.get(r.team!) ?? []
      rows.push(actual && members.some((member) => member.handle === actual.handle)
        ? actualResultRow(contest, r.team!, members.map((m) => m.handle).join(' '), r.school, 'team', r.id, actual.submissions)
        : resultRow(contest, r.team!, members.map((m) => m.handle).join(' '), r.school, 'team', problemCount, r.id))
      return
    }
    rows.push(actual?.handle === r.handle
      ? actualResultRow(contest, r.name, r.handle, r.school, 'individual', r.id, actual.submissions)
      : resultRow(contest, r.name, r.handle, r.school, 'individual', problemCount, r.id))
  })
  return rows
}

function actualResultRow(
  contest: Contest,
  name: string,
  handle: string,
  school: string,
  type: 'individual' | 'team',
  key: string,
  submissions: Submission[],
): ResultRow {
  const contestSubmissions = submissions.filter((s) => s.contestId === contest.id)
  const problemSolved = contest.problemIds.map((id) => contestSubmissions.some((s) => s.problemId === id && s.status === 'Accepted'))
  const problemScores = problemSolved.map((solved) => solved ? contest.scoring?.problemPoints ?? 100 : 0)
  const { solved, penalty } = scoreContestSubmissions(contest, contestSubmissions)
  return {
    rank: 0, key, name, handle, school, type, solved, penalty,
    score: problemScores.reduce((sum, points) => sum + points, 0),
    problemScores, problemSolved,
  }
}

function resultRow(
  contest: Contest,
  name: string,
  handle: string,
  school: string,
  type: 'individual' | 'team',
  problemCount: number,
  seedKey: string,
): ResultRow {
  const rand = mulberry32(hashString(`${contest.id}-${seedKey}`))
  const isIoi = contest.format === 'ioi'
  const totalPoints = contest.scoring?.problemPoints ?? 100
  const problemScores: number[] = []
  const problemSolved: boolean[] = []
  let solved = 0
  let penalty = 0
  for (let i = 0; i < problemCount; i += 1) {
    if (isIoi) {
      const roll = rand()
      const score = roll < 0.42 ? totalPoints : roll < 0.62 ? Math.round(totalPoints * 0.6) : roll < 0.78 ? Math.round(totalPoints * 0.3) : 0
      problemScores.push(score)
      problemSolved.push(score === totalPoints)
    } else {
      const ok = rand() < 0.55
      problemSolved.push(ok)
      if (ok) {
        solved += 1
        if (contest.format !== 'unlimited') penalty += Math.round(15 + rand() * 150) + Math.floor(rand() * 3) * (contest.scoring?.penaltyMinutes ?? 20)
      }
    }
  }
  return {
    rank: 0,
    key: seedKey,
    name,
    handle,
    school,
    type,
    solved: isIoi ? problemScores.filter((s) => s === totalPoints).length : solved,
    penalty,
    score: problemScores.reduce((sum, s) => sum + s, 0),
    problemScores,
    problemSolved,
  }
}

export function sortResults(rows: ResultRow[], format: NonNullable<Contest['format']>): ResultRow[] {
  const sorted = [...rows].sort((a, b) =>
    (format === 'ioi' ? b.score - a.score || a.penalty - b.penalty : format === 'unlimited' ? b.solved - a.solved : b.solved - a.solved || a.penalty - b.penalty)
    || a.handle.localeCompare(b.handle),
  )
  let rank = 0
  return sorted.map((row, index) => {
    const previous = sorted[index - 1]
    const tied = previous && (format === 'ioi'
      ? previous.score === row.score && previous.penalty === row.penalty
      : previous.solved === row.solved && (format === 'unlimited' || previous.penalty === row.penalty))
    if (!tied) rank = index + 1
    return { ...row, rank }
  })
}

/** ---------------- 批量导入 ---------------- */

export interface ImportRow {
  id: string
  title: string
  difficulty: Difficulty
  category: string
  ok: boolean
  reason?: string
}

export const importPreviewRows: ImportRow[] = [
  { id: '2001', title: '区间合并', difficulty: 'Easy', category: '数组与字符串', ok: true },
  { id: '2002', title: '带权中位数', difficulty: 'Hard', category: '数据结构', ok: true },
  { id: '2003', title: '树上差分', difficulty: 'Medium', category: '图论', ok: true },
  { id: '2004', title: '接雨水', difficulty: 'Hard', category: '数组与字符串', ok: false, reason: '题号与已有题目 #1003 重复' },
  { id: '2005', title: '未命名题目', difficulty: 'Medium', category: '动态规划', ok: false, reason: '缺少题目描述与测试数据' },
]
