import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Outlet, useLocation } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'
import { CommandPalette } from './CommandPalette'
import { ToastHost } from '../ui/Toast'
import { useApp } from '../../lib/store'

export function AppShell() {
  // 学生端固定白蓝主题：由 store 统一根据路由补丁 <html data-theme>。
  const [navOpen, setNavOpen] = useState(false)
  const [commandOpen, setCommandOpen] = useState(false)
  const location = useLocation()
  const { studentScale, studentReducedMotion } = useApp()

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
    setNavOpen(false)
  }, [location.pathname])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCommandOpen((v) => !v)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  return (
    <div className="student-theme app-bg app-quiet min-h-screen bg-bg text-ink" data-reduced-motion={studentReducedMotion} data-text-scale={studentScale}>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[300] focus:rounded-lg focus:border focus:border-brand/40 focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:text-ink focus:shadow-xl"
      >
        跳到主要内容
      </a>
      <Sidebar mobileOpen={navOpen} onClose={() => setNavOpen(false)} />
      <div className="min-h-screen lg:pl-[248px]">
        <Topbar onOpenNav={() => setNavOpen(true)} onOpenCommand={() => setCommandOpen(true)} />
        <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[1480px] px-4 py-6 outline-none sm:px-6 lg:px-8 lg:py-8">
          <motion.div
            key={location.pathname}
            initial={studentReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: studentReducedMotion ? 0 : 0.4, ease: [0.22, 1, 0.36, 1] }}
          >
            <Outlet />
          </motion.div>
        </main>
        <footer className="mx-auto w-full max-w-[1480px] px-4 pb-8 pt-2 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-2 border-t border-line pt-5 font-mono text-[9px] uppercase tracking-[0.16em] text-faint sm:flex-row sm:items-center sm:justify-between">
            <span>竞赛 · 校园竞赛平台</span>
            <span className="flex items-center gap-3">
              <span>演示数据环境</span>
              <span className="text-white/15">/</span>
              <span>演示判题与模拟数据</span>
            </span>
          </div>
        </footer>
      </div>
      <ToastHost />
      <CommandPalette open={commandOpen} onClose={() => setCommandOpen(false)} />
    </div>
  )
}
