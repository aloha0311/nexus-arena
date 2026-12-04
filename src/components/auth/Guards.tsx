import type { ReactNode } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, ShieldCheck, ShieldX } from 'lucide-react'
import { useApp } from '../../lib/store'
import { Logo } from '../layout/Logo'
import { ThemeToggle } from '../brand/ThemeToggle'

export function RequireAuth({
  children,
  action,
}: {
  children: ReactNode
  /** 报名、提交等具体动作；会随登录回跳一起保存。 */
  action?: string
}) {
  const { authed } = useApp()
  const location = useLocation()
  if (!authed) {
    const redirect = encodeURIComponent(location.pathname + location.search)
    const suffix = action ? `&action=${encodeURIComponent(action)}` : ''
    return <Navigate to={`/login?redirect=${redirect}${suffix}`} replace />
  }
  return <>{children}</>
}

export function RequireAdmin({ children }: { children: ReactNode }) {
  const { authed, role, login, user } = useApp()
  const location = useLocation()
  const navigate = useNavigate()

  if (!authed) {
    const redirect = encodeURIComponent(location.pathname + location.search)
    return <Navigate to={`/login?redirect=${redirect}`} replace />
  }

  if (role !== 'admin') {
    return (
      <div className="app-bg flex min-h-screen items-center justify-center p-5">
        <div className="w-full max-w-lg">
          <div className="mb-6 flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2.5">
              <Logo size={30} />
              <span className="font-display text-[14px] font-semibold tracking-[0.2em]">NEXUS</span>
            </Link>
            <ThemeToggle compact />
          </div>
          <div className="panel overflow-hidden">
            <div className="border-b border-line px-6 py-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-rose/25 bg-rose/10 text-rose">
                <ShieldX className="h-5 w-5" />
              </div>
              <h1 className="mt-4 text-[22px] font-semibold tracking-[-0.02em]">需要管理员权限</h1>
              <p className="mt-2 text-[12px] leading-6 text-muted">
                当前登录身份为选手 <span className="text-ink">{user.name}</span>，无法访问运营控制台。这是权限边界的演示：管理端与选手端共享同一套身份系统，但拥有不同的工作空间。
              </p>
            </div>
            <div className="grid gap-2 px-6 py-5 sm:grid-cols-2">
              <button
                onClick={() => {
                  login({ role: 'admin', method: 'demo-admin' })
                  navigate(location.pathname + location.search, { replace: true })
                }}
                className="flex items-center justify-center gap-2 rounded-xl bg-brand-gradient px-4 py-2.5 text-[12px] font-medium text-white transition hover:brightness-110"
              >
                <ShieldCheck className="h-4 w-4" /> 切换管理员演示
              </button>
              <button
                onClick={() => navigate('/dashboard')}
                className="flex items-center justify-center gap-2 rounded-xl border border-line-strong bg-ghost px-4 py-2.5 text-[12px] text-muted transition hover:bg-ghost-strong hover:text-ink"
              >
                <ArrowLeft className="h-4 w-4" /> 返回选手工作台
              </button>
            </div>
            <div className="border-t border-line bg-ghost px-6 py-3 font-mono text-[8.5px] uppercase tracking-[0.16em] text-faint">
              RBAC · PLAYER ≠ ADMIN WORKSPACE
            </div>
          </div>
        </div>
      </div>
    )
  }

  return <>{children}</>
}