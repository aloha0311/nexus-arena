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
  Player,
  Problem,
  Registration,
  RegistrationMode,
  RegistrationProfile,
  RegistrationStatus,
  Submission,
  Toast,
  Verdict,
} from './types'

export type ThemeMode = 'dark' | 'light'
export type AuthMethod = 'password' | 'phone' | 'demo' | 'register' | 'demo-admin'

const STORAGE = {
  registrations: 'nexus.registrations.v1',
  teams: 'nexus.teams.v1',
  notifications: 'nexus.notifications.v1',
  drafts: 'nexus.drafts.v1',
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
    members: [
      { playerId: currentUser.id, name: currentUser.name, handle: currentUser.handle, school: currentUser.school, role: 'leader', joinedAt: Date.now() - 6 * 3_600_000 },
      { playerId: 'p2', name: '周与安', handle: 'kite', school: '北京大学', role: 'member', joinedAt: Date.now() - 4 * 3_600_000 },
      { playerId: 'p17', name: '许知', handle: 'glyph', school: '山东大学', role: 'member', joinedAt: Date.now() - 2 * 3_600_000 },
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

interface AppState {
  user: Player
  role: 'player' | 'admin'
  authed: boolean
  authMethod: AuthMethod | null
  theme: ThemeMode
  problems: Problem[]
  contests: Contest[]
  solved: number[]
  favorites: number[]
  submissions: Submission[]
  registrations: Record<string, Registration>
  teams: CompetitionTeam[]
  notifications: AppNotification[]
  adminRegistrations: AdminRegistration[]
  logs: AdminLog[]
  toasts: Toast[]
}

interface AppContextValue extends AppState {
  setRole: (role: 'player' | 'admin') => void
  login: (options?: { role?: 'player' | 'admin'; method?: AuthMethod; name?: string; handle?: string }) => void
  logout: () => void
  registerAccount: (data: { name: string; handle: string }) => void
  setTheme: (theme: ThemeMode) => void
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
  createTeam: (contestId: string, name: string) => CompetitionTeam | null
  joinTeam: (inviteCode: string) => CompetitionTeam | null
  leaveTeam: (teamId: string) => boolean
  removeTeamMember: (teamId: string, playerId: string) => boolean
  transferCaptain: (teamId: string, playerId: string) => boolean
  disbandTeam: (teamId: string) => boolean
  teamsForContest: (contestId: string) => CompetitionTeam[]
  markAllNotificationsRead: () => void
  markNotificationRead: (id: string) => void
  resetDemoData: () => void
  recordSubmission: (input: {
    problemId: number
    problemTitle: string
    status: Verdict
    lang: Submission['lang']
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
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [authed, setAuthed] = useState(() => readStorage('nexus.auth', '0') === '1')
  const [role, setRoleState] = useState<'player' | 'admin'>(() =>
    readStorage('nexus.role', 'player') === 'admin' ? 'admin' : 'player',
  )
  const [authMethod, setAuthMethod] = useState<AuthMethod | null>(() =>
    readStorage('nexus.auth', '0') === '1' ? 'demo' : null,
  )
  const [theme, setThemeState] = useState<ThemeMode>(() =>
    readStorage('nexus.theme', 'dark') === 'light' ? 'light' : 'dark',
  )
  const [user, setUser] = useState<Player>(() => ({
    ...currentUser,
    name: readStorage('nexus.name', currentUser.name),
    handle: readStorage('nexus.handle', currentUser.handle),
  }))
  const [problems, setProblems] = useState<Problem[]>(seedProblems)
  const [contests, setContests] = useState<Contest[]>(seedContests)
  const [solved, setSolved] = useState<number[]>(seedSolved)
  const [favorites, setFavorites] = useState<number[]>(seedFavorites)
  const [submissions, setSubmissions] = useState<Submission[]>(seedSubmissions)
  const [registrations, setRegistrations] = useState<Record<string, Registration>>(() => {
    const seeded = seedRegistrationRecords()
    const stored = readJson<Record<string, Registration>>(STORAGE.registrations, {})
    return Object.keys(stored).length ? stored : Object.fromEntries(seeded.map((r) => [r.contestId, r]))
  })
  const [teams, setTeams] = useState<CompetitionTeam[]>(() => readJson<CompetitionTeam[]>(STORAGE.teams, seedCompetitionTeams()))
  const [notifications, setNotifications] = useState<AppNotification[]>(() => readJson<AppNotification[]>(STORAGE.notifications, seedAppNotifications()))
  const [adminRegistrations, setAdminRegistrations] = useState<AdminRegistration[]>(seedAdminRegistrations)
  const [logs, setLogs] = useState<AdminLog[]>(seedAdminLogs)
  const [toasts, setToasts] = useState<Toast[]>([])
  const toastId = useRef(0)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.style.colorScheme = theme
    const meta = document.querySelector('meta[name="theme-color"]')
    meta?.setAttribute('content', theme === 'dark' ? '#0B1020' : '#F6F8FC')
  }, [theme])

  useEffect(() => { writeJson(STORAGE.registrations, registrations) }, [registrations])
  useEffect(() => { writeJson(STORAGE.teams, teams) }, [teams])
  useEffect(() => { writeJson(STORAGE.notifications, notifications) }, [notifications])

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
      writeStorage('nexus.auth', '1')
      writeStorage('nexus.role', nextRole)
      toast(
        'success',
        nextRole === 'admin' ? '已进入管理员演示会话' : '登录成功',
        nextRole === 'admin'
          ? '当前拥有赛事、题目与用户管理权限。'
          : `欢迎回来，${options.name ?? '选手'}。你的赛程与训练数据已同步。`,
      )
    },
    [toast],
  )

  const logout = useCallback(() => {
    setAuthed(false)
    setAuthMethod(null)
    setRoleState('player')
    removeStorage('nexus.auth')
    removeStorage('nexus.role')
    toast('info', '已退出登录', '演示会话已结束，你可以随时使用演示账号重新进入。')
  }, [toast])

  const registerAccount = useCallback<AppContextValue['registerAccount']>(
    ({ name, handle }) => {
      setUser((prev) => ({ ...prev, name: name.trim(), handle: handle.replace(/^@/, '').trim() }))
      writeStorage('nexus.name', name.trim())
      writeStorage('nexus.handle', handle.replace(/^@/, '').trim())
      setAuthed(true)
      setAuthMethod('register')
      setRoleState('player')
      writeStorage('nexus.auth', '1')
      writeStorage('nexus.role', 'player')
      toast('success', '注册成功', '演示账号已创建，你已自动登录到个人工作台。')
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

  const createTeam = useCallback<AppContextValue['createTeam']>((contestId, name) => {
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
      members: [{ playerId: user.id, name: user.name, handle: user.handle, school: user.school, role: 'leader', joinedAt: Date.now() }],
    }
    setTeams((prev) => [team, ...prev])
    toast('success', '队伍已创建', `邀请码 ${team.inviteCode}，可邀请队友加入。`)
    return team
  }, [contests, teams, toast, user])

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

  const leaveTeam = useCallback((teamId: string) => {
    const team = teams.find((item) => item.id === teamId)
    if (!team) return false
    if (team.leaderId === user.id) { toast('warning', '队长不能直接退出', '请先转让队长或解散队伍。'); return false }
    setTeams((prev) => prev.map((item) => item.id === teamId ? { ...item, members: item.members.filter((m) => m.playerId !== user.id) } : item))
    toast('info', '已退出队伍', team.name)
    return true
  }, [teams, toast, user.id])

  const removeTeamMember = useCallback((teamId: string, playerId: string) => {
    const team = teams.find((item) => item.id === teamId)
    if (!team || team.leaderId !== user.id || playerId === user.id) return false
    setTeams((prev) => prev.map((item) => item.id === teamId ? { ...item, members: item.members.filter((m) => m.playerId !== playerId) } : item))
    toast('info', '已移除队员', team.name)
    return true
  }, [teams, toast, user.id])

  const transferCaptain = useCallback((teamId: string, playerId: string) => {
    const team = teams.find((item) => item.id === teamId)
    if (!team || team.leaderId !== user.id || !team.members.some((m) => m.playerId === playerId)) return false
    setTeams((prev) => prev.map((item) => item.id === teamId ? { ...item, leaderId: playerId, members: item.members.map((m) => ({ ...m, role: m.playerId === playerId ? 'leader' : m.playerId === user.id ? 'member' : m.role })) } : item))
    toast('success', '已转让队长', team.name)
    return true
  }, [teams, toast, user.id])

  const disbandTeam = useCallback((teamId: string) => {
    const team = teams.find((item) => item.id === teamId)
    if (!team || team.leaderId !== user.id) return false
    setTeams((prev) => prev.filter((item) => item.id !== teamId))
    toast('info', '队伍已解散', team.name)
    return true
  }, [teams, toast, user.id])

  const teamsForContest = useCallback((contestId: string) => teams.filter((team) => team.contestId === contestId), [teams])
  const markAllNotificationsRead = useCallback(() => setNotifications((prev) => prev.map((item) => ({ ...item, read: true }))), [])
  const markNotificationRead = useCallback((id: string) => setNotifications((prev) => prev.map((item) => item.id === id ? { ...item, read: true } : item)), [])
  const resetDemoData = useCallback(() => {
    Object.values(STORAGE).forEach((key) => writeJson(key, {}))
    setRegistrations(Object.fromEntries(seedRegistrationRecords().map((record) => [record.contestId, record])))
    setTeams(seedCompetitionTeams())
    setNotifications(seedAppNotifications())
    toast('success', '演示数据已重置', '报名、队伍与消息已恢复初始状态。')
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
        runtimeMs: input.runtimeMs,
        memoryMb: input.memoryMb,
        contestId: input.contestId,
      }
      setSubmissions((prev) => [submission, ...prev])
      if (input.status === 'Accepted') {
        setSolved((prev) => (prev.includes(input.problemId) ? prev : [...prev, input.problemId]))
      }
      return submission
    },
    [],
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

  const value = useMemo<AppContextValue>(
    () => ({
      user,
      role,
      authed,
      authMethod,
      theme,
      problems,
      contests,
      solved,
      favorites,
      submissions,
      registrations,
      teams,
      notifications,
      adminRegistrations,
      logs,
      toasts,
      setRole,
      login,
      logout,
      registerAccount,
      setTheme,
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
      joinTeam,
      leaveTeam,
      removeTeamMember,
      transferCaptain,
      disbandTeam,
      teamsForContest,
      markAllNotificationsRead,
      markNotificationRead,
      resetDemoData,
      recordSubmission,
      addProblem,
      updateProblem,
      createContest,
      updateContest,
      addLog,
      setRegistrationStatus,
      bulkApproveRegistrations,
    }),
    [
      user,
      role,
      authed,
      authMethod,
      theme,
      problems,
      contests,
      solved,
      favorites,
      submissions,
      registrations,
      teams,
      notifications,
      adminRegistrations,
      logs,
      toasts,
      setRole,
      login,
      logout,
      registerAccount,
      setTheme,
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
      joinTeam,
      leaveTeam,
      removeTeamMember,
      transferCaptain,
      disbandTeam,
      teamsForContest,
      markAllNotificationsRead,
      markNotificationRead,
      resetDemoData,
      recordSubmission,
      addProblem,
      updateProblem,
      createContest,
      updateContest,
      addLog,
      setRegistrationStatus,
      bulkApproveRegistrations,
    ],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}