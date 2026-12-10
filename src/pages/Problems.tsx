import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Circle,
  Eye,
  EyeOff,
  Flame,
  Compass,
  Clock3,
  Search,
  Shuffle,
  Star,
} from 'lucide-react'
import { useApp } from '../lib/store'
import { dailyProblem } from '../lib/data'
import { algorithmCategories, categoryByName, coreAlgorithmOf } from '../lib/algorithms'
import { onPreferredDirectionChange, readPreferredDirection, recommendByDirection, recommendLatest, savePreferredDirection } from '../lib/recommendations'
import type { Difficulty } from '../lib/types'
import { cn, fmtNum, relTime } from '../lib/utils'
import { PageHeader, Panel, EmptyState } from '../components/ui/Panel'
import { Badge, DifficultyBadge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Input, Select } from '../components/ui/Form'
import { Tabs } from '../components/ui/Tabs'

type StatusFilter = 'all' | 'solved' | 'unsolved' | 'favorite'
const PAGE_SIZE = 12

export function Problems() {
  const { problems: allProblems, isSolved, solved, favorites, toggleFavorite, isFavorite } = useApp()
  // store 已按角色过滤为「已发布 + 学生可见」的题目
  const problems = allProblems
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [query, setQuery] = useState('')
  const [difficulty, setDifficulty] = useState<'all' | Difficulty>('all')
  const [category, setCategory] = useState<string>(params.get('category') ?? 'all')
  const [status, setStatus] = useState<StatusFilter>(() => {
    const value = new URLSearchParams(window.location.search).get('status')
    return value === 'solved' || value === 'unsolved' || value === 'favorite' ? value : 'all'
  })
  const [sort, setSort] = useState<'default' | 'acceptance' | 'newest'>('default')
  const [preferredDirection, setPreferredDirection] = useState(readPreferredDirection)
  const [page, setPage] = useState(1)
  const [hideTags, setHideTags] = useState(() => {
    try {
      return localStorage.getItem('nexus.problems.hideTags') === '1'
    } catch {
      return false
    }
  })
  const [expanded, setExpanded] = useState<Set<number>>(new Set())

  useEffect(() => {
    try {
      localStorage.setItem('nexus.problems.hideTags', hideTags ? '1' : '0')
    } catch {
      /* ignore */
    }
  }, [hideTags])

  useEffect(() => onPreferredDirectionChange(() => setPreferredDirection(readPreferredDirection())), [])

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {}
    algorithmCategories.forEach((c) => (map[c.name] = problems.filter((p) => p.category === c.name).length))
    return map
  }, [problems])

  const diffCounts = useMemo(
    () => ({
      all: problems.length,
      Easy: problems.filter((p) => p.difficulty === 'Easy').length,
      Medium: problems.filter((p) => p.difficulty === 'Medium').length,
      Hard: problems.filter((p) => p.difficulty === 'Hard').length,
    }),
    [problems],
  )

  const directionRecommendations = useMemo(
    () => recommendByDirection(problems, preferredDirection, solved),
    [problems, preferredDirection, solved],
  )
  const latestRecommendations = useMemo(
    () => recommendLatest(problems, solved),
    [problems, solved],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = problems.filter((p) => {
      if (difficulty !== 'all' && p.difficulty !== difficulty) return false
      if (category !== 'all' && p.category !== category) return false
      if (status === 'solved' && !isSolved(p.id)) return false
      if (status === 'unsolved' && isSolved(p.id)) return false
      if (status === 'favorite' && !isFavorite(p.id)) return false
      if (q && !`${p.id} ${p.title} ${p.titleEn} ${p.tags.join(' ')} ${p.category}`.toLowerCase().includes(q)) return false
      return true
    })
    if (sort === 'acceptance') return list.sort((a, b) => b.acceptance - a.acceptance)
    if (sort === 'newest') return list.sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0) || b.id - a.id)
    return list.sort((a, b) => a.id - b.id)
  }, [problems, difficulty, category, status, query, sort, isSolved, isFavorite])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)
  const firstVisiblePage = Math.max(1, Math.min(safePage - 2, totalPages - 4))
  const visiblePages = Array.from({ length: Math.min(5, totalPages) }, (_, i) => firstVisiblePage + i)

  const reset = () => {
    setQuery('')
    setDifficulty('all')
    setCategory('all')
    setStatus('all')
    setPage(1)
  }

  const randomProblem = () => {
    const pool = filtered.length ? filtered : problems
    navigate(`/problems/${pool[Math.floor(Math.random() * pool.length)].id}?from=problems`)
  }

  const activeChips = [
    category !== 'all' ? { key: 'category', label: `分类：${category}`, clear: () => setCategory('all') } : null,
    difficulty !== 'all' ? { key: 'difficulty', label: `难度：${difficulty === 'Easy' ? '简单' : difficulty === 'Medium' ? '中等' : '困难'}`, clear: () => setDifficulty('all') } : null,
    status !== 'all' ? { key: 'status', label: `状态：${status === 'solved' ? '已通过' : status === 'unsolved' ? '未通过' : '已收藏'}`, clear: () => setStatus('all') } : null,
    query.trim() ? { key: 'query', label: `搜索：“${query.trim()}”`, clear: () => setQuery('') } : null,
  ].filter(Boolean) as { key: string; label: string; clear: () => void }[]

  const toggleExpand = (id: number) => {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <div>
      <PageHeader
        eyebrow="题库中心"
        title="选一道值得练的题"
        description="从每日一题开始，或按难度和知识点找到适合自己的练习。"
        actions={
          <>
            <Button variant="secondary" onClick={randomProblem}>
              <Shuffle className="h-4 w-4" /> 随机一题
            </Button>
            <Button variant="primary" onClick={() => navigate(`/problems/${dailyProblem.id}?from=problems`)}>
              <Flame className="h-4 w-4" /> 每日一题
            </Button>
          </>
        }
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        {[
          { key: 'all' as const, label: '全部题目', text: '按题号浏览题库', value: problems.length },
          { key: 'favorite' as const, label: '我的收藏', text: '已收藏的题目', value: problems.filter((item) => isFavorite(item.id)).length },
          { key: 'unsolved' as const, label: '待完成', text: '尚未通过的题目', value: problems.filter((item) => !isSolved(item.id)).length },
        ].map((item) => (
          <button key={item.key} onClick={() => { setStatus(item.key); setPage(1) }} className={cn('panel p-4 text-left transition hover:border-brand/30', status === item.key && 'border-brand/40 bg-brand/[0.05]')}>
            <div className="flex items-center justify-between"><span className="text-[12px] font-medium text-ink">{item.label}</span><span className="font-mono text-[14px] text-brand-300">{item.value}</span></div>
            <div className="mt-1 text-[10px] text-faint">{item.text}</div>
          </button>
        ))}
      </div>

      <Panel className="mb-4 flex flex-col gap-3 border-brand/15 bg-brand/[0.04] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-rose/10 text-rose">
            <Flame className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[12.5px] font-medium text-ink">每日一题 · {dailyProblem.title}</span>
              <DifficultyBadge difficulty={dailyProblem.difficulty} />
            </div>
            <div className="mt-0.5 text-[10.5px] text-faint">#{dailyProblem.id} · 通过率 {dailyProblem.acceptance}% · 今日已有 4,281 人通过</div>
          </div>
        </div>
        <Button size="sm" variant="secondary" className="shrink-0" onClick={() => navigate(`/problems/${dailyProblem.id}?from=problems`)}>
          开始作答 <ArrowRight className="h-3.5 w-3.5" />
        </Button>
      </Panel>

      <section className="mb-4 grid gap-3 lg:grid-cols-2" aria-label="题目推荐">
        <Panel className="min-w-0 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
            <div className="flex items-center gap-2 text-[12px] font-semibold text-ink">
              <Compass className="h-4 w-4 text-brand-300" /> 方向推荐
            </div>
            <Select
              value={preferredDirection}
              onChange={(event) => {
                const next = event.target.value
                setPreferredDirection(next)
                savePreferredDirection(next)
              }}
              className="h-8 w-[138px] text-[11px]"
              aria-label="选择练习方向"
            >
              <option value="">选择练习方向</option>
              {algorithmCategories.map((item) => <option key={item.name} value={item.name}>{item.name}</option>)}
            </Select>
          </div>
          <div className="min-h-[148px] divide-y divide-line">
            {!preferredDirection ? (
              <p className="px-4 py-5 text-[11px] leading-5 text-muted">选择想练习的算法方向，查看相关且尚未通过的题目。</p>
            ) : directionRecommendations.length ? directionRecommendations.map((problem) => (
              <Link key={problem.id} to={`/problems/${problem.id}?from=problems`} className="flex items-center gap-2 px-4 py-2.5 transition hover:bg-ghost">
                <span className="min-w-0 flex-1 truncate text-[11.5px] text-ink">#{problem.id} {problem.title}</span>
                <DifficultyBadge difficulty={problem.difficulty} />
                <ArrowRight className="h-3.5 w-3.5 text-faint" />
              </Link>
            )) : (
              <p className="px-4 py-5 text-[11px] leading-5 text-muted">这个方向的公开题目都已通过，试试其他方向。</p>
            )}
          </div>
          <p className="border-t border-line px-4 py-2 text-[10px] leading-4 text-faint">分类匹配优先于标签匹配；再按简单到困难、通过率降序、最近更新排序。</p>
        </Panel>
        <Panel className="min-w-0 overflow-hidden" id="latest">
          <div className="flex items-center gap-2 border-b border-line px-4 py-3 text-[12px] font-semibold text-ink">
            <Clock3 className="h-4 w-4 text-cyan" /> 最新题目
          </div>
          <div className="min-h-[148px] divide-y divide-line">
            {latestRecommendations.length ? latestRecommendations.map((problem) => (
              <Link key={problem.id} to={`/problems/${problem.id}?from=problems`} className="flex items-center gap-2 px-4 py-2.5 transition hover:bg-ghost">
                <span className="min-w-0 flex-1 truncate text-[11.5px] text-ink">#{problem.id} {problem.title}</span>
                <span className="shrink-0 text-[10px] text-faint">{problem.updatedAt ? relTime(problem.updatedAt) : ''}</span>
                <ArrowRight className="h-3.5 w-3.5 text-faint" />
              </Link>
            )) : <p className="px-4 py-5 text-[11px] text-muted">暂无新的未通过题目。</p>}
          </div>
          <p className="border-t border-line px-4 py-2 text-[10px] leading-4 text-faint">按最近发布或更新时间倒序；同一时间按题号倒序。</p>
        </Panel>
      </section>

      <div className="mb-3 flex flex-col gap-2.5 2xl:flex-row 2xl:items-center 2xl:justify-between">
        <Tabs
          tabs={[
            { key: 'all', label: '全部', count: diffCounts.all },
            { key: 'Easy', label: '简单', count: diffCounts.Easy },
            { key: 'Medium', label: '中等', count: diffCounts.Medium },
            { key: 'Hard', label: '困难', count: diffCounts.Hard },
          ]}
          value={difficulty}
          onChange={(v) => { setDifficulty(v as typeof difficulty); setPage(1) }}
        />
        <div className="flex flex-1 flex-wrap items-center gap-2 2xl:max-w-[640px]">
          <div className="relative min-w-[180px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
            <Input
              value={query}
              onChange={(e) => { setQuery(e.target.value); setPage(1) }}
              placeholder="搜索题号、题名或知识点…"
              className="h-9 pl-9 text-[12px]"
              aria-label="搜索题目"
            />
          </div>
          <Select value={status} onChange={(e) => { setStatus(e.target.value as StatusFilter); setPage(1) }} className="h-9 w-[104px] text-[11.5px]" aria-label="作答状态">
            <option value="all">全部状态</option>
            <option value="solved">已通过</option>
            <option value="unsolved">未通过</option>
            <option value="favorite">已收藏</option>
          </Select>
          <Select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="h-9 w-[112px] text-[11.5px]" aria-label="排序">
            <option value="default">题号升序</option>
            <option value="newest">最近更新</option>
            <option value="acceptance">通过率降序</option>
          </Select>
          <button
            onClick={() => setHideTags((v) => !v)}
            aria-pressed={hideTags}
            className={cn('flex h-9 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] transition', hideTags ? 'border-brand/35 bg-brand/10 text-brand-300' : 'border-line text-muted hover:text-ink')}
          >
            {hideTags ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {hideTags ? '显示算法' : '隐藏算法'}
          </button>
        </div>
      </div>

      <div className="mb-3 scrollbar-none flex items-center gap-1.5 overflow-x-auto pb-0.5">
        <span className="mr-1 shrink-0 text-[10.5px] text-faint">算法分类</span>
        <button
          onClick={() => { setCategory('all'); setPage(1) }}
          className={cn('shrink-0 rounded-lg border px-2.5 py-1 text-[11px] transition', category === 'all' ? 'border-brand/35 bg-brand/[0.12] text-brand-300' : 'border-line text-muted hover:border-line-strong hover:text-ink')}
        >
          全部
        </button>
        {algorithmCategories.map((c) => {
          const Icon = c.icon
          return (
            <button
              key={c.name}
              onClick={() => { setCategory(c.name); setPage(1) }}
              className={cn('flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] transition', category === c.name ? 'border-brand/35 bg-brand/[0.12] text-brand-300' : 'border-line text-muted hover:border-line-strong hover:text-ink')}
              title={c.description}
            >
              <Icon className="h-3.5 w-3.5" />
              {c.name}
              <span className="font-mono text-[9.5px] text-faint">{categoryCounts[c.name]}</span>
            </button>
          )
        })}
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2 border-y border-line py-2">
        <span className="text-[10.5px] text-muted">已选条件</span>
        {activeChips.length === 0 ? (
          <span className="text-[10.5px] text-faint">无（展示全部公开题目）</span>
        ) : (
          activeChips.map((chip) => (
            <span key={chip.key} className="inline-flex items-center gap-1 rounded-md border border-brand/25 bg-brand/[0.08] px-2 py-0.5 text-[10.5px] text-brand-300">
              {chip.label}
              <button onClick={() => { chip.clear(); setPage(1) }} className="rounded p-0.5 hover:bg-brand/15" aria-label={`移除条件 ${chip.label}`}>
                ×
              </button>
            </span>
          ))
        )}
        <span className="ml-auto text-[10.5px] text-faint">
          共 <span className="font-mono text-ink">{filtered.length}</span> 题
          {activeChips.length > 0 && (
            <button onClick={reset} className="ml-2 text-brand-300 hover:text-ink">清空筛选</button>
          )}
        </span>
      </div>

      <div className="mb-2 flex items-center justify-between gap-3 text-[11px] text-muted">
        <span>第 {safePage} / {totalPages} 页 · 每页 {PAGE_SIZE} 题</span>
        <div className="flex items-center gap-1">
          <button onClick={() => setPage(safePage - 1)} disabled={safePage <= 1} className="rounded-lg border border-line p-1.5 text-faint transition hover:text-ink disabled:opacity-30" aria-label="上一页"><ChevronLeft className="h-3.5 w-3.5" /></button>
          <button onClick={() => setPage(safePage + 1)} disabled={safePage >= totalPages} className="rounded-lg border border-line p-1.5 text-faint transition hover:text-ink disabled:opacity-30" aria-label="下一页"><ChevronRight className="h-3.5 w-3.5" /></button>
        </div>
      </div>
      <Panel className="overflow-hidden">
        <div className="hidden grid-cols-[36px_58px_minmax(0,1fr)_74px_minmax(0,1.1fr)_84px_34px] items-center gap-3 border-b border-line px-4 py-2 lg:grid">
          <span className="table-head">状态</span>
          <span className="table-head">题号</span>
          <span className="table-head">题目</span>
          <span className="table-head">难度</span>
          <span className="table-head">核心算法 / 知识点</span>
          <span className="table-head">通过率</span>
          <span className="table-head text-right">收藏</span>
        </div>

        {pageItems.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={<Search className="h-5 w-5" />}
              title="没有符合条件的题目"
              description={activeChips.length ? `当前条件：${activeChips.map((c) => c.label).join(' · ')}。可以清空筛选后重新选择。` : '题库暂时没有公开题目。'}
              action={<Button variant="secondary" onClick={reset}>清空筛选</Button>}
            />
          </div>
        ) : (
          <div className="divide-y divide-line">
            {pageItems.map((p) => {
              const solvedItem = isSolved(p.id)
              const fav = isFavorite(p.id)
              const meta = categoryByName(p.category)
              const Icon = meta.icon
              const showAll = expanded.has(p.id)
              const tags = showAll ? p.tags : p.tags.slice(0, 2)
              return (
                <div
                  key={p.id}
                  onClick={() => navigate(`/problems/${p.id}?from=problems`)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      navigate(`/problems/${p.id}?from=problems`)
                    }
                  }}
                  className="group grid cursor-pointer grid-cols-[26px_minmax(0,1fr)_auto_auto] items-center gap-2.5 px-4 py-2.5 transition hover:bg-ghost-strong lg:grid-cols-[36px_58px_minmax(0,1fr)_74px_minmax(0,1.1fr)_84px_34px] lg:gap-3"
                >
                  <span className={cn('flex h-6 w-6 items-center justify-center rounded-md border', solvedItem ? 'border-green/25 bg-green/10 text-green' : 'border-line-strong bg-ghost text-faint')} title={solvedItem ? '已通过' : '未通过'}>
                    {solvedItem ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Circle className="h-3 w-3" />}
                  </span>
                  <span className="hidden font-mono text-[10.5px] text-faint lg:block">#{p.id}</span>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-[13px] font-medium text-ink transition group-hover:text-brand-300">{p.title}</span>
                      {p.daily && <Badge tone="rose" className="hidden sm:inline-flex">每日</Badge>}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] text-faint lg:hidden">
                      <span className="font-mono">#{p.id}</span>
                      <DifficultyBadge difficulty={p.difficulty} />
                      <span>{p.category}</span>
                      {!hideTags && <span>· {coreAlgorithmOf(p.category, p.tags)}</span>}
                    </div>
                    <div className="mt-0.5 hidden items-center gap-1.5 text-[10px] text-faint lg:flex">
                      <span>{meta.name}</span>
                      <span>·</span>
                      <span>{p.titleEn}</span>
                    </div>
                  </div>

                  <div className="hidden lg:block">
                    <DifficultyBadge difficulty={p.difficulty} />
                  </div>

                  <div className="hidden min-w-0 lg:block">
                    {hideTags ? (
                      <span className="inline-flex items-center gap-1 text-[10.5px] text-faint">
                        <EyeOff className="h-3 w-3" /> 算法标签已隐藏
                      </span>
                    ) : (
                      <div className="flex min-w-0 flex-wrap items-center gap-1">
                        <span className="inline-flex items-center gap-1 rounded border border-line bg-ghost px-1.5 py-0.5 text-[10.5px] text-ink" title={meta.description}>
                          <Icon className="h-3 w-3 text-brand-300" />
                          {coreAlgorithmOf(p.category, p.tags)}
                        </span>
                        {tags.slice(1).map((tag) => (
                          <span key={tag} className="rounded border border-line px-1.5 py-0.5 text-[10px] text-muted" title={tag}>{tag}</span>
                        ))}
                        {p.tags.length > 2 && (
                          <button
                            onClick={(e) => { e.stopPropagation(); toggleExpand(p.id) }}
                            className="inline-flex items-center gap-0.5 rounded px-1 py-0.5 text-[10px] text-brand-300 hover:bg-brand/10"
                            aria-expanded={showAll}
                          >
                            {showAll ? <>收起 <ChevronUp className="h-3 w-3" /></> : <>+{p.tags.length - 2} <ChevronDown className="h-3 w-3" /></>}
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="hidden items-center gap-2 lg:flex">
                    <span className="font-mono text-[10.5px] text-muted">{p.acceptance}%</span>
                    <div className="h-1 w-8 overflow-hidden rounded-full bg-ghost-strong">
                      <div className={cn('h-full rounded-full', p.acceptance > 50 ? 'bg-green' : p.acceptance > 30 ? 'bg-amber' : 'bg-rose')} style={{ width: `${Math.min(100, p.acceptance)}%` }} />
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-1.5">
                    <span className={cn('font-mono text-[10px] lg:hidden', p.acceptance > 50 ? 'text-green' : p.acceptance > 30 ? 'text-amber' : 'text-rose')}>{p.acceptance}%</span>
                    <button
                      onClick={(e) => { e.stopPropagation(); toggleFavorite(p.id) }}
                      className={cn('rounded-md p-1 transition', fav ? 'text-amber' : 'text-faint hover:text-amber')}
                      aria-label={fav ? `取消收藏 ${p.title}` : `收藏 ${p.title}`}
                      title={fav ? '取消收藏' : '收藏题目'}
                    >
                      <Star className={cn('h-3.5 w-3.5', fav && 'fill-amber')} />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        <div className="flex flex-col gap-3 border-t border-line bg-ghost px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3 text-[10.5px] text-faint">
            <span className="inline-flex items-center gap-1"><CheckCircle2 className="h-3 w-3 text-green" /> 已通过 {solved.filter((id) => problems.some((p) => p.id === id)).length}</span>
            <span className="inline-flex items-center gap-1"><Bookmark className="h-3 w-3 text-amber" /> 收藏 {favorites.length}</span>
            <span>共 {fmtNum(problems.length)} 题</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] text-faint">
              {filtered.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filtered.length)} / {filtered.length}
            </span>
            <button onClick={() => setPage(Math.max(1, safePage - 1))} disabled={safePage <= 1} className="rounded-lg border border-line-strong p-1.5 text-faint transition hover:text-ink disabled:opacity-30" aria-label="上一页">
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            {firstVisiblePage > 1 && <span className="text-faint">…</span>}
            {visiblePages.map((pageNumber) => (
              <button
                key={pageNumber}
                onClick={() => setPage(pageNumber)}
                className={cn('h-7 w-7 rounded-lg font-mono text-[10px] transition', safePage === pageNumber ? 'bg-brand/20 text-brand-300' : 'text-faint hover:text-ink')}
              >
                {pageNumber}
              </button>
            ))}
            {visiblePages[visiblePages.length - 1] < totalPages && <span className="text-faint">…</span>}
            <button onClick={() => setPage(Math.min(totalPages, safePage + 1))} disabled={safePage >= totalPages} className="rounded-lg border border-line-strong p-1.5 text-faint transition hover:text-ink disabled:opacity-30" aria-label="下一页">
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </Panel>

    </div>
  )
}
