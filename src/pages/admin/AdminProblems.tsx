import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Archive,
  ArrowUpRight,
  BadgeCheck,
  Download,
  Eye,
  FileCode2,
  Pencil,
  Plus,
  Search,
  Sparkles,
} from 'lucide-react'
import { useApp } from '../../lib/store'
import type { Difficulty, Example, Problem } from '../../lib/types'
import {
  cn,
  difficultyMeta,
  downloadText,
  fmtNum,
  relTime,
} from '../../lib/utils'
import { PageHeader, Panel, Progress } from '../../components/ui/Panel'
import { MetricsBand } from '../../components/admin/MetricsBand'
import { Badge, DifficultyBadge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Drawer } from '../../components/ui/Overlay'
import { Field, Input, Select, Textarea } from '../../components/ui/Form'
import { Tabs } from '../../components/ui/Tabs'

const categories = ['数组与字符串', '数据结构', '动态规划', '贪心', '图论', '搜索', '数学', '计算几何', '字符串算法', '高级算法']

interface ProblemForm {
  title: string
  titleEn: string
  difficulty: Difficulty
  category: string
  tags: string
  timeLimit: string
  memoryLimit: string
  status: 'published' | 'review' | 'draft'
  statement: string
  inputFormat: string
  outputFormat: string
  constraints: string
  hints: string
  editorial: string
  example1In: string
  example1Out: string
  example1Note: string
  example2In: string
  example2Out: string
}

const blankForm = (): ProblemForm => ({
  title: '',
  titleEn: '',
  difficulty: 'Medium',
  category: '数组与字符串',
  tags: '',
  timeLimit: '1 s',
  memoryLimit: '256 MB',
  status: 'review',
  statement: '',
  inputFormat: '',
  outputFormat: '',
  constraints: '',
  hints: '',
  editorial: '',
  example1In: '',
  example1Out: '',
  example1Note: '',
  example2In: '',
  example2Out: '',
})

const statusMeta: Record<string, { label: string; tone: 'green' | 'amber' | 'neutral' }> = {
  published: { label: '已发布', tone: 'green' },
  review: { label: '待审核', tone: 'amber' },
  draft: { label: '已下架', tone: 'neutral' },
}

export function AdminProblems() {
  const { problems, addProblem, updateProblem, toast } = useApp()
  const [query, setQuery] = useState('')
  const [difficulty, setDifficulty] = useState<'all' | Difficulty>('all')
  const [params] = useSearchParams()
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'review' | 'draft'>(() => {
    const value = params.get('status')
    return value === 'review' || value === 'draft' || value === 'published' ? value : 'all'
  })
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Problem | null>(null)
  const [form, setForm] = useState<ProblemForm>(blankForm())
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    const value = params.get('status')
    setStatusFilter(value === 'review' || value === 'draft' || value === 'published' ? value : 'all')
  }, [params])

  const statusOf = (p: Problem) => p.status ?? 'published'
  const counts = useMemo(
    () => ({
      all: problems.length,
      published: problems.filter((p) => statusOf(p) === 'published').length,
      review: problems.filter((p) => statusOf(p) === 'review').length,
      draft: problems.filter((p) => statusOf(p) === 'draft').length,
    }),
    [problems],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return problems.filter((p) => {
      if (difficulty !== 'all' && p.difficulty !== difficulty) return false
      if (statusFilter !== 'all' && statusOf(p) !== statusFilter) return false
      if (q && !`${p.id} ${p.title} ${p.titleEn} ${p.tags.join(' ')} ${p.category}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [problems, query, difficulty, statusFilter])

  const openCreate = () => {
    setEditing(null)
    setForm(blankForm())
    setErrors({})
    setOpen(true)
  }

  const openEdit = (p: Problem) => {
    setEditing(p)
    setForm({
      title: p.title,
      titleEn: p.titleEn,
      difficulty: p.difficulty,
      category: p.category,
      tags: p.tags.join(', '),
      timeLimit: p.timeLimit,
      memoryLimit: p.memoryLimit,
      status: (p.status ?? 'published') as ProblemForm['status'],
      statement: p.statement,
      inputFormat: p.inputFormat,
      outputFormat: p.outputFormat,
      constraints: p.constraints.join('\n'),
      hints: p.hints.join('\n'),
      editorial: p.editorial ?? '',
      example1In: p.examples[0]?.input ?? '',
      example1Out: p.examples[0]?.output ?? '',
      example1Note: p.examples[0]?.note ?? '',
      example2In: p.examples[1]?.input ?? '',
      example2Out: p.examples[1]?.output ?? '',
    })
    setErrors({})
    setOpen(true)
  }

  const patch = (updates: Partial<ProblemForm>) => setForm((prev) => ({ ...prev, ...updates }))

  const save = () => {
    const nextErrors: Record<string, string> = {}
    if (!form.title.trim()) nextErrors.title = '请填写题目名称'
    if (!form.statement.trim()) nextErrors.statement = '请填写题目描述'
    if (!form.example1In.trim() || !form.example1Out.trim()) nextErrors.examples = '至少填写一组输入与输出示例'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    const tags = form.tags.split(/[,，、]/).map((t) => t.trim()).filter(Boolean)
    const constraints = form.constraints.split('\n').map((t) => t.trim()).filter(Boolean)
    const hints = form.hints.split('\n').map((t) => t.trim()).filter(Boolean)
    const examples: Example[] = [
      { input: form.example1In, output: form.example1Out, note: form.example1Note || undefined },
    ]
    if (form.example2In.trim() && form.example2Out.trim()) {
      examples.push({ input: form.example2In, output: form.example2Out })
    }

    const base: Problem = {
      id: editing?.id ?? Math.max(1000, ...problems.map((p) => p.id)) + 1,
      slug: editing?.slug ?? `custom-${Date.now()}`,
      title: form.title.trim(),
      titleEn: form.titleEn.trim() || form.title.trim(),
      difficulty: form.difficulty,
      category: form.category,
      tags: tags.length ? tags : [form.category],
      acceptance: editing?.acceptance ?? 0,
      submissionCount: editing?.submissionCount ?? 0,
      solvedCount: editing?.solvedCount,
      timeLimit: form.timeLimit,
      memoryLimit: form.memoryLimit,
      statement: form.statement,
      inputFormat: form.inputFormat || '第一行包含一个整数 n。',
      outputFormat: form.outputFormat || '输出答案。',
      examples,
      constraints: constraints.length ? constraints : ['1 ≤ n ≤ 100000'],
      hints: hints.length ? hints : ['先从暴力解法开始，观察可优化的重复计算。', '尝试设计一个状态或数据结构来消除重复。', '检查边界条件与复杂度，确保在限制内完成。'],
      editorial: form.editorial || undefined,
      daily: editing?.daily,
      status: form.status,
      updatedAt: Date.now(),
    }

    if (editing) {
      updateProblem(base)
    } else {
      addProblem(base)
    }
    setOpen(false)
  }

  const publish = (p: Problem) => {
    updateProblem({ ...p, status: 'published', updatedAt: Date.now() })
    toast('success', '题目已发布', `#${p.id} ${p.title} 已同步到题库中心。`)
  }

  const archive = (p: Problem) => {
    updateProblem({ ...p, status: 'draft', updatedAt: Date.now() })
    toast('warning', '题目已下架', `#${p.id} ${p.title} 已从公开题库移除。`)
  }

  const exportProblems = () => {
    const header = '题号,标题,难度,分类,通过率,状态\n'
    const rows = filtered.map((p) => [`#${p.id}`, p.title, p.difficulty, p.category, `${p.acceptance}%`, statusMeta[statusOf(p)].label].join(',')).join('\n')
    downloadText('nexus-problems.csv', '﻿' + header + rows, 'text/csv;charset=utf-8')
    toast('success', '题目列表已导出', `共 ${filtered.length} 道题目。`)
  }

  return (
    <div>
      <PageHeader
        eyebrow="OPERATIONS / PROBLEMS"
        title="题目管理"
        description="创建与审核题目、配置评测限制与测试数据。发布后的题目会立即出现在在线题库。"
        actions={
          <>
            <Link to="/admin/ai-author"><Button variant="secondary" size="sm" className="h-9"><Sparkles className="h-3.5 w-3.5" /> AI 出题助手</Button></Link>
            <Button variant="secondary" size="sm" className="h-9" onClick={exportProblems}><Download className="h-3.5 w-3.5" /> 导出</Button>
            <Button variant="primary" size="sm" className="h-9" onClick={openCreate}><Plus className="h-3.5 w-3.5" /> 创建题目</Button>
          </>
        }
      />

      <Panel className="mb-4 p-4">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <div className="text-[12px] font-medium text-ink">题目流转</div>
            <div className="mt-0.5 text-[10.5px] text-faint">草稿 → 待审核 → 已发布。发布后选手端题库立即可见。</div>
          </div>
          <span className="text-[10.5px] text-faint">共 {counts.all} 道题</span>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {[
            { key: 'draft', label: '草稿 / 已下架', count: counts.draft, action: '查看草稿', tone: 'text-muted' },
            { key: 'review', label: '待审核', count: counts.review, action: '打开审核队列', tone: 'text-amber' },
            { key: 'published', label: '已发布', count: counts.published, action: '查看已发布', tone: 'text-green' },
          ].map((stage, i) => (
            <div key={stage.key} className="relative rounded-lg border border-line bg-ghost px-3 py-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-muted">{stage.label}</span>
                <span className={cn('font-display text-[22px] font-semibold leading-none', stage.tone)}>{stage.count}</span>
              </div>
              <button onClick={() => setStatusFilter(stage.key as typeof statusFilter)} className="mt-2 text-[10.5px] text-brand-300 hover:text-ink">{stage.action} →</button>
              {i < 2 && <span className="absolute -right-2 top-1/2 hidden -translate-y-1/2 text-faint sm:block">→</span>}
            </div>
          ))}
        </div>
      </Panel>

      <MetricsBand
        items={[
          { label: '全部题目', value: counts.all, sub: 'PROBLEM BANK' },
          { label: '已发布', value: counts.published, sub: 'PUBLISHED' },
          { label: '待审核', value: counts.review, sub: 'IN REVIEW' },
          { label: '已下架', value: counts.draft, sub: 'ARCHIVED' },
        ]}
      />

      <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <Tabs
          tabs={[
            { key: 'all', label: '全部', count: counts.all },
            { key: 'published', label: '已发布', count: counts.published },
            { key: 'review', label: '待审核', count: counts.review },
            { key: 'draft', label: '已下架', count: counts.draft },
          ]}
          value={statusFilter}
          onChange={(v) => setStatusFilter(v as typeof statusFilter)}
        />
        <div className="flex flex-1 items-center gap-2 xl:max-w-[460px]">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="搜索题号、标题或标签…" className="h-9 pl-8 text-[11.5px]" />
          </div>
          <Select value={difficulty} onChange={(e) => setDifficulty(e.target.value as typeof difficulty)} className="h-9 w-[110px] text-[11.5px]" aria-label="难度">
            <option value="all">全部难度</option>
            <option value="Easy">简单</option>
            <option value="Medium">中等</option>
            <option value="Hard">困难</option>
          </Select>
        </div>
      </div>

      <Panel className="overflow-hidden">
        <div className="overflow-x-auto">
          <div className="min-w-[980px]">
            <div className="grid grid-cols-[64px_minmax(0,1fr)_130px_80px_90px_80px_90px_120px] items-center gap-3 border-b border-line bg-white/[0.015] px-4 py-2.5">
              {['题号', '题目', '分类 / 标签', '难度', '通过率', '状态', '更新时间', '操作'].map((h) => <span key={h} className="table-head">{h}</span>)}
            </div>
            <div className="divide-y divide-line">
              {filtered.map((p) => {
                const st = statusMeta[statusOf(p)]
                return (
                  <div key={p.id} className="grid grid-cols-[64px_minmax(0,1fr)_130px_80px_90px_80px_90px_120px] items-center gap-3 px-4 py-3 transition hover:bg-ghost-strong">
                    <span className="font-mono text-[10px] text-faint">#{p.id}</span>
                    <div className="min-w-0">
                      <div className="truncate text-[12px] font-medium text-ink">{p.title}</div>
                      <div className="mt-0.5 truncate font-mono text-[8.5px] text-faint">{p.titleEn}</div>
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-[10px] text-muted">{p.category}</div>
                      <div className="mt-0.5 truncate text-[8.5px] text-faint">{p.tags.slice(0, 2).join(' / ')}</div>
                    </div>
                    <DifficultyBadge difficulty={p.difficulty} />
                    <div className="flex items-center gap-1.5">
                      <Progress value={p.acceptance} tone={p.acceptance > 50 ? 'green' : p.acceptance > 30 ? 'amber' : 'rose'} height="h-1" className="flex-1" />
                      <span className="font-mono text-[9px] text-faint">{p.acceptance}%</span>
                    </div>
                    <Badge tone={st.tone}>{st.label}</Badge>
                    <span className="font-mono text-[8.5px] text-faint">{p.updatedAt ? relTime(p.updatedAt) : '—'}</span>
                    <div className="flex items-center gap-1">
                      {statusOf(p) !== 'published' && (
                        <button onClick={() => publish(p)} className="rounded-md border border-green/20 bg-green/[0.06] p-1.5 text-green transition hover:bg-green/[0.12]" title="发布题目">
                          <BadgeCheck className="h-3 w-3" />
                        </button>
                      )}
                      {statusOf(p) === 'published' && (
                        <button onClick={() => archive(p)} className="rounded-md border border-line-strong p-1.5 text-faint transition hover:text-rose" title="下架题目">
                          <Archive className="h-3 w-3" />
                        </button>
                      )}
                      <button onClick={() => openEdit(p)} className="rounded-md border border-line-strong p-1.5 text-muted transition hover:text-ink" title="编辑题目">
                        <Pencil className="h-3 w-3" />
                      </button>
                      <Link to={`/problems/${p.id}`} className="rounded-md border border-line-strong p-1.5 text-muted transition hover:text-ink" title="预览题目">
                        <Eye className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>
                )
              })}
              {filtered.length === 0 && <div className="px-4 py-14 text-center text-[11px] text-faint">没有匹配的题目。</div>}
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between border-t border-line bg-white/[0.015] px-4 py-2.5 font-mono text-[8.5px] text-faint">
          <span>{filtered.length} / {problems.length} 道题目</span>
          <span>发布后同步至选手端题库</span>
        </div>
      </Panel>

      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        size="xl"
        title={editing ? `编辑题目 · #${editing.id}` : '创建题目'}
        description={editing ? editing.title : '配置题面、输入输出、测试示例与评测限制。'}
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>取消</Button>
            <Button variant="primary" onClick={save}>{editing ? '保存修改' : '保存题目'}</Button>
          </>
        }
      >
        <div className="space-y-4 p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="题目名称" required error={errors.title}>
              <Input value={form.title} onChange={(e) => patch({ title: e.target.value })} placeholder="例如：环形房屋打劫" />
            </Field>
            <Field label="英文名">
              <Input value={form.titleEn} onChange={(e) => patch({ titleEn: e.target.value })} placeholder="House Robber II" />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Field label="难度">
              <Select value={form.difficulty} onChange={(e) => patch({ difficulty: e.target.value as Difficulty })}>
                <option value="Easy">简单</option>
                <option value="Medium">中等</option>
                <option value="Hard">困难</option>
              </Select>
            </Field>
            <Field label="分类">
              <Select value={form.category} onChange={(e) => patch({ category: e.target.value })}>
                {categories.map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
            </Field>
            <Field label="状态">
              <Select value={form.status} onChange={(e) => patch({ status: e.target.value as ProblemForm['status'] })}>
                <option value="review">待审核</option>
                <option value="published">直接发布</option>
                <option value="draft">草稿 / 下架</option>
              </Select>
            </Field>
            <Field label="标签" hint="用逗号分隔">
              <Input value={form.tags} onChange={(e) => patch({ tags: e.target.value })} placeholder="动态规划, 环形" />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="时间限制">
              <Input value={form.timeLimit} onChange={(e) => patch({ timeLimit: e.target.value })} placeholder="1 s" />
            </Field>
            <Field label="内存限制">
              <Input value={form.memoryLimit} onChange={(e) => patch({ memoryLimit: e.target.value })} placeholder="256 MB" />
            </Field>
          </div>

          <Field label="题目描述" required error={errors.statement}>
            <Textarea value={form.statement} onChange={(e) => patch({ statement: e.target.value })} className="min-h-[120px]" placeholder="描述题意、输入规模与输出要求…" />
          </Field>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="输入格式">
              <Textarea value={form.inputFormat} onChange={(e) => patch({ inputFormat: e.target.value })} className="min-h-[72px]" />
            </Field>
            <Field label="输出格式">
              <Textarea value={form.outputFormat} onChange={(e) => patch({ outputFormat: e.target.value })} className="min-h-[72px]" />
            </Field>
          </div>

          <Field label="示例 1" error={errors.examples}>
            <div className="grid grid-cols-2 gap-2">
              <Textarea value={form.example1In} onChange={(e) => patch({ example1In: e.target.value })} className="min-h-[72px] bg-[#0A1120] font-mono text-[11px]" placeholder="输入" />
              <Textarea value={form.example1Out} onChange={(e) => patch({ example1Out: e.target.value })} className="min-h-[72px] bg-[#0A1120] font-mono text-[11px]" placeholder="输出" />
            </div>
          </Field>
          <Field label="示例 1 说明">
            <Input value={form.example1Note} onChange={(e) => patch({ example1Note: e.target.value })} placeholder="可选" />
          </Field>

          <Field label="示例 2（可选）">
            <div className="grid grid-cols-2 gap-2">
              <Textarea value={form.example2In} onChange={(e) => patch({ example2In: e.target.value })} className="min-h-[72px] bg-[#0A1120] font-mono text-[11px]" placeholder="输入" />
              <Textarea value={form.example2Out} onChange={(e) => patch({ example2Out: e.target.value })} className="min-h-[72px] bg-[#0A1120] font-mono text-[11px]" placeholder="输出" />
            </div>
          </Field>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="约束条件" hint="每行一条">
              <Textarea value={form.constraints} onChange={(e) => patch({ constraints: e.target.value })} className="min-h-[90px] font-mono text-[11px]" placeholder={'1 ≤ n ≤ 100000\n0 ≤ a[i] ≤ 10⁹'} />
            </Field>
            <Field label="分层提示" hint="每行一层，最多三层">
              <Textarea value={form.hints} onChange={(e) => patch({ hints: e.target.value })} className="min-h-[90px] text-[11px]" />
            </Field>
          </div>

          <Field label="官方题解（可选）">
            <Textarea value={form.editorial} onChange={(e) => patch({ editorial: e.target.value })} className="min-h-[100px]" placeholder="支持 Markdown 风格的段落与行内代码。" />
          </Field>

          <div className="flex items-start gap-2 rounded-lg border border-amber/15 bg-amber/[0.04] px-3 py-2.5 text-[10px] leading-5 text-muted">
            <FileCode2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber" />
            演示环境：题目保存后写入当前会话。测试数据上传与真实判题尚未接入，评测使用前端模拟器。
          </div>
        </div>
      </Drawer>
    </div>
  )
}