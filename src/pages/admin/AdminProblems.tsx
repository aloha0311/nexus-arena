import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Archive,
  BadgeCheck,
  Check,
  Download,
  Eye,
  FileArchive,
  FileCode2,
  Flag,
  Lock,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Upload,
  X,
} from 'lucide-react'
import { useApp } from '../../lib/store'
import type { Difficulty, Example, Problem, ProblemStatus } from '../../lib/types'
import { cn, downloadText, fmtNum, relTime } from '../../lib/utils'
import { PageHeader, Panel, SectionTitle } from '../../components/ui/Panel'
import { Badge, DifficultyBadge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Field, Input, Select, Textarea } from '../../components/ui/Form'
import { Tabs } from '../../components/ui/Tabs'
import { Modal } from '../../components/ui/Overlay'
import { Markdown } from '../../components/ui/Markdown'
import { KindSwitch, type ContestKind } from '../../components/admin/KindSwitch'
import { algorithmCategories, categoryByName, coreAlgorithmOf } from '../../lib/algorithms'
import {
  importPreviewRows,
  problemStatusLabel,
  problemStatusTone,
  statusOfProblem,
} from '../../lib/teacher'

const categories = algorithmCategories.map(({ name }) => name)

const emptyForm = () => ({
  title: '',
  category: categories[0],
  difficulty: 'Medium' as Difficulty,
  tags: '',
  timeLimit: '1000 ms',
  memoryLimit: '256 MB',
  statement: '',
  inputFormat: '',
  outputFormat: '',
  constraints: '',
  hints: '',
  exampleIn: '',
  exampleOut: '',
  exampleNote: '',
  totalPoints: 100,
  subtasks: '',
  status: 'draft' as ProblemStatus,
  visibleToStudents: true,
})

type FormState = ReturnType<typeof emptyForm>

export function AdminProblems() {
  const { problems, saveProblem, submitProblemReview, reviewProblem, unpublishProblem, setProblemVisibility, toast, can, teacher } = useApp()
  const [params, setParams] = useSearchParams()
  const [kind, setKind] = useState<ContestKind>('oj')
  const [statusFilter, setStatusFilter] = useState<'all' | ProblemStatus>('all')
  const [difficulty, setDifficulty] = useState<'all' | Difficulty>('all')
  const [category, setCategory] = useState('all')
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState<Problem | null>(null)
  const [editorOpen, setEditorOpen] = useState(false)
  const [reviewing, setReviewing] = useState<Problem | null>(null)
  const [returnOpen, setReturnOpen] = useState(false)
  const [returnNote, setReturnNote] = useState('')

  useEffect(() => {
    const value = params.get('status')
    if (value === 'review' || value === 'draft' || value === 'published' || value === 'archived') setStatusFilter(value)
    if (params.get('create') === '1') {
      setEditing(null)
      setEditorOpen(true)
      setParams({}, { replace: true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params])

  const counts = useMemo(() => {
    const base: Record<'all' | ProblemStatus, number> = { all: problems.length, draft: 0, review: 0, published: 0, archived: 0 }
    problems.forEach((p) => { base[statusOfProblem(p)] += 1 })
    return base
  }, [problems])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = problems.filter((p) => {
      if (statusFilter !== 'all' && statusOfProblem(p) !== statusFilter) return false
      if (difficulty !== 'all' && p.difficulty !== difficulty) return false
      if (category !== 'all' && p.category !== category) return false
      if (q && !`${p.id} ${p.title} ${p.category} ${p.tags.join(' ')}`.toLowerCase().includes(q)) return false
      return true
    })
    return [...list].sort((a, b) => {
      const am = teacher.role === 'super' || a.createdBy === teacher.id ? 1 : 0
      const bm = teacher.role === 'super' || b.createdBy === teacher.id ? 1 : 0
      return bm - am
    })
  }, [problems, statusFilter, difficulty, category, query, teacher.id, teacher.role])

  const exportProblems = () => {
    const header = '题号,题目,难度,分类,标签,所属题库,状态\n'
    const rows = filtered
      .map((p) => [p.id, p.title, p.difficulty, p.category, p.tags.join(' / '), problemStatusLabel[statusOfProblem(p)], (p.visibleToStudents ?? true) ? '可见' : '不可见'].join(','))
      .join('\n')
    downloadText('problems.csv', '﻿' + header + rows, 'text/csv;charset=utf-8')
    toast('success', '题目列表已导出', `共 ${filtered.length} 道题目。`)
  }

  return (
    <div>
      <PageHeader
        eyebrow="题目管理"
        title="题目管理"
        actions={
          kind === 'oj' ? (
            <>
              <Button variant="secondary" size="sm" className="h-9" onClick={exportProblems}>
                <Download className="h-3.5 w-3.5" /> 导出
              </Button>
              <Button
                variant="primary"
                size="sm"
                className="h-9"
                onClick={() => {
                  setEditing(null)
                  setEditorOpen(true)
                }}
              >
                <Plus className="h-3.5 w-3.5" /> 创建题目
              </Button>
            </>
          ) : undefined
        }
      />

      <KindSwitch
        className="mb-4"
        value={kind}
        onChange={(next) => setKind(next)}
        labels={{ oj: 'OJ 题目', ctf: 'CTF 题目' }}
      />

      {kind === 'ctf' ? (
        <CtfProblemPanel />
      ) : (
        <>
      <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <Tabs
          tabs={[
            { key: 'all', label: '全部', count: counts.all },
            { key: 'published', label: '已发布', count: counts.published },
            { key: 'review', label: '待审核', count: counts.review },
            { key: 'draft', label: '草稿', count: counts.draft },
            { key: 'archived', label: '已下架', count: counts.archived },
          ]}
          value={statusFilter}
          onChange={(v) => setStatusFilter(v as typeof statusFilter)}
        />
        <div className="flex flex-1 flex-wrap items-center gap-2 xl:max-w-[640px]">
          <div className="relative min-w-[180px] flex-1">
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

      <div role="group" aria-label="算法分类" className="mb-4 flex flex-wrap gap-2">
        {[{ name: 'all', description: '全部算法分类', icon: null }, ...algorithmCategories].map(({ name, description, icon: Icon }) => (
          <button
            key={name}
            type="button"
            onClick={() => setCategory(name)}
            aria-pressed={category === name}
            title={description}
            className={cn(
              'flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] transition',
              category === name ? 'border-brand/35 bg-brand/[0.12] text-brand-300' : 'border-line text-muted hover:border-line-strong hover:text-ink',
            )}
          >
            {Icon && <Icon className="h-3.5 w-3.5" />}
            {name === 'all' ? '全部' : name}
            {name !== 'all' && <span className="font-mono text-[9.5px] text-faint">{problems.filter((p) => p.category === name).length}</span>}
          </button>
        ))}
      </div>

      <Panel className="overflow-hidden">
        <div className="overflow-x-auto">
          <div className="min-w-[980px]">
            <div className="grid grid-cols-[64px_minmax(0,1fr)_80px_200px_80px_90px_264px] items-center gap-3 border-b border-line bg-ghost px-4 py-2.5">
              {['编号', '题目', '难度', '核心算法 / 知识点', '学生可见', '状态', '操作'].map((h) => (
                <span key={h} className="table-head">{h}</span>
              ))}
            </div>
            <div className="divide-y divide-line">
              {filtered.map((p, index) => {
                const status = statusOfProblem(p)
                const mine = teacher.role === 'super' || p.createdBy === teacher.id
                return (
                  <Fragment key={p.id}>
                  {index === 0 && mine && (
                    <div className="flex items-center gap-2 bg-ghost px-4 py-2 text-[10.5px] font-medium text-muted">
                      <span className="h-1.5 w-1.5 rounded-full bg-brand" /> 我有权限的题目
                    </div>
                  )}
                  {index === 0 && !mine && (
                    <div className="flex items-center gap-2 bg-ghost px-4 py-2 text-[10.5px] font-medium text-faint">
                      <span className="h-1.5 w-1.5 rounded-full bg-line-strong" /> 其他题目 · 只读
                    </div>
                  )}
                  <div className="grid grid-cols-[64px_minmax(0,1fr)_80px_200px_80px_90px_264px] items-center gap-3 px-4 py-3 transition hover:bg-ghost-strong">
                    <span className="font-mono text-[10.5px] text-faint">#{p.id}</span>
                    <div className="min-w-0">
                      <div className="truncate text-[12px] font-medium text-ink">{p.title}</div>
                      <div className="mt-0.5 truncate text-[9.5px] text-faint">
                        {p.reviewNote ? `退回原因：${p.reviewNote}` : `${p.submissionCount ? `提交 ${fmtNum(p.submissionCount)}` : '暂无提交'} · ${relTime(p.updatedAt ?? Date.now())}`}
                      </div>
                    </div>
                    <DifficultyBadge difficulty={p.difficulty} />
                    <div className="flex min-w-0 flex-wrap items-center gap-1">
                      {(() => {
                        const meta = categoryByName(p.category)
                        const Icon = meta.icon
                        return (
                          <>
                            <span className="inline-flex items-center gap-1 rounded border border-line bg-ghost px-1.5 py-0.5 text-[10.5px] text-ink" title={meta.description}>
                              <Icon className="h-3 w-3 text-brand-300" />
                              {coreAlgorithmOf(p.category, p.tags)}
                            </span>
                            {p.tags.slice(1, 2).map((tag) => (
                              <span key={tag} className="rounded border border-line px-1.5 py-0.5 text-[10px] text-muted" title={tag}>{tag}</span>
                            ))}
                            {p.tags.length > 2 && (
                              <span className="rounded px-1 py-0.5 text-[10px] text-faint">+{p.tags.length - 2}</span>
                            )}
                          </>
                        )
                      })()}
                    </div>
                    <button
                      onClick={() => setProblemVisibility(p.id, !(p.visibleToStudents ?? true))}
                      disabled={status !== 'published'}
                      className={
                        status !== 'published'
                          ? 'cursor-not-allowed text-left text-[10.5px] text-faint/60'
                          : (p.visibleToStudents ?? true)
                            ? 'text-left text-[10.5px] text-green'
                            : 'text-left text-[10.5px] text-faint'
                      }
                      title={status !== 'published' ? '发布后才能设置学生端可见性' : '点击切换学生端可见性'}
                    >
                      {status !== 'published' ? '未发布' : (p.visibleToStudents ?? true) ? '可见' : '不可见'}
                    </button>
                    <Badge tone={problemStatusTone[status]}>{problemStatusLabel[status]}</Badge>
                    <div className="flex flex-nowrap items-center gap-1 whitespace-nowrap [&>*]:shrink-0">
                      {!mine && <span className="mr-1 text-[9.5px] text-faint">只读</span>}
                      {can('problem.review') && status !== 'published' && (
                        <button onClick={() => setReviewing(p)} className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-green/25 bg-green/[0.06] px-2 py-1 text-[10.5px] text-green transition hover:bg-green/[0.12]" title={status === 'review' ? '审核题目' : '预览与发布'}>
                          <BadgeCheck className="h-3 w-3" /> {status === 'review' ? '审核' : '预览与发布'}
                        </button>
                      )}
                      {can('problem.review') && status === 'published' && (
                        <button onClick={() => unpublishProblem(p.id)} className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-line-strong px-2 py-1 text-[10.5px] text-faint transition hover:text-rose" title="下架题目">
                          <Archive className="h-3 w-3" /> 下架题目
                        </button>
                      )}
                      {mine && can('problem.edit') && (
                        <button onClick={() => { setEditing(p); setEditorOpen(true) }} className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-line-strong px-2 py-1 text-[10.5px] text-muted transition hover:text-ink" title="编辑题目">
                          <Pencil className="h-3 w-3" /> 编辑题目
                        </button>
                      )}
                      <Link to={`/problems/${p.id}?from=admin`} className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-line-strong px-2 py-1 text-[10.5px] text-muted transition hover:text-ink" title="选手端预览">
                        <Eye className="h-3 w-3" /> 选手端预览
                      </Link>
                    </div>
                  </div>
                  </Fragment>
                )
              })}
              {filtered.length === 0 && <div className="px-4 py-14 text-center text-[11.5px] text-faint">没有匹配的题目。</div>}
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between border-t border-line bg-ghost px-4 py-2.5 text-[10.5px] text-faint">
          <span>{filtered.length} / {problems.length} 道题目</span>
          <span>只有已发布题目会出现在学生端题库中心</span>
        </div>
      </Panel>

      {editorOpen && (
        <ProblemEditor
          open
          problem={editing}
          onClose={() => setEditorOpen(false)}
          onSave={(problem, submit) => {
            saveProblem(problem)
            if (submit) submitProblemReview(problem.id)
            setEditorOpen(false)
          }}
        />
      )}

      <ProblemReviewDrawer
        problem={reviewing}
        onClose={() => setReviewing(null)}
        onApprove={(p) => {
          reviewProblem(p.id, true)
          setReviewing(null)
        }}
        onReturn={() => {
          setReturnNote('')
          setReturnOpen(true)
        }}
      />

      <Modal
        open={returnOpen}
        onClose={() => setReturnOpen(false)}
        size="sm"
        title="退回题目"
        description={reviewing?.title}
        footer={
          <>
            <Button variant="ghost" onClick={() => setReturnOpen(false)}>取消</Button>
            <Button
              variant="danger"
              onClick={() => {
                if (!reviewing) return
                if (!returnNote.trim()) {
                  toast('warning', '请填写退回原因', '创建人需要知道需要修改哪里。')
                  return
                }
                reviewProblem(reviewing.id, false, returnNote.trim())
                setReturnOpen(false)
                setReviewing(null)
              }}
            >
              退回并通知创建人
            </Button>
          </>
        }
      >
        <Field label="退回原因" required hint="退回后题目回到草稿状态，并保留审核原因。">
          <Textarea value={returnNote} onChange={(e) => setReturnNote(e.target.value)} className="min-h-[96px]" placeholder="例如：样例 2 的输出与题面描述不一致，请核对。" />
        </Field>
      </Modal>
        </>
      )}
    </div>
  )
}

/** CTF 题目：与 OJ 并列的类别，一期只展示预留能力。 */
function CtfProblemPanel() {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start gap-2 rounded-xl border border-amber/25 bg-amber/[0.05] px-3.5 py-2.5 text-[11.5px] leading-6 text-amber">
        <Lock className="mt-1 h-4 w-4 shrink-0" />
        <span>
          CTF 题目与 OJ 题目为并列的题目类型。一期预留题目分类、附件与 Flag 字段，附件分发、动态 Flag、队伍隔离与靶场将在二期开放。
        </span>
      </div>
      <Panel className="p-4 sm:p-5">
        <div className="mb-3 text-[12.5px] font-semibold text-ink">已预留的题目能力</div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {[
            { l: '题目类型', d: '题目模型预留 CTF 分类，列表与审核流程可与 OJ 复用。' },
            { l: '附件与文件', d: '预留附件上传与分发字段，二期接入对象存储。' },
            { l: 'Flag 校验', d: '预留动态 Flag 与提交校验流程。' },
            { l: '队伍隔离', d: '与 CTF 赛事团队规则共用，二期接入靶场。' },
          ].map((item) => (
            <div key={item.l} className="rounded-lg border border-line bg-ghost px-3 py-2.5">
              <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-ink">
                <Flag className="h-3.5 w-3.5 text-brand" /> {item.l}
              </div>
              <p className="mt-1 text-[10.5px] leading-5 text-muted">{item.d}</p>
            </div>
          ))}
        </div>
      </Panel>
      <Panel className="flex items-center gap-3 p-4 text-[11.5px] text-muted">
        <Button variant="secondary" size="sm" className="h-8" disabled>
          <Plus className="h-3.5 w-3.5" /> 创建 CTF 题目
        </Button>
        二期开放后，可在此创建题目、上传附件并配置 Flag。
      </Panel>
    </div>
  )
}

const tabsOfEditor = ['基本信息', '题面内容', '判题数据'] as const

function ProblemEditor({
  open,
  problem,
  onClose,
  onSave,
}: {
  open: boolean
  problem: Problem | null
  onClose: () => void
  onSave: (problem: Problem, submit: boolean) => void
}) {
  const { problems, toast } = useApp()
  const [importMode, setImportMode] = useState(false)
  const [form, setForm] = useState<FormState>(() =>
    problem
      ? {
          title: problem.title,
          category: problem.category,
          difficulty: problem.difficulty,
          tags: problem.tags.join(', '),
          timeLimit: problem.timeLimit,
          memoryLimit: problem.memoryLimit,
          statement: problem.statement,
          inputFormat: problem.inputFormat,
          outputFormat: problem.outputFormat,
          constraints: problem.constraints.join('\n'),
          hints: problem.hints.join('\n'),
          exampleIn: problem.examples[0]?.input ?? '',
          exampleOut: problem.examples[0]?.output ?? '',
          exampleNote: problem.examples[0]?.note ?? '',
          totalPoints: 100,
          subtasks: '子任务 1 · 30 分 · 测试点 1–4\n子任务 2 · 30 分 · 测试点 5–8\n子任务 3 · 40 分 · 测试点 9–12',
          status: statusOfProblem(problem),
          visibleToStudents: problem.visibleToStudents ?? true,
        }
      : emptyForm(),
  )
  const [tab, setTab] = useState(0)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const patch = (updates: Partial<FormState>) => setForm((prev) => ({ ...prev, ...updates }))

  const build = (status: ProblemStatus): Problem => ({
    id: problem?.id ?? Math.max(1000, ...problems.map((p) => p.id)) + 1,
    slug: problem?.slug ?? `custom-${Date.now()}`,
    title: form.title.trim(),
    titleEn: problem?.titleEn ?? form.title.trim(),
    difficulty: form.difficulty,
    category: form.category,
    tags: form.tags.split(/[,，、]/).map((t) => t.trim()).filter(Boolean),
    acceptance: problem?.acceptance ?? 0,
    submissionCount: problem?.submissionCount ?? 0,
    timeLimit: form.timeLimit,
    memoryLimit: form.memoryLimit,
    statement: form.statement,
    inputFormat: form.inputFormat || '第一行包含一个整数 n。',
    outputFormat: form.outputFormat || '输出答案。',
    examples: [{ input: form.exampleIn, output: form.exampleOut, note: form.exampleNote || undefined }] as Example[],
    constraints: form.constraints.split('\n').map((s) => s.trim()).filter(Boolean),
    hints: form.hints.split('\n').map((s) => s.trim()).filter(Boolean),
    editorial: problem?.editorial,
    daily: problem?.daily,
    status,
    visibleToStudents: form.visibleToStudents,
    version: problem?.version,
    updatedAt: Date.now(),
    reviewNote: status === 'review' ? undefined : problem?.reviewNote,
  })

  const save = (submit: boolean) => {
    const next: Record<string, string> = {}
    if (!form.title.trim()) next.title = '请填写题目名称'
    if (!form.statement.trim()) next.statement = '请填写题目描述'
    if (!form.exampleIn.trim() || !form.exampleOut.trim()) next.examples = '至少填写一组样例输入与输出'
    setErrors(next)
    if (Object.keys(next).length) {
      if (next.title) setTab(0)
      else setTab(1)
      return
    }
    const finalProblem = build(submit ? 'review' : form.status === 'published' ? 'review' : form.status)

    if (submit) {
      // 提交审核前必须补齐题面与样例
      onSave(finalProblem, true)
      toast('success', '已提交审核', '具有审核权限的管理员会在「待审核」中看到这道题。')
      return
    }
    onSave(finalProblem, false)
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="xl"
      title={problem ? `编辑题目 · #${problem.id}` : '创建题目'}
      description={problem ? problem.title : '手动创建或批量导入 OJ 题目，保存草稿后再提交审核。'}
      footer={
        importMode ? (
          <Button variant="ghost" onClick={onClose}>关闭</Button>
        ) : (
          <>
            <Button variant="ghost" onClick={onClose}>取消</Button>
            <Button variant="secondary" onClick={() => save(false)}>保存草稿</Button>
            <Button variant="primary" onClick={() => save(true)}>提交审核</Button>
          </>
        )
      }
    >
      {!problem && (
        <div className="mb-4 inline-flex items-center gap-1 rounded-xl border border-line bg-surface/60 p-1">
          {[
            { key: false, label: '手动填写' },
            { key: true, label: '批量导入' },
          ].map((item) => (
            <button
              key={String(item.key)}
              onClick={() => setImportMode(item.key)}
              className={
                importMode === item.key
                  ? 'rounded-lg bg-ghost-strong px-3 py-1.5 text-xs text-ink shadow-sm'
                  : 'rounded-lg px-3 py-1.5 text-xs text-muted hover:text-ink'
              }
            >
              {item.label}
            </button>
          ))}
        </div>
      )}

      {importMode && !problem ? (
        <ImportPanel onDone={() => { onClose() }} />
      ) : (
      <div className="space-y-4">
        <Tabs
          tabs={tabsOfEditor.map((label, i) => ({ key: String(i), label }))}
          value={String(tab)}
          onChange={(v) => setTab(Number(v))}
        />

        {tab === 0 && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="题目名称" required error={errors.title}>
                <Input value={form.title} onChange={(e) => patch({ title: e.target.value })} placeholder="例如：区间合并" />
              </Field>
              <Field label="题目编号" hint="系统自动分配">
                <Input value={problem ? String(problem.id) : '保存后自动分配'} readOnly />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Field label="核心算法">
                <Select value={form.category} onChange={(e) => patch({ category: e.target.value })}>
                  {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                </Select>
              </Field>
              <Field label="难度" hint="当前由教师设定；后续接入真实提交数据后再评估动态调整">
                <Select value={form.difficulty} onChange={(e) => patch({ difficulty: e.target.value as Difficulty })}>
                  <option value="Easy">简单</option>
                  <option value="Medium">中等</option>
                  <option value="Hard">困难</option>
                </Select>
              </Field>
              <Field label="时间限制">
                <Input value={form.timeLimit} onChange={(e) => patch({ timeLimit: e.target.value })} />
              </Field>
              <Field label="内存限制">
                <Input value={form.memoryLimit} onChange={(e) => patch({ memoryLimit: e.target.value })} />
              </Field>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="知识点" hint="用逗号分隔，用于题目分类与按方向推荐">
                <Input value={form.tags} onChange={(e) => patch({ tags: e.target.value })} placeholder="双指针, 单调栈" />
              </Field>
              <Field label="学生端可见" hint="可随时在题目列表中修改">
                <label className="flex h-[38px] cursor-pointer items-center gap-2 rounded-xl border border-line-strong px-3.5 text-[12px] text-muted">
                  <input
                    type="checkbox"
                    className="h-3.5 w-3.5 accent-[rgb(var(--brand))]"
                    checked={form.visibleToStudents}
                    onChange={(e) => patch({ visibleToStudents: e.target.checked })}
                  />
                  对学生可见，可在学生端题库中心查看与练习
                </label>
              </Field>
            </div>
            <Field label="题目描述" required error={errors.statement}>
              <Textarea value={form.statement} onChange={(e) => patch({ statement: e.target.value })} className="min-h-[120px]" placeholder="描述题意、输入规模与输出要求…" />
            </Field>
          </div>
        )}

        {tab === 1 && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="输入格式">
                <Textarea value={form.inputFormat} onChange={(e) => patch({ inputFormat: e.target.value })} className="min-h-[76px]" />
              </Field>
              <Field label="输出格式">
                <Textarea value={form.outputFormat} onChange={(e) => patch({ outputFormat: e.target.value })} className="min-h-[76px]" />
              </Field>
            </div>
            <Field label="样例输入 / 输出" error={errors.examples}>
              <div className="grid grid-cols-2 gap-2">
                <Textarea value={form.exampleIn} onChange={(e) => patch({ exampleIn: e.target.value })} className="min-h-[80px] font-mono text-[11px]" placeholder="输入" />
                <Textarea value={form.exampleOut} onChange={(e) => patch({ exampleOut: e.target.value })} className="min-h-[80px] font-mono text-[11px]" placeholder="输出" />
              </div>
            </Field>
            <Field label="样例说明">
              <Input value={form.exampleNote} onChange={(e) => patch({ exampleNote: e.target.value })} placeholder="可选" />
            </Field>
            <Field label="数据范围" hint="每行一条">
              <Textarea value={form.constraints} onChange={(e) => patch({ constraints: e.target.value })} className="min-h-[76px] font-mono text-[11px]" placeholder={'1 ≤ n ≤ 100000\n0 ≤ a[i] ≤ 10⁹'} />
            </Field>
            <Field label="提示信息" hint="每行一条，最多三层">
              <Textarea value={form.hints} onChange={(e) => patch({ hints: e.target.value })} className="min-h-[76px] text-[11px]" />
            </Field>
          </div>
        )}

        {tab === 2 && (
          <div className="space-y-3">
            <div className="rounded-xl border border-line p-3.5">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11.5px] font-medium text-ink">测试数据</span>
                <span className="text-[10px] text-faint">演示环境不上传真实文件</span>
              </div>
              <div className="flex items-center gap-2 rounded-lg border border-dashed border-line-strong bg-ghost px-3 py-4 text-[11px] text-muted">
                <FileArchive className="h-4 w-4 text-faint" />
                将 ZIP 拖入此处，或
                <button className="text-brand hover:underline" onClick={() => toast('info', '演示环境', '真实上传接入对象存储后再启用。')}>选择文件</button>
                <span className="text-faint">（.zip，包含 input/ 与 output/ 目录）</span>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2 text-[10px] text-faint">
                <div className="rounded border border-line bg-ghost px-2 py-1.5">测试点 12 组</div>
                <div className="rounded border border-line bg-ghost px-2 py-1.5">参考答案 C（GCC）</div>
                <div className="rounded border border-line bg-ghost px-2 py-1.5">SPJ 未启用</div>
              </div>
            </div>

            <div className="rounded-xl border border-line p-3.5">
              <div className="mb-2 text-[11.5px] font-medium text-ink">IOI 子任务与分值</div>
              <p className="mb-2 text-[10.5px] leading-5 text-muted">
                如果题目用于 IOI 赛制赛事，需要配置子任务。子任务内全部测试点通过才能获得该子任务全部分值。
              </p>
              <div className="grid grid-cols-2 gap-3">
                <Field label="题目总分">
                  <Input type="number" min={1} value={form.totalPoints} onChange={(e) => patch({ totalPoints: Number(e.target.value) })} />
                </Field>
                <Field label="子任务分值合计">
                  <Input value={form.subtasks.split('\n').reduce((sum, line) => sum + (Number(line.match(/(\d+)\s*分/)?.[1]) || 0), 0)} readOnly />
                </Field>
              </div>
              <Field label="子任务配置" hint="每行：子任务名称 · 分值 · 测试点范围" className="mt-3">
                <Textarea value={form.subtasks} onChange={(e) => patch({ subtasks: e.target.value })} className="min-h-[96px] font-mono text-[11px]" />
              </Field>
            </div>

            <div className="flex items-start gap-2 rounded-lg border border-amber/20 bg-amber/[0.05] px-3 py-2.5 text-[10.5px] leading-5 text-amber/90">
              <FileCode2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              题目修改后会形成新的编辑版本；已被赛事引用的版本不会因后台修改而变化。
            </div>
          </div>
        )}
      </div>
      )}
    </Modal>
  )
}

function ProblemReviewDrawer({
  problem,
  onClose,
  onApprove,
  onReturn,
}: {
  problem: Problem | null
  onClose: () => void
  onApprove: (p: Problem) => void
  onReturn: () => void
}) {
  return (
    <Modal
      open={Boolean(problem)}
      onClose={onClose}
      size="lg"
      title={problem ? `题目审核 · #${problem.id}` : '题目审核'}
      description={problem?.title}
      footer={
        problem ? (
          <>
            <Button variant="ghost" onClick={onClose}>关闭</Button>
            <Button variant="danger" onClick={onReturn}><X className="h-4 w-4" /> 退回修改</Button>
            <Button variant="success" onClick={() => onApprove(problem)}><Check className="h-4 w-4" /> 审核通过并发布</Button>
          </>
        ) : null
      }
    >
      {problem && (
        <div className="space-y-4 p-5">
          <div className="flex flex-wrap items-center gap-2">
            <DifficultyBadge difficulty={problem.difficulty} withLabel />
            <Badge tone="neutral">{problem.category}</Badge>
            <Badge tone={problemStatusTone[statusOfProblem(problem)]}>{problemStatusLabel[statusOfProblem(problem)]}</Badge>

          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {[
              { l: '时间限制', v: problem.timeLimit },
              { l: '内存限制', v: problem.memoryLimit },
              { l: '版本', v: `v${problem.version ?? 1}` },
            ].map((f) => (
              <div key={f.l} className="rounded-lg border border-line bg-ghost px-2.5 py-2">
                <div className="text-[9.5px] text-faint">{f.l}</div>
                <div className="mt-0.5 text-[11px] text-ink">{f.v}</div>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-line p-4">
            <div className="mb-2 text-[11px] font-medium text-muted">题面</div>
            <Markdown content={problem.statement} />
            <div className="mt-3 grid grid-cols-2 gap-2 text-[10.5px] text-muted">
              <div><span className="text-faint">输入格式：</span>{problem.inputFormat}</div>
              <div><span className="text-faint">输出格式：</span>{problem.outputFormat}</div>
            </div>
            <div className="mt-3 space-y-2">
              {problem.examples.map((ex, i) => (
                <div key={i} className="grid grid-cols-2 gap-2">
                  <pre className="overflow-x-auto rounded-lg border border-line bg-ghost p-2 font-mono text-[10px] text-ink">{ex.input}</pre>
                  <pre className="overflow-x-auto rounded-lg border border-line bg-ghost p-2 font-mono text-[10px] text-ink">{ex.output}</pre>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-line p-3.5">
            <div className="mb-1.5 text-[11px] font-medium text-muted">测试数据检查</div>
            <div className="text-[10.5px] leading-5 text-muted">
              共 12 组测试点，覆盖样例、随机数据与极限数据。数据范围：{problem.constraints.join('；') || '未填写'}。
            </div>
          </div>

          <div className="rounded-lg border border-line bg-ghost px-3 py-2.5 text-[10px] leading-5 text-faint">
            审核通过后题目立即发布到正式题库，可用于赛事；可随时下架。审核人：当前教师。
          </div>
        </div>
      )}
    </Modal>
  )
}

function ImportPanel({ onDone }: { onDone: () => void }) {
  const { importProblems, problems, toast } = useApp()
  const [stage, setStage] = useState<'upload' | 'preview'>('upload')
  const [error, setError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const okRows = importPreviewRows.filter((r) => r.ok)
  const badRows = importPreviewRows.filter((r) => !r.ok)

  const doImport = () => {
    const list: Problem[] = okRows.map((r) => ({
      id: Number(r.id),
      slug: `import-${r.id}`,
      title: r.title,
      titleEn: r.title,
      difficulty: r.difficulty,
      category: r.category,
      tags: [r.category],
      acceptance: 0,
      submissionCount: 0,
      timeLimit: '1000 ms',
      memoryLimit: '256 MB',
      statement: `${r.title}（由批量导入创建，请在题面编辑中补充完整描述）`,
      inputFormat: '第一行包含一个整数 n。',
      outputFormat: '输出答案。',
      examples: [{ input: '1', output: '1' }],
      constraints: [],
      hints: [],
      status: 'review',
      visibleToStudents: false,
      updatedAt: Date.now(),
    }))
    if (list.some((p) => problems.some((x) => x.id === p.id))) {
      toast('warning', '题号重复', '存在与现有题目冲突的题号，请修改 Excel 后重新导入。')
      return
    }
    importProblems(list)
    onDone()
  }

  return (
    <div className="space-y-4 p-5">
      {stage === 'upload' && (
        <>
          <div className="rounded-xl border border-line p-4">
            <SectionTitle title="文件组成" />
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="rounded-lg border border-line bg-ghost px-3 py-2.5">
                <div className="text-[11.5px] text-ink">Excel · 题目基本信息</div>
                <div className="mt-1 text-[10px] text-faint">题号、名称、难度、分类、标签、时间与内存限制。</div>
              </div>
              <div className="rounded-lg border border-line bg-ghost px-3 py-2.5">
                <div className="text-[11.5px] text-ink">ZIP · 题面与数据</div>
                <div className="mt-1 text-[10px] text-faint">每道题的题面、样例与测试数据目录。</div>
              </div>
            </div>
          </div>

          <button
            onClick={() => fileRef.current?.click()}
            className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line-strong bg-ghost px-4 py-10 transition hover:border-brand/40"
          >
            <Upload className="h-6 w-6 text-brand" />
            <span className="text-[12px] text-ink">点击选择 Excel + ZIP 文件</span>
            <span className="text-[10px] text-faint">演示环境使用预置样本解析，不读取真实文件</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".zip,.xlsx,.xls"
            className="hidden"
            onChange={() => {
              setStage('preview')
              setError('')
            }}
          />


        </>
      )}

      {stage === 'preview' && (
        <>
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-lg border border-line bg-ghost px-3 py-2.5">
              <div className="text-[10px] text-faint">解析题目</div>
              <div className="mt-1 font-display text-[20px] font-semibold text-ink">{importPreviewRows.length}</div>
            </div>
            <div className="rounded-lg border border-green/25 bg-green/[0.05] px-3 py-2.5">
              <div className="text-[10px] text-green">校验通过</div>
              <div className="mt-1 font-display text-[20px] font-semibold text-green">{okRows.length}</div>
            </div>
            <div className="rounded-lg border border-rose/25 bg-rose/[0.05] px-3 py-2.5">
              <div className="text-[10px] text-rose">需要修正</div>
              <div className="mt-1 font-display text-[20px] font-semibold text-rose">{badRows.length}</div>
            </div>
          </div>

          <Panel className="overflow-hidden">
            <div className="grid grid-cols-[70px_minmax(0,1fr)_80px_minmax(0,1fr)_90px] items-center gap-3 border-b border-line bg-ghost px-4 py-2">
              {['题号', '题目', '难度', '校验结果', '处理'].map((h) => <span key={h} className="table-head">{h}</span>)}
            </div>
            <div className="divide-y divide-line">
              {importPreviewRows.map((r) => (
                <div key={r.id} className="grid grid-cols-[70px_minmax(0,1fr)_80px_minmax(0,1fr)_90px] items-center gap-3 px-4 py-2.5">
                  <span className="font-mono text-[10px] text-faint">#{r.id}</span>
                  <span className="truncate text-[11.5px] text-ink">{r.title}</span>
                  <DifficultyBadge difficulty={r.difficulty} />
                  <span className={cn('truncate text-[10.5px]', r.ok ? 'text-green' : 'text-rose')}>{r.ok ? '通过' : r.reason}</span>
                  <span className="text-[10px] text-faint">{r.ok ? '将导入' : '跳过'}</span>
                </div>
              ))}
            </div>
          </Panel>

          {error && <p className="text-[11px] text-rose">{error}</p>}

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="ghost" onClick={() => setStage('upload')}><RotateCcw className="h-3.5 w-3.5" /> 重新选择文件</Button>
            <Button variant="primary" className="ml-auto" onClick={doImport}>
              <Check className="h-4 w-4" /> 导入 {okRows.length} 道通过校验的题目
            </Button>
          </div>
          <p className="text-[10px] leading-5 text-faint">
            导入成功后题目进入「待审核」状态，不允许直接发布。错误题目会被跳过并显示原因，修正后可重新导入。
          </p>
        </>
      )}
    </div>
  )
}
