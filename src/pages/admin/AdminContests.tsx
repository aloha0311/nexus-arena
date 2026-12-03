import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  Download,
  Eye,
  FileCode2,
  LayoutGrid,
  Megaphone,
  Pause,
  Pencil,
  Play,
  Plus,
  Search,
  Square,
  Swords,
  Table2,
  Users,
} from 'lucide-react'
import { useApp } from '../../lib/store'
import type { Contest, ContestType, Difficulty } from '../../lib/types'
import {
  cn,
  contestStatusOf,
  downloadText,
  fmtDate,
  fmtDateTime,
  fmtNum,
  fmtTime,
} from '../../lib/utils'
import { PageHeader, Panel, Progress } from '../../components/ui/Panel'
import { MetricsBand } from '../../components/admin/MetricsBand'
import { Badge, ContestStatusBadge, DifficultyBadge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Select, Input, Textarea, Field, Checkbox } from '../../components/ui/Form'
import { Tabs } from '../../components/ui/Tabs'
import { Modal } from '../../components/ui/Overlay'
import { ContestCard } from '../../components/shared/ContestCard'

const covers = ['nebula', 'circuit', 'aurora', 'solar', 'pulse', 'eclipse', 'lattice', 'vector']
const typeLabels: Record<ContestType, string> = {
  individual: '个人赛',
  team: '团队赛',
  university: '高校赛',
  ctf: 'CTF 攻防',
}

const toLocalInput = (ts: number) => {
  const d = new Date(ts)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

const defaultStart = () => {
  const d = new Date(Date.now() + 86_400_000)
  d.setMinutes(0, 0, 0)
  return toLocalInput(d.getTime())
}

interface ContestForm {
  title: string
  subtitle: string
  type: ContestType
  difficulty: Difficulty
  startAt: string
  duration: number
  capacity: number
  teamSize: number
  organizer: string
  description: string
  rules: string
  problemIds: number[]
  lateRegistration: boolean
  ratingMultiplier: number
  lateRatingMultiplier: number
}

const emptyForm = (): ContestForm => ({
  title: '',
  subtitle: '',
  type: 'individual',
  difficulty: 'Medium',
  startAt: defaultStart(),
  duration: 3,
  capacity: 1000,
  teamSize: 3,
  organizer: 'NEXUS 赛事委员会',
  description: '',
  rules: '个人参赛，同一账号仅可报名一次。\n比赛期间禁止使用 AI 生成或代码补全服务。\n按通过题数与罚时排名。',
  problemIds: [],
  lateRegistration: false,
  ratingMultiplier: 1,
  lateRatingMultiplier: 0.75,
})

export function AdminContests() {
  const { contests, problems, adminRegistrations, createContest, updateContest, toast, addLog } = useApp()
  const [statusFilter, setStatusFilter] = useState<'all' | 'live' | 'upcoming' | 'ended'>('all')
  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<'all' | ContestType>('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Contest | null>(null)
  const [form, setForm] = useState<ContestForm>(emptyForm())
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [confirm, setConfirm] = useState<{ kind: 'start' | 'end'; contest: Contest } | null>(null)
  const [announceTarget, setAnnounceTarget] = useState<Contest | null>(null)
  const [annTitle, setAnnTitle] = useState('')
  const [annBody, setAnnBody] = useState('')
  const [view, setView] = useState<'cards' | 'table'>('cards')
  const [step, setStep] = useState(0)
  const [searchParams] = useSearchParams()

  const counts = useMemo(() => {
    const base = { all: contests.length, live: 0, upcoming: 0, ended: 0 }
    contests.forEach((c) => { base[contestStatusOf(c)] += 1 })
    return base
  }, [contests])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return contests.filter((c) => {
      if (statusFilter !== 'all' && contestStatusOf(c) !== statusFilter) return false
      if (typeFilter !== 'all' && c.type !== typeFilter) return false
      if (q && !`${c.title} ${c.code} ${c.organizer}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [contests, statusFilter, typeFilter, query])

  const stages = [
    { key: 'live', label: '进行中', items: filtered.filter((c) => contestStatusOf(c) === 'live') },
    { key: 'upcoming', label: '报名中 / 即将开始', items: filtered.filter((c) => contestStatusOf(c) === 'upcoming') },
    { key: 'ended', label: '已结束', items: filtered.filter((c) => contestStatusOf(c) === 'ended') },
  ]

  const prepOf = (contest: Contest) => {
    const list = contest.problemIds.map((pid) => problems.find((p) => p.id === pid)).filter(Boolean)
    return {
      published: list.filter((p) => (p?.status ?? 'published') === 'published').length,
      pending: list.filter((p) => p?.status === 'review').length,
      draft: list.filter((p) => p?.status === 'draft').length,
      total: list.length,
    }
  }

  const previewContest: Contest = {
    id: 'preview-contest',
    code: 'PREVIEW',
    title: form.title.trim() || '未命名赛事',
    subtitle: form.subtitle.trim() || '选手将看到的赛事副标题',
    organizer: form.organizer,
    type: form.type,
    difficulty: form.difficulty,
    startAt: form.startAt ? new Date(form.startAt).getTime() : Date.now() + 86_400_000,
    endAt: (form.startAt ? new Date(form.startAt).getTime() : Date.now() + 86_400_000) + form.duration * 3_600_000,
    registerBy: form.lateRegistration
      ? (form.startAt ? new Date(form.startAt).getTime() : Date.now() + 86_400_000) + 3_600_000
      : (form.startAt ? new Date(form.startAt).getTime() : Date.now() + 86_400_000) - 30 * 60_000,
    participantCount: 0,
    capacity: form.capacity,
    teamSize: form.type === 'team' || form.type === 'ctf' ? form.teamSize : undefined,
    cover: 'nebula',
    tags: [typeLabels[form.type], form.difficulty],
    description: form.description,
    rules: form.rules.split('\n').filter(Boolean),
    schedule: [],
    announcements: [],
    problemIds: form.problemIds,
    lateRegistration: form.lateRegistration,
    ratingMultiplier: form.ratingMultiplier,
    lateRatingMultiplier: form.lateRatingMultiplier,
  }

  const openCreate = () => {
    setEditing(null)
    setForm(emptyForm())
    setErrors({})
    setStep(0)
    setModalOpen(true)
  }

  const openEdit = (contest: Contest) => {
    setEditing(contest)
    setForm({
      title: contest.title,
      subtitle: contest.subtitle,
      type: contest.type,
      difficulty: contest.difficulty,
      startAt: toLocalInput(contest.startAt),
      duration: Math.max(0.5, Math.round(((contest.endAt - contest.startAt) / 3_600_000) * 10) / 10),
      capacity: contest.capacity ?? 1000,
      teamSize: contest.teamSize ?? 3,
      organizer: contest.organizer,
      description: contest.description,
      rules: contest.rules.join('\n'),
      problemIds: contest.problemIds,
      lateRegistration: contest.lateRegistration ?? false,
      ratingMultiplier: contest.ratingMultiplier ?? 1,
      lateRatingMultiplier: contest.lateRatingMultiplier ?? 0.75,
    })
    setErrors({})
    setStep(0)
    setModalOpen(true)
  }

  useEffect(() => {
    if (searchParams.get('create') === '1') {
      openCreate()
    }
    const focusId = searchParams.get('focus')
    if (focusId) {
      const target = contests.find((c) => c.id === focusId)
      if (target) openEdit(target)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams])

  const patch = (updates: Partial<ContestForm>) => setForm((prev) => ({ ...prev, ...updates }))

  const save = () => {
    const nextErrors: Record<string, string> = {}
    if (!form.title.trim()) nextErrors.title = '请填写赛事名称'
    if (!form.startAt) nextErrors.startAt = '请选择开始时间'
    if (form.problemIds.length === 0) nextErrors.problems = '至少选择一道题目'
    if (form.duration <= 0) nextErrors.duration = '比赛时长必须大于 0'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    const startAt = new Date(form.startAt).getTime()
    const endAt = startAt + form.duration * 3_600_000
    const registerBy = form.lateRegistration ? startAt + 60 * 60_000 : startAt - 30 * 60_000
    const rules = form.rules.split('\n').map((s) => s.trim()).filter(Boolean)
    const teamSize = form.type === 'team' || form.type === 'ctf' ? form.teamSize : undefined

    if (editing) {
      const updated: Contest = {
        ...editing,
        title: form.title.trim(),
        subtitle: form.subtitle.trim() || '自定义赛事',
        type: form.type,
        difficulty: form.difficulty,
        startAt,
        endAt,
        registerBy,
        capacity: form.capacity,
        teamSize,
        organizer: form.organizer,
        description: form.description || '由 NEXUS 控制台创建的赛事。',
        rules: rules.length ? rules : ['按平台通用赛制执行。'],
        problemIds: form.problemIds,
        lateRegistration: form.lateRegistration,
        ratingMultiplier: form.ratingMultiplier,
        lateRatingMultiplier: form.lateRatingMultiplier,
        schedule: [
          { label: '报名截止', time: fmtDateTime(registerBy), desc: form.lateRegistration ? '赛中报名通道关闭。' : '报名通道关闭。', at: registerBy },
          { label: '正式比赛', time: `${fmtDate(startAt)} ${fmtTime(startAt)} – ${fmtTime(endAt)}`, desc: '比赛开始，题目解锁。', at: startAt },
          { label: '赛后题解', time: fmtDateTime(endAt + 60 * 60_000), desc: '官方题解发布。', at: endAt + 60 * 60_000 },
        ],
      }
      updateContest(updated)
    } else {
      const contest: Contest = {
        id: `custom-${Date.now()}`,
        code: `NX-${String(Date.now()).slice(-4)}`,
        title: form.title.trim(),
        subtitle: form.subtitle.trim() || '自定义赛事',
        organizer: form.organizer,
        type: form.type,
        difficulty: form.difficulty,
        startAt,
        endAt,
        registerBy,
        participantCount: 0,
        capacity: form.capacity,
        teamSize,
        cover: covers[Math.floor(Math.random() * covers.length)],
        tags: [typeLabels[form.type], `${form.difficulty}`, '自定义赛事'],
        lateRegistration: form.lateRegistration,
        ratingMultiplier: form.ratingMultiplier,
        lateRatingMultiplier: form.lateRatingMultiplier,
        description: form.description || '由 NEXUS 控制台创建的赛事，报名通道现已开放。',
        rules: rules.length ? rules : ['按平台通用赛制执行。'],
        schedule: [
          { label: '报名截止', time: fmtDateTime(registerBy), desc: form.lateRegistration ? '赛中报名通道关闭。' : '报名通道关闭。', at: registerBy },
          { label: '正式比赛', time: `${fmtDate(startAt)} ${fmtTime(startAt)} – ${fmtTime(endAt)}`, desc: '比赛开始，题目解锁。', at: startAt },
          { label: '赛后题解', time: fmtDateTime(endAt + 60 * 60_000), desc: '官方题解发布。', at: endAt + 60 * 60_000 },
        ],
        announcements: [{ time: '刚刚', title: '赛事已发布', body: '报名通道现已开放，请在比赛开始前完成报名。' }],
        problemIds: form.problemIds,
      }
      createContest(contest)
    }
    setModalOpen(false)
  }

  const applyAction = () => {
    if (!confirm) return
    const { kind, contest } = confirm
    if (kind === 'start') {
      const duration = Math.max(60 * 60_000, contest.endAt - contest.startAt)
      updateContest({ ...contest, startAt: Date.now() - 60_000, endAt: Date.now() + duration, registerBy: Date.now() + 10 * 60_000 })
      toast('success', '赛事已开赛', `「${contest.title}」已切换为进行中。`)
      addLog({ actor: '林知远', action: '开启赛事', target: contest.title, level: 'info' })
    } else {
      updateContest({ ...contest, endAt: Date.now() - 1000 })
      toast('warning', '赛事已结束', `「${contest.title}」已停止接收提交。`)
      addLog({ actor: '林知远', action: '结束赛事', target: contest.title, level: 'warning' })
    }
    setConfirm(null)
  }

  const togglePause = (contest: Contest) => {
    updateContest({ ...contest, paused: !contest.paused })
    toast(contest.paused ? 'success' : 'warning', contest.paused ? '已恢复赛事' : '赛事已暂停', `「${contest.title}」${contest.paused ? '恢复' : '暂停'}接收提交。`)
    addLog({ actor: '林知远', action: contest.paused ? '恢复赛事' : '暂停赛事', target: contest.title, level: 'warning' })
  }

  const openAnnounce = (contest: Contest) => {
    setAnnounceTarget(contest)
    setAnnTitle('')
    setAnnBody('')
  }

  const publishAnnouncement = () => {
    if (!announceTarget) return
    if (!annTitle.trim() || !annBody.trim()) {
      toast('warning', '公告内容不完整', '请填写公告标题与正文。')
      return
    }
    updateContest({
      ...announceTarget,
      announcements: [
        { time: '刚刚', title: annTitle.trim(), body: annBody.trim() },
        ...announceTarget.announcements,
      ],
    })
    toast('success', '公告已发布', `「${announceTarget.title}」的选手端将立即看到这条公告。`)
    addLog({ actor: '林知远', action: '发布赛事公告', target: announceTarget.title, detail: annTitle.trim(), level: 'info' })
    setAnnounceTarget(null)
  }

  const exportContests = () => {
    const header = '赛事名称,编码,类型,难度,状态,开始时间,报名人数\n'
    const rows = filtered.map((c) => [c.title, c.code, typeLabels[c.type], c.difficulty, contestStatusOf(c), fmtDateTime(c.startAt), c.participantCount].join(',')).join('\n')
    downloadText('nexus-contests.csv', '﻿' + header + rows, 'text/csv;charset=utf-8')
    toast('success', '赛事列表已导出', `共 ${filtered.length} 场赛事。`)
  }

  const validateStep = (target: number) => {
    const nextErrors: Record<string, string> = {}
    if (target === 0 && !form.title.trim()) nextErrors.title = '请填写赛事名称'
    if (target === 1) {
      if (!form.startAt) nextErrors.startAt = '请选择开始时间'
      if (form.duration <= 0) nextErrors.duration = '比赛时长必须大于 0'
      if (form.capacity < 1) nextErrors.capacity = '报名上限至少为 1'
    }
    if (target === 2 && form.problemIds.length === 0) nextErrors.problems = '至少选择一道题目'
    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const goNext = () => {
    if (validateStep(step)) setStep((n) => Math.min(3, n + 1))
  }

  const wizardSteps = ['基本信息', '时间与报名规则', '选题与计分', '预览发布']

  return (
    <div>
      <PageHeader
        eyebrow="OPERATIONS / CONTESTS"
        title="赛事管理"
        description="创建赛事、配置赛制与题目、管理报名与比赛状态。所有改动会实时同步到选手端。"
        actions={
          <>
            <Button variant="secondary" size="sm" className="h-9" onClick={exportContests}><Download className="h-3.5 w-3.5" /> 导出</Button>
            <Button variant="primary" size="sm" className="h-9" onClick={openCreate}><Plus className="h-3.5 w-3.5" /> 创建赛事</Button>
          </>
        }
      />

      <MetricsBand
        items={[
          { label: '全部赛事', value: counts.all, icon: Swords, tone: 'text-ink', sub: 'THIS SEASON' },
          { label: '进行中', value: counts.live, icon: Play, tone: 'text-rose', sub: 'LIVE NOW' },
          { label: '即将开始', value: counts.upcoming, icon: CalendarClock, tone: 'text-cyan', sub: 'REGISTRATION' },
          { label: '已结束', value: counts.ended, icon: CheckCircle2, tone: 'text-faint', sub: 'ARCHIVED' },
        ]}
      />

      <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <Tabs
          tabs={[
            { key: 'all', label: '全部', count: counts.all },
            { key: 'live', label: '进行中', count: counts.live },
            { key: 'upcoming', label: '即将开始', count: counts.upcoming },
            { key: 'ended', label: '已结束', count: counts.ended },
          ]}
          value={statusFilter}
          onChange={(v) => setStatusFilter(v as typeof statusFilter)}
        />
        <div className="flex items-center gap-1 rounded-lg border border-line bg-ghost p-0.5" role="group" aria-label="赛事视图">
          <button onClick={() => setView('cards')} aria-pressed={view === 'cards'} className={cn('flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11px] transition', view === 'cards' ? 'bg-card text-ink shadow-sm' : 'text-faint hover:text-muted')}>
            <LayoutGrid className="h-3.5 w-3.5" /> 阶段卡片
          </button>
          <button onClick={() => setView('table')} aria-pressed={view === 'table'} className={cn('flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11px] transition', view === 'table' ? 'bg-card text-ink shadow-sm' : 'text-faint hover:text-muted')}>
            <Table2 className="h-3.5 w-3.5" /> 表格比较
          </button>
        </div>
        <div className="flex flex-1 items-center gap-2 xl:max-w-[470px]">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="搜索赛事名称、编码或主办方…" className="h-9 pl-8 text-[11.5px]" />
          </div>
          <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)} className="h-9 w-[110px] text-[11.5px]" aria-label="赛事类型">
            <option value="all">全部类型</option>
            <option value="individual">个人赛</option>
            <option value="team">团队赛</option>
            <option value="university">高校赛</option>
            <option value="ctf">CTF</option>
          </Select>
        </div>
      </div>

      {view === 'table' && (
      <Panel className="overflow-hidden">
        <div className="overflow-x-auto">
          <div className="min-w-[990px]">
            <div className="grid grid-cols-[minmax(0,1fr)_74px_90px_150px_100px_70px_172px] items-center gap-3 border-b border-line bg-white/[0.015] px-4 py-2.5">
              {['赛事', '类型', '状态', '比赛时间', '报名', '题目', '操作'].map((h) => <span key={h} className="table-head">{h}</span>)}
            </div>
            <div className="divide-y divide-line">
              {filtered.map((c) => {
                const status = contestStatusOf(c)
                return (
                  <div key={c.id} className="grid grid-cols-[minmax(0,1fr)_74px_90px_150px_100px_70px_172px] items-center gap-3 px-4 py-3 transition hover:bg-ghost-strong">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-[12px] font-medium text-ink">{c.title}</span>
                        {c.paused && <Badge tone="amber">已暂停</Badge>}
                      </div>
                      <div className="mt-0.5 font-mono text-[8.5px] text-faint">{c.code} · {c.organizer}</div>
                    </div>
                    <span className="text-[10.5px] text-muted">{typeLabels[c.type]}</span>
                    <div><ContestStatusBadge status={status} /></div>
                    <div>
                      <div className="font-mono text-[9.5px] text-muted">{fmtDate(c.startAt)} {fmtTime(c.startAt)}</div>
                      <div className="mt-0.5 font-mono text-[8.5px] text-faint">{((c.endAt - c.startAt) / 3_600_000).toFixed(1)}h · {c.problemIds.length} 题</div>
                    </div>
                    <div>
                      <div className="font-mono text-[10px] text-ink">{fmtNum(c.participantCount)}{c.capacity ? <span className="text-faint"> / {fmtNum(c.capacity)}</span> : null}</div>
                      <Progress value={c.participantCount} max={c.capacity ?? c.participantCount} height="h-1" className="mt-1.5" tone={status === 'live' ? 'rose' : 'brand'} />
                    </div>
                    <span className="font-mono text-[10px] text-muted">{c.problemIds.length}</span>
                    <div className="flex items-center gap-1">
                      {status === 'upcoming' && (
                        <button onClick={() => setConfirm({ kind: 'start', contest: c })} className="rounded-md border border-green/20 bg-green/[0.06] p-1.5 text-green transition hover:bg-green/[0.12]" title="开始比赛">
                          <Play className="h-3 w-3" />
                        </button>
                      )}
                      {status === 'live' && (
                        <>
                          <button onClick={() => togglePause(c)} className="rounded-md border border-line-strong p-1.5 text-faint transition hover:text-amber" title={c.paused ? '恢复赛事' : '暂停赛事'}>
                            {c.paused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
                          </button>
                          <button onClick={() => setConfirm({ kind: 'end', contest: c })} className="rounded-md border border-rose/20 bg-rose/[0.06] p-1.5 text-rose transition hover:bg-rose/[0.12]" title="结束比赛">
                            <Square className="h-3 w-3" />
                          </button>
                        </>
                      )}
                      <button onClick={() => openEdit(c)} className="rounded-md border border-line-strong p-1.5 text-muted transition hover:border-line-strong hover:text-ink" title="编辑赛事">
                        <Pencil className="h-3 w-3" />
                      </button>
                      <button onClick={() => openAnnounce(c)} className="rounded-md border border-line-strong p-1.5 text-muted transition hover:border-cyan/30 hover:text-cyan" title="发布公告">
                        <Megaphone className="h-3 w-3" />
                      </button>
                      <Link to={`/contests/${c.id}`} className="rounded-md border border-line-strong p-1.5 text-muted transition hover:border-line-strong hover:text-ink" title="查看选手端">
                        <Eye className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>
                )
              })}
              {filtered.length === 0 && (
                <div className="px-4 py-14 text-center text-[11px] text-faint">没有匹配的赛事，尝试调整筛选条件。</div>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between border-t border-line bg-white/[0.015] px-4 py-2.5 font-mono text-[8.5px] text-faint">
          <span>{filtered.length} / {contests.length} 场赛事</span>
          <span>状态随比赛时间自动计算</span>
        </div>
      </Panel>
      )}

      {view === 'cards' && (
        <div className="space-y-5">
          {stages.map((stage) => stage.items.length > 0 && (
            <section key={stage.key}>
              <div className="mb-2.5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className={cn('h-1.5 w-1.5 rounded-full', stage.key === 'live' ? 'bg-rose' : stage.key === 'upcoming' ? 'bg-amber' : 'bg-muted')} />
                  <span className="text-[12px] font-medium text-ink">{stage.label}</span>
                  <span className="font-mono text-[10px] text-faint">{stage.items.length}</span>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                {stage.items.map((c) => {
                  const status = contestStatusOf(c)
                  const prep = prepOf(c)
                  const pending = adminRegistrations.filter((r) => r.contestId === c.id && r.status === '待审核').length
                  return (
                    <Panel key={c.id} className="flex flex-col p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <ContestStatusBadge status={status} />
                            {c.paused && <Badge tone="amber">已暂停</Badge>}
                          </div>
                          <Link to={`/contests/${c.id}`} className="mt-1.5 block truncate text-[13.5px] font-semibold text-ink hover:text-brand-300">{c.title}</Link>
                          <div className="mt-0.5 text-[10px] text-faint">{c.code} · {typeLabels[c.type]}</div>
                        </div>
                      </div>
                      <div className="mt-3 grid grid-cols-2 gap-2 text-[10.5px]">
                        <div>
                          <div className="text-faint">比赛时间</div>
                          <div className="mt-0.5 font-mono text-muted">{fmtDate(c.startAt)} {fmtTime(c.startAt)}</div>
                          <div className="font-mono text-faint">{((c.endAt - c.startAt) / 3_600_000).toFixed(1)} 小时</div>
                        </div>
                        <div>
                          <div className="text-faint">报名容量</div>
                          <div className="mt-0.5 font-mono text-ink">{fmtNum(c.participantCount)}<span className="text-faint"> / {fmtNum(c.capacity ?? 0)}</span></div>
                          <Progress value={c.participantCount} max={c.capacity ?? c.participantCount} height="h-1" className="mt-1.5" tone={status === 'live' ? 'rose' : 'brand'} />
                        </div>
                      </div>
                      <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[10.5px]">
                        <span className="rounded border border-line bg-ghost px-1.5 py-0.5 text-muted">出题：已发布 {prep.published}/{prep.total}</span>
                        {prep.pending > 0 && <span className="rounded border border-amber/20 bg-amber/[0.06] px-1.5 py-0.5 text-amber">待审 {prep.pending}</span>}
                        {pending > 0 && <span className="rounded border border-brand/20 bg-brand/[0.06] px-1.5 py-0.5 text-brand-300">报名待审 {pending}</span>}
                      </div>
                      <div className="mt-auto flex items-center gap-1.5 border-t border-line pt-3">
                        {status === 'upcoming' && (
                          <Button size="sm" variant="primary" onClick={() => setConfirm({ kind: 'start', contest: c })}><Play className="h-3.5 w-3.5" /> 开始比赛</Button>
                        )}
                        {status === 'live' && (
                          <Button size="sm" variant="primary" onClick={() => togglePause(c)}><Pause className="h-3.5 w-3.5" /> {c.paused ? '恢复赛事' : '暂停赛事'}</Button>
                        )}
                        {status === 'ended' && (
                          <Link to={`/contests/${c.id}`}><Button size="sm" variant="secondary"><Eye className="h-3.5 w-3.5" /> 查看战报</Button></Link>
                        )}
                        <div className="ml-auto flex items-center gap-1">
                          <button onClick={() => openEdit(c)} className="rounded-md border border-line-strong p-1.5 text-muted transition hover:text-ink" title="编辑赛事" aria-label={`编辑 ${c.title}`}><Pencil className="h-3 w-3" /></button>
                          <button onClick={() => openAnnounce(c)} className="rounded-md border border-line-strong p-1.5 text-muted transition hover:text-cyan" title="发布公告" aria-label={`发布公告 ${c.title}`}><Megaphone className="h-3 w-3" /></button>
                          <Link to={`/contests/${c.id}`} className="rounded-md border border-line-strong p-1.5 text-muted transition hover:text-ink" title="查看选手端" aria-label={`查看选手端 ${c.title}`}><Eye className="h-3 w-3" /></Link>
                        </div>
                      </div>
                    </Panel>
                  )
                })}
              </div>
            </section>
          ))}
          {filtered.length === 0 && <Panel className="p-8 text-center text-[11.5px] text-faint">没有匹配的赛事，尝试调整筛选条件。</Panel>}
        </div>
      )}

      {/* create / edit modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        size="xl"
        title={editing ? '编辑赛事' : '创建赛事'}
        description={editing ? `正在编辑「${editing.title}」` : '按四步完成配置；最后一步预览选手实际看到的赛事卡与报名按钮。'}
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>取消</Button>
            {step > 0 && <Button variant="secondary" onClick={() => setStep((n) => n - 1)}>上一步</Button>}
            {step < 3 ? (
              <Button variant="primary" onClick={goNext}>下一步</Button>
            ) : (
              <Button variant="primary" onClick={save}>{editing ? '保存修改' : '发布赛事'}</Button>
            )}
          </>
        }
      >
        <div className="mb-4 flex flex-wrap items-center gap-1.5">
          {wizardSteps.map((label, i) => (
            <button
              key={label}
              onClick={() => i < step && setStep(i)}
              disabled={i > step}
              className={cn(
                'flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] transition',
                i === step ? 'border-brand/35 bg-brand/[0.1] text-brand-300' : i < step ? 'border-green/20 bg-green/[0.05] text-green' : 'border-line text-faint',
              )}
            >
              <span className={cn('flex h-4 w-4 items-center justify-center rounded-full text-[9px]', i === step ? 'bg-brand text-white' : i < step ? 'bg-green/20 text-green' : 'bg-ghost text-faint')}>{i + 1}</span>
              {label}
            </button>
          ))}
          <span className="ml-auto text-[10.5px] text-faint">{step + 1} / 4</span>
        </div>

        {step === 0 && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="赛事名称" required error={errors.title}>
                <Input value={form.title} onChange={(e) => patch({ title: e.target.value })} placeholder="例如：NEXUS 秋季公开赛 · Round 1" />
              </Field>
              <Field label="副标题">
                <Input value={form.subtitle} onChange={(e) => patch({ subtitle: e.target.value })} placeholder="例如：新生友好的入门挑战" />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <Field label="赛事类型">
                <Select value={form.type} onChange={(e) => patch({ type: e.target.value as ContestType })}>
                  <option value="individual">个人赛</option>
                  <option value="team">团队赛</option>
                  <option value="university">高校赛</option>
                  <option value="ctf">CTF 攻防</option>
                </Select>
              </Field>
              <Field label="难度">
                <Select value={form.difficulty} onChange={(e) => patch({ difficulty: e.target.value as Difficulty })}>
                  <option value="Easy">简单</option>
                  <option value="Medium">中等</option>
                  <option value="Hard">困难</option>
                </Select>
              </Field>
              <Field label="主办方">
                <Input value={form.organizer} onChange={(e) => patch({ organizer: e.target.value })} />
              </Field>
            </div>
            <Field label="赛事简介" hint="会显示在赛事详情的「赛事介绍」中。">
              <Textarea value={form.description} onChange={(e) => patch({ description: e.target.value })} placeholder="赛事定位、面向人群、奖励与赛制说明…" className="min-h-[96px]" />
            </Field>
            <div className="rounded-lg border border-line bg-ghost px-3 py-2.5 text-[10.5px] leading-5 text-muted">
              第一步只收集选手能直接看到的基本信息。下一步再配置时间与报名规则。
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Field label="开始时间" required error={errors.startAt}>
                <Input type="datetime-local" value={form.startAt} onChange={(e) => patch({ startAt: e.target.value })} />
              </Field>
              <Field label="时长（小时）" error={errors.duration}>
                <Input type="number" min={0.5} step={0.5} value={form.duration} onChange={(e) => patch({ duration: Number(e.target.value) })} />
              </Field>
              <Field label="报名上限" error={errors.capacity}>
                <Input type="number" min={1} value={form.capacity} onChange={(e) => patch({ capacity: Number(e.target.value) })} />
              </Field>
              {(form.type === 'team' || form.type === 'ctf') && (
                <Field label="每队人数">
                  <Input type="number" min={2} max={5} value={form.teamSize} onChange={(e) => patch({ teamSize: Number(e.target.value) })} />
                </Field>
              )}
            </div>
            <div className="rounded-xl border border-line p-3.5">
              <Checkbox
                checked={form.lateRegistration}
                onChange={(checked) => patch({ lateRegistration: checked })}
                label={<span className="text-[12px] text-ink">允许赛中报名</span>}
              />
              <p className="mt-1.5 text-[10.5px] leading-5 text-muted">开启后，开赛后 60 分钟内仍可报名；按钮显示「赛中报名」，并明确标注 Rating 影响。</p>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Field label="赛前 Rating 系数">
                <Input type="number" min={0.1} max={3} step={0.05} value={form.ratingMultiplier} onChange={(e) => patch({ ratingMultiplier: Number(e.target.value) })} />
              </Field>
              <Field label="赛中 Rating 系数" hint="仅赛中报名使用">
                <Input type="number" min={0.1} max={3} step={0.05} value={form.lateRatingMultiplier} onChange={(e) => patch({ lateRatingMultiplier: Number(e.target.value) })} />
              </Field>
            </div>
            <div className="rounded-lg border border-amber/15 bg-amber/[0.05] px-3 py-2.5 text-[10.5px] leading-5 text-amber/90">
              报名截止时间将按规则自动生成：赛中报名为开赛后 60 分钟，否则为开赛前 30 分钟。
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <Field label="计分方式">
                <Select value="icpc" onChange={() => undefined}>
                  <option value="icpc">ICPC（题数 + 罚时）</option>
                </Select>
              </Field>
              <Field label="题目数量">
                <Input value={`${form.problemIds.length} 题`} readOnly />
              </Field>
              <Field label="每题分值">
                <Input value="500" readOnly />
              </Field>
              <Field label="封榜">
                <Select value="60" onChange={() => undefined}>
                  <option value="60">最后 60 分钟</option>
                </Select>
              </Field>
            </div>
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11px] font-medium text-muted">赛事题目 <span className="text-rose">*</span></span>
                <span className={cn('text-[10.5px]', errors.problems ? 'text-rose' : 'text-faint')}>已选 {form.problemIds.length} 题{errors.problems ? ` · ${errors.problems}` : ''}</span>
              </div>
              <div className="max-h-52 overflow-y-auto rounded-xl border border-line bg-ghost p-2">
                <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-2">
                  {problems.map((p) => (
                    <div key={p.id} className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-ghost-strong">
                      <Checkbox
                        checked={form.problemIds.includes(p.id)}
                        onChange={(checked) =>
                          patch({
                            problemIds: checked ? [...form.problemIds, p.id] : form.problemIds.filter((id) => id !== p.id),
                          })
                        }
                      />
                      <span className="flex-1 truncate text-[11px] text-muted">
                        <span className="font-mono text-[9px] text-faint">#{p.id}</span> {p.title}
                      </span>
                      <DifficultyBadge difficulty={p.difficulty} />
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <Field label="赛事规则" hint="每行一条规则，将展示在赛事详情页。">
              <Textarea value={form.rules} onChange={(e) => patch({ rules: e.target.value })} className="min-h-[90px] font-mono text-[11px]" />
            </Field>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div className="rounded-lg border border-brand/15 bg-brand/[0.05] px-3 py-2.5 text-[10.5px] leading-5 text-muted">
              选手将看到下面这张赛事卡与报名按钮。发布后，赛事会立即出现在竞赛中心。
            </div>
            <div className="mx-auto w-full max-w-[360px]">
              <ContestCard contest={previewContest} className="pointer-events-none" />
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                { l: '类型', v: typeLabels[form.type] },
                { l: '时间', v: `${form.duration} 小时` },
                { l: '报名上限', v: `${form.capacity} 人` },
                { l: '题目', v: `${form.problemIds.length} 题` },
              ].map((item) => (
                <div key={item.l} className="rounded-lg border border-line bg-ghost px-2.5 py-2">
                  <div className="text-[10px] text-faint">{item.l}</div>
                  <div className="mt-1 text-[11.5px] text-ink">{item.v}</div>
                </div>
              ))}
            </div>
            <div className="rounded-lg border border-line px-3 py-2.5 text-[10.5px] leading-5 text-muted">
              报名按钮：{form.lateRegistration ? `赛中报名截止开赛后 60 分钟 · Rating ×${form.lateRatingMultiplier}` : '报名截止开赛前 30 分钟'}。
              发布后会写入当前演示会话与操作日志。
            </div>
          </div>
        )}
      </Modal>

      {/* announcement modal */}
      <Modal
        open={Boolean(announceTarget)}
        onClose={() => setAnnounceTarget(null)}
        title="发布赛事公告"
        description={announceTarget ? announceTarget.title : undefined}
        footer={
          <>
            <Button variant="ghost" onClick={() => setAnnounceTarget(null)}>取消</Button>
            <Button variant="primary" onClick={publishAnnouncement}><Megaphone className="h-4 w-4" /> 发布公告</Button>
          </>
        }
      >
        <div className="space-y-3">
          <Field label="公告标题" required>
            <Input value={annTitle} onChange={(e) => setAnnTitle(e.target.value)} placeholder="例如：评测队列扩容完成" />
          </Field>
          <Field label="公告正文" required>
            <Textarea value={annBody} onChange={(e) => setAnnBody(e.target.value)} className="min-h-[110px]" placeholder="向选手说明当前情况、影响范围与后续安排…" />
          </Field>
          <div className="rounded-lg border border-cyan/15 bg-cyan/[0.04] px-3 py-2.5 text-[10px] leading-5 text-muted">
            公告会立即出现在赛事详情页与竞赛工作台的公告栏中。
          </div>
        </div>
      </Modal>

      {/* confirm modal */}
      <Modal
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        size="sm"
        title={confirm?.kind === 'start' ? '立即开始这场赛事？' : '结束这场赛事？'}
        description={confirm?.contest.title}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirm(null)}>取消</Button>
            <Button variant={confirm?.kind === 'end' ? 'danger' : 'primary'} onClick={applyAction}>
              {confirm?.kind === 'start' ? '开始比赛' : '结束比赛'}
            </Button>
          </>
        }
      >
        <div className="rounded-lg border border-line bg-ghost p-3 text-[11px] leading-5 text-muted">
          {confirm?.kind === 'start'
            ? '开始后赛事立即切换为「进行中」，选手端将解锁题目与竞赛工作台。此操作会覆盖原有开始时间。'
            : '结束后将停止接收提交并结算当前榜单。此操作不可在演示中撤销（刷新页面可恢复）。'}
        </div>
      </Modal>
    </div>
  )
}