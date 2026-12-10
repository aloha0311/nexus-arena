import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useLocation } from 'react-router-dom'
import {
  adminLogs as seedAdminLogs,
  adminRegistrations as seedAdminRegistrations,
  contests as seedContests,
  currentUser,
  players,
  problems as seedProblems,
  seedFavorites,
  seedSolved,
  seedSubmissions,
} from './data'
import type {
  AdminLog,
  AdminRegistration,
  AppNotification,
  CompetitionTeam,
  Contest,
  ContestEvent,
  Grant,
  JudgeNodeStatus,
  PermissionKey,
  Player,
  Problem,
  Registration,
  RegistrationMode,
  RegistrationProfile,
  RegistrationStatus,
  Submission,
  TeamApplication,
  Toast,
  Verdict,
} from './types'
import {
  SUPER_ONLY_PERMISSIONS,
  permissionLabel,
  currentTeacher,
  normalizeContest,
  seedContestEvents,
  seedGrants,
  seedJudgeNodes,
  seedTeachers,
} from './teacher'
import { savePreferredDirection } from './recommendations'

export type ThemeMode = 'dark' | 'light'
export type AuthMethod = 'password' | 'phone' | 'demo' | 'register' | 'demo-admin'

const STORAGE = {
  solved: 'nexus.solved.v1',
  favorites: 'nexus.favorites.v1',
  submissions: 'nexus.submissions.v1',
  problemStats: 'nexus.problem-stats.v1',
  registrations: 'nexus.registrations.v1',
  teams: 'nexus.teams.v1',
  teamApplications: 'nexus.team-applications.v1',
  notifications: 'nexus.notifications.v1',
  drafts: 'nexus.drafts.v1',
  grants: 'nexus.grants.v6',
  contestEvents: 'nexus.contest-events.v1',
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function writeJson(key: string, value: unknown) {
  try { window.localStorage.setItem(key, JSON.stringify(value)) } catch { /* storage unavailable */ }
}

const profileOf = (player: Player): RegistrationProfile => ({
  name: player.name,
  school: player.school,
  studentNo: player.studentNo ?? '',
  college: player.college ?? '',
  major: player.major ?? '',
  grade: player.grade ?? '',
  phone: player.phone ?? '',
  email: player.email ?? '',
})

const adminStatusToRegistration = (status: AdminRegistration['status']): RegistrationStatus => {
  if (status === '已通过') return 'approved'
  if (status === '已拒绝') return 'rejected'
  if (status === '已撤回') return 'withdrawn'
  return 'pending'
}

const registrationStatusToAdmin = (status: RegistrationStatus): AdminRegistration['status'] => {
  if (status === 'approved' || status === 'completed') return '已通过'
  if (status === 'rejected') return '已拒绝'
  if (status === 'withdrawn') return '已撤回'
  return '待审核'
}

const seedRegistrationRecords = (): Registration[] =>
  seedAdminRegistrations
    .filter((row) => row.handle === currentUser.handle)
    .map((row) => {
      const contest = seedContests.find((c) => c.id === row.contestId)
      const player = players.find((p) => p.handle === row.handle) ?? currentUser
      return {
        id: row.id,
        contestId: row.contestId,
        contestTitle: row.contestTitle,
        playerId: player.id,
        handle: row.handle,
        name: row.name,
        school: row.school,
        profile: { ...profileOf(player), name: row.name, school: row.school },
        type: row.registrationType ?? (row.team ? 'team' : 'individual'),
        teamName: row.team,
        at: row.at,
        updatedAt: row.at,
        status: adminStatusToRegistration(row.status),
        reviewMode: contest?.registrationMode ?? 'manual',
        rejectReason: row.rejectReason,
      }
    })

const seedCompetitionTeams = (): CompetitionTeam[] => [
  {
    id: 'team-sjtu-night',
    contestId: 'univ-east-2025',
    name: '交大夜航',
    leaderId: currentUser.id,
    inviteCode: 'SJTU26',
    createdAt: Date.now() - 6 * 3_600_000,
    status: 'ready',
    visibility: 'private',
    guidanceTeacher: '李承泽',
    members: [
      { playerId: currentUser.id, name: currentUser.name, handle: currentUser.handle, school: currentUser.school, role: 'leader', joinedAt: Date.now() - 6 * 3_600_000 },
      { playerId: 'p2', name: '周与安', handle: 'kite', school: '北京大学', role: 'member', joinedAt: Date.now() - 4 * 3_600_000 },
      { playerId: 'p17', name: '许知', handle: 'glyph', school: '山东大学', role: 'member', joinedAt: Date.now() - 2 * 3_600_000 },
    ],
  },
  {
    id: 'team-campus-demo', contestId: 'campus-team-open', name: '星火算法队', leaderId: currentUser.id,
    inviteCode: 'CAMP26', createdAt: Date.now() - 2 * 3_600_000, status: 'recruiting', visibility: 'public',
    guidanceTeacher: '王老师', recruitNote: '招募一位熟悉基础图论的队友，赛前一起练习。',
    members: [
      { playerId: currentUser.id, name: currentUser.name, handle: currentUser.handle, school: currentUser.school, role: 'leader', joinedAt: Date.now() - 2 * 3_600_000 },
      { playerId: 'p5', name: '苏黎', handle: 'entropy', school: '南京大学', role: 'member', joinedAt: Date.now() - 3_600_000 },
    ],
  },
  {
    id: 'team-campus-public', contestId: 'campus-team-open', name: '算法研习社', leaderId: 'p9',
    inviteCode: 'HUST26', createdAt: Date.now() - 3_600_000, status: 'recruiting', visibility: 'public',
    recruitNote: '希望找有图论基础的同学，周中晚上一起训练。',
    members: [{ playerId: 'p9', name: '韩烬', handle: 'ronin', school: '华中科技大学', role: 'leader', joinedAt: Date.now() - 3_600_000 }],
  },
  {
    id: 'team-east-public', contestId: 'univ-east-2025', name: '代码先锋队', leaderId: 'p2',
    inviteCode: 'KITE26', createdAt: Date.now() - 3_600_000, status: 'recruiting', visibility: 'public',
    recruitNote: '缺一名熟悉动态规划的同学，比赛前可一起复盘。',
    members: [
      { playerId: 'p2', name: '周与安', handle: 'kite', school: '北京大学', role: 'leader', joinedAt: Date.now() - 3_600_000 },
      { playerId: 'p7', name: '唐未', handle: 'lambda', school: '中国科学技术大学', role: 'member', joinedAt: Date.now() - 2_000_000 },
    ],
  },
]

const seedAppNotifications = (): AppNotification[] => [
  {
    id: 'n-review-1',
    kind: 'registration',
    title: '报名审核中',
    body: '高校联赛 · 华东赛区预选的团队报名已提交，等待老师审核。',
    at: Date.now() - 28 * 60_000,
    read: false,
    href: '/my-registrations',
    contestId: 'univ-east-2025',
  },
  {
    id: 'n-reject-1',
    kind: 'registration',
    title: '报名被驳回',
    body: '蓝桥杯校内选拔赛 · 复赛：学院信息不完整，请补充后重新提交。',
    at: Date.now() - 22 * 3_600_000,
    read: false,
    href: '/my-registrations',
    contestId: 'lanqiao-internal',
  },
  {
    id: 'n-system-1',
    kind: 'system',
    title: '欢迎使用竞赛',
    body: '一期仅支持 C（GCC）；AI、CTF 和多语言将在二期开放。',
    at: Date.now() - 3 * 86_400_000,
    read: true,
    href: '/contests',
  },
]

const readStorage = (key: string, fallback: string) => {
  try {
    return window.localStorage.getItem(key) ?? fallback
  } catch {
    return fallback
  }
}

const writeStorage = (key: string, value: string) => {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    /* storage unavailable */
  }
}

const removeStorage = (key: string) => {
  try {
    window.localStorage.removeItem(key)
  } catch {
    /* storage unavailable */
  }
}

/** 登录会话只保存在当前标签页：关闭标签或重新打开站点即退出，不会自动登录。 */
const readSession = (key: string, fallback: string) => {
  try {
    return window.sessionStorage.getItem(key) ?? fallback
  } catch {
    return fallback
  }
}
const writeSession = (key: string, value: string) => {
  try {
    window.sessionStorage.setItem(key, value)
  } catch {
    /* storage unavailable */
  }
}
const removeSession = (key: string) => {
  try {
    window.sessionStorage.removeItem(key)
  } catch {
    /* storage unavailable */
  }
  // 清理旧版本残留在 localStorage 的登录态，避免打开站点自动登录
  try {
    window.localStorage.removeItem(key)
  } catch {
    /* ignore */
  }
}

interface AppState {
  user: Player
  role: 'player' | 'admin'
  authed: boolean
  authMethod: AuthMethod | null
  theme: ThemeMode
  studentScale: number
  studentReducedMotion: boolean
  problems: Problem[]
  contests: Contest[]
  solved: number[]
  learningPlanKey: string | null
  favorites: number[]
  submissions: Submission[]
  registrations: Record<string, Registration>
  teams: CompetitionTeam[]
  teamApplications: TeamApplication[]
  notifications: AppNotification[]
  adminRegistrations: AdminRegistration[]
  logs: AdminLog[]
  toasts: Toast[]
  /** 教师端：题库、授权、赛事操作记录与判题节点 */
  grants: Grant[]
  contestEvents: ContestEvent[]
  judgeNodes: JudgeNodeStatus[]
  /** 当前教师（演示环境为超级管理员） */
  teacher: typeof currentTeacher
}

interface AppContextValue extends AppState {
  setRole: (role: 'player' | 'admin') => void
  login: (options?: { role?: 'player' | 'admin'; method?: AuthMethod; name?: string; handle?: string; teacherId?: string }) => void
  logout: () => void
  registerAccount: (data: { name: string; handle: string }) => void
  setTheme: (theme: ThemeMode) => void
  setStudentScale: (scale: number) => void
  setStudentReducedMotion: (enabled: boolean) => void
  toggleTheme: () => void
  toast: (kind: Toast['kind'], title: string, description?: string) => void
  dismissToast: (id: number) => void
  toggleFavorite: (problemId: number) => void
  isFavorite: (problemId: number) => boolean
  isSolved: (problemId: number) => boolean
  isRegistered: (contestId: string) => boolean
  registrationOf: (contestId: string) => Registration | undefined
  registerContest: (contest: Contest, input?: { teamId?: string; teamName?: string; profile?: RegistrationProfile }) => Registration | null
  withdrawRegistration: (contestId: string) => boolean
  updateProfile: (profile: Partial<RegistrationProfile>) => void
  createTeam: (contestId: string, name: string, options?: { visibility?: 'public' | 'private'; guidanceTeacher?: string; recruitNote?: string }) => CompetitionTeam | null
  updateTeamDetails: (teamId: string, patch: { visibility?: 'public' | 'private'; guidanceTeacher?: string }) => boolean
  joinTeam: (inviteCode: string) => CompetitionTeam | null
  applyToTeam: (teamId: string, input: { contact: string; expertise: string; message: string }) => TeamApplication | null
  reviewTeamApplication: (applicationId: string, status: 'approved' | 'rejected') => boolean
  leaveTeam: (teamId: string) => boolean
  removeTeamMember: (teamId: string, playerId: string) => boolean
  transferCaptain: (teamId: string, playerId: string) => boolean
  disbandTeam: (teamId: string) => boolean
  teamsForContest: (contestId: string) => CompetitionTeam[]
  markAllNotificationsRead: () => void
  markNotificationRead: (id: string) => void
  resetDemoData: () => void
  setLearningPlan: (key: string) => void
  recordSubmission: (input: {
    problemId: number
    problemTitle: string
    status: Verdict
    lang: Submission['lang']
    code: string
    runtimeMs?: number
    memoryMb?: number
    contestId?: string
  }) => Submission
  addProblem: (problem: Problem) => void
  updateProblem: (problem: Problem) => void
  createContest: (contest: Contest) => void
  updateContest: (contest: Contest) => void
  addLog: (log: Omit<AdminLog, 'id' | 'time'>) => void
  setRegistrationStatus: (id: string, status: AdminRegistration['status']) => void
  bulkApproveRegistrations: (ids: string[]) => number

  /** ---------------- 教师端 / 管理端一期 ---------------- */
  /** 保存赛事配置；publish=false 保存为草稿，true 发布到选手端 */
  saveContest: (contest: Contest, options?: { publish?: boolean }) => void
  /** 删除草稿赛事 */
  deleteContestDraft: (contestId: string) => void
  /** 暂停 / 恢复比赛，冻结剩余时间 */
  setContestPaused: (contestId: string, paused: boolean, reason?: string, options?: { emergency?: boolean }) => void
  /** 结束比赛并记录结果 */
  endContest: (contestId: string) => void
  /** 发布赛事公告并通知已通过报名的选手 */
  publishAnnouncement: (contestId: string, title: string, body: string) => void
  /** 赛事详情内的报名审核 */
  reviewContestRegistration: (registrationId: string, status: 'approved' | 'rejected', rejectReason?: string) => void
  bulkApproveContestRegistrations: (ids: string[]) => number
  /** 题目：保存草稿 / 提交审核 / 审核 / 发布 / 下架 */
  saveProblem: (problem: Problem) => void
  submitProblemReview: (problemId: number) => void
  reviewProblem: (problemId: number, approve: boolean, note?: string) => void
  unpublishProblem: (problemId: number) => void
  /** 题目学生端可见性 */
  setProblemVisibility: (problemId: number, visible: boolean) => void
  /** 批量导入只允许进入草稿或待审核 */
  importProblems: (problems: Problem[]) => void
  /** 权限管理 */
  grantPermissions: (input: { teacherId: string; permissions: PermissionKey[]; contestIds: string[] }) => void
  revokeGrant: (grantId: string) => void
  /** 功能权限 + 资源范围判定 */
  can: (permission: PermissionKey, resource?: { contestId?: string }) => boolean
  visibleContestsFor: (teacherId?: string) => Contest[]
  /** 判题服务节点心跳检查 */
  checkJudgeService: () => void
  /** 手动恢复判题节点（服务恢复后） */
  restoreJudgeNode: (nodeId: string) => void
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const location = useLocation()
  // 登录状态只保存在内存中：刷新/重新打开页面一律回到未登录，避免自动登录
  const [authed, setAuthed] = useState(false)
  const [role, setRoleState] = useState<'player' | 'admin'>('player')
  const [authMethod, setAuthMethod] = useState<AuthMethod | null>(null)
  const [theme, setThemeState] = useState<ThemeMode>(() =>
    readStorage('nexus.theme', 'dark') === 'light' ? 'light' : 'dark',
  )
  const [studentScale, setStudentScaleState] = useState(() => {
    const saved = Number(readStorage('nexus.student-scale.v1', '1'))
    return [1, 1.1, 1.2].includes(saved) ? saved : 1
  })
  const [studentReducedMotion, setStudentReducedMotionState] = useState(() => readStorage('nexus.student-reduced-motion.v1', 'false') === 'true')
  const [user, setUser] = useState<Player>(() => ({
    ...currentUser,
    name: readStorage('nexus.name', currentUser.name),
    handle: readStorage('nexus.handle', currentUser.handle),
  }))
  const [problems, setProblems] = useState<Problem[]>(() => {
    const stats = readJson<Record<string, Pick<Problem, 'submissionCount' | 'solvedCount' | 'acceptance'>>>(STORAGE.problemStats, {})
    return seedProblems.map((problem) => {
      const saved = stats[problem.id]
      const valid = saved && Number.isFinite(saved.submissionCount) && Number.isFinite(saved.solvedCount) && Number.isFinite(saved.acceptance)
      return { ...problem, ...(valid ? saved : {}), createdBy: problem.createdBy ?? 't1' }
    })
  })
  const [contests, setContests] = useState<Contest[]>(() => seedContests.map(normalizeContest))
  const [solved, setSolved] = useState<number[]>(() => readJson<number[]>(STORAGE.solved, seedSolved))
  const [learningPlanKey, setLearningPlanKey] = useState<string | null>(() => readStorage('nexus.learning-plan.v1', 'graph') || null)
  const [favorites, setFavorites] = useState<number[]>(() => readJson<number[]>(STORAGE.favorites, seedFavorites))
  const [submissions, setSubmissions] = useState<Submission[]>(() => readJson<Submission[]>(STORAGE.submissions, seedSubmissions))
  const [registrations, setRegistrations] = useState<Record<string, Registration>>(() => {
    const seeded = seedRegistrationRecords()
    const stored = readJson<Record<string, Registration> | null>(STORAGE.registrations, null)
    return stored ?? Object.fromEntries(seeded.map((r) => [r.contestId, r]))
  })
  const [teams, setTeams] = useState<CompetitionTeam[]>(() => {
    const stored = readJson<CompetitionTeam[]>(STORAGE.teams, [])
    const samples = seedCompetitionTeams().filter((team) => learningPlanKey !== null || team.leaderId !== currentUser.id)
    return [...stored, ...samples.filter((team) => !stored.some((item) => item.id === team.id))]
  })
  const [teamApplications, setTeamApplications] = useState<TeamApplication[]>(() => readJson<TeamApplication[]>(STORAGE.teamApplications, []))
  const [notifications, setNotifications] = useState<AppNotification[]>(() => readJson<AppNotification[]>(STORAGE.notifications, seedAppNotifications()))
  const [adminRegistrations, setAdminRegistrations] = useState<AdminRegistration[]>(seedAdminRegistrations)
  const [logs, setLogs] = useState<AdminLog[]>(seedAdminLogs)
  const [toasts, setToasts] = useState<Toast[]>([])
  const [grants, setGrants] = useState<Grant[]>(() => {
    const stored = readJson<Grant[]>(STORAGE.grants, [])
    const valid = stored.filter((g) => Array.isArray(g.permissions) && Array.isArray(g.contestIds))
    return valid.length ? valid : seedGrants
  })
  const [contestEvents, setContestEvents] = useState<ContestEvent[]>(() => readJson<ContestEvent[]>(STORAGE.contestEvents, seedContestEvents))
  const [judgeNodes, setJudgeNodes] = useState<JudgeNodeStatus[]>(seedJudgeNodes)
  const toastId = useRef(0)
  const [teacherId, setTeacherId] = useState('t1')
  const teacher = seedTeachers.find((t) => t.id === teacherId) ?? currentTeacher

  useEffect(() => {
    // 清理历史版本残留的登录态，确保打开站点不会自动登录
    removeSession('nexus.auth')
    removeSession('nexus.role')
    removeSession('nexus.teacher')
    try { window.localStorage.removeItem('nexus.auth'); window.localStorage.removeItem('nexus.role'); window.localStorage.removeItem('nexus.teacher') } catch { /* ignore */ }
  }, [])

  useEffect(() => {
    // 学生端与教师端固定白蓝主题；平台首页与登录页保留主题切换。
    const forcedLight =
      location.pathname.startsWith('/admin') ||
      ['/dashboard', '/training', '/copilot', '/profile', '/messages', '/my-registrations', '/my-teams', '/team-square', '/contests', '/problems', '/rankings'].some(
        (prefix) => location.pathname === prefix || location.pathname.startsWith(`${prefix}/`),
      )
    const effective: ThemeMode = forcedLight ? 'light' : theme
    document.documentElement.dataset.theme = effective
    document.documentElement.style.colorScheme = effective
    const meta = document.querySelector('meta[name="theme-color"]')
    meta?.setAttribute('content', effective === 'dark' ? '#0B1020' : '#F6F8FC')
  }, [theme, location.pathname])

  useEffect(() => { writeJson(STORAGE.registrations, registrations) }, [registrations])
  useEffect(() => { writeJson(STORAGE.solved, solved) }, [solved])
  useEffect(() => { writeJson(STORAGE.favorites, favorites) }, [favorites])
  useEffect(() => { writeJson(STORAGE.submissions, submissions) }, [submissions])
  useEffect(() => {
    writeJson(STORAGE.problemStats, Object.fromEntries(problems.map((problem) => [problem.id, {
      submissionCount: problem.submissionCount,
      solvedCount: problem.solvedCount,
      acceptance: problem.acceptance,
    }])))
  }, [problems])
  useEffect(() => { writeJson(STORAGE.teams, teams) }, [teams])
  useEffect(() => { writeJson(STORAGE.teamApplications, teamApplications) }, [teamApplications])
  useEffect(() => { writeJson(STORAGE.notifications, notifications) }, [notifications])
  useEffect(() => { writeJson(STORAGE.grants, grants) }, [grants])
  useEffect(() => { writeJson(STORAGE.contestEvents, contestEvents) }, [contestEvents])
  useEffect(() => { writeStorage('nexus.learning-plan.v1', learningPlanKey ?? '') }, [learningPlanKey])
  const setStudentScale = useCallback((scale: number) => {
    if (![1, 1.1, 1.2].includes(scale)) return
    setStudentScaleState(scale)
    writeStorage('nexus.student-scale.v1', String(scale))
  }, [])
  const setStudentReducedMotion = useCallback((enabled: boolean) => {
    setStudentReducedMotionState(enabled)
    writeStorage('nexus.student-reduced-motion.v1', String(enabled))
  }, [])
  const setLearningPlan = useCallback((key: string) => setLearningPlanKey(key), [])

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const toast = useCallback(
    (kind: Toast['kind'], title: string, description?: string) => {
      const id = ++toastId.current
      setToasts((prev) => [...prev.slice(-3), { id, kind, title, description }])
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id))
      }, 4600)
    },
    [],
  )

  const addLog = useCallback((log: Omit<AdminLog, 'id' | 'time'>) => {
    setLogs((prev) => [
      { ...log, id: `log-${Date.now()}-${Math.floor(Math.random() * 999)}`, time: Date.now() },
      ...prev,
    ])
  }, [])

  const setRole = useCallback((next: 'player' | 'admin') => {
    setRoleState(next)
    writeStorage('nexus.role', next)
  }, [])

  const login = useCallback<AppContextValue['login']>(
    (options = {}) => {
      const nextRole = options.role ?? 'player'
      const method = options.method ?? 'demo'
      if (options.teacherId) {
        setTeacherId(options.teacherId)
      }
      if (options.name) {
        setUser((prev) => ({ ...prev, name: options.name! }))
        writeStorage('nexus.name', options.name)
      }
      if (options.handle) {
        const handle = options.handle.replace(/^@/, '')
        setUser((prev) => ({ ...prev, handle }))
        writeStorage('nexus.handle', handle)
      }
      setAuthed(true)
      setAuthMethod(method)
      setRoleState(nextRole)
      const acting = options.teacherId ? seedTeachers.find((t) => t.id === options.teacherId) : undefined
      toast(
        'success',
        nextRole === 'admin'
          ? acting && acting.role !== 'super'
            ? `已进入教师演示会话 · ${acting.name}`
            : '已进入管理员演示会话'
          : '登录成功',
        nextRole === 'admin'
          ? acting && acting.role !== 'super'
            ? '当前按被授权的资源范围展示数据。'
            : '当前拥有赛事、题目与用户管理权限。'
          : `欢迎回来，${options.name ?? '选手'}。你的赛程与训练数据已同步。`,
      )
    },
    [toast],
  )

  const logout = useCallback(() => {
    setTeacherId('t1')
    setAuthed(false)
    setAuthMethod(null)
    setRoleState('player')
    removeSession('nexus.auth')
    removeSession('nexus.role')
    removeSession('nexus.teacher')
    toast('info', '已退出登录', '演示会话已结束，你可以随时使用演示账号重新进入。')
  }, [toast])

  const registerAccount = useCallback<AppContextValue['registerAccount']>(
    ({ name, handle }) => {
      setUser((prev) => ({ ...prev, name: name.trim(), handle: handle.replace(/^@/, '').trim() }))
      setLearningPlanKey(null)
      setSolved([])
      setFavorites([])
      setSubmissions([])
      setRegistrations({})
      setTeams(seedCompetitionTeams().filter((team) => team.leaderId !== currentUser.id))
      setTeamApplications([])
      setNotifications([])
      writeStorage('nexus.name', name.trim())
      writeStorage('nexus.handle', handle.replace(/^@/, '').trim())
      setAuthed(true)
      setAuthMethod('register')
      setRoleState('player')
      toast('success', '注册成功', '可以先到学习计划选择适合自己的路线。')
    },
    [toast],
  )

  const setTheme = useCallback((next: ThemeMode) => {
    setThemeState(next)
    writeStorage('nexus.theme', next)
    document.documentElement.classList.add('theme-switching')
    window.setTimeout(() => document.documentElement.classList.remove('theme-switching'), 420)
  }, [])

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark')
  }, [setTheme, theme])

  const toggleFavorite = useCallback(
    (problemId: number) => {
      const isFav = favorites.includes(problemId)
      setFavorites((prev) =>
        isFav ? prev.filter((id) => id !== problemId) : [...prev, problemId],
      )
      toast(isFav ? 'info' : 'success', isFav ? '已取消收藏' : '已加入收藏', `题目 #${problemId}`)
    },
    [favorites, toast],
  )

  const isFavorite = useCallback((problemId: number) => favorites.includes(problemId), [favorites])
  const isSolved = useCallback((problemId: number) => solved.includes(problemId), [solved])
  const registrationOf = useCallback((contestId: string) => registrations[contestId], [registrations])
  const isRegistered = useCallback(
    (contestId: string) => {
      const status = registrations[contestId]?.status
      return status === 'pending' || status === 'approved' || status === 'completed'
    },
    [registrations],
  )

  const pushNotification = useCallback((input: Omit<AppNotification, 'id' | 'at' | 'read'>) => {
    setNotifications((prev) => [
      { ...input, id: `msg-${Date.now()}-${Math.floor(Math.random() * 999)}`, at: Date.now(), read: false },
      ...prev,
    ])
  }, [])

  const registerContest = useCallback<AppContextValue['registerContest']>(
    (contest, input = {}) => {
      const existing = registrations[contest.id]
      if (existing && existing.status !== 'withdrawn' && existing.status !== 'rejected') {
        toast('info', '已有报名记录', existing.status === 'pending' ? '当前报名正在审核中。' : '你已报名该赛事。')
        return existing
      }
      if (contest.registerFrom && Date.now() < contest.registerFrom) {
        toast('warning', '报名尚未开放', '本场报名通道还未开启，请留意报名开始时间。')
        return null
      }
      if (Date.now() > contest.registerBy) {
        toast('warning', '报名已截止', '本场报名通道已经关闭。')
        return null
      }
      if (contest.capacity && contest.participantCount >= contest.capacity) {
        toast('warning', '赛事名额已满', '当前没有可用名额，请关注后续场次。')
        return null
      }
      const isTeam = contest.type === 'team'
      const team = input.teamId ? teams.find((item) => item.id === input.teamId) : undefined
      if (isTeam && !team) {
        toast('warning', '请先创建或加入队伍', '团队赛由队长统一提交队报名。')
        return null
      }
      if (isTeam && team && team.leaderId !== user.id) {
        toast('warning', '仅队长可提交报名', `请联系队长 ${team.members.find((m) => m.role === 'leader')?.name ?? ''}。`)
        return null
      }
      if (isTeam && team) {
        const min = contest.teamMin ?? contest.teamSize ?? 1
        const max = contest.teamMax ?? contest.teamSize ?? min
        if (team.members.length < min || team.members.length > max) {
          toast('warning', '队伍人数不符合要求', `本场要求 ${min}–${max} 人，当前 ${team.members.length} 人。`)
          return null
        }
      }
      const now = Date.now()
      const mode = contest.registrationMode ?? 'auto'
      const status: RegistrationStatus = mode === 'manual' ? 'pending' : 'approved'
      const record: Registration = {
        id: existing?.id ?? `reg-${contest.id}-${now}`,
        contestId: contest.id,
        contestTitle: contest.title,
        playerId: user.id,
        handle: user.handle,
        name: user.name,
        school: user.school,
        profile: input.profile ?? profileOf(user),
        type: isTeam ? 'team' : 'individual',
        teamId: team?.id,
        teamName: team?.name,
        teammateNames: team?.members.filter((m) => m.playerId !== user.id).map((m) => m.name),
        at: existing?.at ?? now,
        updatedAt: now,
        status,
        reviewMode: mode,
      }
      setRegistrations((prev) => ({ ...prev, [contest.id]: record }))
      if (status === 'approved') {
        setContests((prev) => prev.map((c) => c.id === contest.id ? { ...c, participantCount: c.participantCount + (existing ? 0 : 1) } : c))
      }
      setAdminRegistrations((prev) => {
        const row: AdminRegistration = {
          id: record.id, contestId: record.contestId, contestTitle: record.contestTitle,
          name: record.name, handle: record.handle, school: record.school, team: record.teamName,
          at: record.at, status: registrationStatusToAdmin(status), registrationType: record.type,
          profile: record.profile, registrationMode: mode, contestSource: contest.source,
        }
        return [...prev.filter((item) => item.id !== record.id), row]
      })
      if (isTeam && team) setTeams((prev) => prev.map((item) => item.id === team.id ? { ...item, status: 'submitted' } : item))
      pushNotification({
        kind: 'registration',
        title: status === 'pending' ? '报名已提交，等待审核' : '报名成功',
        body: status === 'pending' ? `${contest.title} 已进入审核队列，审核通过后才能进入赛场。` : `${contest.title} 已加入我的赛程。`,
        href: '/my-registrations',
        contestId: contest.id,
      })
      addLog({ actor: user.name, action: status === 'pending' ? '提交报名待审核' : '报名赛事', target: contest.title, level: 'info' })
      toast(
        status === 'pending' ? 'info' : 'success',
        status === 'pending' ? '报名已提交' : '报名成功',
        status === 'pending' ? '等待老师审核，结果会发送到消息中心。' : '赛事已加入我的赛程。',
      )
      return record
    },
    [addLog, pushNotification, registrations, teams, toast, user],
  )

  const withdrawRegistration = useCallback((contestId: string) => {
    const record = registrations[contestId]
    const contest = contests.find((c) => c.id === contestId)
    if (!record || !contest) return false
    if (Date.now() > contest.registerBy) {
      toast('warning', '报名已截止', '截止后不能撤回报名。')
      return false
    }
    if (!['pending', 'approved'].includes(record.status)) return false
    const updated: Registration = { ...record, status: 'withdrawn', updatedAt: Date.now() }
    setRegistrations((prev) => ({ ...prev, [contestId]: updated }))
    setAdminRegistrations((prev) => prev.map((row) => row.id === record.id ? { ...row, status: '已撤回' } : row))
    setContests((prev) => prev.map((c) => c.id === contestId && record.status === 'approved' ? { ...c, participantCount: Math.max(0, c.participantCount - 1) } : c))
    if (record.teamId) setTeams((prev) => prev.map((team) => team.id === record.teamId ? { ...team, status: 'ready' } : team))
    pushNotification({ kind: 'registration', title: '报名已撤回', body: `${record.contestTitle} 的报名已撤回，截止前仍可重新报名。`, href: '/my-registrations', contestId })
    toast('info', '报名已撤回', '名额已释放，截止前可重新提交。')
    return true
  }, [contests, pushNotification, registrations, toast])

  const updateProfile = useCallback((patch: Partial<RegistrationProfile>) => {
    setUser((prev) => ({ ...prev, ...patch }))
    toast('success', '资料已更新', '新的资料会用于之后的报名。')
  }, [toast])

  const createTeam = useCallback<AppContextValue['createTeam']>((contestId, name, options) => {
    const trimmed = name.trim()
    if (!trimmed) { toast('warning', '请填写队伍名称', '队伍名称不能为空。'); return null }
    const contest = contests.find((c) => c.id === contestId)
    if (!contest) return null
    if (teams.some((team) => team.contestId === contestId && team.members.some((m) => m.playerId === user.id))) {
      toast('warning', '你已加入该赛事的队伍', '同一比赛只能加入一支队伍。')
      return null
    }
    const team: CompetitionTeam = {
      id: `team-${Date.now()}`, contestId, name: trimmed, leaderId: user.id,
      inviteCode: Math.random().toString(36).slice(2, 8).toUpperCase(), createdAt: Date.now(), status: 'recruiting',
      visibility: options?.visibility ?? 'public', guidanceTeacher: options?.guidanceTeacher?.trim() || undefined,
      recruitNote: options?.recruitNote?.trim() || undefined,
      members: [{ playerId: user.id, name: user.name, handle: user.handle, school: user.school, role: 'leader', joinedAt: Date.now() }],
    }
    setTeams((prev) => [team, ...prev])
    toast('success', '队伍已创建', `邀请码 ${team.inviteCode}，可邀请队友加入。`)
    return team
  }, [contests, teams, toast, user])

  const updateTeamDetails = useCallback<AppContextValue['updateTeamDetails']>((teamId, patch) => {
    const team = teams.find((item) => item.id === teamId)
    if (!team || team.leaderId !== user.id) return false
    setTeams((prev) => prev.map((item) => item.id === teamId ? { ...item, ...patch, guidanceTeacher: patch.guidanceTeacher?.trim() ?? item.guidanceTeacher } : item))
    toast('success', '队伍设置已保存')
    return true
  }, [teams, toast, user.id])

  const joinTeam = useCallback<AppContextValue['joinTeam']>((inviteCode) => {
    const code = inviteCode.trim().toUpperCase()
    const team = teams.find((item) => item.inviteCode === code)
    if (!team) { toast('warning', '邀请码无效', '请确认 6 位邀请码。'); return null }
    const contest = contests.find((c) => c.id === team.contestId)
    if (!contest || Date.now() > contest.registerBy) { toast('warning', '报名已截止', '本场已不能加入队伍。'); return null }
    if (team.members.some((m) => m.playerId === user.id)) return team
    if (teams.some((item) => item.contestId === team.contestId && item.members.some((m) => m.playerId === user.id))) {
      toast('warning', '已有同赛事队伍', '同一比赛只能加入一支队伍。')
      return null
    }
    const max = contest.teamMax ?? contest.teamSize ?? 3
    if (team.members.length >= max) { toast('warning', '队伍已满', `本场每队最多 ${max} 人。`); return null }
    const nextTeam: CompetitionTeam = { ...team, members: [...team.members, { playerId: user.id, name: user.name, handle: user.handle, school: user.school, role: 'member', joinedAt: Date.now() }] }
    setTeams((prev) => prev.map((item) => item.id === team.id ? nextTeam : item))
    pushNotification({ kind: 'team', title: '已加入队伍', body: `你已加入「${team.name}」，队长将统一提交团队报名。`, href: '/my-teams' })
    toast('success', '加入队伍成功', team.name)
    return nextTeam
  }, [contests, pushNotification, teams, toast, user])

  const applyToTeam = useCallback<AppContextValue['applyToTeam']>((teamId, input) => {
    const team = teams.find((item) => item.id === teamId)
    if (!team) return null
    const contest = contests.find((c) => c.id === team.contestId)
    if (!contest || Date.now() > contest.registerBy) {
      toast('warning', '申请已截止', '该赛事的组队申请通道已经关闭。')
      return null
    }
    if (team.members.some((member) => member.playerId === user.id)) {
      toast('info', '已在该队伍中', team.name)
      return null
    }
    const existing = teamApplications.find((application) => application.teamId === teamId && application.applicantId === user.id && application.status === 'pending')
    if (existing) {
      toast('info', '申请正在等待处理', '队长回复后会通过消息通知你。')
      return existing
    }
    const application: TeamApplication = {
      id: `team-application-${Date.now()}`,
      teamId,
      contestId: team.contestId,
      applicantId: user.id,
      name: user.name,
      handle: user.handle,
      school: user.school,
      contact: input.contact.trim(),
      expertise: input.expertise.trim(),
      message: input.message.trim(),
      status: 'pending',
      createdAt: Date.now(),
    }
    setTeamApplications((prev) => [application, ...prev])
    pushNotification({ kind: 'team', title: '入队申请已提交', body: `已向「${team.name}」提交申请，请等待队长处理。`, href: `/my-teams?view=mine&application=${application.id}` })
    toast('success', '入队申请已提交', `等待「${team.name}」队长处理。`)
    return application
  }, [contests, pushNotification, teamApplications, teams, toast, user])

  const reviewTeamApplication = useCallback<AppContextValue['reviewTeamApplication']>((applicationId, status) => {
    const application = teamApplications.find((item) => item.id === applicationId)
    if (!application) return false
    const team = teams.find((item) => item.id === application.teamId)
    if (!team || team.leaderId !== user.id) return false
    if (status === 'approved') {
      const contest = contests.find((c) => c.id === team.contestId)
      const max = contest?.teamMax ?? contest?.teamSize ?? 3
      if (teams.some((item) => item.contestId === team.contestId && item.members.some((member) => member.playerId === application.applicantId))) {
        toast('warning', '申请人已有同赛事队伍', '同一比赛只能加入一支队伍。')
        return false
      }
      if (team.members.length >= max) {
        toast('warning', '队伍已满', `本场每队最多 ${max} 人。`)
        return false
      }
      if (team.members.some((member) => member.playerId === application.applicantId)) {
        setTeamApplications((prev) => prev.map((item) => item.id === applicationId ? { ...item, status, reviewedAt: Date.now() } : item))
        return true
      }
      setTeams((prev) => prev.map((item) => item.id === team.id ? {
        ...item,
        members: [...item.members, { playerId: application.applicantId, name: application.name, handle: application.handle, school: application.school, role: 'member' as const, joinedAt: Date.now() }],
      } : item))
    }
    setTeamApplications((prev) => prev.map((item) => item.id === applicationId ? { ...item, status, reviewedAt: Date.now() } : item))
    toast(status === 'approved' ? 'success' : 'info', status === 'approved' ? '已通过入队申请' : '已拒绝入队申请', application.name)
    return true
  }, [contests, teamApplications, teams, toast, user.id])

  const leaveTeam = useCallback((teamId: string) => {
    const team = teams.find((item) => item.id === teamId)
    if (!team) return false
    if (team.status === 'locked') { toast('warning', '成员名单已锁定', '报名已通过，如需调整成员请先撤销报名。'); return false }
    if (team.leaderId === user.id) { toast('warning', '队长不能直接退出', '请先转让队长或解散队伍。'); return false }
    setTeams((prev) => prev.map((item) => item.id === teamId ? { ...item, members: item.members.filter((m) => m.playerId !== user.id) } : item))
    setTeamApplications((prev) => prev.filter((item) => item.teamId !== teamId || item.applicantId !== user.id))
    toast('info', '已退出队伍', team.name)
    return true
  }, [teams, toast, user.id])

  const removeTeamMember = useCallback((teamId: string, playerId: string) => {
    const team = teams.find((item) => item.id === teamId)
    if (!team || team.leaderId !== user.id || playerId === user.id) return false
    if (team.status === 'locked') { toast('warning', '成员名单已锁定', '报名已通过，无法移除队员。'); return false }
    setTeams((prev) => prev.map((item) => item.id === teamId ? { ...item, members: item.members.filter((m) => m.playerId !== playerId) } : item))
    setTeamApplications((prev) => prev.filter((item) => item.teamId !== teamId || item.applicantId !== playerId))
    toast('info', '已移除队员', team.name)
    return true
  }, [teams, toast, user.id])

  const transferCaptain = useCallback((teamId: string, playerId: string) => {
    const team = teams.find((item) => item.id === teamId)
    if (!team || team.leaderId !== user.id || !team.members.some((m) => m.playerId === playerId)) return false
    if (team.status === 'locked') { toast('warning', '成员名单已锁定', '报名已通过，无法转让队长。'); return false }
    setTeams((prev) => prev.map((item) => item.id === teamId ? { ...item, leaderId: playerId, members: item.members.map((m) => ({ ...m, role: m.playerId === playerId ? 'leader' : m.playerId === user.id ? 'member' : m.role })) } : item))
    toast('success', '已转让队长', team.name)
    return true
  }, [teams, toast, user.id])

  const disbandTeam = useCallback((teamId: string) => {
    const team = teams.find((item) => item.id === teamId)
    if (!team || team.leaderId !== user.id) return false
    setTeams((prev) => prev.filter((item) => item.id !== teamId))
    setTeamApplications((prev) => prev.filter((item) => item.teamId !== teamId))
    toast('info', '队伍已解散', team.name)
    return true
  }, [teams, toast, user.id])

  const teamsForContest = useCallback((contestId: string) => teams.filter((team) => team.contestId === contestId), [teams])
  const markAllNotificationsRead = useCallback(() => setNotifications((prev) => prev.map((item) => ({ ...item, read: true }))), [])
  const markNotificationRead = useCallback((id: string) => setNotifications((prev) => prev.map((item) => item.id === id ? { ...item, read: true } : item)), [])
  const resetDemoData = useCallback(() => {
    try {
      for (const key of Object.keys(window.localStorage)) {
        if (key.startsWith('nexus.problem-forum.v1.')) window.localStorage.removeItem(key)
      }
    } catch { /* storage unavailable */ }
    savePreferredDirection('')
    setSolved([])
    setFavorites([])
    setSubmissions([])
    setLearningPlanKey(null)
    setRegistrations({})
    setTeams(seedCompetitionTeams().filter((team) => team.leaderId !== currentUser.id))
    setTeamApplications([])
    setNotifications([])
    setContests(seedContests.map(normalizeContest))
    setProblems(seedProblems.map((p) => ({ ...p, createdBy: p.createdBy ?? 't1' })))
    toast('success', '学生演示数据已重置', '学习计划、做题、报名和队伍记录已清空。')
  }, [toast])

  const recordSubmission = useCallback<AppContextValue['recordSubmission']>(
    (input) => {
      const submission: Submission = {
        id: `sub-${Date.now()}`,
        problemId: input.problemId,
        problemTitle: input.problemTitle,
        status: input.status,
        lang: input.lang,
        timestamp: Date.now(),
        code: input.code,
        runtimeMs: input.runtimeMs,
        memoryMb: input.memoryMb,
        contestId: input.contestId,
      }
      setSubmissions((prev) => [submission, ...prev])
      const firstAccepted = input.status === 'Accepted' && !solved.includes(input.problemId)
      setProblems((prev) => prev.map((problem) => {
        if (problem.id !== input.problemId) return problem
        const submissionCount = problem.submissionCount + 1
        const solvedCount = (problem.solvedCount ?? Math.round(problem.submissionCount * problem.acceptance / 100)) + (firstAccepted ? 1 : 0)
        return {
          ...problem,
          submissionCount,
          solvedCount,
          acceptance: Math.round(solvedCount / submissionCount * 100),
        }
      }))
      if (input.status === 'Accepted') {
        setSolved((prev) => (prev.includes(input.problemId) ? prev : [...prev, input.problemId]))
      }
      return submission
    },
    [solved],
  )

  const addProblem = useCallback(
    (problem: Problem) => {
      setProblems((prev) => [problem, ...prev])
      addLog({ actor: user.name, action: '创建题目', target: problem.title, level: 'info' })
      toast('success', '题目已创建', `#${problem.id} ${problem.title} 已保存为草稿。`)
    },
    [addLog, toast, user.name],
  )

  const updateProblem = useCallback(
    (problem: Problem) => {
      setProblems((prev) => prev.map((p) => (p.id === problem.id ? problem : p)))
      addLog({ actor: user.name, action: '更新题目', target: problem.title, level: 'info' })
      toast('success', '题目已更新', `#${problem.id} ${problem.title}`)
    },
    [addLog, toast, user.name],
  )

  const setRegistrationStatus = useCallback(
    (id: string, status: AdminRegistration['status']) => {
      const row = adminRegistrations.find((r) => r.id === id)
      setAdminRegistrations((prev) => prev.map((r) => (r.id === id ? { ...r, status, reviewedAt: Date.now(), reviewedBy: user.name } : r)))
      if (!row) return
      const nextStatus = adminStatusToRegistration(status)
      setRegistrations((prev) => {
        const entry = Object.entries(prev).find(([, record]) => record.id === id)
        if (!entry) return prev
        const [contestId, record] = entry
        return { ...prev, [contestId]: { ...record, status: nextStatus, updatedAt: Date.now(), rejectReason: status === '已拒绝' ? '审核未通过，请修改资料后重新提交。' : undefined } }
      })
      pushNotification({
        kind: 'registration',
        title: status === '已通过' ? '报名已通过' : status === '已拒绝' ? '报名被驳回' : '报名状态更新',
        body: status === '已拒绝' ? `${row.contestTitle} 的报名需要修改，请查看驳回原因后重报。` : `${row.contestTitle} 的报名状态已更新为${status}。`,
        href: '/my-registrations',
        contestId: row.contestId,
      })
      addLog({ actor: user.name, action: `报名${status}`, target: `${row.name} · ${row.contestTitle}`, level: status === '已拒绝' ? 'warning' : 'info' })
    },
    [adminRegistrations, addLog, pushNotification, user.name],
  )

  const bulkApproveRegistrations = useCallback(
    (ids: string[]) => {
      const pending = adminRegistrations.filter((r) => ids.includes(r.id) && r.status === '待审核')
      if (!pending.length) return 0
      setAdminRegistrations((prev) =>
        prev.map((r) => (ids.includes(r.id) && r.status === '待审核' ? { ...r, status: '已通过', reviewedAt: Date.now(), reviewedBy: user.name } : r)),
      )
      setRegistrations((prev) => {
        const idsSet = new Set(pending.map((row) => row.id))
        return Object.fromEntries(Object.entries(prev).map(([contestId, record]) => [contestId, idsSet.has(record.id) ? { ...record, status: 'approved' as const, updatedAt: Date.now() } : record]))
      })
      pending.forEach((row) => pushNotification({ kind: 'registration', title: '报名已通过', body: `${row.contestTitle} 的报名已通过。`, href: '/my-registrations', contestId: row.contestId }))
      addLog({ actor: user.name, action: '批量通过报名', target: `${pending.length} 条记录`, level: 'info' })
      return pending.length
    },
    [adminRegistrations, addLog, pushNotification, user.name],
  )

  const createContest = useCallback(
    (contest: Contest) => {
      setContests((prev) => [contest, ...prev])
      addLog({ actor: user.name, action: '创建赛事', target: contest.title, level: 'info' })
      toast('success', '赛事已创建', `「${contest.title}」已发布到竞赛中心。`)
    },
    [addLog, toast, user.name],
  )

  const updateContest = useCallback(
    (contest: Contest) => {
      setContests((prev) => prev.map((c) => (c.id === contest.id ? contest : c)))
      addLog({ actor: user.name, action: '更新赛事', target: contest.title, level: 'info' })
      toast('success', '赛事已更新', `「${contest.title}」的配置已生效。`)
    },
    [addLog, toast, user.name],
  )

  /* ================= 教师端 / 管理端一期动作 ================= */

  const pushContestEvent = useCallback((contestId: string, action: string, detail?: string, actor = teacher.name) => {
    setContestEvents((prev) => [
      { id: `ev-${Date.now()}-${Math.floor(Math.random() * 999)}`, contestId, action, detail, actor, at: Date.now() },
      ...prev,
    ])
  }, [teacher.name])

  const saveContest = useCallback<AppContextValue['saveContest']>(
    (contest, options = {}) => {
      const publish = options.publish ?? true
      const next: Contest = normalizeContest({ ...contest, published: publish })
      const exists = contests.some((c) => c.id === next.id)
      setContests((prev) => (exists ? prev.map((c) => (c.id === next.id ? next : c)) : [next, ...prev]))
      addLog({
        actor: teacher.name,
        action: exists ? (publish ? '更新并发布赛事' : '保存赛事草稿') : publish ? '创建并发布赛事' : '创建赛事草稿',
        target: next.title,
        level: 'info',
      })
      pushContestEvent(next.id, exists ? (publish ? '更新赛事配置' : '保存草稿') : publish ? '发布赛事' : '创建草稿')
      toast(
        'success',
        publish ? (exists ? '赛事已更新' : '赛事已发布') : '已保存为草稿',
        publish ? `「${next.title}」已对选手端可见。` : `「${next.title}」仅自己可见，补全信息后可发布。`,
      )
    },
    [addLog, contests, pushContestEvent, teacher.name, toast],
  )

  const deleteContestDraft = useCallback(
    (contestId: string) => {
      const target = contests.find((c) => c.id === contestId)
      if (!target) return
      setContests((prev) => prev.filter((c) => c.id !== contestId))
      addLog({ actor: teacher.name, action: '删除赛事草稿', target: target.title, level: 'warning' })
      toast('info', '草稿已删除', `「${target.title}」已移除。`)
    },
    [addLog, contests, teacher.name, toast],
  )

  const setContestPaused = useCallback<AppContextValue['setContestPaused']>(
    (contestId, paused, reason, options = {}) => {
      const current = contests.find((c) => c.id === contestId)
      if (!current) return
      // 只有进行中的赛事可以暂停；已结束的赛事不能暂停或恢复
      if (paused) {
        if (Date.now() >= current.endAt) {
          toast('warning', '赛事已结束', '已结束的赛事无法暂停。')
          return
        }
        if (Date.now() < current.startAt) {
          toast('warning', '赛事尚未开始', '请等待赛事开始后再暂停。')
          return
        }
        if (current.paused) return
      } else if (!current.paused) {
        return
      }
      setContests((prev) =>
        prev.map((c) => {
          if (c.id !== contestId) return c
          const now = Date.now()
          if (paused) {
            return {
              ...c,
              paused: true,
              pausedAt: now,
              pausedRemainingMs: Math.max(0, c.endAt - now),
              pauseReason: reason,
              emergencyPaused: Boolean(options.emergency),
            }
          }
          // 恢复：把暂停期间冻结的时间顺延到结束时间
          const remaining = c.pausedRemainingMs ?? Math.max(0, c.endAt - now)
          return {
            ...c,
            paused: false,
            pausedAt: undefined,
            pausedRemainingMs: undefined,
            pauseReason: undefined,
            emergencyPaused: false,
            startAt: c.startAt + (now - (c.pausedAt ?? now)),
            endAt: now + remaining,
          }
        }),
      )
      const contest = contests.find((c) => c.id === contestId)
      if (!contest) return
      const action = paused ? (options.emergency ? '紧急暂停' : '暂停比赛') : '恢复比赛'
      addLog({ actor: teacher.name, action, target: contest.title, detail: reason, level: paused ? 'warning' : 'info' })
      pushContestEvent(contestId, action, reason)
      const approved = adminRegistrations.filter((r) => r.contestId === contestId && r.status === '已通过')
      approved.slice(0, 1).forEach(() => {
        pushNotification({
          kind: 'contest',
          title: paused ? '比赛已暂停' : '比赛已恢复',
          body: paused
            ? `${contest.title} 已暂停：${reason || '系统维护'}。暂停期间倒计时冻结，已提交的判题会继续完成。`
            : `${contest.title} 已恢复，剩余比赛时间继续倒计时。`,
          href: `/contests/${contestId}`,
          contestId,
        })
      })
      toast(paused ? 'warning' : 'success', paused ? '比赛已暂停' : '比赛已恢复', paused ? '已停止接受新提交并冻结剩余时间。' : '提交入口已重新开放。')
    },
    [addLog, adminRegistrations, contests, pushContestEvent, pushNotification, teacher.name, toast],
  )

  const endContest = useCallback(
    (contestId: string) => {
      const contest = contests.find((c) => c.id === contestId)
      if (!contest) return
      const now = Date.now()
      setContests((prev) =>
        prev.map((c) => (c.id === contestId ? { ...c, paused: false, pausedRemainingMs: undefined, pausedAt: undefined, pauseReason: undefined, emergencyPaused: false, endAt: now - 1000 } : c)),
      )
      // 结算：已通过报名转为「已完赛」，并通知参赛选手成绩已生成
      setRegistrations((prev) => {
        const entries = Object.entries(prev)
        if (!entries.length) return prev
        return Object.fromEntries(
          entries.map(([cid, record]) => [cid, record.contestId === contestId && record.status === 'approved' ? { ...record, status: 'completed' as const, updatedAt: now } : record]),
        )
      })
      const finished = adminRegistrations.filter((r) => r.contestId === contestId && r.status === '已通过')
      if (finished.length) {
        pushNotification({
          kind: 'contest',
          title: '赛事已结束',
          body: `${contest.title} 已结束，最终排行榜与成绩已生成，可在赛事详情查看。`,
          href: `/contests/${contestId}`,
          contestId,
        })
      }
      addLog({ actor: teacher.name, action: '结束赛事', target: contest.title, detail: `结算 ${finished.length} 条参赛记录`, level: 'warning' })
      pushContestEvent(contestId, '结束比赛', `停止接收提交，结算 ${finished.length} 条参赛记录并生成最终排行榜`)
      toast('success', '赛事已结束', `已结算 ${finished.length} 条参赛记录，最终排行榜已生成。`)
    },
    [addLog, adminRegistrations, contests, pushContestEvent, pushNotification, teacher.name, toast],
  )

  const publishAnnouncement = useCallback(
    (contestId: string, title: string, body: string) => {
      const contest = contests.find((c) => c.id === contestId)
      if (!contest) return
      setContests((prev) =>
        prev.map((c) =>
          c.id === contestId ? { ...c, announcements: [{ time: '刚刚', title, body }, ...c.announcements] } : c,
        ),
      )
      addLog({ actor: teacher.name, action: '发布赛事公告', target: contest.title, detail: title, level: 'info' })
      pushContestEvent(contestId, '发布公告', title)
      pushNotification({
        kind: 'contest',
        title: `赛事公告 · ${title}`,
        body: `${contest.title}：${body}`,
        href: `/contests/${contestId}`,
        contestId,
      })
      toast('success', '公告已发布', '已报名的选手会在赛事详情与消息中心看到公告。')
    },
    [addLog, contests, pushContestEvent, pushNotification, teacher.name, toast],
  )

  const reviewContestRegistration = useCallback<AppContextValue['reviewContestRegistration']>(
    (registrationId, status, rejectReason) => {
      const row = adminRegistrations.find((r) => r.id === registrationId)
      if (!row) return
      if (row.status !== '待审核') {
        toast('warning', '该记录已处理', '已通过或已拒绝的报名不能重复审批。')
        return
      }
      // 通过前校验容量，避免审核超过赛事报名上限
      if (status === 'approved') {
        const contest = contests.find((c) => c.id === row.contestId)
        if (contest?.capacity && contest.participantCount >= contest.capacity) {
          toast('warning', '赛事名额已满', `「${contest.title}」已达报名上限 ${contest.capacity} 人，请先扩容或拒绝部分报名。`)
          return
        }
      }
      setAdminRegistrations((prev) =>
        prev.map((r) =>
          r.id === registrationId
            ? {
                ...r,
                status: status === 'approved' ? '已通过' : '已拒绝',
                rejectReason: status === 'rejected' ? rejectReason : undefined,
                reviewedAt: Date.now(),
                reviewedBy: teacher.name,
              }
            : r,
        ),
      )
      setRegistrations((prev) => {
        const entry = Object.entries(prev).find(([, record]) => record.id === registrationId)
        if (!entry) return prev
        const [contestId, record] = entry
        return {
          ...prev,
          [contestId]: {
            ...record,
            status: status === 'approved' ? 'approved' : 'rejected',
            rejectReason: status === 'rejected' ? rejectReason : undefined,
            updatedAt: Date.now(),
          },
        }
      })
      pushNotification({
        kind: 'registration',
        title: status === 'approved' ? '报名已通过' : '报名被驳回',
        body:
          status === 'approved'
            ? `${row.contestTitle} 的报名已通过，你已获得参赛资格。`
            : `${row.contestTitle} 的报名被驳回：${rejectReason ?? ''}`,
        href: '/my-registrations',
        contestId: row.contestId,
      })
      addLog({
        actor: teacher.name,
        action: status === 'approved' ? '通过报名' : '拒绝报名',
        target: `${row.name} · ${row.contestTitle}`,
        detail: status === 'rejected' ? rejectReason : undefined,
        level: status === 'rejected' ? 'warning' : 'info',
      })
      // 审核通过后占用名额并锁定队伍名单；拒绝不改变人数
      if (status === 'approved') {
        setContests((prev) => prev.map((c) => (c.id === row.contestId ? { ...c, participantCount: c.participantCount + 1 } : c)))
        if (row.registrationType === 'team' && row.team) {
          setTeams((prev) => prev.map((t) => (t.contestId === row.contestId && t.name === row.team ? { ...t, status: 'locked' } : t)))
        }
      }
      pushContestEvent(row.contestId, status === 'approved' ? '报名通过' : '报名拒绝', `${row.name}${status === 'rejected' ? ` · ${rejectReason ?? ''}` : ''}`)
      toast(status === 'approved' ? 'success' : 'warning', status === 'approved' ? '报名已通过' : '报名已拒绝', `${row.name} · ${row.contestTitle}`)
    },
    [addLog, adminRegistrations, contests, pushContestEvent, pushNotification, teacher.name, toast],
  )

  const bulkApproveContestRegistrations = useCallback(
    (ids: string[]) => {
      const candidates = adminRegistrations.filter((r) => ids.includes(r.id) && r.status === '待审核')
      if (!candidates.length) return 0
      // 按赛事容量上限截断，超出部分的记录保持待审核
      const accepted: typeof candidates = []
      const remaining = new Map<string, number>()
      contests.forEach((c) => remaining.set(c.id, c.capacity ? Math.max(0, c.capacity - c.participantCount) : Number.MAX_SAFE_INTEGER))
      candidates.forEach((row) => {
        const left = remaining.get(row.contestId) ?? Number.MAX_SAFE_INTEGER
        if (left > 0) {
          accepted.push(row)
          remaining.set(row.contestId, left - 1)
        }
      })
      const pending = accepted
      const skipped = candidates.length - accepted.length
      setAdminRegistrations((prev) =>
        prev.map((r) =>
          ids.includes(r.id) && r.status === '待审核'
            ? { ...r, status: '已通过', reviewedAt: Date.now(), reviewedBy: teacher.name }
            : r,
        ),
      )
      setRegistrations((prev) => {
        const idSet = new Set(pending.map((row) => row.id))
        return Object.fromEntries(
          Object.entries(prev).map(([contestId, record]) => [
            contestId,
            idSet.has(record.id) ? { ...record, status: 'approved' as const, updatedAt: Date.now() } : record,
          ]),
        )
      })
      pending.forEach((row) =>
        pushNotification({
          kind: 'registration',
          title: '报名已通过',
          body: `${row.contestTitle} 的报名已通过。`,
          href: '/my-registrations',
          contestId: row.contestId,
        }),
      )
      setContests((prev) => {
        const add = new Map<string, number>()
        pending.forEach((row) => add.set(row.contestId, (add.get(row.contestId) ?? 0) + 1))
        return prev.map((c) => (add.has(c.id) ? { ...c, participantCount: c.participantCount + (add.get(c.id) ?? 0) } : c))
      })
      // 队伍报名通过后锁定名单
      const lockedTeams = pending.filter((row) => row.registrationType === 'team' && row.team)
      if (lockedTeams.length) {
        setTeams((prev) =>
          prev.map((t) =>
            lockedTeams.some((row) => row.team === t.name && row.contestId === t.contestId) ? { ...t, status: 'locked' } : t,
          ),
        )
      }
      if (skipped > 0) {
        toast('warning', `已通过 ${pending.length} 条，${skipped} 条超出名额`, '超出赛事报名上限的记录保持待审核。')
      }
      addLog({ actor: teacher.name, action: '批量通过报名', target: `${pending.length} 条记录`, level: 'info' })
      return pending.length
    },
    [addLog, adminRegistrations, contests, pushNotification, teacher.name, toast],
  )

  const saveProblem = useCallback(
    (problem: Problem) => {
      const next: Problem = { ...problem, createdBy: problem.createdBy ?? teacher.id }
      setProblems((prev) => {
        const exists = prev.some((p) => p.id === next.id)
        return exists ? prev.map((p) => (p.id === next.id ? next : p)) : [next, ...prev]
      })
      problem = next
      addLog({ actor: teacher.name, action: '保存题目', target: `#${problem.id} ${problem.title}`, level: 'info' })
      toast('success', '题目已保存', `#${problem.id} ${problem.title}`)
    },
    [addLog, teacher.name, toast],
  )

  const submitProblemReview = useCallback(
    (problemId: number) => {
      let title = ''
      setProblems((prev) =>
        prev.map((p) => {
          if (p.id !== problemId) return p
          title = p.title
          return { ...p, status: 'review', updatedAt: Date.now(), reviewNote: undefined }
        }),
      )
      addLog({ actor: teacher.name, action: '提交题目审核', target: `#${problemId} ${title}`, level: 'info' })
      toast('success', '已提交审核', '其他有审核权限的管理员会在待办中看到这道题。')
    },
    [addLog, teacher.name, toast],
  )

  const reviewProblem = useCallback<AppContextValue['reviewProblem']>(
    (problemId, approve, note) => {
      let title = ''
      setProblems((prev) =>
        prev.map((p) => {
          if (p.id !== problemId) return p
          title = p.title
          return approve
            ? { ...p, status: 'published', updatedAt: Date.now(), reviewedBy: teacher.name, reviewNote: undefined, version: (p.version ?? 1) + 1 }
            : { ...p, status: 'draft', updatedAt: Date.now(), reviewedBy: teacher.name, reviewNote: note }
        }),
      )
      addLog({
        actor: teacher.name,
        action: approve ? '审核通过题目并发布' : '退回题目',
        target: `#${problemId} ${title}`,
        detail: approve ? undefined : note,
        level: approve ? 'info' : 'warning',
      })
      toast(approve ? 'success' : 'warning', approve ? '题目已发布' : '题目已退回', approve ? '已进入正式题库，可用于赛事。' : note || '请题目创建人修改后重新提交。')
    },
    [addLog, teacher.name, toast],
  )

  const unpublishProblem = useCallback(
    (problemId: number) => {
      let title = ''
      setProblems((prev) =>
        prev.map((p) => {
          if (p.id !== problemId) return p
          title = p.title
          return { ...p, status: 'archived', updatedAt: Date.now() }
        }),
      )
      addLog({ actor: teacher.name, action: '下架题目', target: `#${problemId} ${title}`, level: 'warning' })
      toast('warning', '题目已下架', '已发布赛事中引用的版本不受影响。')
    },
    [addLog, teacher.name, toast],
  )

  const setProblemVisibility = useCallback(
    (problemId: number, visible: boolean) => {
      setProblems((prev) => prev.map((p) => (p.id === problemId ? { ...p, visibleToStudents: visible, updatedAt: Date.now() } : p)))
      addLog({ actor: teacher.name, action: visible ? '题目设为学生可见' : '题目设为学生不可见', target: `#${problemId}`, level: 'info' })
      toast(visible ? 'success' : 'info', visible ? '学生端已可见' : '学生端已隐藏', '可在题目列表中随时修改。')
    },
    [addLog, teacher.name, toast],
  )

  const importProblems = useCallback<AppContextValue['importProblems']>(
    (list) => {
      const withStatus = list.map((p) => ({ ...p, status: 'review' as const, updatedAt: Date.now(), visibleToStudents: false }))
      setProblems((prev) => [...withStatus, ...prev])
      addLog({ actor: teacher.name, action: '批量导入题目', target: `${withStatus.length} 道题目`, detail: '进入待审核状态', level: 'info' })
      toast('success', '导入完成', `${withStatus.length} 道题目已进入待审核状态，审核通过后才能发布。`)
    },
    [addLog, teacher.name, toast],
  )

  const grantPermissions = useCallback<AppContextValue['grantPermissions']>(
    (input) => {
      // 只有超级管理员可以分配权限管理、赛事创建编辑等治理类权限
      if (teacher.role !== 'super') {
        const blocked = input.permissions.filter((p) => SUPER_ONLY_PERMISSIONS.includes(p))
        if (blocked.length) {
          toast('warning', '无权授予这些权限', `${blocked.map((p) => permissionLabel[p]).join('、')} 只能由超级管理员分配。`)
          return
        }
        if (input.teacherId === teacher.id) {
          toast('warning', '不能修改自己的权限', '普通教师无法给自己或他人授权。')
          return
        }
      }
      const grant: Grant = {
        id: `grant-${Date.now()}`,
        teacherId: input.teacherId,
        permissions: input.permissions,
        contestIds: input.contestIds,
        grantedBy: teacher.name,
        grantedAt: Date.now(),
      }
      // 新授权覆盖该教师此前的有效授权，保证「当前授权」与生效权限一致
      setGrants((prev) => [grant, ...prev.map((g) => (g.teacherId === input.teacherId && !g.revokedAt ? { ...g, revokedAt: Date.now() } : g))])
      const target = seedTeachers.find((t) => t.id === input.teacherId)
      addLog({ actor: teacher.name, action: '授予权限', target: target?.name ?? input.teacherId, detail: `${input.permissions.length} 项功能权限`, level: 'info' })
      toast('success', '授权已生效', `${target?.name ?? '教师'} 已获得所选功能权限。`)
    },
    [addLog, teacher.name, toast],
  )

  const revokeGrant = useCallback(
    (grantId: string) => {
      const grant = grants.find((g) => g.id === grantId)
      setGrants((prev) => prev.map((g) => (g.id === grantId ? { ...g, revokedAt: Date.now() } : g)))
      const target = grant ? seedTeachers.find((t) => t.id === grant.teacherId) : undefined
      addLog({ actor: teacher.name, action: '撤销授权', target: target?.name ?? grantId, level: 'warning' })
      toast('warning', '授权已撤销', '后端会立即禁止对应操作。')
    },
    [addLog, grants, teacher.name, toast],
  )

  const activeGrantsFor = useCallback(
    (teacherId: string) => grants.filter((g) => g.teacherId === teacherId && !g.revokedAt),
    [grants],
  )

  const can = useCallback<AppContextValue['can']>(
    (permission, resource = {}) => {
      if (teacher.role === 'super') return true
      const mine = activeGrantsFor(teacher.id)
      return mine.some((g) => {
        if (!g.permissions.includes(permission)) return false
        // 未指定资源时，只看功能权限本身是否被授予
        if (resource.contestId) return g.contestIds.includes(resource.contestId)
        return true
      })
    },
    [activeGrantsFor, teacher.id, teacher.role],
  )

  const visibleContestsFor = useCallback<AppContextValue['visibleContestsFor']>(
    (teacherId = teacher.id) => {
      if (teacher.role === 'super') return contests
      const mine = activeGrantsFor(teacherId)
      return contests.filter((c) => c.createdBy === teacherId || mine.some((g) => g.contestIds.includes(c.id)))
    },
    [activeGrantsFor, contests, teacher.id, teacher.role],
  )

  const checkJudgeService = useCallback(() => {
    setJudgeNodes((prev) => {
      const now = Date.now()
      const next = prev.map((node) =>
        // 在线节点心跳超时 → 标记为异常；异常节点收到心跳 → 自动恢复
        node.online && now - node.lastHeartbeatAt > 60_000
          ? { ...node, online: false, note: '心跳超时' }
          : node,
      )
      const offline = next.filter((n) => !n.online)
      if (offline.length) toast('warning', '判题服务异常', `${offline.map((n) => n.id).join('、')} 心跳中断，请检查受影响赛事。`)
      else toast('success', '判题服务正常', `${next.length} 个节点心跳正常。`)
      return next
    })
  }, [toast])

  /** 手动恢复判题节点（模拟服务恢复后上线） */
  const restoreJudgeNode = useCallback(
    (nodeId: string) => {
      setJudgeNodes((prev) =>
        prev.map((n) => (n.id === nodeId ? { ...n, online: true, note: undefined, lastHeartbeatAt: Date.now() } : n)),
      )
      addLog({ actor: teacher.name, action: '恢复判题节点', target: nodeId, level: 'info' })
      toast('success', '节点已恢复', `${nodeId} 已重新上线，可确认恢复受影响的赛事。`)
    },
    [addLog, teacher.name, toast],
  )

  // 学生端只消费已发布赛事与可见题目；管理端需要完整数据做管理
  const exposedContests = useMemo(
    () => (role === 'admin' ? contests : contests.filter((c) => c.published !== false)),
    [role, contests],
  )
  const exposedProblems = useMemo(
    () => (role === 'admin' ? problems : problems.filter((p) => (p.status ?? 'published') === 'published' && (p.visibleToStudents ?? true))),
    [role, problems],
  )

  const value = useMemo<AppContextValue>(
    () => ({
      user,
      role,
      authed,
      authMethod,
      theme,
      studentScale,
      studentReducedMotion,
      problems: exposedProblems,
      contests: exposedContests,
      solved,
      learningPlanKey,
      favorites,
      submissions,
      registrations,
      teams,
      teamApplications,
      notifications,
      adminRegistrations,
      logs,
      toasts,
      grants,
      contestEvents,
      judgeNodes,
      teacher,
      setRole,
      login,
      logout,
      registerAccount,
      setTheme,
      setStudentScale,
      setStudentReducedMotion,
      toggleTheme,
      toast,
      dismissToast,
      toggleFavorite,
      isFavorite,
      isSolved,
      registrationOf,
      isRegistered,
      registerContest,
      withdrawRegistration,
      updateProfile,
      createTeam,
      updateTeamDetails,
      joinTeam,
      applyToTeam,
      reviewTeamApplication,
      leaveTeam,
      removeTeamMember,
      transferCaptain,
      disbandTeam,
      teamsForContest,
      markAllNotificationsRead,
      markNotificationRead,
      resetDemoData,
      setLearningPlan,
      recordSubmission,
      addProblem,
      updateProblem,
      createContest,
      updateContest,
      addLog,
      setRegistrationStatus,
      bulkApproveRegistrations,
      saveContest,
      deleteContestDraft,
      setContestPaused,
      endContest,
      publishAnnouncement,
      reviewContestRegistration,
      bulkApproveContestRegistrations,
      saveProblem,
      submitProblemReview,
      reviewProblem,
      unpublishProblem,
      setProblemVisibility,
      importProblems,
      grantPermissions,
      revokeGrant,
      can,
      visibleContestsFor,
      checkJudgeService,
      restoreJudgeNode,
    }),
    [
      user,
      role,
      authed,
      authMethod,
      theme,
      studentScale,
      studentReducedMotion,
      exposedProblems,
      exposedContests,
      solved,
      learningPlanKey,
      favorites,
      submissions,
      registrations,
      teams,
      teamApplications,
      notifications,
      adminRegistrations,
      logs,
      toasts,
      grants,
      contestEvents,
      judgeNodes,
      teacher,
      setRole,
      login,
      logout,
      registerAccount,
      setTheme,
      setStudentScale,
      setStudentReducedMotion,
      toggleTheme,
      toast,
      dismissToast,
      toggleFavorite,
      isFavorite,
      isSolved,
      registrationOf,
      isRegistered,
      registerContest,
      withdrawRegistration,
      updateProfile,
      createTeam,
      updateTeamDetails,
      joinTeam,
      applyToTeam,
      reviewTeamApplication,
      leaveTeam,
      removeTeamMember,
      transferCaptain,
      disbandTeam,
      teamsForContest,
      markAllNotificationsRead,
      markNotificationRead,
      resetDemoData,
      setLearningPlan,
      recordSubmission,
      addProblem,
      updateProblem,
      createContest,
      updateContest,
      addLog,
      setRegistrationStatus,
      bulkApproveRegistrations,
      saveContest,
      deleteContestDraft,
      setContestPaused,
      endContest,
      publishAnnouncement,
      reviewContestRegistration,
      bulkApproveContestRegistrations,
      saveProblem,
      submitProblemReview,
      reviewProblem,
      unpublishProblem,
      setProblemVisibility,
      importProblems,
      grantPermissions,
      revokeGrant,
      can,
      visibleContestsFor,
      checkJudgeService,
      restoreJudgeNode,
    ],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}
