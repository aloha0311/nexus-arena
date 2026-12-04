import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Activity,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  LibraryBig,
  Menu,
  ShieldCheck,
  Swords,
  X,
} from 'lucide-react'
import { useApp } from '../../lib/store'
import { cn } from '../../lib/utils'
import { Logo } from './Logo'
import { Avatar } from '../ui/Avatar'
import { Badge } from '../ui/Badge'
import { ToastHost } from '../ui/Toast'

const adminNav: {
  group: string
  items: { to: string; label: string; icon: typeof LayoutDashboard; end?: boolean; match?: string[] }[]
}[] = [
  {
    group: '工作空间',
    items: [{ to: '/admin', label: '工作台', icon: LayoutDashboard, end: true }],
  },
  {
    group: '赛事与资源',
    items: [
      { to: '/admin/contests', label: '赛事管理', icon: Swords },
      { to: '/admin/problems', label: '题目管理', icon: LibraryBig },
    ],
  },
  {
    group: '治理与安全',
    items: [{ to: '/admin/access', label: '权限管理', icon: ShieldCheck }],
  },
]

const titleMap: { match: (path: string) => boolean; title: string }[] = [
  { match: (p) => p === '/admin', title: '工作台' },
  { match: (p) => /^\/admin\/contests\/[^/]+$/.test(p), title: '赛事详情' },
  { match: (p) => p.startsWith('/admin/contests'), title: '赛事管理' },
  { match: (p) => p.startsWith('/admin/problems'), title: '题目管理' },
  { match: (p) => p.startsWith('/admin/access'), title: '权限管理' },
  { match: (p) => p.startsWith('/admin/judge'), title: '判题服务' },
]

export function AdminShell() {
  const { teacher, role, judgeNodes, logout, can } = useApp()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const [navOpen, setNavOpen] = useState(false)
  const location = useLocation()

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
    setNavOpen(false)
    setMenuOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!menuOpen) return
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [menuOpen])

  const offline = judgeNodes.filter((n) => !n.online).length
  const title = titleMap.find((t) => t.match(location.pathname))?.title ?? '工作台'

  return (
    <div className="student-theme app-bg app-quiet min-h-screen bg-bg text-ink">
      <a
        href="#admin-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[300] focus:rounded-lg focus:border focus:border-brand/40 focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:text-ink focus:shadow-xl"
      >
        跳到控制台内容
      </a>

      {navOpen && (
        <div className="fixed inset-0 z-40 bg-bg/70 backdrop-blur-sm lg:hidden" onClick={() => setNavOpen(false)} />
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
                竞赛
              </span>
              <span className="mt-1 block font-mono text-[8px] uppercase leading-none tracking-[0.24em] text-faint">
                管理工作台
              </span>
            </span>
          </Link>
          <button onClick={() => setNavOpen(false)} className="rounded-lg p-1.5 text-faint hover:bg-ghost-strong hover:text-ink lg:hidden" aria-label="关闭菜单">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="scrollbar-none flex-1 overflow-y-auto px-3 py-5">
          {adminNav
            .map((section) => ({
              ...section,
              items: section.items.filter((item) => (item.to === '/admin/access' ? can('access.manage') : true)),
            }))
            .filter((section) => section.items.length > 0)
            .map((section) => (
            <div key={section.group} className="mb-4">
              <div className="mono-label mb-2 px-3">{section.group}</div>
              <nav className="space-y-1">
                {section.items.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setNavOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] transition duration-200',
                        isActive || item.match?.some((prefix) => location.pathname.startsWith(prefix))
                          ? 'bg-gradient-to-r from-brand/[0.18] via-brand/[0.06] to-transparent text-ink'
                          : 'text-muted hover:bg-ghost-strong hover:text-ink',
                      )
                    }
                  >
                    {({ isActive }) => {
                      const active = isActive || Boolean(item.match?.some((prefix) => location.pathname.startsWith(prefix)))
                      return (
                      <>
                        {active && (
                          <span className="absolute left-0 top-1/2 h-5 w-[2px] -translate-y-1/2 rounded-full bg-gradient-to-b from-brand to-cyan shadow-[0_0_10px_rgba(37,99,235,.6)]" />
                        )}
                        <item.icon className={cn('h-[17px] w-[17px] transition', active ? 'text-brand-300' : 'text-faint group-hover:text-muted')} strokeWidth={1.8} />
                        <span className="font-medium">{item.label}</span>
                      </>
                      )
                    }}
                  </NavLink>
                ))}
              </nav>
            </div>
          ))}
        </div>

        <div className="shrink-0 border-t border-line p-3">
          <Link
            to="/admin/judge"
            className="mb-2 flex items-center gap-2 rounded-lg px-3 py-2 text-[11px] text-faint transition hover:bg-ghost-strong hover:text-ink"
          >
            <Activity className="h-3.5 w-3.5" />
            判题服务
            <span className={`ml-auto font-mono text-[8px] tracking-wider ${offline ? 'text-rose' : 'text-green'}`}>
              {offline ? `${offline} 个异常` : '正常'}
            </span>
          </Link>
          <div className="flex items-center gap-2.5 rounded-xl border border-line bg-ghost p-2.5">
            <Avatar name={teacher.name} hue={teacher.hue} size="sm" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-[12px] font-medium text-ink">{teacher.name}</div>
              <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[9px] text-faint">
                <ShieldCheck className="h-3 w-3" />
                <span className="text-brand">{teacher.role === 'super' ? '超级管理员' : '教师'}</span>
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
              <div className="text-[10.5px] text-faint">管理端</div>
              <div className="mt-0.5 text-[13px] font-medium text-ink">{title}</div>
            </div>
            <div className="ml-auto flex items-center gap-2">
              {role === 'admin' && offline > 0 && (
                <Link to="/admin/judge" className="hidden items-center gap-1.5 rounded-lg border border-rose/25 bg-rose/[0.06] px-2.5 py-1.5 text-[11px] text-rose sm:flex">
                  <span className="h-1.5 w-1.5 rounded-full bg-rose" /> 判题服务异常
                </Link>
              )}
              <div ref={menuRef} className="relative">
                <button
                  onClick={() => setMenuOpen((v) => !v)}
                  className="flex items-center gap-2 rounded-xl border border-transparent py-1 pl-1 pr-2 transition hover:border-line-strong hover:bg-ghost-strong"
                  aria-expanded={menuOpen}
                  aria-label="账户菜单"
                >
                  <Avatar name={teacher.name} hue={teacher.hue} size="sm" />
                  <span className="hidden text-left sm:block">
                    <span className="block text-[12px] font-medium leading-tight text-ink">{teacher.name}</span>
                    <span className="mt-0.5 block text-[9px] leading-tight text-faint">
                      {teacher.role === 'super' ? '超级管理员' : '教师'}
                    </span>
                  </span>
                  <ChevronDown className={cn('h-3.5 w-3.5 text-faint transition', menuOpen && 'rotate-180')} />
                </button>
                {menuOpen && (
                  <div className="absolute right-0 top-full z-50 mt-2 w-56 overflow-hidden rounded-xl border border-line-strong bg-surface shadow-[0_30px_80px_-20px_rgba(0,0,0,.9)] animate-page-in">
                    <div className="border-b border-line px-4 py-3">
                      <div className="text-[13px] font-medium text-ink">{teacher.name}</div>
                      <div className="mt-0.5 font-mono text-[10px] text-faint">{teacher.role === 'super' ? 'SUPER ADMIN' : 'TEACHER'}</div>
                    </div>
                    <div className="border-t border-line p-1.5">
                      <button
                        onClick={() => { setMenuOpen(false); logout(); navigate('/login', { replace: true }) }}
                        className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[11px] text-rose/90 transition hover:bg-rose/10"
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

        <main id="admin-main" tabIndex={-1} className="mx-auto w-full max-w-[1480px] px-4 py-6 outline-none sm:px-6 lg:px-8 lg:py-8">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          >
            <Outlet />
          </motion.div>
        </main>
        <footer className="mx-auto w-full max-w-[1480px] px-4 pb-8 pt-2 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-2 border-t border-line pt-5 text-[10px] text-faint sm:flex-row sm:items-center sm:justify-between">
            <span>竞赛 · 管理工作台</span>
            <span>演示环境 · 关键操作会写入操作记录</span>
          </div>
        </footer>
      </div>
      <ToastHost />
    </div>
  )
}
