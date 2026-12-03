import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Eye,
  Gauge,
  MemoryStick,
  RefreshCw,
  RotateCcw,
  Server,
  Timer,
} from 'lucide-react'
import { useApp } from '../../lib/store'
import { judgeNodes, judgeTasks, players } from '../../lib/data'
import type { JudgeTask, Lang, Verdict } from '../../lib/types'
import { clamp, cn, fmtNum, langMeta, relTime, verdictMeta } from '../../lib/utils'
import { PageHeader, Panel, Progress, SectionTitle } from '../../components/ui/Panel'
import { Badge, VerdictBadge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Switch } from '../../components/ui/Form'
import { Tabs } from '../../components/ui/Tabs'
import { Drawer } from '../../components/ui/Overlay'
import { MetricsBand } from '../../components/admin/MetricsBand'

type Filter = 'all' | 'active' | 'done' | 'abnormal'

const finalVerdict = (): Verdict => {
  const roll = Math.random()
  if (roll < 0.62) return 'Accepted'
  if (roll < 0.86) return 'Wrong Answer'
  if (roll < 0.93) return 'Time Limit Exceeded'
  if (roll < 0.97) return 'Runtime Error'
  return 'Compilation Error'
}

export function AdminJudge() {
  const { problems, contests, toast } = useApp()
  const [params] = useSearchParams()
  const source = params.get('source')
  const initialFilter = params.get('filter')
  const [tasks, setTasks] = useState<JudgeTask[]>(judgeTasks)
  const [nodes, setNodes] = useState(judgeNodes)
  const [auto, setAuto] = useState(true)
  const [filter, setFilter] = useState<Filter>(() => (initialFilter === 'abnormal' || initialFilter === 'active' || initialFilter === 'done' ? initialFilter : 'all'))
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const tick = useCallback(() => {
    setTasks((prev) => {
      const next = prev.map((task) => {
        if (task.status === 'Judging') {
          const progress = Math.min(100, task.progress + 8 + Math.floor(Math.random() * 24))
          if (progress >= 100) {
            const status = finalVerdict()
            return {
              ...task,
              status,
              progress: 100,
              runtimeMs: status === 'Time Limit Exceeded' ? 2000 : status === 'Compilation Error' ? 0 : Math.round(18 + Math.random() * 320),
              memoryMb: status === 'Compilation Error' ? 0 : Math.round((7 + Math.random() * 52) * 10) / 10,
            }
          }
          return { ...task, progress }
        }
        if (task.status === 'Pending' && Math.random() < 0.6) {
          return { ...task, status: 'Judging' as Verdict, progress: 4, node: `nexus-judge-0${1 + Math.floor(Math.random() * 4)}` }
        }
        return task
      })

      if (Math.random() < 0.32 && next.length < 26) {
        const problem = problems[Math.floor(Math.random() * problems.length)]
        const player = players[Math.floor(Math.random() * players.length)]
        next.unshift({
          id: `J-${88214 + Math.floor(Math.random() * 900)}`,
          problemId: problem.id,
          problemTitle: problem.title,
          player: player.handle,
          lang: (['cpp', 'python', 'java', 'javascript'] as Lang[])[Math.floor(Math.random() * 4)],
          status: 'Pending',
          submittedAt: Date.now(),
          node: '—',
          progress: 0,
        })
      }
      return next
    })

    setNodes((prev) =>
      prev.map((node) => ({
        ...node,
        cpu: Math.round(clamp(node.cpu + (Math.random() * 18 - 9), 12, 94)),
        memory: Math.round(clamp(node.memory + (Math.random() * 10 - 5), 18, 88)),
      })),
    )
  }, [problems])

  useEffect(() => {
    if (!auto) return
    const t = window.setInterval(tick, 2600)
    return () => window.clearInterval(t)
  }, [auto, tick])

  const counts = useMemo(() => {
    const waiting = tasks.filter((t) => t.status === 'Pending').length
    const judging = tasks.filter((t) => t.status === 'Judging').length
    const abnormal = tasks.filter((t) => ['Time Limit Exceeded', 'Runtime Error', 'Compilation Error'].includes(t.status)).length
    const done = tasks.filter((t) => !['Pending', 'Judging'].includes(t.status))
    const avg = done.length ? Math.round(done.reduce((sum, t) => sum + (t.runtimeMs ?? 0), 0) / done.length) : 0
    return { waiting, judging, abnormal, done: done.length, avg }
  }, [tasks])

  const filtered = useMemo(() => {
    return tasks.filter((t) => {
      if (filter === 'active') return t.status === 'Pending' || t.status === 'Judging'
      if (filter === 'done') return !['Pending', 'Judging'].includes(t.status)
      if (filter === 'abnormal') return ['Time Limit Exceeded', 'Runtime Error', 'Compilation Error'].includes(t.status)
      return true
    })
  }, [tasks, filter])

  const selected = tasks.find((t) => t.id === selectedId) ?? null

  const retry = (task: JudgeTask) => {
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, status: 'Pending', progress: 0, node: '—', runtimeMs: undefined, memoryMb: undefined } : t)))
    toast('info', '已加入重测队列', `任务 ${task.id} · ${task.problemTitle}`)
  }

  const activeNodes = nodes.filter((n) => n.status === 'online').length
  const contestFor = (problemId: number) => contests.find((c) => c.problemIds.includes(problemId))
  const affectedContests = Array.from(new Set(tasks.filter((t) => ['Time Limit Exceeded', 'Runtime Error', 'Compilation Error'].includes(t.status)).map((t) => contestFor(t.problemId)?.title).filter(Boolean)))

  return (
    <div>
      <PageHeader
        eyebrow="RUNTIME / JUDGE"
        title="判题任务监控"
        description="实时查看评测队列、判题节点负载与异常任务。演示环境会自动模拟任务流转。"
        actions={
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 rounded-lg border border-line bg-surface/60 px-3 py-2">
              <Switch checked={auto} onChange={setAuto} />
              <span className="text-[10.5px] text-muted">自动刷新</span>
            </div>
            <Button variant="secondary" size="sm" className="h-9" onClick={() => { tick(); toast('info', '已刷新队列', '模拟判题队列已更新一轮。') }}>
              <RefreshCw className="h-3.5 w-3.5" /> 刷新
            </Button>
          </div>
        }
      />

      <MetricsBand
        items={[
          { label: '队列等待', value: counts.waiting, sub: 'PENDING', icon: Timer, tone: 'text-amber' },
          { label: '正在评测', value: counts.judging, sub: 'RUNNING', icon: Activity, tone: 'text-cyan' },
          { label: '今日完成', value: 18210, sub: `COMPLETED${counts.abnormal > 0 ? ` · 异常 ${counts.abnormal}` : ''}`, icon: CheckCircle2, tone: 'text-green' },
          { label: '实时平均耗时', value: counts.avg, suffix: 'ms', sub: 'AVG RUNTIME', icon: Gauge, tone: 'text-brand-300' },
        ]}
      />

      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {nodes.map((node) => (
          <Panel key={node.id} className="p-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute h-full w-full animate-pulse-ring rounded-full bg-green opacity-50" />
                  <span className="relative h-1.5 w-1.5 rounded-full bg-green" />
                </span>
                <span className="font-mono text-[10px] text-ink">{node.id}</span>
              </div>
              <Badge tone="green">ONLINE</Badge>
            </div>
            <div className="mt-3 space-y-2">
              <div>
                <div className="mb-1 flex items-center justify-between font-mono text-[8.5px] text-faint">
                  <span className="flex items-center gap-1"><Cpu className="h-2.5 w-2.5" /> CPU</span>
                  <span className={node.cpu > 80 ? 'text-amber' : 'text-muted'}>{node.cpu}%</span>
                </div>
                <Progress value={node.cpu} tone={node.cpu > 80 ? 'amber' : 'cyan'} height="h-1" />
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between font-mono text-[8.5px] text-faint">
                  <span className="flex items-center gap-1"><MemoryStick className="h-2.5 w-2.5" /> MEM</span>
                  <span className="text-muted">{node.memory}%</span>
                </div>
                <Progress value={node.memory} tone="brand" height="h-1" />
              </div>
            </div>
            <div className="mt-2.5 flex items-center justify-between border-t border-line pt-2 font-mono text-[8px] text-faint">
              <span>任务 {node.task}</span>
              <span>{node.rate} 次/分</span>
            </div>
          </Panel>
        ))}
      </div>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          tabs={[
            { key: 'all', label: '全部任务', count: tasks.length },
            { key: 'active', label: '进行中', count: counts.waiting + counts.judging },
            { key: 'done', label: '已完成', count: counts.done },
            { key: 'abnormal', label: '异常', count: counts.abnormal },
          ]}
          value={filter}
          onChange={(v) => setFilter(v as Filter)}
        />
        <div className="flex items-center gap-2 font-mono text-[9px] text-faint">
          <Server className="h-3 w-3" /> {activeNodes} / {nodes.length} 节点在线
          <span className="text-white/15">/</span>
          <span className={auto ? 'text-green' : 'text-faint'}>{auto ? 'AUTO 2.6s' : 'PAUSED'}</span>
        </div>
      </div>

      <Panel className="overflow-hidden">
        <div className="overflow-x-auto">
          <div className="min-w-[960px]">
            <div className="grid grid-cols-[76px_minmax(0,1fr)_100px_100px_130px_100px_80px_80px] items-center gap-3 border-b border-line bg-white/[0.015] px-4 py-2.5">
              {['任务 ID', '题目', '选手', '语言', '状态 / 进度', '评测节点', '耗时', '操作'].map((h) => <span key={h} className="table-head">{h}</span>)}
            </div>
            <div className="divide-y divide-line">
              {filtered.map((task) => {
                const active = task.status === 'Pending' || task.status === 'Judging'
                return (
                  <div key={task.id} className="grid grid-cols-[76px_minmax(0,1fr)_100px_100px_130px_100px_80px_80px] items-center gap-3 px-4 py-3 transition hover:bg-ghost-strong">
                    <span className="font-mono text-[9px] text-faint">{task.id}</span>
                    <div className="min-w-0">
                      <div className="truncate text-[11.5px] text-ink">{task.problemTitle}</div>
                      <div className="font-mono text-[8px] text-faint">#{task.problemId} · {relTime(task.submittedAt)}</div>
                      <div className="truncate text-[9.5px] text-faint">赛事：{contestFor(task.problemId)?.title ?? '题库练习'}</div>
                    </div>
                    <span className="truncate font-mono text-[9.5px] text-muted">@{task.player}</span>
                    <span className="font-mono text-[9.5px] text-faint">{langMeta[task.lang].label.split(' ')[0]}</span>
                    <div>
                      <div className="flex items-center gap-2">
                        <VerdictBadge status={task.status} />
                        {active && <span className="font-mono text-[8px] text-cyan">{task.progress}%</span>}
                      </div>
                      {active && <Progress value={task.progress} tone="cyan" height="h-0.5" className="mt-1.5" />}
                    </div>
                    <span className="truncate font-mono text-[9px] text-faint">{task.node}</span>
                    <span className="font-mono text-[9px] text-muted">{task.runtimeMs ? `${task.runtimeMs}ms` : '—'}</span>
                    <div className="flex items-center gap-1">
                      <button onClick={() => retry(task)} className="rounded-md border border-line-strong p-1.5 text-faint transition hover:text-ink" title="重新评测">
                        <RotateCcw className="h-3 w-3" />
                      </button>
                      <button onClick={() => setSelectedId(task.id)} className="rounded-md border border-line-strong p-1.5 text-muted transition hover:text-ink" title="查看详情">
                        <Eye className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                )
              })}
              {filtered.length === 0 && <div className="px-4 py-14 text-center text-[11px] text-faint">当前筛选下没有任务。</div>}
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between border-t border-line bg-white/[0.015] px-4 py-2.5 font-mono text-[8.5px] text-faint">
          <span>队列长度 {tasks.length} · 已过滤 {filtered.length}</span>
          <span className="flex items-center gap-1"><span className="h-1 w-1 rounded-full bg-green" /> 判题服务正常 · 演示模拟</span>
        </div>
      </Panel>

      <div className="mt-4 flex flex-wrap items-center gap-3 text-[9px] text-faint">
        <Badge tone="neutral">SIMULATED QUEUE</Badge>
        <span>任务流转、耗时与 verdict 均由前端模拟，接入真实评测机后可替换为 WebSocket 数据流。</span>
      </div>

      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected ? `判题任务 · ${selected.id}` : '判题任务'}
        description={selected ? `${selected.problemTitle} · @${selected.player}` : undefined}
        size="md"
        footer={
          selected ? (
            <>
              <Button variant="ghost" onClick={() => setSelectedId(null)}>关闭</Button>
              <Button variant="secondary" onClick={() => retry(selected)}><RotateCcw className="h-4 w-4" /> 重新评测</Button>
            </>
          ) : null
        }
      >
        {selected && (
          <div className="space-y-4 p-4">
            <div className="grid grid-cols-2 gap-2">
              {[
                { l: '题目', v: `#${selected.problemId} ${selected.problemTitle}` },
                { l: '选手', v: `@${selected.player}` },
                { l: '语言', v: langMeta[selected.lang].label },
                { l: '评测节点', v: selected.node },
                { l: '受影响赛事', v: contestFor(selected.problemId)?.title ?? '题库练习' },
                { l: '耗时', v: selected.runtimeMs ? `${selected.runtimeMs} ms` : '—' },
                { l: '内存', v: selected.memoryMb ? `${selected.memoryMb} MB` : '—' },
              ].map((f) => (
                <div key={f.l} className="rounded-lg border border-line bg-ghost p-2.5">
                  <div className="text-[8.5px] text-faint">{f.l}</div>
                  <div className="mt-0.5 truncate font-mono text-[10px] text-ink">{f.v}</div>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-line p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-muted">评测状态</span>
                <VerdictBadge status={selected.status} withLabel />
              </div>
              <Progress value={selected.progress} tone={selected.status === 'Accepted' ? 'green' : selected.status === 'Judging' ? 'cyan' : 'brand'} className="mt-2.5" />
              <div className="mt-2 flex items-center justify-between font-mono text-[8.5px] text-faint">
                <span>{selected.progress}% · {verdictMeta[selected.status].short}</span>
                <span>{activeNodes} 个节点在线</span>
              </div>
            </div>

            {['Time Limit Exceeded', 'Runtime Error', 'Compilation Error'].includes(selected.status) && (
              <div className="flex items-start gap-2 rounded-lg border border-amber/15 bg-amber/[0.05] p-3">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber" />
                <p className="text-[10px] leading-5 text-muted">
                  {selected.status === 'Time Limit Exceeded'
                    ? '执行超过时间限制。建议检查循环边界与算法复杂度。'
                    : selected.status === 'Runtime Error'
                      ? '运行时异常。常见原因：数组越界、空指针、递归过深。'
                      : '编译失败。请检查语法、缺失的头文件或符号。'}
                </p>
              </div>
            )}

            <div>
              <div className="mono-label mb-2">EVENT LOG</div>
              <div className="space-y-1.5 font-mono text-[9px] text-faint">
                <div className="flex gap-2"><span className="text-cyan">00:00.000</span> 任务进入队列</div>
                <div className="flex gap-2"><span className="text-cyan">00:00.124</span> 分配节点 {selected.node}</div>
                <div className="flex gap-2"><span className="text-cyan">00:00.148</span> 开始编译</div>
                <div className="flex gap-2"><span className="text-cyan">00:00.402</span> 编译完成，开始运行测试点</div>
                {selected.progress >= 100 && <div className="flex gap-2"><span className="text-cyan">00:01.024</span> 评测完成 · {verdictMeta[selected.status].short}</div>}
              </div>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  )
}