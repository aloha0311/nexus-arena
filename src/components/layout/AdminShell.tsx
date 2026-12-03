import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  Activity,
  ArrowUpRight,
  Building2,
  ClipboardList,
  FileCode2,
  LayoutDashboard,
  LibraryBig,
  Menu,
  ScrollText,
  Settings2,
  ShieldCheck,
  Sparkles,
  Swords,
  Users,
  X,
} from 'lucide-react'
import { useApp } from '../../lib/store'
import { cn } from '../../lib/utils'
import { Logo } from './Logo'
import { Avatar } from '../ui/Avatar'
import { Badge } from '../ui/Badge'
import { ToastHost } from '../ui/Toast'
import { ThemeToggle } from '../brand/ThemeToggle'

const adminNav: { group: string; label: string; items: { to: string; label: string; icon: typeof LayoutDashboard; end?: boolean }[] }[] = [
  {
    group: '总览',
    label: '总览',
    items: [{ to: '/admin', label: '数据总览', icon: LayoutDashboard, end: true }],
  },
  {
    group: '运营',
    label: '运营',
    items: [
      { to: '/admin/contests', label: '赛事管理', icon: Swords },
      { to: '/admin/problems', label: '题目管理', icon: FileCode2 },
      { to: '/admin/bank', label: '题库管理', icon: LibraryBig },
      { to: '/admin/registrations', label: '报名与队伍', icon: ClipboardList },
    ],
  },
  {
    group: '运行',
    label: '运行',
    items: [{ to: '/admin/judge', label: '判题监控', icon: Activity }],
  },
  {
    group: '治理',
    label: '治理',
    items: [
      { to: '/admin/users', label: '用户管理', icon: Users },
      { to: '/admin/orgs', label: '学校与组织', icon: Building2 },
      { to: '/admin/ai-author', label: 'AI 出题助手', icon: Sparkles },
      { to: '/admin/logs', label: '操作日志', icon: ScrollText },
      { to: '/admin/settings', label: '系统设置', icon: Settings2 },
    ],
  },
]

const titleMap: Record<string, string> = {
  '/admin': '数据总览',
  '/admin/contests': '赛事管理',
  '/admin/problems': '题目管理',
  '/admin/bank': '题库管理',
  '/admin/registrations': '报名与队伍管理',
  '/admin/judge': '判题任务监控',
  '/admin/users': '用户管理',
  '/admin/orgs': '学校与组织管理',
  '/admin/ai-author': 'AI 出题助手',
  '/admin/logs': '操作日志',
  '/admin/settings': '系统设置',
}

export function AdminShell() {
  const { user } = useApp()
  const [navOpen, setNavOpen] = useState(false)
  const location = useLocation()

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
    setNavOpen(false)
  }, [location.pathname])

  return (
    <div className="app-quiet relative min-h-screen bg-bg">
      <a
        href="#admin-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[300] focus:rounded-lg focus:border focus:border-cyan/40 focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:text-ink focus:shadow-xl"
      >
        跳到控制台内容
      </a>
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(48% 34% at 88% -8%, rgba(114,91,255,.06), transparent 62%)',
        }}
      />

      {navOpen && (
        <div className="fixed inset-0 z-40 bg-bg/75 backdrop-blur-sm lg:hidden" onClick={() => setNavOpen(false)} />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-[248px] flex-col border-r border-line bg-bg/95 backdrop-blur-xl transition-transform duration-300 lg:translate-x-0',
          navOpen ? 'visible translate-x-0' : 'invisible -translate-x-full lg:visible',
        )}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-5">
          <Link to="/admin" className="flex items-center gap-2.5">
            <Logo size={30} />
            <span>
              <span className="block font-display text-[16px] font-semibold leading-none tracking-[0.18em] text-ink">
                NEXUS
              </span>
              <span className="mt-1 flex items-center gap-1.5">
                <span className="font-mono text-[8px] uppercase leading-none tracking-[0.2em] text-amber">CONTROL</span>
                <span className="rounded-sm border border-amber/30 bg-amber/10 px-1 py-px font-mono text-[7px] leading-none text-amber">
                  ADMIN
                </span>
              </span>
            </span>
          </Link>
          <button onClick={() => setNavOpen(false)} className="rounded-lg p-1.5 text-faint hover:bg-ghost-strong hover:text-ink lg:hidden" aria-label="关闭菜单">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="scrollbar-none flex-1 overflow-y-auto px-3 py-4">
          {adminNav.map((section) => (
            <div key={section.group} className="mb-4">
              <div className="mono-label mb-2 flex items-center gap-2 px-3">
                <span>{section.group}</span>
                <span className="h-px flex-1 bg-ghost-strong" />
              </div>
              <nav className="space-y-0.5">
                {section.items.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setNavOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'group relative flex items-center gap-3 rounded-lg px-3 py-2 text-[12.5px] transition',
                        isActive
                          ? 'bg-gradient-to-r from-cyan/[0.12] via-cyan/[0.04] to-transparent text-ink'
                          : 'text-muted hover:bg-ghost-strong hover:text-ink',
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <span className="absolute left-0 top-1/2 h-4 w-[2px] -translate-y-1/2 rounded-full bg-cyan shadow-[0_0_10px_rgba(0,217,255,.65)]" />
                        )}
                        <item.icon className={cn('h-4 w-4', isActive ? 'text-cyan' : 'text-faint group-hover:text-muted')} strokeWidth={1.8} />
                        <span>{item.label}</span>
                        {item.to === '/admin/judge' && (
                          <span className="ml-auto flex items-center gap-1 rounded border border-green/20 bg-green/[0.06] px-1 py-0.5 font-mono text-[8px] text-green">
                            <span className="h-1 w-1 rounded-full bg-green" />
                            LIVE
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                ))}
              </nav>
            </div>
          ))}
        </div>

        <div className="shrink-0 border-t border-line p-3">
          <div className="mb-2 rounded-lg border border-line bg-ghost px-3 py-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-faint">系统状态</span>
              <Badge tone="green" dot>正常</Badge>
            </div>
            <div className="mt-1.5 font-mono text-[9px] text-faint">uptime 99.98% · v2.0.0</div>
          </div>
          <Link
            to="/dashboard"
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-[11px] text-faint transition hover:bg-ghost-strong hover:text-ink"
          >
            <ArrowUpRight className="h-3.5 w-3.5" />
            返回选手工作台
          </Link>
          <div className="mt-1 flex items-center gap-2.5 px-2 py-2">
            <Avatar name={user.name} hue={user.hue} size="sm" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-[12px] font-medium text-ink">{user.name}</div>
              <div className="flex items-center gap-1 font-mono text-[9px] text-amber">
                <ShieldCheck className="h-2.5 w-2.5" /> SUPER ADMIN
              </div>
            </div>
          </div>
        </div>
      </aside>

      <div className="relative z-10 min-h-screen lg:pl-[248px]">
        <header className="sticky top-0 z-30 border-b border-line bg-bg/80 backdrop-blur-xl">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button
              onClick={() => setNavOpen(true)}
              className="rounded-lg border border-line-strong p-2 text-muted transition hover:text-ink lg:hidden"
              aria-label="打开导航"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div>
              <div className="text-[11px] text-muted">管理控制台</div>
              <div className="mt-0.5 text-[13px] font-medium text-ink">{titleMap[location.pathname] ?? '数据总览'}</div>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <ThemeToggle compact />
              <Link
                to="/dashboard"
                className="flex h-8 items-center gap-1.5 rounded-lg border border-line-strong px-2.5 text-[11px] text-muted transition hover:border-line-strong hover:text-ink"
              >
                <ArrowUpRight className="h-3 w-3" />
                选手端
              </Link>
              <Avatar name={user.name} hue={user.hue} size="sm" />
            </div>
          </div>
          <div className="h-px bg-gradient-to-r from-amber/50 via-brand/40 to-cyan/40" />
        </header>

        <main id="admin-main" tabIndex={-1} className="mx-auto w-full max-w-[1500px] px-4 py-6 outline-none sm:px-6 lg:px-8 lg:py-7">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          >
            <Outlet />
          </motion.div>
        </main>
        <footer className="mx-auto w-full max-w-[1500px] px-4 pb-8 pt-2 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between border-t border-line pt-4 font-mono text-[9px] uppercase tracking-[0.16em] text-faint">
            <span>NEXUS · 管理控制台</span>
            <span>演示环境 · 操作将写入日志</span>
          </div>
        </footer>
      </div>
      <ToastHost />
    </div>
  )
}