import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, ArrowRight, ClipboardList, FileCode2, LibraryBig, Plus } from 'lucide-react'
import { useApp } from '../../lib/store'
import { cn, relTime } from '../../lib/utils'
import { PageHeader, Panel, SectionTitle } from '../../components/ui/Panel'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import {
  adminContestStatusLabel,
  adminContestStatusOf,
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

export function AdminOverview() {
  const { contests, problems, adminRegistrations, judgeNodes, teacher, can, grants, visibleContestsFor } = useApp()

  const myContests = useMemo(
    () => visibleContestsFor(teacher.id).filter((c) => c.type !== 'ctf'),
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

  const myContestIds = new Set(myContests.map((c) => c.id))
  const pendingRegistrations = adminRegistrations.filter((r) => r.status === '待审核' && myContestIds.has(r.contestId))
  // 只有拥有题目审核权限时才出现待审核题目
  const pendingProblems = can('problem.review') ? problems.filter((p) => statusOfProblem(p) === 'review') : []
  const offlineNodes = judgeNodes.filter((n) => !n.online)
  const activeContests = myContests.filter((c) => ['live', 'paused'].includes(adminContestStatusOf(c)))
  // 只有对进行中的赛事拥有比赛控制权限时，才建议暂停
  const pausableContests = myContests.filter(
    (c) => adminContestStatusOf(c) === 'live' && can('contest.control', { contestId: c.id }),
  )

  const todos = [
    ...(can('contest.review')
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
    ...(can('problem.review')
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

  return (
    <div className="space-y-6">
      {offlineNodes.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-rose/25 bg-rose/[0.05] px-3.5 py-2.5 text-[11.5px] text-rose">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>判题服务异常：{offlineNodes.map((n) => n.id).join('、')} 心跳中断，可能影响正在进行赛事的提交与结算。</span>
          <Link to="/admin/judge" className="ml-auto shrink-0 text-[11px] font-medium text-rose hover:underline">查看判题服务 →</Link>
        </div>
      )}

      <PageHeader
        eyebrow="工作台"
        title={`${teacher.name}，今天需要处理 ${totalTodos} 项事项`}
        description="工作台只展示与你有关的待办、赛事和题目。点击任一事项即可进入对应业务页面。"
        actions={
          <>
            {can('problem.edit') && (
              <Link to="/admin/problems?create=1">
                <Button variant="secondary" size="sm" className="h-9">
                  <FileCode2 className="h-3.5 w-3.5" /> 创建题目
                </Button>
              </Link>
            )}
            {can('contest.create') && (
              <Link to="/admin/contests?create=1">
                <Button variant="primary" size="sm" className="h-9">
                  <Plus className="h-3.5 w-3.5" /> 创建赛事
                </Button>
              </Link>
            )}
          </>
        }
      />

      {/* 待办 */}
      <section>
        <SectionTitle title="我的待办" action={<span className="text-[11px] text-faint">共 {totalTodos} 项</span>} />
        {todos.length === 0 ? (
          <Panel className="p-8 text-center text-[11.5px] text-muted">当前没有需要处理的事项。</Panel>
        ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {todos.map((todo) => {
            const Icon = todo.icon
            return (
              <Panel key={todo.key} className="flex flex-col p-4">
                <div className="flex items-start justify-between gap-3">
                  <span className={cn('flex h-9 w-9 items-center justify-center rounded-lg border', todo.tone)}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className={cn('font-display text-[28px] font-semibold leading-none', todo.count > 0 ? 'text-ink' : 'text-faint')}>
                    {todo.count}
                  </span>
                </div>
                <div className="mt-3 text-[13px] font-medium text-ink">{todo.label}</div>
                <p className="mt-1 line-clamp-2 min-h-[32px] text-[11px] leading-4 text-muted">{todo.detail}</p>
                <Link
                  to={todo.to}
                  className="mt-3 flex items-center justify-between rounded-lg border border-line bg-ghost px-2.5 py-2 text-[11px] text-muted transition hover:border-brand/30 hover:text-ink"
                >
                  {todo.action}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Panel>
            )
          })}
        </div>
        )}
      </section>

      {/* 我的赛事 */}
      <section>
        <div>
          <SectionTitle
            title="我的赛事"
            action={<Link to="/admin/contests" className="text-[11px] text-brand hover:text-ink">赛事管理 →</Link>}
          />
          <Panel className="overflow-hidden">
            {myContests.length === 0 ? (
              <div className="px-4 py-10 text-center text-[12px] text-muted">当前没有你有权限的赛事。</div>
            ) : (
              <div className="divide-y divide-line">
                {myContests.slice(0, 6).map((contest) => {
                  const status = adminContestStatusOf(contest)
                  const pending = adminRegistrations.filter((r) => r.contestId === contest.id && r.status === '待审核').length
                  const perms = permsOfContest(contest.id)
                  return (
                    <div key={contest.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <Badge tone={statusTone[status]} dot pulse={status === 'live'}>{adminContestStatusLabel[status]}</Badge>
                          <span className="text-[10.5px] text-faint">
                            {contest.format === 'ioi' ? 'IOI' : 'ICPC'} · {contest.problemIds.length} 题 · {registrationWindowOf(contest)}
                          </span>
                        </div>
                        <Link to={`/admin/contests/${contest.id}`} className="mt-1 block truncate text-[13.5px] font-semibold text-ink hover:text-brand">
                          {contest.title}
                        </Link>
                        <div className="mt-1 flex flex-wrap items-center gap-1">
                          {perms.length ? perms.map((p) => <Badge key={p} tone="neutral">{p}</Badge>) : <span className="text-[10px] text-faint">只读</span>}
                          {pending > 0 && <span className="text-[10px] text-amber">待审报名 {pending}</span>}
                        </div>
                      </div>
                      <Link to={`/admin/contests/${contest.id}`}>
                        <Button size="sm" variant="secondary">进入赛事</Button>
                      </Link>
                    </div>
                  )
                })}
              </div>
            )}
          </Panel>
        </div>

      </section>

      {/* 我的题目 */}
      <section>
        <SectionTitle
          title="我的题目"
          action={<Link to="/admin/problems" className="text-[11px] text-brand hover:text-ink">题目管理 →</Link>}
        />
        <Panel className="overflow-hidden">
          <div className="grid grid-cols-[64px_minmax(0,1fr)_120px_80px_90px] items-center gap-3 border-b border-line bg-ghost px-4 py-2">
            {['编号', '题目', '分类', '难度', '状态'].map((h) => <span key={h} className="table-head">{h}</span>)}
          </div>
          <div className="divide-y divide-line">
            {myProblems.slice(0, 8).map((p) => (
              <Link key={p.id} to={`/problems/${p.id}?from=admin`} className="grid grid-cols-[64px_minmax(0,1fr)_120px_80px_90px] items-center gap-3 px-4 py-2.5 transition hover:bg-ghost-strong">
                <span className="font-mono text-[10px] text-faint">#{p.id}</span>
                <span className="truncate text-[11.5px] text-ink">{p.title}</span>
                <span className="truncate text-[10.5px] text-muted">{p.category}</span>
                <span className="text-[10px] text-faint">{p.difficulty}</span>
                <Badge tone={problemStatusTone[statusOfProblem(p)]}>{problemStatusLabel[statusOfProblem(p)]}</Badge>
              </Link>
            ))}
            {myProblems.length === 0 && <div className="px-4 py-10 text-center text-[11.5px] text-faint">还没有题目</div>}
          </div>
          <div className="border-t border-line bg-ghost px-4 py-2 text-[10px] text-faint">共 {myProblems.length} 道题目</div>
        </Panel>
      </section>
    </div>
  )
}
