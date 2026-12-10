import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Download,
  Eye,
  Megaphone,
  Pause,
  Pencil,
  Play,
  Square,
  X,
} from 'lucide-react'
import { useApp } from '../../lib/store'
import type { AdminRegistration, Contest } from '../../lib/types'
import { cn, downloadText, fmtDateTime, fmtNum, fmtTime, relTime } from '../../lib/utils'
import { PageHeader, Panel, SectionTitle } from '../../components/ui/Panel'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Field, Input, Select, Textarea } from '../../components/ui/Form'
import { Tabs } from '../../components/ui/Tabs'
import { Modal } from '../../components/ui/Overlay'
import { Avatar } from '../../components/ui/Avatar'
import {
  problemStatusLabel,
  adminContestStatusLabel,
  adminContestStatusOf,
  buildResults,
  contestFormatLabel,
  registrationWindowOf,
  sortResults,
  statusOfProblem,
} from '../../lib/teacher'
import { ContestWizard } from './ContestWizard'

const statusTone = {
  draft: 'neutral',
  upcoming: 'brand',
  live: 'green',
  paused: 'amber',
  ended: 'neutral',
} as const

const regStatusTone: Record<AdminRegistration['status'], 'green' | 'amber' | 'rose' | 'neutral'> = {
  已通过: 'green',
  待审核: 'amber',
  已拒绝: 'rose',
  已撤回: 'neutral',
}

type PanelKey = 'config' | 'registrations' | 'control' | 'results'

export function AdminContestDetail() {
  const { id = '' } = useParams()
  const { contests, problems, submissions, user, adminRegistrations, contestEvents, judgeNodes, can, visibleContestsFor, teacher, saveContest, setContestPaused, endContest, publishAnnouncement, reviewContestRegistration, bulkApproveContestRegistrations, toast } = useApp()
  const [params, setParams] = useSearchParams()
  const contest = contests.find((c) => c.id === id)

  const navigate = useNavigate()
  const panelParam = params.get('panel')
  const panel: PanelKey = panelParam === 'registrations' || panelParam === 'control' || panelParam === 'results' || panelParam === 'config' ? panelParam : 'config'
  const setPanel = (next: PanelKey) => {
    const copy = new URLSearchParams(params)
    copy.set('panel', next)
    setParams(copy, { replace: true })
  }

  const [editOpen, setEditOpen] = useState(false)
  const [announceOpen, setAnnounceOpen] = useState(false)
  const [annTitle, setAnnTitle] = useState('')
  const [annBody, setAnnBody] = useState('')
  const [confirm, setConfirm] = useState<{ kind: 'start' | 'end'; contest: Contest } | null>(null)
  const [pauseOpen, setPauseOpen] = useState(false)
  const [pauseReason, setPauseReason] = useState('')
  const [rejectTarget, setRejectTarget] = useState<AdminRegistration | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [regType, setRegType] = useState<'all' | 'individual' | 'team'>('all')
  const [regStatus, setRegStatus] = useState<'all' | AdminRegistration['status']>('待审核')
  const [checked, setChecked] = useState<Set<string>>(new Set())
  const [detail, setDetail] = useState<AdminRegistration | null>(null)

  if (!contest) {
    return (
      <div className="py-16 text-center">
        <div className="text-[14px] font-medium text-ink">赛事不存在</div>
        <Link to="/admin/contests" className="mt-2 inline-block text-[12px] text-brand hover:underline">返回赛事管理</Link>
      </div>
    )
  }

  const status = adminContestStatusOf(contest)
  const isCtf = contest.type === 'ctf'
  /** 是否为我有权限管理的赛事（创建者或被授权） */
  const mine = visibleContestsFor(teacher.id).some((c) => c.id === contest.id)
  const events = contestEvents.filter((e) => e.contestId === contest.id)
  const regs = adminRegistrations.filter((r) => r.contestId === contest.id)
  const pending = regs.filter((r) => r.status === '待审核')
  const filteredRegs = regs.filter((r) => {
    if (regType !== 'all' && (r.registrationType ?? 'individual') !== regType) return false
    if (regStatus !== 'all' && r.status !== regStatus) return false
    return true
  })
  const selectablePending = filteredRegs.filter((r) => r.status === '待审核')
  const offlineNodes = judgeNodes.filter((n) => !n.online)

  const contestProblems = contest.problemIds
    .map((pid) => problems.find((p) => p.id === pid))
    .filter(Boolean)

  const applyAction = () => {
    if (!confirm) return
    const { kind, contest: target } = confirm
    if (kind === 'start') {
      if (Date.now() >= target.endAt) {
        toast('warning', '赛事已结束', '已结束的赛事不能重新开始。')
        setConfirm(null)
        return
      }
      const remaining = Math.max(10 * 60_000, target.endAt - Date.now())
      saveContest({ ...target, startAt: Date.now() - 1000, endAt: Date.now() + remaining }, { publish: true })
      toast('success', '赛事已提前开始', '比赛剩余时间已按实际开始时间重新计算。')
    } else {
      endContest(target.id)
    }
    setConfirm(null)
  }

  const doPause = () => {
    if (!pauseReason.trim()) {
      toast('warning', '请填写暂停原因', '暂停原因会通知到参赛选手。')
      return
    }
    setContestPaused(contest.id, true, pauseReason.trim())
    setPauseOpen(false)
    setPauseReason('')
  }

  const doResume = () => {
    setContestPaused(contest.id, false)
  }

  const emergencyPause = (emergency: boolean) => {
    setContestPaused(contest.id, true, emergency ? `判题服务异常（${offlineNodes.map((n) => n.id).join('、')}）` : '管理员暂停', { emergency })
  }

  const confirmBatch = () => {
    const ids = Array.from(checked)
    const done = bulkApproveContestRegistrations(ids)
    setChecked(new Set())
    toast('success', `已通过 ${done} 条报名`, '仅处理当前赛事、当前报名类型中的待审核记录。')
  }

  const doReject = () => {
    if (!rejectTarget) return
    if (!rejectReason.trim()) {
      toast('warning', '请填写拒绝理由', '拒绝回执会发送给申请人。')
      return
    }
    reviewContestRegistration(rejectTarget.id, 'rejected', rejectReason.trim())
    setRejectTarget(null)
    setRejectReason('')
  }

  const results = useMemo(
    () => sortResults(buildResults(contest, adminRegistrations, contest.problemIds.length, { handle: user.handle, submissions }), contest.format ?? 'icpc'),
    [contest, adminRegistrations, submissions, user.handle],
  )

  const exportResults = () => {
    const header = ['排名', '名称', '学号/handle', '学校', ...contest.problemIds.map((_, i) => String.fromCharCode(65 + i)), contest.format === 'ioi' ? '总分' : '通过数', contest.format === 'icpc' || !contest.format ? '罚时' : ''].filter(Boolean).join(',')
    const rows = results
      .map((r) =>
        [
          r.rank,
          r.name,
          r.handle,
          r.school,
          ...contest.problemIds.map((_, idx) => (contest.format === 'ioi' ? r.problemScores[idx] : r.problemSolved[idx] ? '+' : '–')),
          contest.format === 'ioi' ? r.score : r.solved,
          contest.format === 'icpc' || !contest.format ? r.penalty : '',
        ]
          .filter((v) => v !== '')
          .join(','),
      )
      .join('\n')
    downloadText(`${contest.code}-results.csv`, '﻿' + header + '\n' + rows, 'text/csv;charset=utf-8')
    toast('success', '成绩已导出', `共 ${results.length} 条记录。`)
  }

  const publishAnn = () => {
    if (!annTitle.trim() || !annBody.trim()) {
      toast('warning', '公告内容不完整', '请填写标题与正文。')
      return
    }
    publishAnnouncement(contest.id, annTitle.trim(), annBody.trim())
    setAnnounceOpen(false)
    setAnnTitle('')
    setAnnBody('')
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Link to="/admin/contests" className="inline-flex items-center gap-1.5 text-[11.5px] text-muted hover:text-ink">
          <ArrowLeft className="h-3.5 w-3.5" /> 赛事管理
        </Link>
        <span className="text-faint">/</span>
        <Badge tone={statusTone[status]} dot pulse={status === 'live'}>{adminContestStatusLabel[status]}</Badge>
        <Badge tone="neutral">{isCtf ? 'CTF' : contestFormatLabel[contest.format ?? 'icpc']}</Badge>
        <Badge tone="neutral">{registrationWindowOf(contest)}</Badge>
      </div>

      <PageHeader
        eyebrow={contest.code}
        title={contest.title}
        description={contest.subtitle}
        actions={
          <>
            <Button variant="secondary" size="sm" className="h-9" onClick={() => navigate(`/contests/${contest.id}?preview=${panel}`)}>
              <Eye className="h-3.5 w-3.5" /> 选手端预览
            </Button>
            {!isCtf && mine && can('contest.announce', { contestId: contest.id }) && (
              <Button variant="secondary" size="sm" className="h-9" onClick={() => setAnnounceOpen(true)}>
                <Megaphone className="h-3.5 w-3.5" /> 发布公告
              </Button>
            )}
            {!isCtf && status === 'draft' && (
              <Button variant="primary" size="sm" className="h-9" onClick={() => saveContest(contest, { publish: true })}>
                <Play className="h-3.5 w-3.5" /> 发布赛事
              </Button>
            )}
            {!isCtf && mine && can('contest.create') && status !== 'draft' && (
              <Button variant="secondary" size="sm" className="h-9" onClick={() => setEditOpen(true)}>
                <Pencil className="h-3.5 w-3.5" /> 编辑配置
              </Button>
            )}
            {isCtf && <Badge tone="neutral">CTF · 一期预留</Badge>}
          </>
        }
      />

      {status === 'paused' && (
        <div className="mb-4 flex items-start gap-2 rounded-xl border border-amber/25 bg-amber/[0.05] px-3.5 py-2.5 text-[11.5px] leading-5 text-amber">
          <Pause className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            比赛已暂停{contest.emergencyPaused ? '（紧急暂停）' : ''}：{contest.pauseReason ?? '未填写原因'}。暂停期间不计入比赛时间，恢复后继续倒计时。
          </span>
        </div>
      )}

      {isCtf && (
        <div className="mb-4 flex items-start gap-2 rounded-xl border border-line bg-ghost px-3.5 py-2.5 text-[11.5px] leading-5 text-muted">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber" />
          <span>
            CTF 攻防赛事为一期预留：赛事类型、数据结构与展示入口已经预留，附件分发、动态 Flag、队伍隔离等能力将在二期开放，当前不提供比赛与判题功能。
          </span>
        </div>
      )}

      <Tabs
        className="mb-4"
        variant="underline"
        tabs={[
          { key: 'config', label: '基本信息' },
          { key: 'registrations', label: '报名管理', count: pending.length },
          { key: 'control', label: '比赛控制' },
          { key: 'results', label: '成绩' },
        ]}
        value={panel}
        onChange={(v) => setPanel(v as PanelKey)}
      />

      {panel === 'config' && (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          <div className="space-y-4 xl:col-span-8">
            <Panel className="p-4 sm:p-5">
              <SectionTitle title="赛事信息" />
              <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-[12px] sm:grid-cols-2">
                {[
                  { l: '比赛时间', v: `${fmtDateTime(contest.startAt)} – ${fmtTime(contest.endAt)}` },
                  { l: '报名时间', v: `${fmtDateTime(contest.registerFrom ?? contest.startAt)} 起 · ${fmtDateTime(contest.registerBy)} 截止` },
                  { l: '报名规则', v: [contest.allowIndividual ? '个人报名' : null, contest.allowTeam ? `队伍报名（${contest.teamMin ?? 2}–${contest.teamMax ?? 3} 人）` : null].filter(Boolean).join(' / ') || '—' },
                  { l: '赛制', v: contest.format === 'ioi' ? 'IOI · 子任务得分求和' : contest.format === 'unlimited' ? '无限提交制 · 错误不罚时，按通过题数排名' : `ACM 扣分制 · 错误提交罚时 ${contest.scoring?.penaltyMinutes ?? 20} 分钟/次` },
                  { l: '报名人数', v: `${fmtNum(contest.participantCount)}${contest.capacity ? ` / ${fmtNum(contest.capacity)}` : ''}` },
                  { l: '主办组织', v: contest.organizer },
                ].map((item) => (
                  <div key={item.l} className="border-b border-line pb-2">
                    <dt className="text-[10.5px] text-faint">{item.l}</dt>
                    <dd className="mt-1 text-ink">{item.v}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-3 whitespace-pre-line text-[12px] leading-6 text-muted">{contest.description}</p>
            </Panel>

            <Panel className="overflow-hidden">
              <div className="flex items-center justify-between border-b border-line px-4 py-3">
                <div className="text-[12.5px] font-semibold text-ink">赛事题目 · {contestProblems.length}</div>
                <span className="text-[10.5px] text-faint">赛制：{contestFormatLabel[contest.format ?? 'icpc']}</span>
              </div>
              <div className="divide-y divide-line">
                {contestProblems.map((p, i) => (
                  <div key={p!.id} className="flex items-center gap-3 px-4 py-2.5">
                    <span className="w-5 font-mono text-[11px] font-medium text-brand">{String.fromCharCode(65 + i)}</span>
                    <span className="min-w-0 flex-1 truncate text-[12px] text-ink">
                      <span className="text-faint">#{p!.id}</span> {p!.title}
                    </span>
                    <span className="text-[10px] text-faint">{p!.difficulty}</span>
                    <Badge tone={statusOfProblem(p!) === 'published' ? (p!.visibleToStudents ?? true ? 'green' : 'neutral') : 'amber'}>
                      {statusOfProblem(p!) !== 'published'
                        ? problemStatusLabel[statusOfProblem(p!)]
                        : p!.visibleToStudents ?? true
                          ? '学生可见'
                          : '学生不可见'}
                    </Badge>
                  </div>
                ))}
                {contestProblems.length === 0 && <div className="px-4 py-8 text-center text-[11.5px] text-faint">尚未配置题目。</div>}
              </div>
            </Panel>

            <Panel className="p-4">
              <SectionTitle title="赛事规则" />
              <ul className="space-y-1.5">
                {contest.rules.map((rule) => (
                  <li key={rule} className="flex gap-2 text-[11.5px] leading-5 text-muted">
                    <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-brand" />
                    {rule}
                  </li>
                ))}
              </ul>
            </Panel>
          </div>

          <div className="space-y-4 xl:col-span-4">
            <Panel className="p-4">
              <SectionTitle title="公告" action={<span className="text-[10.5px] text-faint">{contest.announcements.length} 条</span>} />
              <div className="space-y-2.5">
                {contest.announcements.slice(0, 4).map((a, i) => (
                  <div key={i} className="rounded-lg border border-line bg-ghost px-3 py-2">
                    <div className="flex items-center justify-between">
                      <span className="truncate text-[11.5px] font-medium text-ink">{a.title}</span>
                      <span className="shrink-0 text-[9.5px] text-faint">{a.time}</span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-[10.5px] leading-4 text-muted">{a.body}</p>
                  </div>
                ))}
                {contest.announcements.length === 0 && <div className="text-[11px] text-faint">还没有发布公告。</div>}
              </div>
            </Panel>

            <Panel className="p-4">
              <SectionTitle title="操作记录" />
              <div className="space-y-2.5">
                {events.slice(0, 8).map((e) => (
                  <div key={e.id} className="flex gap-2.5">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand/60" />
                    <div className="min-w-0">
                      <div className="text-[11px] text-ink">{e.action}</div>
                      <div className="text-[9.5px] text-faint">{e.actor} · {relTime(e.at)}</div>
                      {e.detail && <div className="mt-0.5 truncate text-[10px] text-muted">{e.detail}</div>}
                    </div>
                  </div>
                ))}
                {events.length === 0 && <div className="text-[11px] text-faint">暂无操作记录。</div>}
              </div>
            </Panel>
          </div>
        </div>
      )}

      {panel === 'registrations' && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <Select value={regType} onChange={(e) => setRegType(e.target.value as typeof regType)} className="h-9 w-[120px] text-[11.5px]" aria-label="报名类型">
                <option value="all">全部类型</option>
                <option value="individual">个人报名</option>
                <option value="team">队伍报名</option>
              </Select>
              <Select value={regStatus} onChange={(e) => setRegStatus(e.target.value as typeof regStatus)} className="h-9 w-[120px] text-[11.5px]" aria-label="审核状态">
                <option value="all">全部状态</option>
                <option value="待审核">待审核</option>
                <option value="已通过">已通过</option>
                <option value="已拒绝">已拒绝</option>
                <option value="已撤回">已撤销</option>
              </Select>
              <span className="text-[11px] text-faint">共 {filteredRegs.length} 条 · 待审核 {selectablePending.length} 条</span>
            </div>
            {mine && can('contest.review', { contestId: contest.id }) && (
              <Button variant="primary" size="sm" className="h-9" disabled={checked.size === 0} onClick={confirmBatch}>
                <Check className="h-3.5 w-3.5" /> 批量通过（{checked.size}）
              </Button>
            )}
          </div>

          <Panel className="overflow-hidden">
            <div className="overflow-x-auto">
              <div className="min-w-[920px]">
                <div className="grid grid-cols-[32px_minmax(0,1.1fr)_minmax(0,1.2fr)_90px_110px_90px_120px] items-center gap-3 border-b border-line bg-ghost px-4 py-2.5">
                  <span />
                  {['报名人 / 队伍', '赛事资料', '类型', '报名时间', '状态', '操作'].map((h) => (
                    <span key={h} className="table-head">{h}</span>
                  ))}
                </div>
                <div className="divide-y divide-line">
                  {filteredRegs.map((r) => (
                    <div key={r.id} className="grid grid-cols-[32px_minmax(0,1.1fr)_minmax(0,1.2fr)_90px_110px_90px_120px] items-center gap-3 px-4 py-2.5 transition hover:bg-ghost-strong">
                      <input
                        type="checkbox"
                        aria-label={`选择 ${r.name}`}
                        checked={checked.has(r.id)}
                        disabled={r.status !== '待审核'}
                        onChange={() =>
                          setChecked((prev) => {
                            const next = new Set(prev)
                            if (next.has(r.id)) next.delete(r.id)
                            else next.add(r.id)
                            return next
                          })
                        }
                        className="h-3.5 w-3.5 accent-[rgb(var(--brand))] disabled:opacity-30"
                      />
                      <div className="flex min-w-0 items-center gap-2">
                        <Avatar name={r.team ?? r.name} hue={(r.name.charCodeAt(0) * 7) % 360} size="xs" />
                        <div className="min-w-0">
                          <button onClick={() => setDetail(r)} className="block max-w-full truncate text-left text-[11.5px] text-ink hover:text-brand">
                            {r.registrationType === 'team' && r.team ? r.team : r.name}
                          </button>
                          <div className="truncate text-[9.5px] text-faint">
                            {r.registrationType === 'team' ? `队长 ${r.name}` : `@${r.handle}`}
                          </div>
                        </div>
                      </div>
                      <div className="min-w-0 text-[10.5px] text-muted">
                        <div className="truncate">{r.school}</div>
                        <div className="truncate text-[9.5px] text-faint">{r.profile?.studentNo || '—'} · {r.profile?.college || '—'}</div>
                      </div>
                      <span className="text-[10.5px] text-muted">{r.registrationType === 'team' ? '队伍' : '个人'}</span>
                      <span className="text-[9.5px] text-faint">{relTime(r.at)}</span>
                      <Badge tone={regStatusTone[r.status]}>{r.status}</Badge>
                      <div className="flex items-center gap-1">
                        {r.status === '待审核' && mine && can('contest.review', { contestId: contest.id }) ? (
                          <>
                            <button
                              onClick={() => reviewContestRegistration(r.id, 'approved')}
                              className="rounded-md border border-green/25 bg-green/[0.06] p-1.5 text-green transition hover:bg-green/[0.12]"
                              title="通过报名"
                            >
                              <Check className="h-3 w-3" />
                            </button>
                            <button
                              onClick={() => { setRejectTarget(r); setRejectReason('') }}
                              className="rounded-md border border-rose/25 bg-rose/[0.06] p-1.5 text-rose transition hover:bg-rose/[0.12]"
                              title="拒绝报名"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </>
                        ) : (
                          <button onClick={() => setDetail(r)} className="text-[10px] text-brand hover:underline">详情</button>
                        )}
                      </div>
                    </div>
                  ))}
                  {filteredRegs.length === 0 && (
                    <div className="px-4 py-12 text-center text-[11.5px] text-faint">当前筛选下没有报名记录。</div>
                  )}
                </div>
              </div>
            </div>
            <div className="border-t border-line bg-ghost px-4 py-2.5 text-[10.5px] text-faint">
              批量通过只处理当前赛事、当前报名类型中的待审核记录；队伍以整队为单位审批。
            </div>
          </Panel>
        </div>
      )}

      {panel === 'control' && (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          <div className="space-y-4 xl:col-span-8">
            <Panel className="p-4 sm:p-5">
              <SectionTitle title="比赛状态" />
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  { l: '当前状态', v: adminContestStatusLabel[status] },
                  { l: '计划开始', v: fmtDateTime(contest.startAt) },
                  { l: '结束时间', v: fmtDateTime(contest.endAt) },
                  { l: '剩余时间', v: status === 'paused' ? `冻结 ${Math.max(0, Math.round(((contest.pausedRemainingMs ?? 0) / 60_000)))} 分钟` : status === 'ended' ? '已结束' : `${Math.max(0, Math.round((contest.endAt - Date.now()) / 60_000))} 分钟` },
                ].map((item) => (
                  <div key={item.l} className="rounded-lg border border-line bg-ghost px-3 py-2.5">
                    <div className="text-[10px] text-faint">{item.l}</div>
                    <div className="mt-1 text-[12px] text-ink">{item.v}</div>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {status === 'draft' && (
                  <Button variant="primary" onClick={() => saveContest(contest, { publish: true })}>
                    <Play className="h-4 w-4" /> 发布赛事
                  </Button>
                )}
                {status === 'upcoming' && mine && can('contest.control', { contestId: contest.id }) && (
                  <Button variant="primary" onClick={() => setConfirm({ kind: 'start', contest })}>
                    <Play className="h-4 w-4" /> 提前开始
                  </Button>
                )}
                {status === 'live' && mine && can('contest.control', { contestId: contest.id }) && (
                  <>
                    <Button variant="secondary" onClick={() => setPauseOpen(true)}>
                      <Pause className="h-4 w-4" /> 暂停比赛
                    </Button>
                    <Button variant="danger" onClick={() => setConfirm({ kind: 'end', contest })}>
                      <Square className="h-4 w-4" /> 结束比赛
                    </Button>
                  </>
                )}
                {status === 'paused' && mine && can('contest.control', { contestId: contest.id }) && (
                  <>
                    <Button variant="primary" onClick={doResume}>
                      <Play className="h-4 w-4" /> 恢复比赛
                    </Button>
                    <Button variant="danger" onClick={() => setConfirm({ kind: 'end', contest })}>
                      <Square className="h-4 w-4" /> 结束比赛
                    </Button>
                  </>
                )}
                {status === 'ended' && <span className="text-[11.5px] text-muted">比赛已结束，最终排行榜已生成。</span>}
              </div>
              <div className="mt-3 rounded-lg border border-line bg-ghost px-3 py-2.5 text-[10.5px] leading-5 text-muted">
                定时开始：到达计划开始时间后系统自动开始。提前开始会以实际开始时间重新计算剩余时间。暂停时间不计入比赛时间。
              </div>
            </Panel>

            <Panel className="p-4">
              <SectionTitle title="紧急暂停" action={<Badge tone={offlineNodes.length ? 'rose' : 'green'} dot>{offlineNodes.length ? '服务异常' : '服务正常'}</Badge>} />
              {offlineNodes.length > 0 ? (
                <div className="space-y-2.5">
                  <div className="flex items-start gap-2 rounded-lg border border-rose/20 bg-rose/[0.05] px-3 py-2.5 text-[11px] leading-5 text-rose">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    判题节点 {offlineNodes.map((n) => n.id).join('、')} 心跳中断，可能影响本场赛事的提交与结算。
                  </div>
                  {mine && can('contest.control', { contestId: contest.id }) && status === 'live' ? (
                    <Button variant="danger" onClick={() => emergencyPause(true)}>
                      紧急暂停本场赛事
                    </Button>
                  ) : (
                    <p className="text-[10.5px] text-faint">
                      {status !== 'live' ? '只有进行中的赛事需要紧急暂停。' : '你没有该赛事的比赛控制权限。'}
                    </p>
                  )}
                </div>
              ) : (
                <div className="text-[11.5px] text-muted">判题服务在线，无需紧急暂停。发生故障时，此处会提供服务端暂停入口。</div>
              )}
            </Panel>
          </div>

          <div className="xl:col-span-4">
            <Panel className="p-4">
              <SectionTitle title="操作记录" />
              <div className="space-y-2.5">
                {events.filter((e) => ['开始比赛', '暂停比赛', '恢复比赛', '结束比赛', '紧急暂停'].includes(e.action)).map((e) => (
                  <div key={e.id} className="flex gap-2.5">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand/60" />
                    <div>
                      <div className="text-[11px] text-ink">{e.action}</div>
                      <div className="text-[9.5px] text-faint">{e.actor} · {relTime(e.at)}</div>
                      {e.detail && <div className="mt-0.5 text-[10px] text-muted">{e.detail}</div>}
                    </div>
                  </div>
                ))}
                {events.filter((e) => ['开始比赛', '暂停比赛', '恢复比赛', '结束比赛', '紧急暂停'].includes(e.action)).length === 0 && (
                  <div className="text-[11px] text-faint">暂无比赛控制记录。</div>
                )}
              </div>
            </Panel>
          </div>
        </div>
      )}

      {panel === 'results' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-[11.5px] text-muted">
              依据已通过报名的参赛名额生成，{contest.format === 'ioi' ? '按题目得分求和排名' : contest.format === 'unlimited' ? '按通过题数排名，同题数并列' : '按通过题数与罚时排名，同题数同罚时并列'}。
            </div>
            <Button variant="secondary" size="sm" className="h-9" onClick={exportResults} disabled={!(mine && can('contest.results', { contestId: contest.id }))}>
              <Download className="h-3.5 w-3.5" /> 导出成绩
            </Button>
          </div>
          <Panel className="overflow-hidden">
            <div className="overflow-x-auto">
              <div className="min-w-[760px]">
                <div className="flex items-center gap-3 border-b border-line bg-ghost px-4 py-2.5">
                  <span className="w-10 table-head">排名</span>
                  <span className="min-w-0 flex-1 table-head">参赛者</span>
                  {contest.problemIds.map((_, i) => (
                    <span key={i} className="w-12 text-center table-head">{String.fromCharCode(65 + i)}</span>
                  ))}
                  <span className="w-16 text-center table-head">{contest.format === 'ioi' ? '总分' : '通过'}</span>
                  {(contest.format === 'icpc' || !contest.format) && <span className="w-16 text-center table-head">罚时</span>}
                </div>
                <div className="divide-y divide-line">
                  {results.map((row) => (
                    <div key={row.key} className="flex items-center gap-3 px-4 py-2.5">
                      <span className={cn('w-10 font-display text-[12px] font-semibold', row.rank <= 3 ? 'text-brand' : 'text-faint')}>{row.rank}</span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[11.5px] text-ink">{row.name}</div>
                        <div className="truncate text-[9.5px] text-faint">{row.school} · {row.type === 'team' ? '队伍' : '个人'}</div>
                      </div>
                      {contest.problemIds.map((_, idx) => (
                        <span key={idx} className="w-12 text-center">
                          {contest.format === 'ioi' ? (
                            <span className={cn('font-mono text-[10.5px]', row.problemScores[idx] > 0 ? 'text-ink' : 'text-faint')}>{row.problemScores[idx]}</span>
                          ) : (
                            <span className={cn('font-mono text-[10.5px]', row.problemSolved[idx] ? 'text-green' : 'text-faint')}>{row.problemSolved[idx] ? '+' : '–'}</span>
                          )}
                        </span>
                      ))}
                      <span className="w-16 text-center font-mono text-[11px] text-ink">{contest.format === 'ioi' ? row.score : row.solved}</span>
                      {(contest.format === 'icpc' || !contest.format) && <span className="w-16 text-center font-mono text-[10.5px] text-muted">{row.penalty}</span>}
                    </div>
                  ))}
                  {results.length === 0 && <div className="px-4 py-12 text-center text-[11.5px] text-faint">暂无已通过报名的参赛者。</div>}
                </div>
              </div>
            </div>
          </Panel>
        </div>
      )}

      {/* 编辑配置 */}
      {editOpen && (
        <ContestWizard
          open
          contest={contest}
          onClose={() => setEditOpen(false)}
          onSave={(next, publish) => {
            saveContest(next, { publish })
            setEditOpen(false)
          }}
        />
      )}

      {/* 公告 */}
      <Modal
        open={announceOpen}
        onClose={() => setAnnounceOpen(false)}
        title="发布赛事公告"
        description={contest.title}
        footer={
          <>
            <Button variant="ghost" onClick={() => setAnnounceOpen(false)}>取消</Button>
            <Button variant="primary" onClick={publishAnn}><Megaphone className="h-4 w-4" /> 发布公告</Button>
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
          <div className="rounded-lg border border-line bg-ghost px-3 py-2.5 text-[10.5px] leading-5 text-muted">
            公告会立即出现在已报名选手的赛事详情与消息中心。
          </div>
        </div>
      </Modal>

      {/* 暂停原因 */}
      <Modal
        open={pauseOpen}
        onClose={() => setPauseOpen(false)}
        size="sm"
        title="暂停比赛"
        description="暂停后停止接受新提交，剩余比赛时间冻结。"
        footer={
          <>
            <Button variant="ghost" onClick={() => setPauseOpen(false)}>取消</Button>
            <Button variant="danger" onClick={doPause}>确认暂停</Button>
          </>
        }
      >
        <Field label="暂停原因" required hint="会通知参赛选手。">
          <Textarea value={pauseReason} onChange={(e) => setPauseReason(e.target.value)} className="min-h-[88px]" placeholder="例如：判题队列异常，正在紧急处理。" />
        </Field>
      </Modal>

      {/* 开始 / 结束确认 */}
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
            ? '开始后赛事切换为进行中，选手端解锁题目与竞赛工作台，剩余时间按当前时间重新计算。'
            : '结束后停止接收提交，完成必要的判题结算并生成最终排行榜。'}
        </div>
      </Modal>

      {/* 拒绝理由 */}
      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        size="sm"
        title="拒绝报名"
        description={rejectTarget ? `${rejectTarget.team ?? rejectTarget.name} · ${contest.title}` : undefined}
        footer={
          <>
            <Button variant="ghost" onClick={() => setRejectTarget(null)}>取消</Button>
            <Button variant="danger" onClick={doReject}>拒绝并通知申请人</Button>
          </>
        }
      >
        <Field label="拒绝理由" required hint="申请人会在消息中心看到该理由，并可在报名截止前修改后重新申请。">
          <Textarea value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} className="min-h-[96px]" placeholder="例如：学号与学院信息不匹配，请核对后重新提交。" />
        </Field>
      </Modal>

      {/* 报名详情 */}
      <Modal
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={detail ? (detail.team ?? detail.name) : '报名详情'}
        description={detail ? `${detail.contestTitle} · ${detail.status}` : undefined}
        size="lg"
        footer={<Button variant="ghost" onClick={() => setDetail(null)}>关闭</Button>}
      >
        {detail && (
          <div className="space-y-4 p-4">
            <div className="flex items-center gap-3">
              <Avatar name={detail.team ?? detail.name} hue={(detail.name.charCodeAt(0) * 7) % 360} size="lg" />
              <div>
                <div className="text-[14px] font-semibold text-ink">{detail.team ?? detail.name}</div>
                <div className="mt-0.5 text-[10.5px] text-faint">
                  {detail.registrationType === 'team' ? '队伍报名 · 队长 ' : '个人报名 · '}{detail.name}
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[
                { l: '姓名', v: detail.profile?.name ?? detail.name },
                { l: '学校', v: detail.profile?.school ?? detail.school },
                { l: '学号', v: detail.profile?.studentNo || '—' },
                { l: '学院', v: detail.profile?.college || '—' },
                { l: '专业', v: detail.profile?.major || '—' },
                { l: '年级', v: detail.profile?.grade || '—' },
                { l: '手机', v: detail.profile?.phone || '—' },
                { l: '邮箱', v: detail.profile?.email || '—' },
              ].map((f) => (
                <div key={f.l} className="rounded-lg border border-line bg-ghost px-2.5 py-2">
                  <div className="text-[9.5px] text-faint">{f.l}</div>
                  <div className="mt-0.5 truncate text-[11px] text-ink">{f.v}</div>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between rounded-lg border border-line px-3 py-2 text-[11px]">
              <span className="text-faint">审核状态</span>
              <Badge tone={regStatusTone[detail.status]}>{detail.status}</Badge>
            </div>
            {detail.rejectReason && (
              <div className="rounded-lg border border-rose/20 bg-rose/[0.05] px-3 py-2.5 text-[10.5px] leading-5 text-rose">
                拒绝原因：{detail.rejectReason}
              </div>
            )}
            <div className="text-[10px] text-faint">
              提交时间 {fmtDateTime(detail.at)}{detail.reviewedBy ? ` · ${detail.reviewedBy} 于 ${detail.reviewedAt ? fmtDateTime(detail.reviewedAt) : '—'} 审核` : ''}
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
