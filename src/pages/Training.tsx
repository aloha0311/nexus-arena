import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Circle,
  Clock3,
  GraduationCap,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react'
import { useApp } from '../lib/store'
import { userAbility, weeklyActivity } from '../lib/data'
import { planById, planProgress, trainingPlans } from '../lib/training'
import { savePreferredDirection } from '../lib/recommendations'
import { cn, fmtNum } from '../lib/utils'
import { PageHeader, Panel, Progress, SectionTitle } from '../components/ui/Panel'
import { Badge, DifficultyBadge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { ActivityBars } from '../components/charts/Charts'

const dayLabels = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']

const abilityToPlan: Record<string, string> = {
  图论: 'graph',
  动态规划: 'dp',
  数据结构: 'ds',
}

const planDirection: Record<string, string> = {
  graph: '图论',
  dp: '动态规划',
  ds: '数据结构',
  basics: '数组与字符串',
}

export function Training() {
  const { problems, solved, submissions, learningPlanKey, setLearningPlan } = useApp()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [activeKey, setActiveKey] = useState(() => planById(params.get('plan') ?? learningPlanKey).key)

  useEffect(() => {
    const next = planById(params.get('plan') ?? learningPlanKey).key
    setActiveKey(next)
  }, [params, learningPlanKey])

  const plan = planById(activeKey)
  const progress = planProgress(plan, solved)
  const nextProblem = problems.find((p) => p.id === (progress.next?.problemId ?? plan.tasks[0].problemId))
  const activeTone = plan.tone

  const selectPlan = (key: string) => {
    setActiveKey(key)
    setLearningPlan(key)
    if (planDirection[key]) savePreferredDirection(planDirection[key])
    setParams({ plan: key }, { replace: true })
  }

  const openPlanProblem = (problemId: number, key: string) => {
    selectPlan(key)
    navigate(`/problems/${problemId}?from=training&plan=${encodeURIComponent(key)}`)
  }

  const totalSolvedInWeek = useMemo(() => new Set(solved).size, [solved])
  const weekSolved = useMemo(() => weeklyActivity.reduce((sum, day) => sum + day.ac, 0), [])
  const weekSubmissions = useMemo(() => weeklyActivity.reduce((sum, day) => sum + day.submit, 0), [])
  const weekAccuracy = weekSubmissions ? Math.round((weekSolved / weekSubmissions) * 100) : 0
  const weakestAbility = useMemo(() => [...userAbility].sort((a, b) => a.score - b.score)[0], [])
  const activity = useMemo(() => {
    const today = new Date()
    const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (today.getDay() + 6) % 7).getTime()
    return dayLabels.map((day, index) => {
      const entries = submissions.filter((item) => item.timestamp >= monday + index * 86_400_000 && item.timestamp < monday + (index + 1) * 86_400_000)
      return { day, submit: entries.length, ac: entries.filter((item) => item.status === 'Accepted').length }
    })
  }, [submissions])
  const currentDay = (new Date().getDay() + 6) % 7

  if (!learningPlanKey) {
    return (
      <div>
        <PageHeader eyebrow="学习计划" title="从适合自己的路线开始" description="先选一个方向。做题记录会保留，以后可以随时切换路线。" />
        <Panel className="mb-5 p-5 sm:p-6">
          <h2 className="text-[19px] font-semibold text-ink">选择你的第一条学习计划</h2>
          <p className="mt-2 text-[12.5px] leading-6 text-muted">如果还没有做题记录，推荐从基础入门开始；有经验的同学可以直接选专项路线。暂时不做能力判断。</p>
        </Panel>
        <div className="grid gap-4 md:grid-cols-2">
          {[...trainingPlans].sort((a, b) => a.key === 'basics' ? -1 : b.key === 'basics' ? 1 : 0).map((item) => (
            <Panel key={item.key} className="flex flex-col p-5">
              <div className="flex items-center justify-between gap-3"><h3 className="text-[16px] font-semibold text-ink">{item.title}</h3>{item.key === 'basics' && <Badge tone="brand">新手推荐</Badge>}</div>
              <p className="mt-1 text-[11px] text-muted">{item.subtitle}</p>
              <p className="mt-3 flex-1 text-[12px] leading-6 text-muted">{item.key === 'basics' ? item.desc : `${item.tasks.length} 道题 · 预计 ${item.tasks.reduce((sum, task) => sum + task.minutes, 0)} 分钟。${item.key === 'dp' ? '建议先掌握基础递推。' : item.key === 'graph' ? '适合有图的遍历基础的同学。' : '适合已经学过基础数据结构的同学。'}`}</p>
              <Button variant={item.key === 'basics' ? 'primary' : 'secondary'} className="mt-4 self-start" onClick={() => selectPlan(item.key)}>开始这条路线 <ArrowRight className="h-4 w-4" /></Button>
            </Panel>
          ))}
        </div>
      </div>
    )
  }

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
                  <span className="text-[11px] text-muted">{plan.tasks.length} 道题 · 目标每周 {plan.weeklyTarget} 题</span>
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
                <span className="text-[11px] text-muted">本周练习</span>
                <span className="text-[10.5px] text-faint">{progress.completed}/{progress.total} 个任务 · 本周目标 {plan.weeklyTarget} 题</span>
              </div>
              <div className="flex items-center gap-1.5">
                {activity.map((d, index) => (
                  <div key={d.day} className={cn('flex-1 rounded-lg border px-1 py-2 text-center', d.ac > 0 ? 'border-green/20 bg-green/[0.06]' : index === currentDay ? 'border-brand/40 bg-brand/[0.1]' : 'border-line bg-ghost')}>
                    <div className="text-[9.5px] text-faint">{d.day}</div>
                    <div className={cn('mx-auto mt-1.5 h-1.5 w-1.5 rounded-full', d.ac > 0 ? 'bg-green' : index === currentDay ? 'bg-brand' : 'bg-muted/40')} />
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
            <ActivityBars data={activity} height={150} />
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              {[{v: progress.completed + '/' + progress.total, l: '完成任务'}, {v: progress.percent + '%', l: '计划完成度'}, {v: Math.max(0, plan.weeklyTarget - progress.completed), l: '距目标题数'}].map((x) => <div key={x.l} className="rounded-lg border border-line bg-ghost px-2 py-2"><div className="font-display text-[15px] font-semibold text-ink">{x.v}</div><div className="mt-0.5 text-[9px] text-faint">{x.l}</div></div>)}
            </div>
          </div>
          <div className="mt-3 text-[10.5px] text-muted">距离本路线目标还差 {Math.max(0, plan.weeklyTarget - progress.completed)} 道题。</div>
        </Panel>
      </div>

      <div className="mb-5 grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Panel className="p-5 lg:col-span-7">
          <SectionTitle eyebrow="能力专项" title="弱项与训练入口" action={<span className="text-[10.5px] text-faint">按标签通过率计算</span>} />
          <div className="space-y-3">
            {userAbility.slice(0, 6).map((ability) => {
              const planKey = abilityToPlan[ability.subject]
              return (
                <div key={ability.subject} className="flex items-center gap-3">
                  <span className="w-20 shrink-0 text-[11.5px] text-muted">{ability.subject}</span>
                  <div className="flex-1"><Progress value={ability.score} tone={ability.score >= 80 ? 'green' : ability.score >= 70 ? 'brand' : ability.score >= 60 ? 'amber' : 'rose'} height="h-1.5" /></div>
                  <span className="w-8 text-right font-mono text-[10.5px] text-faint">{ability.score}</span>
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
                    <span className={cn('w-20 text-right text-[10px]', ability.score >= 85 ? 'text-green' : 'text-faint')}>{ability.score >= 85 ? '优势' : '稳定'}</span>
                  )}
                </div>
              )
            })}
          </div>
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-brand/15 bg-brand/[0.05] px-3.5 py-2.5">
            <Target className="h-3.5 w-3.5 shrink-0 text-brand-300" />
            <span className="text-[11px] leading-5 text-muted">当前最需要补强的是「{weakestAbility.subject}」，可从上方的针对性训练直接进入对应路线。</span>
          </div>
        </Panel>

        <Panel className="p-5 lg:col-span-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="mono-label mb-1.5">本周训练复盘</div>
              <div className="text-[15px] font-semibold text-ink">把练习转成下一场比赛的优势</div>
            </div>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-brand/20 bg-brand/[0.07] text-brand-300"><Sparkles className="h-4 w-4" /></span>
          </div>
          <div className="mt-3 grid grid-cols-3 divide-x divide-line rounded-xl border border-line bg-ghost py-2.5">
            {[
              { value: `${weekSolved}`, label: '本周通过', tone: 'text-green' },
              { value: `${weekAccuracy}%`, label: '提交通过率', tone: 'text-brand-300' },
              { value: `${Math.max(0, weekSubmissions - weekSolved)}`, label: '未通过提交', tone: 'text-amber' },
            ].map((item) => (
              <div key={item.label} className="px-2 text-center">
                <div className={cn('font-display text-[17px] font-semibold leading-none', item.tone)}>{item.value}</div>
                <div className="mt-1 text-[9.5px] text-faint">{item.label}</div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[12px] leading-6 text-muted">
            本周已通过 {weekSolved} 道题，提交通过率为 {weekAccuracy}%。继续先写清状态与边界，再开始编码，能减少重复提交。
          </p>
          <div className="mt-3 space-y-2">
            {[
              { label: '先写 3 行思路再编码', done: true },
              { label: '每道困难题限定 45 分钟', done: progress.completed >= 2 },
              { label: '周末补一场 2 小时模拟赛', done: progress.percent === 100 },
            ].map((task) => (
              <div key={task.label} className="flex items-center gap-2 rounded-lg border border-line bg-ghost px-2.5 py-2">
                {task.done ? <CheckCircle2 className="h-3.5 w-3.5 text-green" /> : <Circle className="h-3.5 w-3.5 text-faint" />}
                <span className={cn('text-[11px]', task.done ? 'text-faint line-through' : 'text-muted')}>{task.label}</span>
              </div>
            ))}
          </div>
          <Link to="/problems?status=favorite">
            <Button variant="outline" size="sm" className="mt-4 w-full">
              <BookOpen className="h-3.5 w-3.5" /> 复习收藏题目
            </Button>
          </Link>
        </Panel>
      </div>

      <SectionTitle
        eyebrow="训练题单"
        title="选择路线"
        action={<span className="text-[10.5px] text-faint">可随时切换，已通过的题目会保留</span>}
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
                {isActive ? <Badge tone="brand">当前</Badge> : <span className="text-[10px] text-faint">{p.tasks.length} 道题</span>}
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
                <span className="text-[10px] text-faint">已完成 {stat.completed}/{stat.total}</span>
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

      <div className="mt-5 flex items-center justify-between border-t border-line pt-4 text-[10px] text-faint">
        <span>当前路线：{plan.title}</span>
        <span>已通过 {fmtNum(totalSolvedInWeek)} 道题</span>
      </div>
    </div>
  )
}
