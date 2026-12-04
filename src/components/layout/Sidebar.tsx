import { NavLink, Link } from 'react-router-dom'
import {
  GraduationCap,
  LayoutDashboard,
  LibraryBig,
  LayoutList,
  ClipboardList,
  MessageSquare,
  UsersRound,
  ShieldCheck,
  Sparkles,
  Swords,
  Trophy,
  UserRound,
  X,
} from 'lucide-react'
import { useApp } from '../../lib/store'
import { cn, tierOf } from '../../lib/utils'
import { Logo } from './Logo'
import { Avatar } from '../ui/Avatar'
import { RankSigil } from '../ui/RankSigil'
import { Badge } from '../ui/Badge'

const mainNav = [
  { to: '/dashboard', label: '首页', icon: LayoutDashboard, end: true },
  { to: '/contests', label: '竞赛中心', icon: Swords },
  { to: '/problems', label: '题库中心', icon: LibraryBig },
  { to: '/training', label: '学习计划', icon: LayoutList },
  { to: '/rankings', label: '排行榜', icon: Trophy },
]

const secondaryNav = [
  { to: '/my-teams', label: '组队与队伍', icon: UsersRound },
]

export function Sidebar({
  mobileOpen,
  onClose,
}: {
  mobileOpen: boolean
  onClose: () => void
}) {
  const { user, contests, role, notifications, authed } = useApp()
  const unreadCount = notifications.filter((item) => !item.read).length
  const { tier } = tierOf(user.rating)
  const liveCount = contests.filter((c) => c.form !== 'simulation' && Date.now() >= c.startAt && Date.now() < c.endAt).length

  return (
    <>
      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-bg/75 backdrop-blur-sm lg:hidden" onClick={onClose} />
      )}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-[248px] flex-col border-r border-line bg-bg/95 backdrop-blur-xl transition-transform duration-300 lg:translate-x-0',
          mobileOpen ? 'visible translate-x-0' : 'invisible -translate-x-full lg:visible',
        )}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-5">
          <Link to="/dashboard" onClick={onClose} className="flex items-center gap-2.5">
            <Logo size={30} />
            <span>
              <span className="block font-display text-[16px] font-semibold leading-none tracking-[0.18em] text-ink">
                竞赛
              </span>
              <span className="mt-1 block font-mono text-[8px] uppercase leading-none tracking-[0.24em] text-faint">
                校园竞赛平台
              </span>
            </span>
          </Link>
          <button onClick={onClose} className="rounded-lg p-1.5 text-faint hover:bg-ghost-strong hover:text-ink lg:hidden" aria-label="关闭菜单">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="scrollbar-none flex-1 overflow-y-auto px-3 py-5">
          <div className="mono-label mb-2 px-3">竞技场</div>
          <nav className="space-y-1">
            {mainNav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onClose}
                className={({ isActive }) =>
                  cn(
                    'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] transition duration-200',
                    isActive
                      ? 'bg-gradient-to-r from-brand/[0.18] via-brand/[0.06] to-transparent text-ink'
                      : 'text-muted hover:bg-ghost-strong hover:text-ink',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span className="absolute left-0 top-1/2 h-5 w-[2px] -translate-y-1/2 rounded-full bg-gradient-to-b from-brand to-cyan shadow-[0_0_10px_rgba(114,91,255,.8)]" />
                    )}
                    <item.icon className={cn('h-[17px] w-[17px] transition', isActive ? 'text-brand-300' : 'text-faint group-hover:text-muted')} strokeWidth={1.8} />
                    <span className="font-medium">{item.label}</span>
                    {item.to === '/contests' && liveCount > 0 && (
                      <span className="ml-auto flex items-center gap-1.5 rounded-md border border-rose/20 bg-rose/[0.08] px-1.5 py-0.5 font-mono text-[9px] text-rose">
                        <span className="relative flex h-1 w-1">
                          <span className="absolute inline-flex h-full w-full animate-pulse-ring rounded-full bg-rose opacity-70" />
                          <span className="relative inline-flex h-1 w-1 rounded-full bg-rose" />
                        </span>
                        LIVE
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          {authed && (
            <>
            <div className="my-4 h-px bg-ghost-strong" />
            <div className="mono-label mb-2 px-3">个人与消息</div>
            <nav className="space-y-1">
              {secondaryNav.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={onClose}
                  className={({ isActive }) =>
                    cn(
                      'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] transition duration-200',
                      item.to === '/copilot'
                        ? 'border border-brand/25 bg-gradient-to-r from-brand/[0.14] to-cyan/[0.04] text-ink hover:border-brand/45 hover:from-brand/[0.2]'
                        : isActive
                          ? 'bg-gradient-to-r from-brand/[0.18] via-brand/[0.06] to-transparent text-ink'
                          : 'text-muted hover:bg-ghost-strong hover:text-ink',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && item.to !== '/copilot' && (
                        <span className="absolute left-0 top-1/2 h-5 w-[2px] -translate-y-1/2 rounded-full bg-gradient-to-b from-brand to-cyan" />
                      )}
                      <item.icon className={cn('h-[17px] w-[17px]', item.to === '/copilot' ? 'text-brand-300' : isActive ? 'text-brand-300' : 'text-faint group-hover:text-muted')} strokeWidth={1.8} />
                      <span className="font-medium">{item.label}</span>
                      {item.to === '/messages' && unreadCount > 0 && (
                        <span className="ml-auto rounded-full bg-brand px-1.5 py-0.5 font-mono text-[8px] text-white">{unreadCount}</span>
                      )}
                    </>
                  )}
                </NavLink>
              ))}
            </nav>
  
  
            </>
          )}

        </div>

        <div className="shrink-0 border-t border-line p-3">
          {role === 'admin' ? (
            <Link
              to="/admin"
              onClick={onClose}
              className="mb-2 flex items-center gap-2 rounded-lg px-3 py-2 text-[11px] text-faint transition hover:bg-ghost-strong hover:text-ink"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              管理控制台
              <span className="ml-auto font-mono text-[8px] tracking-wider text-faint">ADMIN</span>
            </Link>
          ) : (
            <Link
              to="/"
              onClick={onClose}
              className="mb-2 flex items-center gap-2 rounded-lg px-3 py-2 text-[11px] text-faint transition hover:bg-ghost-strong hover:text-ink"
            >
              <Sparkles className="h-3.5 w-3.5" />
              平台首页
              <span className="ml-auto font-mono text-[8px] tracking-wider text-faint">PUBLIC</span>
            </Link>
          )}
          {authed ? (
            <Link
              to="/profile"
              onClick={onClose}
              className="group flex items-center gap-2.5 rounded-xl border border-line bg-ghost p-2.5 transition hover:border-line-strong hover:bg-ghost-strong"
            >
              <Avatar name={user.name} hue={user.hue} size="sm" isMe id={user.id} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[12px] font-medium text-ink">{user.name}</div>
                <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[9px] text-faint">
                  <span>@{user.handle}</span>
                  <span className="h-0.5 w-0.5 rounded-full bg-faint" />
                  <span style={{ color: tier.color }}>{tier.cn}</span>
                </div>
              </div>
              <RankSigil rating={user.rating} size={28} showTier={false} glow={false} />
            </Link>
          ) : (
            <Link to="/login" onClick={onClose} className="flex items-center justify-center gap-2 rounded-xl bg-brand-gradient px-3 py-2.5 text-[12px] font-medium text-white transition hover:brightness-110">登录 / 注册</Link>
          )}
        </div>
      </aside>
    </>
  )
}
