import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Circle,
  Clock3,
  Flame,
  GraduationCap,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react'
import { useApp } from '../lib/store'
import { userAbility, weeklyActivity } from '../lib/data'
import { planById, planProgress, trainingPlans } from '../lib/training'
import { cn, fmtNum } from '../lib/utils'
import { PageHeader, Panel, Progress, SectionTitle } from '../components/ui/Panel'
import { Badge, DifficultyBadge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { ActivityBars } from '../components/charts/Charts'

const weekDays = [
  { label: '周一', state: 'done' },
  { label: '周二', state: 'done' },
  { label: '周三', state: 'done' },
  { label: '周四', state: 'done' },
  { label: '周五', state: 'current' },
  { label: '周六', state: 'upcoming' },
  { label: '周日', state: 'upcoming' },
]

const abilityToPlan: Record<string, string> = {
  图论: 'graph',
  动态规划: 'dp',
  数据结构: 'ds',
}

export function Training() {
  const { problems, solved, toast } = useApp()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [activeKey, setActiveKey] = useState(() => planById(params.get('plan')).key)

  useEffect(() => {
    const next = planById(params.get('plan')).key
    setActiveKey(next)
  }, [params])

  const plan = planById(activeKey)
  const progress = planProgress(plan, solved)
  const nextProblem = problems.find((p) => p.id === (progress.next?.problemId ?? plan.tasks[0].problemId))
  const activeTone = plan.tone

  const selectPlan = (key: string) => {
    setActiveKey(key)
    setParams({ plan: key }, { replace: true })
  }

  const openPlanProblem = (problemId: number, key: string) => {
    selectPlan(key)
    navigate(`/problems/${problemId}?from=training&plan=${encodeURIComponent(key)}`)
  }

  const totalSolvedInWeek = useMemo(() => new Set(solved).size, [solved])

  return (
    <div>
      <PageHeader
        eyebrow="学习计划"
        title="把弱项变成下一场优势"
        description="选一条学习路线，完成下一道题，逐步补齐自己的薄弱知识点。"
        actions={
          <>
            <Button variant="primary" onClick={() => nextProblem && openPlanProblem(nextProblem.id, plan.key)}>
              <Zap className="h-4 w-4" /> 继续今日任务
            </Button>
          </>
        }
      />

      <div className="mb-5 grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Panel id="training-plan-top" className="relative scroll-mt-24 overflow-hidden lg:col-span-8">
          <div className="relative p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="brand" dot>正在进行</Badge>
                  <span className="text-[11px] text-muted">针对{plan.abilityLabel} {plan.abilityScore} 的专项计划</span>
                </div>
                <h2 className="mt-2.5 text-[22px] font-semibold tracking-[-0.01em] text-ink">{plan.title}</h2>
                <p className="mt-1 text-[12.5px] text-muted">{plan.subtitle}</p>
              </div>
              <div className="text-right">
                <div className="font-display text-[30px] font-semibold leading-none text-ink">{progress.percent}%</div>
                <div className="mt-1 text-[10.5px] text-faint">已完成 {progress.completed}/{progress.total} 个任务</div>
              </div>
            </div>

            <p className="mt-3 max-w-xl text-[12px] leading-6 text-muted">{plan.desc}</p>

            <div className="mt-4 rounded-xl border border-brand/20 bg-brand/[0.05] p-3.5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[11px] text-brand-300">
                    <BookOpen className="h-3.5 w-3.5" /> 下一项任务
                  </div>
                  <div className="mt-1 text-[15px] font-semibold text-ink">{progress.next ? progress.next.title : '本周任务已全部完成'}</div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted">
                    {nextProblem && <span className="font-mono">#{nextProblem.id}</span>}
                    {nextProblem && <DifficultyBadge difficulty={nextProblem.difficulty} />}
                    <span className="inline-flex items-center gap-1"><Clock3 className="h-3 w-3" /> 预计 {progress.next?.minutes ?? 0} 分钟</span>
                    {progress.next && <span>{progress.next.topic}</span>}
                  </div>
                </div>
                <Button
                  variant="primary"
                  className="shrink-0"
                  disabled={!nextProblem}
                  onClick={() => nextProblem && openPlanProblem(nextProblem.id, plan.key)}
                >
                  {progress.next ? '开始这一项' : '查看完成记录'} <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="mt-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11px] text-muted">本周进度 · 第 {Math.min(7, 3 + progress.completed)} 天</span>
                <span className="text-[10.5px] text-faint">{progress.completed}/{progress.total} 个任务 · 本周目标 {plan.weeklyTarget} 题</span>
              </div>
              <div className="flex items-center gap-1.5">
                {weekDays.map((d) => (
                  <div key={d.label} className={cn('flex-1 rounded-lg border px-1 py-2 text-center', d.state === 'done' ? 'border-green/20 bg-green/[0.06]' : d.state === 'current' ? 'border-brand/40 bg-brand/[0.1]' : 'border-line bg-ghost')}>
                    <div className="text-[9.5px] text-faint">{d.label}</div>
                    <div className={cn('mx-auto mt-1.5 h-1.5 w-1.5 rounded-full', d.state === 'done' ? 'bg-green' : d.state === 'current' ? 'bg-brand' : 'bg-muted/40')} />
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4 space-y-1.5">
              {plan.tasks.map((task) => {
                const p = problems.find((x) => x.id === task.problemId)
                const done = solved.includes(task.problemId)
                return (
                  <div key={task.title} className="group flex items-center gap-2.5 rounded-xl border border-line bg-ghost px-3 py-2.5 transition hover:border-line-strong">
                    <span className="shrink-0">
                      {done ? <CheckCircle2 className="h-4 w-4 text-green" /> : <Circle className="h-4 w-4 text-faint" />}
                    </span>
                    <button onClick={() => p && openPlanProblem(p.id, plan.key)} className="min-w-0 flex-1 text-left">
                      <div className={cn('truncate text-[12px]', done ? 'text-faint line-through' : 'text-ink')}>{task.title}</div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-faint">
                        {p && <><span className="font-mono">#{p.id}</span><span>{p.title}</span></>}
                        <span>· {task.topic}</span>
                        <span>· 约 {task.minutes} 分钟</span>
                      </div>
                    </button>
                    <span className={cn('shrink-0 text-[10px]', done ? 'text-green' : 'text-faint')}>{done ? '已完成' : '待完成'}</span>
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-faint" />
                  </div>
                )
              })}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3.5">
              <div className="flex items-center gap-2 text-[11px] text-faint">
                <Sparkles className="h-3.5 w-3.5 text-brand-300" />
                进度只统计「已通过」的题目，完成数与百分比使用同一口径。
              </div>

            </div>
          </div>
        </Panel>

        <Panel className="flex flex-col p-4 lg:col-span-4">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-ink">本周训练数据</span>
            <Badge tone="green" dot>进行中</Badge>
          </div>
          <div className="mt-3 grid grid-cols-3 divide-x divide-line rounded-xl border border-line bg-ghost py-2.5">
            {[
              { value: `${progress.completed}/${progress.total}`, label: '本计划任务', tone: 'text-brand-300' },
              { value: `${progress.minutes}′`, label: '计划总时长', tone: 'text-cyan' },
              { value: `${progress.percent}%`, label: '完成度', tone: 'text-green' },
            ].map((s) => (
              <div key={s.label} className="px-2 text-center">
                <div className={cn('font-display text-[17px] font-semibold leading-none', s.tone)}>{s.value}</div>
                <div className="mt-1 text-[9.5px] text-faint">{s.label}</div>
              </div>
            ))}
          </div>
          <div className="mt-3 flex-1">
            <div className="mb-1 flex items-center justify-between text-[10.5px] text-faint">
              <span>本周提交 / 通过</span>
              <span>7 天</span>
            </div>
            <ActivityBars data={weeklyActivity} height={150} />
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              {[{v: progress.completed + '/' + progress.total, l: '完成任务'}, {v: progress.percent + '%', l: '计划完成度'}, {v: Math.max(0, plan.weeklyTarget - progress.completed), l: '距目标题数'}].map((x) => <div key={x.l} className="rounded-lg border border-line bg-ghost px-2 py-2"><div className="font-display text-[15px] font-semibold text-ink">{x.v}</div><div className="mt-0.5 text-[9px] text-faint">{x.l}</div></div>)}
            </div>
            <div className="mt-3 rounded-lg border border-line bg-ghost px-3 py-2.5">
              <div className="flex items-center justify-between text-[10px] text-faint"><span>能力提升重点</span><span>{plan.abilityLabel}</span></div>
              <div className="mt-2"><Progress value={plan.abilityScore} height="h-1.5" tone="brand" /></div>
              <div className="mt-1 text-[9.5px] text-faint">按最近提交的标签通过率计算</div>
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-amber/15 bg-amber/[0.05] px-3 py-2">
            <Flame className="h-3.5 w-3.5 shrink-0 text-amber" />
            <span className="text-[10.5px] leading-4 text-amber/90">连续训练 {23} 天，本周还差 {Math.max(0, plan.weeklyTarget - progress.completed)} 个任务达成计划目标。</span>
          </div>
        </Panel>
      </div>

      <SectionTitle
        eyebrow="训练题单"
        title="三条路线"
        action={<span className="text-[10.5px] text-faint">3 条路线 · 按弱项排序</span>}
      />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {trainingPlans.map((p) => {
          const stat = planProgress(p, solved)
          const isActive = p.key === activeKey
          return (
            <div
              key={p.key}
              className={cn(
                'group flex flex-col rounded-xl border p-4 transition duration-200',
                isActive ? 'border-brand/35 bg-brand/[0.05]' : 'border-line bg-card/50 hover:border-line-strong',
              )}
            >
              <div className="flex items-center justify-between">
                <span className={cn('flex h-8 w-8 items-center justify-center rounded-lg border', p.tone === 'brand' ? 'border-brand/25 bg-brand/10 text-brand-300' : p.tone === 'cyan' ? 'border-cyan/25 bg-cyan/10 text-cyan' : 'border-green/25 bg-green/10 text-green')}>
                  <GraduationCap className="h-4 w-4" />
                </span>
                {isActive ? <Badge tone="brand">当前</Badge> : <span className="text-[10px] text-faint">{p.abilityLabel} {p.abilityScore}</span>}
              </div>
              <button onClick={() => selectPlan(p.key)} className="mt-3 block text-left">
                <div className="text-[14px] font-semibold text-ink">{p.title}</div>
                <div className="mt-1 text-[11px] text-muted">{p.subtitle}</div>
              </button>
              <div className="mt-3 flex items-center gap-2">
                <Progress value={stat.percent} tone={p.tone} height="h-1.5" className="flex-1" />
                <span className="font-mono text-[10px] text-muted">{stat.percent}%</span>
              </div>
              <div className="mt-3 space-y-1">
                {p.tasks.slice(0, 3).map((task) => {
                  const problem = problems.find((x) => x.id === task.problemId)
                  if (!problem) return null
                  const done = solved.includes(task.problemId)
                  return (
                    <button key={task.problemId} onClick={() => openPlanProblem(problem.id, p.key)} className="flex w-full items-center gap-2 rounded-lg px-1 py-1 text-left transition hover:bg-ghost-strong">
                      {done ? <CheckCircle2 className="h-3 w-3 shrink-0 text-green" /> : <Circle className="h-3 w-3 shrink-0 text-faint" />}
                      <span className="flex-1 truncate text-[11px] text-muted">{problem.title}</span>
                      <span className="font-mono text-[9px] text-faint">#{problem.id}</span>
                    </button>
                  )
                })}
                {p.tasks.length > 3 && <div className="pl-5 pt-0.5 text-[10px] text-faint">+{p.tasks.length - 3} 道题目</div>}
              </div>
              <div className="mt-auto flex items-center justify-between border-t border-line pt-3">
                <span className="text-[10px] text-faint">已完成 {stat.completed}/{stat.total} · 同口径</span>
                <button
                  onClick={() => {
                    const nextId = stat.next?.problemId ?? p.tasks[0].problemId
                    openPlanProblem(nextId, p.key)
                  }}
                  className="flex items-center gap-1 text-[11px] text-brand-300 transition hover:text-ink"
                >
                  {isActive ? '继续' : '切换并开始'} <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            </div>
          )
        })}
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Panel className="p-5 lg:col-span-7">
          <SectionTitle eyebrow="能力专项" title="弱项与训练入口" action={<span className="text-[10.5px] text-faint">按标签通过率计算</span>} />
          <div className="space-y-3">
            {userAbility.slice(0, 6).map((a) => {
              const planKey = abilityToPlan[a.subject]
              return (
                <div key={a.subject} className="flex items-center gap-3">
                  <span className="w-20 shrink-0 text-[11.5px] text-muted">{a.subject}</span>
                  <div className="flex-1"><Progress value={a.score} tone={a.score >= 80 ? 'green' : a.score >= 70 ? 'brand' : a.score >= 60 ? 'amber' : 'rose'} height="h-1.5" /></div>
                  <span className="w-7 text-right font-mono text-[10.5px] text-faint">{a.score}</span>
                  {planKey ? (
                    <button
                      onClick={() => {
                        selectPlan(planKey)
                        document.getElementById('training-plan-top')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                      }}
                      className="w-20 rounded-md border border-brand/25 bg-brand/[0.06] px-1.5 py-1 text-[10px] text-brand-300 transition hover:bg-brand/[0.12]"
                    >
                      针对性训练
                    </button>
                  ) : (
                    <span className={cn('w-20 text-right text-[10px]', a.score >= 85 ? 'text-green' : 'text-faint')}>{a.score >= 85 ? '优势' : '稳定'}</span>
                  )}
                </div>
              )
            })}
          </div>
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-brand/15 bg-brand/[0.05] px-3.5 py-2.5">
            <Target className="h-3.5 w-3.5 shrink-0 text-brand-300" />
            <span className="text-[11px] leading-5 text-muted">「图论 68」直接对应「图论突破」计划；完成后返回本页，进度会同步变化。</span>
          </div>
        </Panel>

        <Panel className="p-5 lg:col-span-5">
          <div className="text-[12px] font-medium text-ink">本周训练复盘</div>
          <p className="mt-2 text-[12px] leading-6 text-muted">
            你的提交频率稳定，但 Hard 题的平均尝试次数为 4.6 次，明显高于同段位选手（2.9 次）。建议在开写前先用 5 分钟写下状态定义与边界条件。
          </p>
          <div className="mt-4 space-y-2">
            {[
              { label: '先写 3 行思路再编码', done: true },
              { label: '每道 Hard 题限定 45 分钟', done: false },
              { label: '周末补一场 2 小时模拟赛', done: false },
            ].map((t) => (
              <div key={t.label} className="flex items-center gap-2 rounded-lg border border-line bg-ghost px-2.5 py-2">
                {t.done ? <CheckCircle2 className="h-3.5 w-3.5 text-green" /> : <Circle className="h-3.5 w-3.5 text-faint" />}
                <span className={cn('text-[11px]', t.done ? 'text-faint line-through' : 'text-muted')}>{t.label}</span>
              </div>
            ))}
          </div>
          <Link to="/problems?status=favorite">
            <Button variant="outline" size="sm" className="mt-4 w-full">
              <BookOpen className="h-3.5 w-3.5" /> 查看我的收藏
            </Button>
          </Link>
        </Panel>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-line pt-4 text-[10px] text-faint">
        <span>训练计划完成度 = 已通过题目数 / 计划任务数</span>
        <span>全站通过 {fmtNum(totalSolvedInWeek)} 道题 · 演示数据</span>
      </div>
    </div>
  )
}
