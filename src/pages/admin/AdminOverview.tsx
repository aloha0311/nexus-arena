import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Download,
  FileCode2,
  Plus,
  Radio,
  Server,
  Swords,
  Users,
} from 'lucide-react'
import { useApp } from '../../lib/store'
import { judgeNodes, judgeTasks } from '../../lib/data'
import {
  cn,
  contestStatusOf,
  downloadText,
  fmtDate,
  fmtNum,
  fmtTime,
  hashString,
  mulberry32,
  relTime,
} from '../../lib/utils'
import { PageHeader, Panel, Progress, SectionTitle } from '../../components/ui/Panel'
import { Badge, ContestStatusBadge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Select } from '../../components/ui/Form'
import { CountdownCells } from '../../components/ui/Countdown'
import { ParticipationArea, VerdictDonut } from '../../components/charts/Charts'
import { MetricsBand } from '../../components/admin/MetricsBand'

const levelColor = {
  info: 'bg-cyan',
  warning: 'bg-amber',
  danger: 'bg-rose',
}

const abnormalStatuses = ['Time Limit Exceeded', 'Runtime Error', 'Compilation Error']

export function AdminOverview() {
  const { contests, problems, adminRegistrations, logs, toast } = useApp()
  const [range, setRange] = useState('14')

  const chartData = useMemo(() => {
    const days = Number(range)
    const rand = mulberry32(hashString(`admin-overview-${range}`))
    return Array.from({ length: days }, (_, i) => {
      const d = new Date(Date.now() - (days - 1 - i) * 86_400_000)
      const base = 6200 + i * 55
      return {
        label: `${d.getMonth() + 1}/${d.getDate()}`,
        users: Math.round(base + rand() * 2200),
        submissions: Math.round(base * 1.9 + rand() * 4200),
      }
    })
  }, [range])

  const pendingRegistrations = adminRegistrations.filter((r) => r.status === '待审核')
  const pendingProblems = problems.filter((p) => p.status === 'review')
  const abnormalTasks = judgeTasks.filter((t) => abnormalStatuses.includes(t.status))
  const liveContests = contests.filter((c) => contestStatusOf(c) === 'live')

  const contestOfProblem = (problemId: number) =>
    contests.find((c) => c.problemIds.includes(problemId))

  const todos = [
    {
      key: 'registrations',
      label: '报名待审批',
      count: pendingRegistrations.length,
      detail: pendingRegistrations.length
        ? `${Array.from(new Set(pendingRegistrations.map((r) => r.contestTitle))).slice(0, 2).join(' · ')}`
        : '当前没有待审核报名',
      action: '打开审核队列',
      to: '/admin/registrations?source=overview&status=待审核',
      icon: ClipboardList,
      tone: 'text-amber border-amber/25 bg-amber/[0.07]',
    },
    {
      key: 'problems',
      label: '题目待审核',
      count: pendingProblems.length,
      detail: pendingProblems.length ? pendingProblems.map((p) => p.title).slice(0, 2).join(' · ') : '题目审核队列已清空',
      action: '查看待审题目',
      to: '/admin/problems?status=review',
      icon: FileCode2,
      tone: 'text-brand-300 border-brand/25 bg-brand/[0.07]',
    },
    {
      key: 'judge',
      label: '判题异常',
      count: abnormalTasks.length,
      detail: abnormalTasks.length
        ? abnormalTasks.slice(0, 2).map((t) => `#${t.problemId} ${t.problemTitle}`).join(' · ')
        : '所有评测任务正常',
      action: '查看异常任务',
      to: '/admin/judge?filter=abnormal&source=overview',
      icon: AlertTriangle,
      tone: 'text-rose border-rose/25 bg-rose/[0.07]',
    },
  ]

  const stats = [
    { label: '注册用户', value: 48216, suffix: '', delta: '+6.4%', sub: '本月新增 2,914', icon: Users, tone: 'text-brand-300' },
    { label: '活跃用户', value: 8421, suffix: '', delta: '+3.1%', sub: '过去 24 小时', icon: Radio, tone: 'text-cyan' },
    { label: '赛事总数', value: 312, suffix: '', delta: '+18', sub: '本月新增赛事', icon: Swords, tone: 'text-rose' },
    { label: '题目总数', value: 2486, suffix: '', delta: '+42', sub: '本月新增题目', icon: FileCode2, tone: 'text-green' },
    { label: '今日提交', value: 18642, suffix: '', delta: '+8.2%', sub: '峰值 1,204 次/分', icon: CheckCircle2, tone: 'text-amber' },
  ]

  const verdictData = [
    { name: 'Accepted', value: 11720 },
    { name: 'Wrong Answer', value: 4120 },
    { name: 'Time Limit Exceeded', value: 1460 },
    { name: 'Runtime Error', value: 820 },
    { name: 'Compilation Error', value: 522 },
  ]

  const exportReport = () => {
    const rows = [
      ['指标', '数值', '变化'],
      ...stats.map((s) => [s.label, String(s.value) + (s.suffix ?? ''), s.delta]),
    ]
    downloadText(`nexus-overview-${range}d.csv`, '﻿' + rows.map((r) => r.join(',')).join('\n'), 'text/csv;charset=utf-8')
    toast('success', '报表已导出', `已生成最近 ${range} 天的平台数据 CSV。`)
  }

  return (
    <div>
      <PageHeader
        eyebrow="运营总览"
        title="今天需要处理什么"
        description="先处理待办与正在进行的赛事，再查看趋势与长期指标。所有数量与队列实时同步。"
        className="mb-5"
        actions={
          <>
            <Select value={range} onChange={(e) => setRange(e.target.value)} className="h-9 w-[120px] text-[11px]" aria-label="时间范围">
              <option value="7">最近 7 天</option>
              <option value="14">最近 14 天</option>
              <option value="30">最近 30 天</option>
            </Select>
            <Button variant="secondary" size="sm" className="h-9" onClick={exportReport}>
              <Download className="h-3.5 w-3.5" /> 导出报表
            </Button>
            <Link to="/admin/contests?create=1">
              <Button variant="primary" size="sm" className="h-9">
                <Plus className="h-3.5 w-3.5" /> 组织校内赛事
              </Button>
            </Link>
          </>
        }
      />

      {/* 1. 需要我处理 */}
      <section className="mb-5">
        <SectionTitle
          title="需要我处理"
          action={<span className="text-[11px] text-faint">共 {todos.reduce((n, t) => n + t.count, 0)} 项待办</span>}
        />
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {todos.map((todo) => {
            const Icon = todo.icon
            return (
              <Panel key={todo.key} className="flex flex-col p-4">
                <div className="flex items-start justify-between gap-3">
                  <span className={cn('flex h-9 w-9 items-center justify-center rounded-lg border', todo.tone)}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className={cn('font-display text-[30px] font-semibold leading-none', todo.count > 0 ? 'text-ink' : 'text-faint')}>{todo.count}</span>
                </div>
                <div className="mt-3 text-[13px] font-medium text-ink">{todo.label}</div>
                <p className="mt-1 line-clamp-2 min-h-[32px] text-[11px] leading-4 text-muted">{todo.detail}</p>
                <Link to={todo.to} className="mt-3 flex items-center justify-between rounded-lg border border-line bg-ghost px-2.5 py-2 text-[11px] text-muted transition hover:border-brand/30 hover:text-ink">
                  {todo.action}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Panel>
            )
          })}
        </div>
      </section>

      {/* 2. 正在进行的赛事 */}
      <section className="mb-5">
        <SectionTitle
          title="正在进行的赛事"
          action={<Link to="/admin/contests" className="text-[11px] text-brand-300 hover:text-ink">赛事管理 →</Link>}
        />
        {liveContests.length === 0 ? (
          <Panel className="p-5 text-[12px] text-muted">当前没有进行中的赛事。</Panel>
        ) : (
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {liveContests.map((contest) => {
              const reviewCount = contest.problemIds.filter((pid) => problems.find((p) => p.id === pid)?.status === 'review').length
              const pending = adminRegistrations.filter((r) => r.contestId === contest.id && r.status === '待审核').length
              return (
                <Panel key={contest.id} className="p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <ContestStatusBadge status="live" />
                        <span className="text-[10.5px] text-faint">{contest.type === 'team' ? '团队赛' : '个人赛'} · {contest.problemIds.length} 题</span>
                      </div>
                      <Link to={`/contests/${contest.id}`} className="mt-1.5 block truncate text-[14px] font-semibold text-ink hover:text-brand-300">{contest.title}</Link>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-faint">
                        <span className="inline-flex items-center gap-1"><Users className="h-3 w-3" /> {fmtNum(contest.participantCount)} 人</span>
                        <span>待审报名 {pending}</span>
                        <span>待审题目 {reviewCount}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] text-faint">距结束</div>
                      <CountdownCells target={contest.endAt} tone="rose" />
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                    <Link to={`/admin/contests?focus=${contest.id}`}>
                      <Button size="sm" variant="secondary">管理这场赛事</Button>
                    </Link>
                    <Link to={`/admin/judge?filter=active&contest=${contest.id}`}>
                      <Button size="sm" variant="ghost">判题监控</Button>
                    </Link>
                    <Link to={`/admin/registrations?source=overview&contest=${contest.id}&status=待审核`} className="ml-auto text-[10.5px] text-brand-300 hover:text-ink">
                      审核报名 →
                    </Link>
                  </div>
                </Panel>
              )
            })}
          </div>
        )}
      </section>

      {/* 3. 判题异常 */}
      <section className="mb-5">
        <SectionTitle
          title="判题异常"
          action={<Link to="/admin/judge?filter=abnormal&source=overview" className="text-[11px] text-brand-300 hover:text-ink">全部异常任务 →</Link>}
        />
        <Panel className="overflow-hidden">
          <div className="hidden grid-cols-[80px_minmax(0,1.3fr)_minmax(0,1fr)_120px_96px] gap-3 border-b border-line px-4 py-2 md:grid">
            {['任务', '题目', '受影响赛事', '节点', '状态'].map((h) => <span key={h} className="table-head">{h}</span>)}
          </div>
          <div className="divide-y divide-line">
            {abnormalTasks.slice(0, 5).map((task) => {
              const contest = contestOfProblem(task.problemId)
              return (
                <Link key={task.id} to={`/admin/judge?filter=abnormal&task=${task.id}&source=overview`} className="grid grid-cols-1 gap-1 px-4 py-2.5 transition hover:bg-ghost-strong md:grid-cols-[80px_minmax(0,1.3fr)_minmax(0,1fr)_120px_96px] md:items-center md:gap-3">
                  <span className="font-mono text-[10px] text-faint">{task.id}</span>
                  <span className="truncate text-[11.5px] text-ink"><span className="font-mono text-[9px] text-faint">#{task.problemId}</span> {task.problemTitle}</span>
                  <span className="truncate text-[10.5px] text-muted">{contest?.title ?? '题库练习'}</span>
                  <span className="font-mono text-[9.5px] text-faint">{task.node}</span>
                  <span className="text-[10.5px] text-rose">{task.status === 'Time Limit Exceeded' ? '超出时间限制' : task.status === 'Runtime Error' ? '运行错误' : '编译错误'}</span>
                </Link>
              )
            })}
            {abnormalTasks.length === 0 && <div className="px-4 py-8 text-center text-[11px] text-faint">当前没有异常任务。</div>}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2.5 text-[10.5px] text-faint">
            <span>异常任务会同时影响对应赛事的榜单与成绩结算。</span>
            <Link to="/admin/judge" className="text-brand-300 hover:text-ink">打开判题监控 →</Link>
          </div>
        </Panel>
      </section>

      {/* 第二层：趋势与长期指标 */}
      <section className="mt-7 border-t border-line pt-5">
        <div className="mb-3">
          <div className="text-[12px] font-medium text-ink">趋势与长期指标</div>
          <div className="mt-0.5 text-[10.5px] text-faint">完成今日待办后，再查看平台增长与评测分布。</div>
        </div>
        <MetricsBand
          className="mb-4"
          items={stats.map((s) => ({
            label: s.label,
            value: s.value,
            suffix: s.suffix ?? '',
            delta: s.delta,
            sub: s.sub,
            icon: s.icon,
            tone: s.tone,
            decimals: 0,
          }))}
        />

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          <Panel className="p-4 xl:col-span-8">
            <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
              <div>
                <SectionTitle title="赛事参与趋势" className="mb-0" />
                <p className="mt-1 text-[10.5px] text-faint">活跃用户与提交量 · 最近 {range} 天</p>
              </div>
              <div className="flex items-center gap-4 text-[10px] text-faint">
                <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-cyan" /> 活跃用户</span>
                <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-brand" /> 提交量</span>
              </div>
            </div>
            <ParticipationArea data={chartData} height={240} />
          </Panel>

          <Panel className="p-4 xl:col-span-4">
            <div className="flex items-center justify-between">
              <SectionTitle title="提交结果分布" className="mb-0" />
              <Badge tone="neutral">今日</Badge>
            </div>
            <VerdictDonut data={verdictData} height={220} centerLabel="今日提交" centerValue="18,642" />
          </Panel>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-12">
          <Panel className="p-4 xl:col-span-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="text-[12px] font-medium text-ink">判题节点</div>
              <Badge tone="green" dot>在线</Badge>
            </div>
            <div className="space-y-2">
              {judgeNodes.map((node) => (
                <div key={node.id} className="flex items-center gap-2.5">
                  <span className="flex h-6 w-6 items-center justify-center rounded-md border border-line bg-ghost">
                    <Server className="h-3 w-3 text-faint" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[9.5px] text-muted">{node.id}</span>
                      <span className="text-[9px] text-faint">CPU {node.cpu}%</span>
                    </div>
                    <Progress value={node.cpu} tone={node.cpu > 75 ? 'amber' : 'cyan'} height="h-1" className="mt-1" />
                  </div>
                </div>
              ))}
            </div>
            <Link to="/admin/judge" className="mt-3 flex items-center justify-between border-t border-line pt-2.5 text-[10.5px] text-faint hover:text-ink">
              打开判题监控 <ChevronRight className="h-3 w-3" />
            </Link>
          </Panel>

          <Panel className="overflow-hidden xl:col-span-8">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <div>
                <div className="text-[12px] font-medium text-ink">最近操作</div>
                <div className="mt-0.5 text-[10px] text-faint">审核与赛事改动会写入同一份日志。</div>
              </div>
              <Link to="/admin/logs" className="text-[10.5px] text-faint hover:text-ink">全部日志 →</Link>
            </div>
            <div className="divide-y divide-line">
              {logs.slice(0, 5).map((log) => (
                <div key={log.id} className="flex items-center gap-3 px-4 py-2.5">
                  <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', levelColor[log.level])} />
                  <span className="w-16 shrink-0 truncate text-[10.5px] text-muted">{log.actor}</span>
                  <span className="min-w-0 flex-1 truncate text-[11px] text-ink">{log.action} <span className="text-muted">{log.target}</span></span>
                  <span className="shrink-0 text-[10px] text-faint">{relTime(log.time)}</span>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      </section>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 text-[10px] text-faint">
        <span>数据总览 · 演示环境</span>
        <span className="flex items-center gap-2">
          <span>最后更新 {fmtTime(Date.now())}</span>
          <span>·</span>
          <span>模拟运营数据</span>
        </span>
      </div>
    </div>
  )
}