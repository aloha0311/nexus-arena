import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Plus,
  ChevronRight,
  Circle,
  Clock3,
  Flame,
  GraduationCap,
  Play,
  Sparkles,
  Target,
  Trophy,
  UserPlus,
  Zap,
} from 'lucide-react'
import { useApp } from '../lib/store'
import {
  cn,
  contestStatusOf,
  fmtDate,
  fmtNum,
  fmtTime,
  tierOf,
} from '../lib/utils'
import { currentUserStats, dailyProblem, players, userAbility, weeklyActivity } from '../lib/data'
import { planById, planProgress } from '../lib/training'
import { algorithmCategories } from '../lib/algorithms'
import { onPreferredDirectionChange, readPreferredDirection, recommendByDirection, recommendLatest, savePreferredDirection } from '../lib/recommendations'
import { Panel, Progress } from '../components/ui/Panel'
import { Badge, ContestStatusBadge, DifficultyBadge, VerdictBadge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Select } from '../components/ui/Form'
import { Countdown, CountdownCells } from '../components/ui/Countdown'
import { RankSigil } from '../components/ui/RankSigil'
import { Avatar } from '../components/ui/Avatar'
import { ContestCover } from '../components/shared/ContestCover'
import { AbilityRadar, ActivityBars } from '../components/charts/Charts'
import { AnimatedNumber } from '../components/brand/AnimatedNumber'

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

export function Dashboard() {
  const { user, role, contests, problems, submissions, solved, learningPlanKey, isSolved, isRegistered, registrationOf, registrations, notifications } = useApp()
  const [preferredDirection, setPreferredDirection] = useState(readPreferredDirection)
  useEffect(() => onPreferredDirectionChange(() => setPreferredDirection(readPreferredDirection())), [])
  const navigate = useNavigate()
  const tierInfo = tierOf(user.rating)
  const liveContest = contests.find((c) => contestStatusOf(c) === 'live')
  const upcoming = contests
    .filter((c) => contestStatusOf(c) === 'upcoming')
    .sort((a, b) => a.startAt - b.startAt)
    .slice(0, 2)
  const endedContests = contests.filter((c) => contestStatusOf(c) === 'ended').slice(0, 2)
  const recentSubmissions = submissions.slice(0, 5)
  const directionRecommendations = recommendByDirection(problems, preferredDirection, solved)
  const recommendations = directionRecommendations.length ? directionRecommendations : recommendLatest(problems, solved)
  const recommendationTitle = directionRecommendations.length ? `${preferredDirection}方向` : '最新题目'
  const topPlayers = players.slice(0, 5)
  const todayPct = Math.round((currentUserStats.todaySolved / currentUserStats.todayGoal) * 100)
  const graphPlan = planById(learningPlanKey)
  const graphProgress = planProgress(graphPlan, solved)
  const continueTask = graphProgress.next ?? graphPlan.tasks[graphPlan.tasks.length - 1]
  const continueProblem = problems.find((p) => p.id === continueTask.problemId)
  const approvedRegistrations = Object.values(registrations).filter((record) => record.status === 'approved')
  const registeredLive = contests.find((c) => approvedRegistrations.some((r) => r.contestId === c.id) && contestStatusOf(c) === 'live')
  const registeredUpcoming = contests
    .filter((c) => approvedRegistrations.some((r) => r.contestId === c.id) && contestStatusOf(c) === 'upcoming')
    .sort((a, b) => a.startAt - b.startAt)[0]
  const pendingRegistrations = registrations ? Object.values(registrations).filter((record) => record.status === 'pending') : []
  const unreadNotifications = notifications.filter((item) => !item.read).length
  const recentSolved = submissions.filter((submission) => submission.status === 'Accepted' && Date.now() - submission.timestamp < 7 * 86_400_000).length
  const urgentContest = registeredLive ?? registeredUpcoming
  const urgentSoon = registeredUpcoming ? registeredUpcoming.startAt - Date.now() < 24 * 3_600_000 : false
  const PrimaryIcon = registeredLive ? Play : urgentSoon && registeredUpcoming ? Clock3 : BookOpen
  const primaryAction = registeredLive
    ? { label: '进入星轨杯赛场', to: `/contests/${registeredLive.id}/arena`, icon: Play }
    : urgentSoon && registeredUpcoming
      ? { label: '查看赛前准备事项', to: `/contests/${registeredUpcoming.id}`, icon: Clock3 }
      : learningPlanKey ? { label: `继续${graphPlan.short}`, to: `/problems/${continueTask.problemId}?from=training&plan=${graphPlan.key}`, icon: BookOpen } : { label: '选择学习计划', to: '/training', icon: BookOpen }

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
              {urgentContest && (
                <span className={cn('inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px]', registeredLive ? 'border-rose/25 bg-rose/10 text-rose' : 'border-amber/25 bg-amber/10 text-amber')}>
                  <span className="h-1.5 w-1.5 rounded-full bg-current" />
                  {registeredLive ? '星轨杯正在进行' : '已报名赛事即将开赛'}
                </span>
              )}
            </div>
            <h1 className="mt-3 text-[28px] font-semibold leading-[1.2] tracking-[-0.03em] sm:text-[36px]">
              {greeting()}，<span className="text-gradient">{user.name}</span>
            </h1>
            <p className="mt-2 max-w-xl text-[13px] leading-6 text-muted">
              今天也从一道题开始，保持手感；有比赛临近时，记得提前确认赛程和准备事项。
            </p>
          </div>

          <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1.45fr)_minmax(280px,1fr)]">
            <div className="relative overflow-hidden rounded-xl border border-brand/25 bg-card/80 p-4 shadow-[0_8px_20px_-18px_rgba(0,0,0,0.45)]">
              <div className="absolute inset-x-0 top-0 h-0.5 bg-brand/70" />
              <div className="flex items-center justify-between gap-3"><div className="flex items-center gap-2 text-[11px] font-semibold text-brand-300"><span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand/10"><BookOpen className="h-3.5 w-3.5" /></span> 学习计划</div><Link to="/training" className="text-[10px] text-brand-300 transition hover:text-ink">查看全部 →</Link></div>
              <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div className="min-w-0"><div className="text-[16px] font-semibold text-ink">{learningPlanKey ? continueProblem?.title ?? continueTask.title : '选择适合自己的学习路线'}</div><div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[10.5px] text-faint">{learningPlanKey ? <><span>预计 {continueTask.minutes} 分钟</span><span>已完成 {graphProgress.completed}/{graphProgress.total} 个任务</span></> : <span>从基础入门或专项训练开始</span>}</div></div><Button size="sm" variant="primary" onClick={() => navigate(learningPlanKey ? `/problems/${continueTask.problemId}?from=training&plan=${graphPlan.key}` : '/training')}>{learningPlanKey ? '继续学习' : '选择计划'}</Button></div>
              {learningPlanKey && <div className="mt-4"><Progress value={graphProgress.percent} height="h-1.5" /></div>}
            </div>
            <div className="relative overflow-hidden rounded-xl border border-cyan/25 bg-card/80 p-4 shadow-[0_8px_20px_-18px_rgba(0,0,0,0.45)]">
              <div className="absolute inset-x-0 top-0 h-0.5 bg-cyan/70" />
              <div className="flex items-center justify-between gap-3"><div className="flex items-center gap-2 text-[11px] font-semibold text-ink"><span className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan/10 text-cyan"><Trophy className="h-3.5 w-3.5" /></span> 比赛提醒</div><Link to="/contests" className="text-[10px] text-brand-300 transition hover:text-ink">竞赛中心 →</Link></div>
              {urgentContest ? <><div className="mt-3 text-[15px] font-semibold text-ink">{urgentContest.title}</div><div className="mt-1.5 text-[10.5px] text-faint">{registeredLive ? '正在进行' : fmtDate(urgentContest.startAt) + ' ' + fmtTime(urgentContest.startAt) + ' 开赛'}</div><Button size="sm" variant={registeredLive ? 'primary' : 'secondary'} className="mt-3" onClick={() => navigate(registeredLive ? '/contests/' + urgentContest.id + '/arena' : '/contests/' + urgentContest.id)}>{registeredLive ? '进入赛场' : '查看准备事项'}</Button></> : <><div className="mt-3 text-[12px] leading-5 text-muted">暂无已通过报名的比赛。可前往竞赛中心查看可报名赛事。</div><Link to="/contests" className="mt-2 inline-flex items-center gap-1 text-[11px] text-brand-300">发现赛事 <ArrowRight className="h-3 w-3" /></Link></>}
            </div>
          </div>
          <div className="mt-4 rounded-xl border border-line bg-card/45 p-4">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"><div className="min-w-0"><div className="text-[11px] font-medium text-muted">赛事积分 <span className="font-normal text-faint">（Rating）</span></div><div className="mt-1 flex flex-wrap items-end gap-2"><span className="font-display text-[30px] font-semibold leading-none text-ink">{fmtNum(user.rating)}</span><span className="text-[12px] font-medium text-green">+{user.weeklyGain}</span><span className="text-[10.5px] text-faint">{tierInfo.tier.cn} · {tierInfo.tier.en}</span></div><div className="mt-2 max-w-2xl text-[10px] leading-5 text-faint">积分来自正式赛事的赛后结算：初始分 + 历史赛事表现 + 名次与胜场；本次演示为固定样例数据，接入后端后由赛事服务统一结算。</div></div><div className="flex shrink-0 items-center gap-4"><RankSigil rating={user.rating} size={62} showTier={false} /><div className="w-32"><div className="mb-1 flex justify-between text-[9px] text-faint"><span>距 {tierInfo.next?.cn ?? '下一段位'}</span><span>{tierInfo.toNext > 0 ? tierInfo.toNext + ' pts' : 'MAX'}</span></div><Progress value={tierInfo.progress} height="h-1" /><div className="mt-1 text-[9px] text-faint">最高 {fmtNum(user.maxRating ?? user.rating)}</div></div></div></div>
          </div>
          {urgentContest && (
            <p className={cn('mt-3 text-[11px]', registeredLive ? 'text-rose' : 'text-amber')}>
              {registeredLive
                ? `「${registeredLive.title}」正在进行，已按紧迫程度将主操作切换为进入赛场。`
                : `「${urgentContest.title}」将在 24 小时内开赛，主操作已切换为赛前准备。`}
            </p>
          )}
        </div>

        <div className="relative grid grid-cols-2 border-t border-line sm:grid-cols-4">
          {[
            { label: '我的待办', value: unreadNotifications + pendingRegistrations.length, sub: '审核与比赛提醒', icon: Clock3, tone: 'text-amber', to: '/messages' },
            { label: '已报名赛事', value: approvedRegistrations.length + pendingRegistrations.length, sub: `${pendingRegistrations.length} 场待审核`, icon: Trophy, tone: 'text-brand-300', to: '/my-registrations' },
            { label: '学习计划', value: learningPlanKey ? `${graphProgress.completed} / ${graphProgress.total}` : '未选择', sub: learningPlanKey ? graphPlan.short : '选择第一条路线', icon: GraduationCap, tone: 'text-cyan', to: '/training' },
            { label: '近 7 天通过', value: recentSolved, sub: '提交 AC 记录', icon: CheckCircle2, tone: 'text-green', to: '/profile' },
          ].map((item, i) => (
            <button key={item.label} onClick={() => navigate(item.to)} className={cn('flex items-center gap-3 px-5 py-3.5 text-left transition hover:bg-ghost-strong', i > 0 && 'border-l border-line', i >= 2 && 'max-sm:border-t')}>
              <item.icon className={cn('h-4 w-4', item.tone)} strokeWidth={1.8} />
              <div>
                <div className="font-display text-[16px] font-semibold leading-none text-ink">{item.value}</div>
                <div className="mt-1 text-[10.5px] text-faint">{item.label} · {item.sub}</div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* ---------------- two independent streams ---------------- */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-8">
          {/* live arena */}
          {liveContest && liveContest.id === '__never__' && (
            <Panel className="overflow-hidden">
              <div className="grid md:grid-cols-[250px_1fr]">
                <ContestCover cover={liveContest.cover} code={liveContest.code} className="min-h-[240px]">
                  <div className="absolute left-4 top-3 flex flex-wrap gap-1.5">
                    <ContestStatusBadge status="live" />
                    <span className="rounded border border-white/10 bg-black/25 px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-[0.08em] text-white/55 backdrop-blur">
                      {liveContest.type === 'team' ? '团队赛' : '个人赛'}
                    </span>
                  </div>
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#080D18] to-transparent p-4 pt-14">
                    <div className="mono-label !text-white/35">LIVE ARENA</div>
                    <div className="mt-1 font-display text-[15px] font-semibold leading-snug text-white">{liveContest.title}</div>
                    <div className="mt-1 text-[9.5px] text-white/40">{liveContest.subtitle}</div>
                  </div>
                </ContestCover>
                <div className="flex flex-col p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.14em] text-rose">
                        <span className="h-1 w-1 animate-pulse rounded-full bg-rose" /> Round in progress
                      </div>
                      <div className="mt-1 text-[11px] text-muted">{liveContest.organizer} · {liveContest.problemIds.length} 题</div>
                    </div>
                    <div>
                      <div className="mono-label mb-1 text-right">ENDS IN</div>
                      <CountdownCells target={liveContest.endAt} label="距结束" tone="rose" />
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {liveContest.problemIds.slice(0, 5).map((id, i) => {
                      const p = problems.find((x) => x.id === id)
                      return (
                        <button key={id} onClick={() => navigate(`/problems/${id}`)} className="flex items-center gap-1.5 rounded-lg border border-line bg-ghost px-2 py-1 text-[10px] text-muted transition hover:border-brand/30 hover:text-ink">
                          <span className="font-mono text-[8px] text-brand-300">{String.fromCharCode(65 + i)}</span>
                          {p?.title ?? `题目 ${id}`}
                          <span className="font-mono text-[8px] text-faint">{p?.acceptance.toFixed(0)}%</span>
                        </button>
                      )
                    })}
                  </div>

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                    <div className="flex items-center gap-2">
                      <div className="flex -space-x-2">
                        {players.slice(4, 8).map((p) => (
                          <Avatar key={p.id} name={p.name} hue={p.hue} size="xs" className="ring-2 ring-card" />
                        ))}
                      </div>
                      <span className="text-[10px] text-faint"><span className="font-mono text-muted">{fmtNum(liveContest.participantCount)}</span> 名选手正在竞技</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button size="sm" variant="secondary" onClick={() => navigate(`/contests/${liveContest.id}`)}>赛事详情</Button>
                      {registrationOf(liveContest.id)?.status === 'approved' ? (
                        <Button size="sm" variant="primary" onClick={() => navigate(`/contests/${liveContest.id}/arena`)}><Play className="h-3.5 w-3.5" /> 进入赛场</Button>
                      ) : registrationOf(liveContest.id)?.status === 'pending' ? (
                        <Button size="sm" variant="secondary" onClick={() => navigate('/my-registrations')}><Clock3 className="h-3.5 w-3.5" /> 查看审核进度</Button>
                      ) : (
                        <Button size="sm" variant="primary" onClick={() => navigate(`/contests/${liveContest.id}?register=1`)}><UserPlus className="h-3.5 w-3.5" /> 立即报名</Button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </Panel>
          )}

          {/* today */}
          <Panel className="p-4 sm:p-5">
            <PanelHead
              eyebrow="TRAINING / TODAY"
              title="今日训练"
              action={
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] text-faint">{currentUserStats.todaySolved}/{currentUserStats.todayGoal}</span>
                  <Link to="/training" className="text-[10px] text-brand-300 transition hover:text-ink">学习计划 →</Link>
                </div>
              }
            />
            <div className="grid gap-4 md:grid-cols-2">
              <div className="flex flex-col rounded-xl border border-line bg-gradient-to-br from-brand/[0.08] to-transparent p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Target className="h-3.5 w-3.5 text-brand-300" />
                    <span className="font-mono text-[8.5px] uppercase tracking-[0.14em] text-faint">Daily challenge</span>
                  </div>
                  <DifficultyBadge difficulty={dailyProblem.difficulty} />
                </div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="font-mono text-[10px] text-faint">#{dailyProblem.id}</span>
                  <span className="text-[16px] font-semibold text-ink">{dailyProblem.title}</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {dailyProblem.tags.slice(0, 3).map((tag) => (
                    <span key={tag} className="rounded border border-line px-1.5 py-0.5 text-[9px] text-muted">{tag}</span>
                  ))}
                  <span className="text-[9px] text-faint">通过率 {dailyProblem.acceptance}%</span>
                </div>
                <p className="mt-3 line-clamp-2 text-[11px] leading-5 text-muted">{dailyProblem.statement.split('\n')[0]}</p>
                <div className="mt-auto pt-4">
                  <div className="mb-2 flex items-center gap-1.5">
                    {Array.from({ length: currentUserStats.todayGoal }).map((_, i) => (
                      <div key={i} className={cn('h-1.5 flex-1 rounded-full', i < currentUserStats.todaySolved ? 'bg-gradient-to-r from-brand to-cyan' : 'bg-ghost-strong')} />
                    ))}
                    <span className="ml-1 font-mono text-[9px] text-faint">{todayPct}%</span>
                  </div>
                  <Button variant="primary" size="sm" className="w-full" onClick={() => navigate(`/problems/${dailyProblem.id}`)}>
                    继续做题 <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>

              <div className="flex flex-col">
                <div className="flex items-center justify-between">
                  <span className="mono-label">本周提交 / 通过</span>
                  <span className="font-mono text-[9px] text-faint">7 DAYS</span>
                </div>
                <ActivityBars data={weeklyActivity} height={160} />
                <div className="mt-auto grid grid-cols-3 divide-x divide-line border-t border-line pt-3">
                  {[
                    { l: '本周 AC', v: '23' },
                    { l: '专注时长', v: '4.2h' },
                    { l: '正确率', v: '68%' },
                  ].map((s) => (
                    <div key={s.l} className="px-3 first:pl-0 last:pr-0">
                      <div className="font-display text-[15px] font-semibold text-ink">{s.v}</div>
                      <div className="mt-0.5 text-[8.5px] text-faint">{s.l}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Panel>

          {/* recommendations */}
          <Panel className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
              <div>
                <div className="mono-label">RECOMMENDED / FOR YOU</div>
                <div className="mt-1 text-[13px] font-semibold text-ink">为你推荐 · {recommendationTitle}</div>
              </div>
              <div className="flex items-center gap-2">
                <Select
                  value={preferredDirection}
                  onChange={(event) => {
                    setPreferredDirection(event.target.value)
                    savePreferredDirection(event.target.value)
                  }}
                  className="h-8 w-[130px] text-[10.5px]"
                  aria-label="推荐练习方向"
                >
                  <option value="">最新题目</option>
                  {algorithmCategories.map((item) => <option key={item.name} value={item.name}>{item.name}</option>)}
                </Select>
                <Link to="/problems" className="flex items-center gap-1 text-[10px] text-faint transition hover:text-ink">更多 <ArrowRight className="h-3 w-3" /></Link>
              </div>
            </div>
            <div className="divide-y divide-line">
              {recommendations.map((problem) => (
                <Link key={problem.id} to={`/problems/${problem.id}`} className="group flex items-center gap-3 px-4 py-3 transition hover:bg-ghost">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-line bg-ghost text-faint">
                    <Circle className="h-3 w-3" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-[12px] font-medium text-ink transition group-hover:text-brand-300">{problem.title}</span>
                      <span className="font-mono text-[8.5px] text-faint">#{problem.id}</span>
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 text-[9px] text-faint">
                      {problem.tags.slice(0, 3).map((tag) => <span key={tag}>{tag}</span>)}
                    </div>
                  </div>
                  <div className="hidden w-24 sm:block">
                    <div className="mb-1 flex justify-between font-mono text-[8px] text-faint"><span>AC</span><span>{problem.acceptance}%</span></div>
                    <Progress value={problem.acceptance} tone={problem.acceptance > 50 ? 'green' : problem.acceptance > 30 ? 'amber' : 'rose'} height="h-1" />
                  </div>
                  <DifficultyBadge difficulty={problem.difficulty} />
                  <ChevronRight className="h-3.5 w-3.5 text-faint transition group-hover:translate-x-0.5 group-hover:text-brand-300" />
                </Link>
              ))}
            </div>
          </Panel>

          {/* submissions */}
          <Panel className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <div>
                <div className="mono-label">ACTIVITY / SUBMISSIONS</div>
                <div className="mt-1 text-[13px] font-semibold text-ink">最近提交</div>
              </div>
              <Link to="/profile" className="flex items-center gap-1 text-[10px] text-faint transition hover:text-ink">全部记录 <ArrowRight className="h-3 w-3" /></Link>
            </div>
            <div className="hidden grid-cols-[1fr_90px_80px_70px_auto] gap-3 border-b border-line px-4 py-2 sm:grid">
              {['题目', '结果', '语言', '耗时', '时间'].map((h) => <span key={h} className="table-head">{h}</span>)}
            </div>
            <div className="divide-y divide-line">
              {recentSubmissions.map((sub) => (
                <Link key={sub.id} to={`/problems/${sub.problemId}`} className="grid grid-cols-[1fr_auto] items-center gap-3 px-4 py-2.5 transition hover:bg-ghost sm:grid-cols-[1fr_90px_80px_70px_auto]">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="font-mono text-[8.5px] text-faint">#{sub.problemId}</span>
                    <span className="truncate text-[11.5px] text-ink">{sub.problemTitle}</span>
                  </div>
                  <VerdictBadge status={sub.status} />
                  <span className="hidden font-mono text-[9.5px] text-muted sm:block">{sub.lang.toUpperCase()}</span>
                  <span className="hidden font-mono text-[9.5px] text-faint sm:block">{sub.runtimeMs ? `${sub.runtimeMs} ms` : '—'}</span>
                  <span className="hidden text-right font-mono text-[8.5px] text-faint sm:block">
                    {new Date(sub.timestamp).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </Link>
              ))}
            </div>
          </Panel>
        </div>

        {/* right stream */}
        <div className="space-y-5 lg:col-span-4">
          <Panel className="p-4">
            <PanelHead eyebrow="PROFILE / SIGNAL" title="能力雷达" action={<span className="text-[10px] text-faint">按标签通过率</span>} />
            <div className="flex items-center justify-between">
              <span className="text-[9.5px] text-faint">最近 90 天 · 与同段位均值对比</span>
              <Badge tone="cyan">规则计算</Badge>
            </div>
            <AbilityRadar data={userAbility} height={220} />
            <div className="grid grid-cols-2 gap-2 border-t border-line pt-3">
              <div className="rounded-lg bg-ghost px-2.5 py-2">
                <div className="mono-label">强项</div>
                <div className="mt-1 text-[11px] text-ink">数组/字符串 <span className="font-mono text-[9px] text-green">88</span></div>
              </div>
              <div className="rounded-lg bg-ghost px-2.5 py-2">
                <div className="mono-label">待提升</div>
                <div className="mt-1 text-[11px] text-ink">图论 <span className="font-mono text-[9px] text-amber">68</span></div>
              </div>
            </div>
          </Panel>

          {/* growth */}
          <Panel className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <div>
                <div className="mono-label">学习计划</div>
                <div className="mt-1 text-[13px] font-semibold text-ink">成长计划</div>
              </div>
              <Link to="/training" className="text-[10px] text-faint transition hover:text-ink">管理 →</Link>
            </div>
            <div className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[12px] font-medium text-ink">{learningPlanKey ? graphPlan.title : '还没有选择计划'}</div>
                  <div className="mt-1 text-[9px] text-faint">{learningPlanKey ? graphPlan.subtitle : '前往学习计划选择一条路线'}</div>
                </div>
                {learningPlanKey && <span className="font-mono text-[12px] text-brand-300">{graphProgress.percent}%</span>}
              </div>
              {learningPlanKey && <Progress value={graphProgress.percent} className="mt-3" height="h-1.5" />}
              <div className="mt-3 space-y-1">
                {learningPlanKey ? graphPlan.tasks.map((task) => {
                  const done = solved.includes(task.problemId)
                  return (
                    <div key={task.title} className="flex items-center gap-2 px-1 py-1 text-[10px]">
                      {done ? <CheckCircle2 className="h-3 w-3 text-green" /> : <Circle className="h-3 w-3 text-faint" />}
                      <span className={done ? 'text-faint line-through' : 'text-muted'}>{task.title}</span>
                      <span className="ml-auto font-mono text-[8.5px] text-faint">{done ? '完成' : `${task.minutes} 分钟`}</span>
                    </div>
                  )
                }) : <Link to="/training" className="text-[11px] text-brand-300">去选择学习路线 →</Link>}
              </div>

            </div>
          </Panel>

          <Panel className="p-4">
            <PanelHead
              eyebrow="SEASON / MILESTONE"
              title="赛季里程碑"
              action={<span className="font-mono text-[9px] text-faint">剩 24 天</span>}
            />
            <div className="space-y-2">
              {[
                { label: '进入全球前 50', done: true },
                { label: '本赛季完成 100 道新题', done: false, progress: 72 },
                { label: '参加一场 Div.1 赛事', done: true },
              ].map((item) => (
                <div key={item.label} className="flex items-center gap-2 text-[10px]">
                  <span className={cn('flex h-4 w-4 shrink-0 items-center justify-center rounded-full border', item.done ? 'border-green/30 bg-green/10 text-green' : 'border-line-strong text-faint')}>
                    {item.done ? <CheckCircle2 className="h-2.5 w-2.5" /> : <Target className="h-2.5 w-2.5" />}
                  </span>
                  <span className={item.done ? 'text-faint line-through' : 'text-muted'}>{item.label}</span>
                  {typeof item.progress === 'number' && <span className="ml-auto font-mono text-[8.5px] text-faint">{item.progress}%</span>}
                </div>
              ))}
            </div>
            <div className="mt-3 border-t border-line pt-2.5">
              <div className="mb-1 flex items-center justify-between font-mono text-[8px] text-faint">
                <span>赛季进度</span><span>W12 / W16</span>
              </div>
              <Progress value={68} height="h-1" tone="amber" />
            </div>
          </Panel>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-line pt-4 text-[9px] text-faint">
        <span className="font-mono uppercase tracking-[0.16em]">DASHBOARD · PERSONAL SIGNAL FEED</span>
        <span>数据更新于 2 分钟前 · 演示模式</span>
      </div>
    </div>
  )
}
