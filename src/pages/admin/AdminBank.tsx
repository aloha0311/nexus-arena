import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Download,
  FileCode2,
  FolderTree,
  Search,
  Sparkles,
  Tag,
} from 'lucide-react'
import { useApp } from '../../lib/store'
import { difficultyMeta, downloadText, fmtNum, cn, relTime } from '../../lib/utils'
import { algorithmCategories, categoryByName } from '../../lib/algorithms'
import type { Difficulty } from '../../lib/types'
import { PageHeader, Panel, Progress, SectionTitle, EmptyState } from '../../components/ui/Panel'
import { MetricsBand } from '../../components/admin/MetricsBand'
import { Badge, DifficultyBadge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Input, Select } from '../../components/ui/Form'

const categories = ['数组与字符串', '数据结构', '动态规划', '贪心', '图论', '搜索', '数学', '计算几何', '字符串算法', '高级算法']

const statusLabel = (status?: string) =>
  status === 'review' ? '待审核' : status === 'draft' ? '已下架' : '已发布'

export function AdminBank() {
  const { problems, contests, toast } = useApp()
  const [category, setCategory] = useState<string>('all')
  const [tagFilter, setTagFilter] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [difficulty, setDifficulty] = useState<'all' | Difficulty>('all')

  const publishedCount = problems.filter((p) => (p.status ?? 'published') === 'published').length
  const reviewCount = problems.filter((p) => p.status === 'review').length

  const groups = useMemo(
    () =>
      categories.map((cat) => {
        const list = problems.filter((p) => p.category === cat)
        const published = list.filter((p) => (p.status ?? 'published') === 'published')
        const avg = published.length ? Math.round(published.reduce((s, p) => s + p.acceptance, 0) / published.length) : 0
        const tagCounts = new Map<string, number>()
        list.forEach((p) => p.tags.forEach((t) => tagCounts.set(t, (tagCounts.get(t) ?? 0) + 1)))
        const topTags = [...tagCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3)
        return { name: cat, total: list.length, published: published.length, review: list.filter((p) => p.status === 'review').length, avg, topTags }
      }),
    [problems],
  )

  const tagCounts = useMemo(() => {
    const map = new Map<string, number>()
    problems.forEach((p) => p.tags.forEach((t) => map.set(t, (map.get(t) ?? 0) + 1)))
    return [...map.entries()].sort((a, b) => b[1] - a[1])
  }, [problems])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return problems.filter((p) => {
      if (category !== 'all' && p.category !== category) return false
      if (tagFilter && !p.tags.includes(tagFilter)) return false
      if (difficulty !== 'all' && p.difficulty !== difficulty) return false
      if (q && !`${p.id} ${p.title} ${p.tags.join(' ')}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [problems, category, tagFilter, difficulty, query])

  const contestUseCount = (problemId: number) => contests.filter((c) => c.problemIds.includes(problemId)).length

  const exportBank = () => {
    const data = filtered.map((p) => ({
      id: p.id,
      title: p.title,
      difficulty: p.difficulty,
      category: p.category,
      tags: p.tags,
      acceptance: p.acceptance,
      status: p.status ?? 'published',
      timeLimit: p.timeLimit,
      memoryLimit: p.memoryLimit,
    }))
    downloadText('nexus-problem-bank.json', JSON.stringify(data, null, 2), 'application/json')
    toast('success', '题库已导出', `已生成 ${filtered.length} 道题目的 JSON 数据。`)
  }

  const health = [
    { l: '缺少官方题解', v: problems.filter((p) => !p.editorial).length, tone: 'text-amber' },
    { l: '缺少完整提示', v: problems.filter((p) => p.hints.length < 3).length, tone: 'text-amber' },
    { l: '待审核题目', v: reviewCount, tone: 'text-rose' },
    { l: '已发布题目', v: publishedCount, tone: 'text-green' },
  ]

  return (
    <div>
      <PageHeader
        eyebrow="OPERATIONS / PROBLEM BANK"
        title="题库管理"
        description="按算法分类查看题库结构与标签分布，检查题目健康度，并导出给训练系统或外部题库。"
        actions={
          <>
            <Link to="/admin/problems"><Button variant="secondary" size="sm" className="h-9"><FileCode2 className="h-3.5 w-3.5" /> 题目管理</Button></Link>
            <Button variant="primary" size="sm" className="h-9" onClick={exportBank}><Download className="h-3.5 w-3.5" /> 导出题库</Button>
          </>
        }
      />

      <MetricsBand
        items={[
          { label: '题目总数', value: problems.length, icon: BookOpen, tone: 'text-ink', sub: 'TOTAL PROBLEMS' },
          { label: '已发布', value: publishedCount, icon: CheckCircle2, tone: 'text-green', sub: 'PUBLISHED' },
          { label: '待审核', value: reviewCount, icon: Sparkles, tone: 'text-amber', sub: 'IN REVIEW' },
          { label: '算法标签', value: tagCounts.length, icon: Tag, tone: 'text-cyan', sub: 'TAXONOMY' },
        ]}
      />

      <SectionTitle eyebrow="STRUCTURE / CATEGORIES" title="分类概览" action={category !== 'all' && (
        <button onClick={() => { setCategory('all'); setTagFilter(null) }} className="text-[10px] text-brand-300 hover:text-ink">清除筛选</button>
      )} />
      <div className="mb-5 grid grid-cols-2 gap-2.5 md:grid-cols-3 xl:grid-cols-5">
        {groups.map((g) => (
          <button
            key={g.name}
            onClick={() => setCategory(category === g.name ? 'all' : g.name)}
            className={cn(
              'rounded-xl border p-3 text-left transition duration-200',
              category === g.name ? 'border-brand/35 bg-brand/[0.08]' : 'border-line bg-card/45 hover:border-line-strong hover:bg-card/70',
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-[11.5px] font-medium text-ink">
                {(() => { const Icon = categoryByName(g.name).icon; return <Icon className="h-3.5 w-3.5 text-brand-300" /> })()}
                {g.name}
              </span>
              <span className="font-display text-[15px] font-semibold text-muted">{g.total}</span>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <Progress value={g.avg} tone={g.avg > 50 ? 'green' : g.avg > 30 ? 'amber' : 'rose'} height="h-1" className="flex-1" />
              <span className="font-mono text-[8.5px] text-faint">{g.avg}%</span>
            </div>
            <div className="mt-2 flex items-center justify-between font-mono text-[8px] text-faint">
              <span>发布 {g.published}</span>
              <span>{g.review ? `待审 ${g.review}` : '无待审'}</span>
            </div>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Panel className="overflow-hidden xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
            <div>
              <div className="text-[12.5px] font-semibold text-ink">{category === 'all' ? '全部题目' : category}{tagFilter ? ` · #${tagFilter}` : ''}</div>
              <div className="mt-0.5 font-mono text-[8.5px] text-faint">{filtered.length} PROBLEMS</div>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-faint" />
                <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="搜索题号或标题…" className="h-8 w-[160px] pl-7 text-[10.5px]" />
              </div>
              <Select value={difficulty} onChange={(e) => setDifficulty(e.target.value as typeof difficulty)} className="h-8 w-[96px] text-[10.5px]" aria-label="难度">
                <option value="all">全部难度</option>
                <option value="Easy">简单</option>
                <option value="Medium">中等</option>
                <option value="Hard">困难</option>
              </Select>
            </div>
          </div>
          <div className="overflow-x-auto">
            <div className="min-w-[640px]">
              <div className="grid grid-cols-[56px_minmax(0,1fr)_80px_80px_60px_90px_30px] items-center gap-3 border-b border-line px-4 py-2">
                {['题号', '题目', '难度', '状态', '赛事', '更新时间', ''].map((h) => <span key={h} className="table-head">{h}</span>)}
              </div>
              <div className="divide-y divide-line">
                {filtered.map((p) => (
                  <Link key={p.id} to={`/problems/${p.id}`} className="grid grid-cols-[56px_minmax(0,1fr)_80px_80px_60px_90px_30px] items-center gap-3 px-4 py-2.5 transition hover:bg-ghost-strong">
                    <span className="font-mono text-[9.5px] text-faint">#{p.id}</span>
                    <div className="min-w-0">
                      <div className="truncate text-[11.5px] text-ink">{p.title}</div>
                      <div className="truncate text-[8.5px] text-faint">{p.tags.slice(0, 3).join(' · ')}</div>
                    </div>
                    <DifficultyBadge difficulty={p.difficulty} />
                    <Badge tone={p.status === 'review' ? 'amber' : p.status === 'draft' ? 'neutral' : 'green'}>{statusLabel(p.status)}</Badge>
                    <span className="font-mono text-[9.5px] text-faint">{contestUseCount(p.id)}</span>
                    <span className="font-mono text-[8.5px] text-faint">{p.updatedAt ? relTime(p.updatedAt) : '—'}</span>
                    <ArrowUpRight className="h-3 w-3 text-faint" />
                  </Link>
                ))}
              </div>
              {filtered.length === 0 && (
                <div className="p-6">
                  <EmptyState icon={<FolderTree className="h-5 w-5" />} title="当前筛选没有题目" description="清除分类或标签筛选后再试。" />
                </div>
              )}
            </div>
          </div>
        </Panel>

        <div className="space-y-4 xl:col-span-4">
          <Panel className="p-4">
            <SectionTitle title="内容缺口" action={<span className="text-[10px] text-amber">需补齐</span>} />
            <div className="space-y-2">
              {algorithmCategories.map((c) => {
                const total = groups.find((g) => g.name === c.name)?.total ?? 0
                const hard = problems.filter((p) => p.category === c.name && p.difficulty === 'Hard').length
                const gaps: string[] = []
                if (total < 3) gaps.push(`仅 ${total} 题`)
                if (hard === 0) gaps.push('缺少 Hard')
                return gaps.length ? (
                  <div key={c.name} className="flex items-center gap-2 rounded-lg border border-line bg-ghost px-2.5 py-2">
                    <c.icon className="h-3.5 w-3.5 shrink-0 text-faint" />
                    <span className="min-w-0 flex-1 truncate text-[11px] text-muted">{c.name}</span>
                    <span className="shrink-0 text-[10px] text-amber">{gaps.join(' · ')}</span>
                  </div>
                ) : null
              })}
            </div>
            <Link to="/admin/problems?status=draft" className="mt-3 block text-center text-[10.5px] text-brand-300 hover:text-ink">查看待补充题目 →</Link>
          </Panel>

          <Panel className="p-4">
            <SectionTitle eyebrow="TAXONOMY / TAGS" title="热点标签" />
            <div className="flex flex-wrap gap-1.5">
              {tagCounts.slice(0, 24).map(([tag, count]) => (
                <button
                  key={tag}
                  onClick={() => setTagFilter(tagFilter === tag ? null : tag)}
                  className={cn(
                    'rounded-md border px-2 py-1 text-[9.5px] transition',
                    tagFilter === tag ? 'border-brand/40 bg-brand/[0.12] text-brand-300' : 'border-line text-muted hover:border-line-strong hover:text-ink',
                  )}
                >
                  {tag} <span className="ml-1 font-mono text-[8px] text-faint">{count}</span>
                </button>
              ))}
            </div>
            {tagFilter && (
              <button onClick={() => setTagFilter(null)} className="mt-2 text-[9px] text-brand-300 hover:text-ink">清除标签筛选</button>
            )}
          </Panel>

          <Panel className="p-4">
            <SectionTitle eyebrow="QUALITY / HEALTH" title="题库健康度" />
            <div className="space-y-2">
              {health.map((h) => (
                <div key={h.l} className="flex items-center justify-between rounded-lg border border-line bg-ghost px-2.5 py-2">
                  <span className="text-[10.5px] text-muted">{h.l}</span>
                  <span className={cn('font-mono text-[12px]', h.tone)}>{h.v}</span>
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber/15 bg-amber/[0.04] px-2.5 py-2 text-[9px] leading-4 text-muted">
              <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-amber" />
              5 道题目缺少官方题解，可在题目管理中补充或使用 AI 出题助手生成讲解草稿。
            </div>
          </Panel>

          <Panel className="p-4">
            <div className="mono-label mb-2">DIFFICULTY DISTRIBUTION</div>
            {(['Easy', 'Medium', 'Hard'] as Difficulty[]).map((d) => {
              const list = problems.filter((p) => p.difficulty === d)
              const pct = Math.round((list.length / problems.length) * 100)
              return (
                <div key={d} className="mb-2 last:mb-0">
                  <div className="mb-1 flex items-center justify-between text-[9.5px]">
                    <span className="text-muted">{difficultyMeta[d].cn} · {d}</span>
                    <span className="font-mono text-faint">{list.length} 题 · {pct}%</span>
                  </div>
                  <Progress value={pct} tone={d === 'Easy' ? 'green' : d === 'Medium' ? 'amber' : 'rose'} height="h-1.5" />
                </div>
              )
            })}
            <div className="mt-3 border-t border-line pt-2.5 font-mono text-[8.5px] text-faint">
              数据库样本 · {fmtNum(problems.reduce((s, p) => s + p.submissionCount, 0))} 次历史提交
            </div>
          </Panel>
        </div>
      </div>
    </div>
  )
}