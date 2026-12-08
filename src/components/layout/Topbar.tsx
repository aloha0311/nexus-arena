import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Bell,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  UsersRound,
  Home,
  ChevronDown,
  Menu,
  Radio,
  LogOut,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserRound,
} from 'lucide-react'
import { useApp } from '../../lib/store'
import { cn, fmtNum, relTime, tierOf } from '../../lib/utils'
import { Avatar } from '../ui/Avatar'
import { Kbd } from '../ui/Badge'
import { ThemeToggle } from '../brand/ThemeToggle'
import { Modal } from '../ui/Overlay'

const titleMap: { match: (path: string) => boolean; title: string }[] = [
  { match: (p) => p === '/dashboard', title: '首页' },
  { match: (p) => p.startsWith('/contests/'), title: '赛事详情' },
  { match: (p) => p.startsWith('/contests'), title: '竞赛中心' },
  { match: (p) => p.startsWith('/problems'), title: '题库中心' },
  { match: (p) => p.startsWith('/training'), title: '学习计划' },
  { match: (p) => p.startsWith('/rankings'), title: '排行榜' },
  { match: (p) => p.startsWith('/my-registrations'), title: '我的报名' },
  { match: (p) => p.startsWith('/my-teams'), title: '组队广场' },
  { match: (p) => p.startsWith('/team-square'), title: '组队广场' },
  { match: (p) => p.startsWith('/messages'), title: '消息中心' },
  { match: (p) => p.startsWith('/profile'), title: '个人中心' },
]

function useClickOutside(ref: React.RefObject<HTMLElement>, active: boolean, onClose: () => void) {
  useEffect(() => {
    if (!active) return
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose()
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [ref, active, onClose])
}

const notifIcon = {
  live: Radio,
  rating: TrendingUp,
  ai: Sparkles,
  problem: BookOpen,
} as const

const notifTone = {
  live: 'text-rose border-rose/25 bg-rose/10',
  rating: 'text-green border-green/25 bg-green/10',
  ai: 'text-brand-300 border-brand/25 bg-brand/10',
  problem: 'text-cyan border-cyan/25 bg-cyan/10',
} as const

const notifTo: Record<string, string> = {
  n1: '/contests/nexus-open-r2',
  n2: '/profile',
  n3: '/copilot',
  n4: '/problems/1016',
}

export function Topbar({
  onOpenNav,
  onOpenCommand,
}: {
  onOpenNav: () => void
  onOpenCommand: () => void
}) {
  const { user, role, authed, logout, notifications, markAllNotificationsRead, markNotificationRead, resetDemoData, studentScale, setStudentScale, studentReducedMotion, setStudentReducedMotion } = useApp()
  const location = useLocation()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const unread = notifications.filter((item) => !item.read).length
  const menuRef = useRef<HTMLDivElement>(null)
  const notifRef = useRef<HTMLDivElement>(null)
  const { tier } = tierOf(user.rating)

  useClickOutside(menuRef, menuOpen, () => setMenuOpen(false))
  useClickOutside(notifRef, notifOpen, () => setNotifOpen(false))

  const title = location.pathname === '/my-teams' && new URLSearchParams(location.search).get('view') === 'mine'
    ? '我的队伍'
    : titleMap.find((t) => t.match(location.pathname))?.title ?? '竞赛'

  return (
    <><header className="sticky top-0 z-30 border-b border-line bg-bg/75 backdrop-blur-xl">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button
          onClick={onOpenNav}
          className="rounded-lg border border-line-strong p-2 text-muted transition hover:text-ink lg:hidden"
          aria-label="打开导航"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="min-w-0">
          <div className="truncate text-[18px] font-semibold tracking-[-0.02em] text-ink sm:text-[20px]">{title}</div>
        </div>

        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={onOpenCommand}
            className="hidden h-9 w-[240px] items-center gap-2 rounded-xl border border-line bg-surface/60 px-3 text-left text-[12px] text-faint transition hover:border-line-strong hover:bg-surface lg:flex xl:w-[290px]"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="flex-1 truncate">搜索赛事、题目、选手…</span>
            <Kbd>⌘K</Kbd>
          </button>
          <button
            onClick={onOpenCommand}
            className="rounded-lg border border-line p-2 text-muted transition hover:text-ink sm:hidden"
            aria-label="搜索"
          >
            <Search className="h-4 w-4" />
          </button>


          <>{!authed && <Link to="/login" className="rounded-lg bg-brand-gradient px-3 py-2 text-[11px] font-medium text-white transition hover:brightness-110">登录 / 注册</Link>}<div ref={notifRef} className={cn('relative', !authed && 'hidden')}>
            <button
              onClick={() => { setNotifOpen((v) => !v); setMenuOpen(false) }}
              className="relative rounded-lg border border-line bg-surface/50 p-2 text-muted transition hover:border-line-strong hover:text-ink"
              aria-label="通知"
              aria-expanded={notifOpen}
            >
              <Bell className="h-4 w-4" />
              {unread > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full border border-bg bg-rose px-0.5 font-mono text-[8px] font-semibold text-white">{unread}</span>
              )}
            </button>
            {notifOpen && (
              <div className="absolute right-0 top-full z-50 mt-2 w-[min(380px,calc(100vw-2rem))] overflow-hidden rounded-xl border border-line-strong bg-surface shadow-[0_30px_80px_-20px_rgba(0,0,0,.9)] animate-page-in">
                <div className="flex items-center justify-between border-b border-line px-4 py-3">
                  <div><div className="text-[13px] font-medium text-ink">通知</div><div className="mono-label mt-0.5">{unread} 条未读</div></div>
                  <button onClick={markAllNotificationsRead} className="text-[10px] text-brand-300 transition hover:text-ink">全部已读</button>
                </div>
                <div className="max-h-[340px] overflow-y-auto">
                  {notifications.slice(0, 5).map((n) => {
                    const Icon = n.kind === 'team' ? UsersRound : n.kind === 'contest' ? Radio : n.kind === 'registration' ? CheckCircle2 : Bell
                    return (
                      <button key={n.id} onClick={() => { markNotificationRead(n.id); setNotifOpen(false); navigate(n.href ?? '/messages') }} className={cn('flex w-full items-start gap-3 border-b border-line px-4 py-3 text-left transition last:border-0 hover:bg-ghost-strong', n.read && 'opacity-65')}>
                        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-brand/20 bg-brand/[0.06] text-brand-300"><Icon className="h-3.5 w-3.5" /></span>
                        <span className="min-w-0 flex-1"><span className="block text-[12px] font-medium text-ink">{n.title}</span><span className="mt-0.5 block text-[11px] leading-5 text-muted">{n.body}</span><span className="mt-1 block font-mono text-[9px] text-faint">{relTime(n.at)}</span></span>
                      </button>
                    )
                  })}
                  {notifications.length === 0 && <div className="py-10 text-center text-[11px] text-faint">暂无消息</div>}
                </div>
                <Link to="/messages" onClick={() => setNotifOpen(false)} className="flex items-center justify-center gap-1 border-t border-line py-2.5 text-[11px] text-faint transition hover:text-ink">查看全部消息</Link>
              </div>
            )}
          </div>

          {authed && <div className="mx-1 hidden h-5 w-px bg-ghost-strong sm:block" />}</>

          <div ref={menuRef} className={cn('relative', !authed && 'hidden')}>
            <button
              onClick={() => {
                setMenuOpen((v) => !v)
                setNotifOpen(false)
              }}
              className="flex items-center gap-2 rounded-xl border border-transparent py-1 pl-1 pr-2 transition hover:border-line-strong hover:bg-ghost-strong"
              aria-expanded={menuOpen}
              aria-label="账户菜单"
            >
              <Avatar name={user.name} hue={user.hue} size="sm" isMe id={user.id} />
              <span className="hidden text-left sm:block">
                <span className="block text-[12px] font-medium leading-tight text-ink">{user.name}</span>
                <span className="mt-0.5 flex items-center gap-1 font-mono text-[9px] leading-tight text-faint">
                  <span style={{ color: tier.color }}>{tier.cn}</span>
                  <span className="text-white/15">·</span>
                  {fmtNum(user.rating)}
                </span>
              </span>
              <ChevronDown className={cn('h-3.5 w-3.5 text-faint transition', menuOpen && 'rotate-180')} />
            </button>

            {menuOpen && (
              <div className="absolute right-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-xl border border-line-strong bg-surface shadow-[0_30px_80px_-20px_rgba(0,0,0,.9)] animate-page-in">
                <div className="border-b border-line px-4 py-3">
                  <div className="text-[13px] font-medium text-ink">{user.name}</div>
                  <div className="mt-0.5 font-mono text-[10px] text-faint">@{user.handle} · {role === 'admin' ? 'ADMIN' : 'PLAYER'}</div>
                </div>
                <div className="p-1.5">
                  <button onClick={() => { setMenuOpen(false); navigate('/profile') }} className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12px] text-muted transition hover:bg-ghost-strong hover:text-ink"><UserRound className="h-3.5 w-3.5" /> 个人中心</button>
                  <button onClick={() => { setMenuOpen(false); navigate('/my-registrations') }} className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12px] text-muted transition hover:bg-ghost-strong hover:text-ink"><ClipboardList className="h-3.5 w-3.5" /> 我的报名</button>
                  <button onClick={() => { setMenuOpen(false); navigate('/messages') }} className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12px] text-muted transition hover:bg-ghost-strong hover:text-ink"><Bell className="h-3.5 w-3.5" /> 消息中心</button>
                  <button onClick={() => { setMenuOpen(false); setSettingsOpen(true) }} className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12px] text-muted transition hover:bg-ghost-strong hover:text-ink"><Settings2 className="h-3.5 w-3.5" /> 显示设置</button>
                </div>
                <div className="border-t border-line p-1.5">
                  {role === 'admin' && (
                    <button
                      onClick={() => { setMenuOpen(false); navigate('/admin') }}
                      className="flex w-full items-center gap-2.5 rounded-lg border border-brand/20 bg-brand/[0.08] px-2.5 py-2 text-[12px] text-brand-300 transition hover:bg-brand/[0.14]"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" /> 进入管理控制台
                    </button>
                  )}
                  <button
                    onClick={() => { setMenuOpen(false); navigate('/') }}
                    className="mt-1 flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[11px] text-faint transition hover:bg-ghost-strong hover:text-muted"
                  >
                    <Home className="h-3.5 w-3.5" /> 平台首页
                  </button>
                  <button
                    onClick={() => { setMenuOpen(false); resetDemoData() }}
                    className="mt-1 flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[11px] text-faint transition hover:bg-ghost-strong hover:text-muted"
                  >
                    <Settings2 className="h-3.5 w-3.5" /> 重置演示数据
                  </button>
                  <button
                    onClick={() => { setMenuOpen(false); logout(); navigate('/') }}
                    className="mt-1 flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[11px] text-rose/90 transition hover:bg-rose/10"
                  >
                    <LogOut className="h-3.5 w-3.5" /> 退出登录
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
    <Modal open={settingsOpen} onClose={() => setSettingsOpen(false)} title="显示设置" description="调整学生端的阅读体验。设置仅保存在当前浏览器。">
      <div className="space-y-5">
        <div><div className="mb-2 text-[12px] font-medium text-ink">正文字号</div><div className="flex gap-2">{[{ value: 1, label: '标准' }, { value: 1.1, label: '放大' }, { value: 1.2, label: '特大' }].map((option) => <button key={option.value} type="button" aria-pressed={studentScale === option.value} onClick={() => setStudentScale(option.value)} className={cn('rounded-lg border px-4 py-2 text-[12px]', studentScale === option.value ? 'border-brand bg-brand/10 text-brand' : 'border-line text-muted hover:text-ink')}>{option.label}</button>)}</div><p className="mt-2 text-[10.5px] leading-5 text-faint">只调整文字大小，菜单、卡片和页面布局保持不变。</p></div>
        <label className="flex items-center justify-between gap-4 rounded-lg border border-line p-3 text-[12px] text-ink"><span>减少页面动画</span><input type="checkbox" checked={studentReducedMotion} onChange={(event) => setStudentReducedMotion(event.target.checked)} className="h-4 w-4 accent-blue-600" /></label>
      </div>
    </Modal></>
  )
}
