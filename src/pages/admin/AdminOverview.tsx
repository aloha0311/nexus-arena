import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  FileCode2,
  Server,
} from 'lucide-react'
import { useApp } from '../../lib/store'
import { cn, fmtNum, relTime } from '../../lib/utils'
import { Panel } from '../../components/ui/Panel'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { ContestCover } from '../../components/shared/ContestCover'
import { Countdown, CountdownCells, useNow } from '../../components/ui/Countdown'
import {
  adminContestStatusLabel,
  adminContestStatusOf,
  contestFormatLabel,
  permissionLabel,
  permissionScope,
  problemStatusLabel,
  problemStatusTone,
  registrationWindowOf,
  statusOfProblem,
} from '../../lib/teacher'

const statusTone = {
  draft: 'neutral',
  upcoming: 'brand',
  live: 'green',
  paused: 'amber',
  ended: 'neutral',
} as const

function greeting() {
  const h = new Date().getHours()
  if (h < 6) return '夜深了'
  if (h < 12) return '上午好'
  if (h < 18) return '下午好'
  return '晚上好'
}

function PanelHead({
  eyebrow,
  title,
  action,
}: {
  eyebrow: string
  title: string
  action?: React.ReactNode
}) {
  return (
    <div className="mb-4 flex items-end justify-between gap-3">
      <div>
        <div className="mono-label">{eyebrow}</div>
        <div className="mt-1 text-[13px] font-semibold tracking-[-0.01em] text-ink">{title}</div>
      </div>
      {action}
    </div>
  )
}

export function AdminOverview() {
  const { contests, problems, adminRegistrations, judgeNodes, teacher, can, grants, visibleContestsFor } = useApp()

  const myContests = useMemo(
    () => visibleContestsFor(teacher.id).filter((c) => c.type !== 'ctf' && c.id !== 'simulation-starter'),
    [visibleContestsFor, teacher.id],
  )
  // 我的题目：拥有题目创建/审核权限时视为全部可管理
  const myProblems = can('problem.edit') || can('problem.review') ? problems : []

  /** 我在某场赛事上的权限标签。 */
  const permsOfContest = (contestId: string) => {
    if (teacher.role === 'super') return ['超管权限']
    const labels: string[] = []
    if (myContests.find((c) => c.id === contestId)?.createdBy === teacher.id) labels.push('创建者')
    const active = grants.filter((g) => g.teacherId === teacher.id && !g.revokedAt && g.contestIds.includes(contestId))
    active.forEach((g) => g.permissions.forEach((p) => {
      if (permissionScope[p] !== 'none' && !labels.includes(permissionLabel[p])) labels.push(permissionLabel[p])
    }))
    return labels
  }

  const reviewableContestIds = new Set(myContests.filter((c) => can('contest.review', { contestId: c.id })).map((c) => c.id))
  const pendingRegistrations = adminRegistrations.filter((r) => r.status === '待审核' && reviewableContestIds.has(r.contestId))
  // 只有拥有题目审核权限时才出现待审核题目
  const pendingProblems = can('problem.review') ? problems.filter((p) => statusOfProblem(p) === 'review') : []
  const offlineNodes = judgeNodes.filter((n) => !n.online)
  const now = useNow()
  const liveContests = myContests.filter((c) => adminContestStatusOf(c, now) === 'live')
  // 只有对进行中的赛事拥有比赛控制权限时，才建议暂停
  const pausableContests = liveContests.filter((c) => can('contest.control', { contestId: c.id }))

  const todos = [
    ...(pendingRegistrations.length > 0
      ? [{
          key: 'registrations',
          label: '待审核报名',
          count: pendingRegistrations.length,
          detail: pendingRegistrations.length
            ? Array.from(new Set(pendingRegistrations.map((r) => r.contestTitle))).slice(0, 2).join(' · ')
            : '当前没有待审核报名',
          action: pendingRegistrations.length ? '进入赛事处理报名' : '查看全部赛事',
          to: pendingRegistrations.length ? `/admin/contests/${pendingRegistrations[0].contestId}?panel=registrations` : '/admin/contests',
          icon: ClipboardList,
          tone: 'text-amber border-amber/25 bg-amber/[0.06]',
        }]
      : []),
    ...(pendingProblems.length > 0
      ? [{
          key: 'problems',
          label: '待审核题目',
          count: pendingProblems.length,
          detail: pendingProblems.length ? pendingProblems.slice(0, 2).map((p) => p.title).join(' · ') : '题目审核队列已清空',
          action: '打开题目审核',
          to: '/admin/problems?status=review',
          icon: FileCode2,
          tone: 'text-brand border-brand/25 bg-brand/[0.06]',
        }]
      : []),
    ...(offlineNodes.length > 0 && pausableContests.length > 0
      ? [{
          key: 'judge',
          label: '建议暂停比赛',
          count: pausableContests.length,
          detail: `判题节点异常（${offlineNodes.map((n) => n.id).join('、')}），${pausableContests.map((c) => c.title).slice(0, 2).join(' · ')} 正在进行`,
          action: '前往处理',
          to: '/admin/judge',
          icon: AlertTriangle,
          tone: 'text-rose border-rose/25 bg-rose/[0.06]',
        }]
      : []),
  ]

  const totalTodos = todos.reduce((sum, t) => sum + t.count, 0)
  const visibleProblems = myProblems.filter((p) => p.visibleToStudents ?? true).length

  return (
    <div className="space-y-5">
      {/* ---------------- hero ---------------- */}
      <section className="panel noise relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -left-24 -top-40 h-[360px] w-[360px] rounded-full bg-brand/[0.16] blur-[100px]" />
          <div className="absolute right-10 top-0 h-[220px] w-[380px] rounded-full bg-cyan/[0.05] blur-[80px]" />
          <svg className="absolute right-0 top-0 h-full w-[560px] opacity-40" viewBox="0 0 560 320" fill="none" aria-hidden>
            <circle cx="430" cy="160" r="150" stroke="rgba(147,164,188,.07)" />
            <circle cx="430" cy="160" r="110" stroke="rgba(147,164,188,.06)" strokeDasharray="3 6" />
            <circle cx="430" cy="160" r="70" stroke="rgba(114,91,255,.14)" />
            <path d="M430 10v300M280 160h300" stroke="rgba(147,164,188,.05)" />
            <path d="M310 160 L430 40 L550 160 L430 280 Z" stroke="rgba(114,91,255,.12)" />
          </svg>
        </div>

        <div className="relative p-5 sm:p-7 lg:p-8">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11.5px] text-muted">
                {new Date().toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' })}
              </span>
              {offlineNodes.length > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-md border border-rose/25 bg-rose/10 px-2 py-0.5 text-[11px] text-rose">
                  <span className="h-1.5 w-1.5 rounded-full bg-current" />
                  判题服务异常
                </span>
              )}
            </div>
            <h1 className="mt-3 text-[28px] font-semibold leading-[1.2] tracking-[-0.03em] sm:text-[36px]">
              {greeting()}，<span className="text-gradient">{teacher.name}</span>
            </h1>
          </div>

          {/* 判题服务状态条 */}
          <div className="mt-4 border-t border-line pt-4">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0">
                <div className="text-[11px] font-medium text-muted">判题服务</div>
                <div className="mt-1 flex flex-wrap items-end gap-2">
                  <span className={cn('font-display text-[30px] font-semibold leading-none', offlineNodes.length ? 'text-rose' : 'text-ink')}>
                    {judgeNodes.length - offlineNodes.length}
                    <span className="text-[15px] text-faint"> / {judgeNodes.length}</span>
                  </span>
                  <span className="text-[12px] font-medium text-faint">节点在线</span>
                  <span className="text-[10.5px] text-faint">
                    {offlineNodes.length ? `${offlineNodes.map((n) => n.id).join('、')} 心跳中断` : '全部节点心跳正常'}
                  </span>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Link to="/admin/judge">
                  <Button size="sm" variant={offlineNodes.length ? 'danger' : 'secondary'}>
                    <Server className="h-3.5 w-3.5" /> 查看判题服务
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>

      </section>

      <Panel className="relative overflow-hidden p-4 sm:p-5">
        <PanelHead eyebrow="TODO" title="我的待办" action={<span className="text-[10px] text-faint">{totalTodos} 项</span>} />
        {todos.length === 0 ? (
          <div className="flex items-center gap-2 py-3 text-[11px] text-muted">
            <CheckCircle2 className="h-3.5 w-3.5 text-green" /> 当前没有需要处理的事项
          </div>
        ) : (
          <div className="divide-y divide-line">
            {todos.map((todo) => {
              const Icon = todo.icon
              return (
                <Link
                  key={todo.key}
                  to={todo.to}
                  className="group flex items-start gap-2.5 px-2 py-3 transition hover:bg-ghost"
                >
                  <span className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border', todo.tone)}>
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-[11.5px] font-medium text-ink">{todo.label}</span>
                      <span className="shrink-0 font-display text-[14px] font-semibold text-ink">{todo.count}</span>
                    </span>
                    <span className="mt-0.5 line-clamp-2 block text-[9.5px] leading-4 text-faint">{todo.detail}</span>
                  </span>
                </Link>
              )
            })}
          </div>
        )}
      </Panel>

      <Panel className="overflow-hidden">
        <div className="border-b border-line px-4 py-3">
          <div className="mono-label">LIVE CONTESTS</div>
          <h2 className="mt-1 text-[13px] font-semibold text-ink">赛事直播</h2>
        </div>
        {liveContests.length ? (
          <div className="divide-y divide-line">
            {liveContests.map((contest) => (
              <article key={contest.id} className="grid gap-3 p-4 sm:grid-cols-[180px_minmax(0,1fr)] sm:gap-5">
                  <ContestCover cover={contest.cover} code={contest.code} className="min-h-[112px] rounded-lg">
                    <div className="absolute left-4 top-3 flex flex-wrap gap-1.5">
                      <Badge tone="green" dot pulse>进行中</Badge>
                      <Badge tone="neutral">{contest.type === 'team' ? '团队赛' : '个人赛'}</Badge>
                    </div>
                  </ContestCover>
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
                    <div className="min-w-0 flex-1 basis-48">
                      <h3 className="text-[15px] font-semibold leading-snug text-ink">{contest.title}</h3>
                      <p className="mt-1.5 text-xs text-muted">
                        {contest.organizer} · {contest.problemIds.length} 题 · {fmtNum(contest.participantCount)} 人报名
                      </p>
                    </div>
                    <CountdownCells target={contest.endAt} label="距结束" tone="brand" />
                    <Link to={`/admin/contests/${contest.id}`} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-line bg-card px-3 text-xs font-medium text-ink transition hover:border-brand/30 hover:text-brand">
                      赛事详情 <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="px-4 py-8 text-center text-xs text-muted">当前没有进行中的赛事。</p>
        )}
      </Panel>

      {/* 我的赛事 */}
      <Panel className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <div>
            <div className="mono-label">MY CONTESTS</div>
            <div className="mt-1 text-[13px] font-semibold text-ink">我的赛事</div>
          </div>
          <Link to="/admin/contests" className="flex items-center gap-1 text-[10px] text-faint transition hover:text-ink">
            赛事管理 <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
        {myContests.length === 0 ? (
          <div className="px-4 py-10 text-center text-[12px] text-muted">当前没有你有权限的赛事。</div>
        ) : (
          <div className="divide-y divide-line">
            {myContests.slice(0, 6).map((contest) => {
              const status = adminContestStatusOf(contest)
              const pending = adminRegistrations.filter((r) => r.contestId === contest.id && r.status === '待审核').length
              const perms = permsOfContest(contest.id)
              return (
                <Link
                  key={contest.id}
                  to={`/admin/contests/${contest.id}`}
                  className="group flex flex-wrap items-center gap-3 px-4 py-3 transition hover:bg-ghost"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <Badge tone={statusTone[status]} dot pulse={status === 'live'}>{adminContestStatusLabel[status]}</Badge>
                      <span className="text-[10.5px] text-faint">
                        {contestFormatLabel[contest.format ?? 'icpc']} · {contest.problemIds.length} 题 · {registrationWindowOf(contest)}
                      </span>
                    </div>
                    <div className="mt-1 truncate text-[13.5px] font-semibold text-ink transition group-hover:text-brand">
                      {contest.title}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1">
                      {perms.length ? perms.map((p) => <Badge key={p} tone="neutral">{p}</Badge>) : <span className="text-[10px] text-faint">只读</span>}
                      {pending > 0 && <span className="text-[10px] text-amber">待审报名 {pending}</span>}
                      {status === 'live' && <Countdown target={contest.endAt} className="text-[10px] text-brand" />}
                    </div>
                  </div>
                  <span className="shrink-0 text-[10px] text-faint transition group-hover:text-brand">进入赛事 →</span>
                </Link>
              )
            })}
          </div>
        )}
      </Panel>

      {/* 我的题目 */}
      <Panel className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <div>
            <div className="mono-label">MY PROBLEMS</div>
            <div className="mt-1 text-[13px] font-semibold text-ink">我的题目</div>
          </div>
          <Link to="/admin/problems" className="flex items-center gap-1 text-[10px] text-faint transition hover:text-ink">
            题目管理 <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
        <div className="hidden grid-cols-[minmax(0,1fr)_110px_80px_90px] gap-3 border-b border-line px-4 py-2 sm:grid">
          {['题目', '分类', '难度', '状态'].map((h) => <span key={h} className="table-head">{h}</span>)}
        </div>
        <div className="divide-y divide-line">
          {myProblems.slice(0, 8).map((p) => (
            <Link
              key={p.id}
              to={`/problems/${p.id}?from=admin`}
              className="group flex items-center gap-3 px-4 py-2.5 transition hover:bg-ghost"
            >
              <span className="font-mono text-[9px] text-faint">#{p.id}</span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[11.5px] text-ink transition group-hover:text-brand">{p.title}</div>
                <div className="mt-0.5 truncate text-[9px] text-faint">
                  {p.tags.slice(0, 3).join(' · ') || p.category} · {relTime(p.updatedAt ?? Date.now())}
                </div>
              </div>
              <span className="hidden w-[110px] truncate text-[10.5px] text-muted sm:block">{p.category}</span>
              <span className={cn('hidden w-[80px] text-[10px] sm:block', p.difficulty === 'Hard' ? 'text-rose' : p.difficulty === 'Medium' ? 'text-amber' : 'text-green')}>
                {p.difficulty === 'Hard' ? '困难' : p.difficulty === 'Medium' ? '中等' : '简单'}
              </span>
              <Badge tone={problemStatusTone[statusOfProblem(p)]}>{problemStatusLabel[statusOfProblem(p)]}</Badge>
            </Link>
          ))}
          {myProblems.length === 0 && <div className="px-4 py-10 text-center text-[11.5px] text-faint">还没有题目</div>}
        </div>
        <div className="flex items-center justify-between border-t border-line bg-ghost px-4 py-2 text-[10px] text-faint">
          <span>共 {myProblems.length} 道题目</span>
          <span>学生端可见 {visibleProblems} 道</span>
        </div>
      </Panel>
    </div>
  )
}
