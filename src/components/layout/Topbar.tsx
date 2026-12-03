import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Bell,
  BookOpen,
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
import { notifications } from '../../lib/data'
import { cn, fmtNum, tierOf } from '../../lib/utils'
import { Avatar } from '../ui/Avatar'
import { Kbd } from '../ui/Badge'
import { ThemeToggle } from '../brand/ThemeToggle'

const titleMap: { match: (path: string) => boolean; title: string }[] = [
  { match: (p) => p === '/dashboard', title: '首页' },
  { match: (p) => p.startsWith('/contests/'), title: '赛事详情' },
  { match: (p) => p.startsWith('/contests'), title: '竞赛中心' },
  { match: (p) => p.startsWith('/problems'), title: '题库中心' },
  { match: (p) => p.startsWith('/training'), title: '训练中心' },
  { match: (p) => p.startsWith('/rankings'), title: '排行榜' },
  { match: (p) => p.startsWith('/copilot'), title: 'AI Copilot' },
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
  const { user, role, logout } = useApp()
  const location = useLocation()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [unread, setUnread] = useState(3)
  const menuRef = useRef<HTMLDivElement>(null)
  const notifRef = useRef<HTMLDivElement>(null)
  const { tier } = tierOf(user.rating)

  useClickOutside(menuRef, menuOpen, () => setMenuOpen(false))
  useClickOutside(notifRef, notifOpen, () => setNotifOpen(false))

  const title = titleMap.find((t) => t.match(location.pathname))?.title ?? 'NEXUS'

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bg/75 backdrop-blur-xl">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button
          onClick={onOpenNav}
          className="rounded-lg border border-line-strong p-2 text-muted transition hover:text-ink lg:hidden"
          aria-label="打开导航"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="min-w-0">
          <div className="text-[10.5px] text-faint">NEXUS</div>
          <div className="truncate text-[13px] font-medium text-ink sm:mt-0.5">{title}</div>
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

          <div className="hidden items-center gap-2 rounded-xl border border-green/15 bg-green/[0.05] px-2.5 py-1.5 xl:flex">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-pulse-ring rounded-full bg-green opacity-60" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-green" />
            </span>
            <span className="text-[10px] text-green">判题正常</span>
            <span className="font-mono text-[9px] text-green/60">12ms</span>
          </div>

          <ThemeToggle compact />

          <div ref={notifRef} className="relative">
            <button
              onClick={() => {
                setNotifOpen((v) => !v)
                setMenuOpen(false)
              }}
              className="relative rounded-lg border border-line bg-surface/50 p-2 text-muted transition hover:border-line-strong hover:text-ink"
              aria-label="通知"
              aria-expanded={notifOpen}
            >
              <Bell className="h-4 w-4" />
              {unread > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full border border-bg bg-rose px-0.5 font-mono text-[8px] font-semibold text-white">
                  {unread}
                </span>
              )}
            </button>
            {notifOpen && (
              <div className="absolute right-0 top-full z-50 mt-2 w-[min(360px,calc(100vw-2rem))] overflow-hidden rounded-xl border border-line-strong bg-surface shadow-[0_30px_80px_-20px_rgba(0,0,0,.9)] animate-page-in">
                <div className="flex items-center justify-between border-b border-line px-4 py-3">
                  <div>
                    <div className="text-[13px] font-medium text-ink">通知</div>
                    <div className="mono-label mt-0.5">{unread} UNREAD</div>
                  </div>
                  <button
                    onClick={() => setUnread(0)}
                    className="text-[10px] text-brand-300 transition hover:text-ink"
                  >
                    全部已读
                  </button>
                </div>
                <div className="max-h-[340px] overflow-y-auto">
                  {notifications.map((n) => {
                    const Icon = notifIcon[n.kind as keyof typeof notifIcon] ?? Bell
                    return (
                      <button
                        key={n.id}
                        onClick={() => {
                          setUnread(0)
                          setNotifOpen(false)
                          navigate(notifTo[n.id] ?? '/')
                        }}
                        className={cn(
                          'flex w-full items-start gap-3 border-b border-line px-4 py-3 text-left transition last:border-0 hover:bg-ghost-strong',
                          unread === 0 && 'opacity-70',
                        )}
                      >
                        <span className={cn('mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border', notifTone[n.kind as keyof typeof notifTone] ?? 'border-line-strong text-muted')}>
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[12px] font-medium text-ink">{n.title}</span>
                          <span className="mt-0.5 block text-[11px] leading-5 text-muted">{n.body}</span>
                          <span className="mt-1 block font-mono text-[9px] text-faint">{n.time}</span>
                        </span>
                      </button>
                    )
                  })}
                </div>
                <Link
                  to="/contests"
                  onClick={() => setNotifOpen(false)}
                  className="flex items-center justify-center gap-1 border-t border-line py-2.5 text-[11px] text-faint transition hover:text-ink"
                >
                  查看全部赛事动态
                </Link>
              </div>
            )}
          </div>

          <div className="mx-1 hidden h-5 w-px bg-ghost-strong sm:block" />

          <div ref={menuRef} className="relative">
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
                  <button onClick={() => { setMenuOpen(false); navigate('/profile') }} className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12px] text-muted transition hover:bg-ghost-strong hover:text-ink">
                    <UserRound className="h-3.5 w-3.5" /> 个人中心
                  </button>
                  <button onClick={() => { setMenuOpen(false); navigate('/copilot') }} className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12px] text-muted transition hover:bg-ghost-strong hover:text-ink">
                    <Sparkles className="h-3.5 w-3.5" /> AI Copilot
                  </button>
                  <Link to="/contests" onClick={() => setMenuOpen(false)} className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12px] text-muted transition hover:bg-ghost-strong hover:text-ink">
                    <Radio className="h-3.5 w-3.5" /> 我的赛程
                  </Link>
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
                    onClick={() => { setMenuOpen(false); window.location.reload() }}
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
                <div className="border-t border-line px-4 py-2 font-mono text-[8px] uppercase tracking-[0.18em] text-faint">
                  MOCK AUTH · LOCAL SESSION
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}