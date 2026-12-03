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
  problems as seedProblems,
  seedFavorites,
  seedSolved,
  seedSubmissions,
} from './data'
import type { AdminLog, AdminRegistration, Contest, Player, Problem, Registration, Submission, Toast, Verdict } from './types'

export type ThemeMode = 'dark' | 'light'
export type AuthMethod = 'password' | 'phone' | 'demo' | 'register' | 'demo-admin'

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
  registerContest: (contest: Contest, teamName?: string) => boolean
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
  const [registrations, setRegistrations] = useState<Record<string, Registration>>({})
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
  const isRegistered = useCallback(
    (contestId: string) => Boolean(registrations[contestId]),
    [registrations],
  )

  const registerContest = useCallback(
    (contest: Contest, teamName?: string) => {
      if (registrations[contest.id]) {
        toast('info', '你已经报名了该赛事', contest.title)
        return false
      }
      const now = Date.now()
      setRegistrations((prev) => ({
        ...prev,
        [contest.id]: { contestId: contest.id, teamName, at: now },
      }))
      setContests((prev) =>
        prev.map((c) =>
          c.id === contest.id ? { ...c, participantCount: c.participantCount + 1 } : c,
        ),
      )
      addLog({
        actor: user.name,
        action: contest.type === 'ctf' ? '预约预览场' : '报名赛事',
        target: contest.title,
        level: 'info',
      })
      toast(
        'success',
        contest.ctfPreview ? '预约成功' : '报名成功',
        contest.ctfPreview
          ? `你已加入「${contest.title}」内测名单，开放时将收到通知。`
          : `「${contest.title}」已加入你的赛程，赛前 30 分钟会提醒你。`,
      )
      return true
    },
    [registrations, toast, addLog, user.name],
  )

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
      setAdminRegistrations((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)))
      const row = adminRegistrations.find((r) => r.id === id)
      if (row) {
        addLog({
          actor: user.name,
          action: `报名${status}`,
          target: `${row.name} · ${row.contestTitle}`,
          level: status === '已拒绝' ? 'warning' : 'info',
        })
      }
    },
    [adminRegistrations, addLog, user.name],
  )

  const bulkApproveRegistrations = useCallback(
    (ids: string[]) => {
      const pending = adminRegistrations.filter((r) => ids.includes(r.id) && r.status === '待审核')
      if (!pending.length) return 0
      setAdminRegistrations((prev) =>
        prev.map((r) => (ids.includes(r.id) && r.status === '待审核' ? { ...r, status: '已通过' } : r)),
      )
      addLog({ actor: user.name, action: '批量通过报名', target: `${pending.length} 条记录`, level: 'info' })
      return pending.length
    },
    [adminRegistrations, addLog, user.name],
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
      isRegistered,
      registerContest,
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
      isRegistered,
      registerContest,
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