import { useMemo, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BookOpen,
  LayoutDashboard,
  Globe,
  Search,
  Sparkles,
  Swords,
  Trophy,
  UserRound,
  Users,
  X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useApp } from '../../lib/store'
import { players } from '../../lib/data'
import { contestStatusOf, cn, difficultyMeta } from '../../lib/utils'

type Item = {
  id: string
  group: string
  label: string
  hint: string
  to: string
  icon: LucideIcon
  accent?: string
}

const pages: Item[] = [
  { id: 'page-marketing', group: '页面', label: '平台首页', hint: '品牌介绍与赛事精选', to: '/', icon: Globe },
  { id: 'page-home', group: '页面', label: '首页 Dashboard', hint: '个人数据与今日动态', to: '/dashboard', icon: LayoutDashboard },
  { id: 'page-contests', group: '页面', label: '竞赛中心', hint: '赛事大厅与报名', to: '/contests', icon: Swords },
  { id: 'page-problems', group: '页面', label: '题库中心', hint: '在线评测与刷题', to: '/problems', icon: BookOpen },
  { id: 'page-training', group: '页面', label: '训练中心', hint: '题单与专项训练', to: '/training', icon: Sparkles },
  { id: 'page-rankings', group: '页面', label: '排行榜', hint: '全球、高校与团队排名', to: '/rankings', icon: Trophy },
  { id: 'page-copilot', group: '页面', label: 'AI Copilot', hint: '算法导师与代码审查', to: '/copilot', icon: Sparkles },
  { id: 'page-profile', group: '页面', label: '个人中心', hint: '能力画像与提交记录', to: '/profile', icon: UserRound },
  { id: 'page-admin', group: '页面', label: '管理控制台', hint: '赛事、题目与判题运营', to: '/admin', icon: Users },
]

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { problems, contests, role } = useApp()
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (open) {
      setQuery('')
      setActive(0)
      window.setTimeout(() => inputRef.current?.focus(), 30)
    }
  }, [open])

  const items = useMemo<Item[]>(() => {
    const dynamicContests: Item[] = contests.slice(0, 8).map((c) => {
      const status = contestStatusOf(c)
      return {
        id: `contest-${c.id}`,
        group: '赛事',
        label: c.title,
        hint: `${status === 'live' ? '进行中' : status === 'upcoming' ? '即将开始' : '已结束'} · ${c.organizer}`,
        to: `/contests/${c.id}`,
        icon: Swords,
        accent: status === 'live' ? '#FF537A' : status === 'upcoming' ? '#00D9FF' : undefined,
      }
    })
    const dynamicProblems: Item[] = problems.slice(0, 24).map((p) => ({
      id: `problem-${p.id}`,
      group: '题目',
      label: `#${p.id} ${p.title}`,
      hint: `${p.difficulty} · ${p.tags.slice(0, 2).join(' / ')}`,
      to: `/problems/${p.id}`,
      icon: BookOpen,
      accent: difficultyMeta[p.difficulty].color,
    }))
    const dynamicPlayers: Item[] = players.slice(0, 10).map((p) => ({
      id: `player-${p.id}`,
      group: '选手',
      label: `${p.name} @${p.handle}`,
      hint: `${p.school} · ${p.rating} Rating`,
      to: '/rankings',
      icon: UserRound,
    }))
    const visiblePages = pages.filter((page) => page.to !== '/admin' || role === 'admin')
    return [...visiblePages, ...dynamicContests, ...dynamicProblems, ...dynamicPlayers]
  }, [problems, contests, role])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return items.slice(0, 14)
    return items
      .filter((item) => `${item.label} ${item.hint}`.toLowerCase().includes(q))
      .slice(0, 16)
  }, [items, query])

  useEffect(() => {
    setActive(0)
  }, [query])

  useEffect(() => {
    if (!open) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setActive((v) => Math.min(filtered.length - 1, v + 1))
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault()
        setActive((v) => Math.max(0, v - 1))
      }
      if (e.key === 'Enter' && filtered[active]) {
        e.preventDefault()
        navigate(filtered[active].to)
        onClose()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [open, filtered, active, navigate, onClose])

  if (!open) return null

  return createPortal(
    <div className="fixed inset-0 z-[150] flex items-start justify-center px-4 pt-[10vh]">
      <div className="absolute inset-0 animate-fade-in bg-bg/80 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-[620px] overflow-hidden rounded-2xl border border-line-strong bg-surface/95 shadow-[0_50px_120px_-30px_rgba(0,0,0,.95)] backdrop-blur-xl animate-page-in">
        <div className="flex items-center gap-3 border-b border-line px-4 py-3.5">
          <Search className="h-4 w-4 shrink-0 text-faint" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索赛事、题目、选手，或跳转页面…"
            className="h-6 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-faint"
          />
          <button onClick={onClose} className="rounded-md border border-line-strong px-1.5 py-0.5 font-mono text-[9px] text-faint hover:text-ink">
            ESC
          </button>
        </div>

        <div className="max-h-[52vh] overflow-y-auto py-2">
          {filtered.length === 0 && (
            <div className="flex flex-col items-center px-6 py-12 text-center">
              <Search className="mb-3 h-6 w-6 text-faint" />
              <div className="text-sm text-muted">没有找到与「{query}」相关的结果</div>
              <div className="mt-1 text-[11px] text-faint">试试题目编号、赛事名或选手 handle</div>
            </div>
          )}
          {filtered.map((item, index) => {
            const Icon = item.icon
            const showGroup = index === 0 || filtered[index - 1].group !== item.group
            return (
              <div key={item.id}>
                {showGroup && <div className="mono-label px-4 pb-1.5 pt-2.5">{item.group}</div>}
                <button
                  onMouseEnter={() => setActive(index)}
                  onClick={() => {
                    navigate(item.to)
                    onClose()
                  }}
                  className={cn(
                    'group flex w-full items-center gap-3 px-3 py-2.5 text-left transition',
                    index === active ? 'bg-ghost-strong' : 'hover:bg-ghost-strong',
                  )}
                >
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-ghost"
                    style={{ color: item.accent ?? '#93A4BC' }}
                  >
                    <Icon className="h-4 w-4" strokeWidth={1.8} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] text-ink">{item.label}</span>
                    <span className="mt-0.5 block truncate text-[11px] text-faint">{item.hint}</span>
                  </span>
                  {index === active ? (
                    <ArrowRight className="h-3.5 w-3.5 text-brand-300" />
                  ) : (
                    <span className="font-mono text-[9px] text-faint opacity-0 transition group-hover:opacity-100">ENTER</span>
                  )}
                </button>
              </div>
            )
          })}
        </div>

        <div className="flex items-center justify-between border-t border-line px-4 py-2.5 text-[10px] text-faint">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1"><span className="rounded border border-line-strong px-1 font-mono text-[9px]">↑↓</span> 选择</span>
            <span className="flex items-center gap-1"><span className="rounded border border-line-strong px-1 font-mono text-[9px]">↵</span> 打开</span>
          </div>
          <span className="font-mono tracking-wider">NEXUS QUICK SWITCH</span>
        </div>
      </div>
    </div>,
    document.body,
  )
}