import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Field, Input } from '../components/ui/Form'
import { Modal } from '../components/ui/Overlay'
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Flame,
  GraduationCap,
  Medal,
  Share2,
  Sparkles,
  Star,
  Target,
  Trophy,
  UserRound,
  Users,
  Zap,
} from 'lucide-react'
import { useApp } from '../lib/store'
import { contests, currentUserStats, ratingHistory, userAbility, weeklyActivity, teams } from '../lib/data'
import { planProgress, trainingPlans } from '../lib/training'
import { cn, fmtNum, hashString, mulberry32, tierOf, relTime, langMeta, fmtDate, contestStatusOf } from '../lib/utils'
import { PageHeader, Panel, Progress, SectionTitle, EmptyState } from '../components/ui/Panel'
import { Badge, DifficultyBadge, VerdictBadge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Tabs } from '../components/ui/Tabs'
import { Avatar } from '../components/ui/Avatar'
import { RankSigil } from '../components/ui/RankSigil'
import { AbilityRadar, RatingArea, ActivityBars } from '../components/charts/Charts'

type ProfileTab = 'overview' | 'submissions' | 'contests' | 'favorites' | 'honors'

const badgeDefs = [
  { id: 'b1', name: '百题斩', desc: '累计通过 100 道题', icon: BookOpen, tone: 'text-brand-300 border-brand/25 bg-brand/10', earned: true, date: '2025.04' },
  { id: 'b2', name: '首杀', desc: '比赛中最快通过一题', icon: Zap, tone: 'text-amber border-amber/25 bg-amber/10', earned: true, date: '2025.07' },
  { id: 'b3', name: '连续 30 天', desc: '连续签到 30 天', icon: Flame, tone: 'text-rose border-rose/25 bg-rose/10', earned: false, date: '' },
  { id: 'b4', name: 'Div.1 选手', desc: '参加 Div.1 难度公开赛', icon: Trophy, tone: 'text-cyan border-cyan/25 bg-cyan/10', earned: true, date: '2025.10' },
  { id: 'b5', name: '图论大师', desc: '图论题目通过 50 道', icon: Target, tone: 'text-green border-green/25 bg-green/10', earned: false, date: '' },
  { id: 'b6', name: '完美提交', desc: '一次提交通过 Hard 题', icon: CheckCircle2, tone: 'text-green border-green/25 bg-green/10', earned: true, date: '2025.09' },
  { id: 'b7', name: '夜猫子', desc: '凌晨时段完成训练', icon: Clock3, tone: 'text-brand-300 border-brand/25 bg-brand/10', earned: true, date: '2025.06' },
  { id: 'b8', name: 'AI 搭档', desc: '使用 AI 助教完成 20 次复盘', icon: Sparkles, tone: 'text-cyan border-cyan/25 bg-cyan/10', earned: true, date: '2025.11' },
  { id: 'b9', name: '赛季前十', desc: '赛季结算进入全球前十', icon: Medal, tone: 'text-amber border-amber/25 bg-amber/10', earned: false, date: '' },
  { id: 'b10', name: '团队之光', desc: '随队伍获得赛事冠军', icon: Users, tone: 'text-rose border-rose/25 bg-rose/10', earned: false, date: '' },
]

export function Profile() {
  const { user, submissions, favorites, problems, solved, toggleFavorite, toast, updateProfile, registrations, teams } = useApp()
  const graphPlan = trainingPlans[0]
  const graphProgress = planProgress(graphPlan, solved)
  const navigate = useNavigate()
  const [tab, setTab] = useState<ProfileTab>('overview')
  const [editOpen, setEditOpen] = useState(false)
  const [profileForm, setProfileForm] = useState({ studentNo: user.studentNo ?? '', college: user.college ?? '', major: user.major ?? '', grade: user.grade ?? '', phone: user.phone ?? '', email: user.email ?? '' })
  const tierInfo = tierOf(user.rating)
  const myCompetitionTeam = teams.find((team) => team.members.some((member) => member.playerId === user.id))

  const heat = useMemo(() => {
    const rand = mulberry32(hashString(`${user.handle}-heatmap-v1`))
    const totalDays = 18 * 7
    const start = Date.now() - totalDays * 86_400_000
    return Array.from({ length: totalDays }, (_, i) => {
      const boost = (i / totalDays) * 0.35
      const r = rand() + boost
      const value = r > 1.1 ? 4 : r > 0.82 ? 3 : r > 0.58 ? 2 : r > 0.34 ? 1 : 0
      return { value, date: start + i * 86_400_000, key: i }
    })
  }, [user.handle])

  const totalHeat = heat.reduce((sum, c) => sum + c.value, 0) * 2
  const acCount = submissions.filter((s) => s.status === 'Accepted').length
  const acRate = submissions.length ? Math.round((acCount / submissions.length) * 100) : 0

  const favoriteProblems = favorites.map((id) => problems.find((p) => p.id === id)).filter(Boolean)

  const contestHistory = [
    { title: 'NEXUS Winter Invitational 2024', date: '2025.09.14', rank: 86, total: 4712, rating: 82, solved: 4, totalProblems: 5, to: '/contests/winter-invitational-24' },
    { title: '图论专项挑战赛', date: '2025.11.10', rank: 42, total: 1560, rating: 46, solved: 4, totalProblems: 6, to: '/contests/graph-special' },
    { title: '周一算法挑战赛 #47', date: '2025.11.24', rank: 18, total: 2048, rating: 38, solved: 3, totalProblems: 3, to: undefined },
    { title: '高校联赛 · 热身赛', date: '2025.10.02', rank: 9, total: 386, rating: 24, solved: 5, totalProblems: 6, to: undefined },
  ]

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      toast('success', '主页链接已复制', '分享给队友，一起复盘这场比赛。')
    } catch {
      toast('error', '复制失败', '浏览器未授予剪贴板权限。')
    }
  }

  return (
    <div>
      {/* profile hero */}
      <div className="panel relative mb-5 overflow-hidden">
        <div className="relative h-32 overflow-hidden sm:h-40">
          <div className="absolute inset-0 bg-gradient-to-br from-[#1B1248] via-[#0B1830] to-[#062030]" />
          <div className="absolute inset-0 opacity-40 [background-image:linear-gradient(rgba(147,164,188,.08)_1px,transparent_1px),linear-gradient(90deg,rgba(147,164,188,.08)_1px,transparent_1px)] [background-size:32px_32px]" />
          <div className="absolute -right-10 -top-24 h-72 w-72 rounded-full bg-brand/[0.22] blur-[80px]" />
          <div className="absolute left-1/3 top-0 h-40 w-72 rounded-full bg-cyan/[0.08] blur-[70px]" />
          <svg className="absolute right-8 top-0 h-full w-[420px] opacity-50" viewBox="0 0 420 160" fill="none" aria-hidden>
            <circle cx="330" cy="80" r="90" stroke="rgba(147,164,188,.08)" />
            <circle cx="330" cy="80" r="60" stroke="rgba(0,217,255,.12)" strokeDasharray="3 5" />
            <path d="M330 0v160M240 80h180" stroke="rgba(147,164,188,.06)" />
          </svg>
          <div className="absolute left-5 top-5 flex items-center gap-2 sm:left-6">
            <span className="mono-label !text-white/50">PLAYER PROFILE / SIGNAL 047</span>
            <span className="rounded border border-line-strong bg-black/20 px-1.5 py-0.5 font-mono text-[8px] tracking-wider text-white/50">SEASON 2025–26</span>
          </div>
          <div className="absolute right-5 top-5 hidden items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-white/40 sm:flex">
            <span className="h-1 w-1 rounded-full bg-green" /> VERIFIED ATHLETE
          </div>
        </div>

        <div className="relative px-5 pb-5 sm:px-6 sm:pb-6">
          <div className="-mt-10 flex flex-col gap-4 sm:-mt-12 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-end gap-4">
              <div className="relative shrink-0">
                <Avatar name={user.name} hue={user.hue} size="xl" className="h-20 w-20 border-2 border-bg ring-4 ring-bg sm:h-24 sm:w-24" />
                <span className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border border-bg bg-brand-gradient text-white">
                  <Sparkles className="h-3.5 w-3.5" />
                </span>
              </div>
              <div className="pb-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-ink sm:text-[28px]">{user.name}</h1>
                  <span className="rounded-md border px-1.5 py-0.5 font-mono text-[9px]" style={{ color: tierInfo.tier.color, borderColor: `${tierInfo.tier.color}3a`, background: `${tierInfo.tier.color}10` }}>
                    {tierInfo.tier.cn} · {tierInfo.tier.en}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[10px] text-faint">
                  <span>@{user.handle}</span>
                  <span className="text-white/15">/</span>
                  <span>{user.school}</span>
                  <span className="text-white/15">/</span>
                  <span>{user.college || '学院待补充'} · {user.grade || '年级待补充'}</span>
                </div>
                <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-faint"><span>学号 {user.studentNo || '待补充'}</span><span>专业 {user.major || '待补充'}</span></div>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2 pb-1">
              <Button variant="secondary" size="sm" onClick={share}><Share2 className="h-3.5 w-3.5" /> 分享主页</Button>
              <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}><UserRound className="h-3.5 w-3.5" /> 编辑资料</Button>
              <div className="hidden items-center gap-1.5 rounded-lg border border-line bg-black/20 px-2.5 py-1.5 sm:flex">
                <Flame className="h-3.5 w-3.5 text-rose" />
                <span className="font-mono text-[10px] text-ink">{user.streak}</span>
                <span className="text-[9px] text-faint">天连续</span>
              </div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 divide-x divide-line rounded-xl border border-line bg-white/[0.015] py-2.5 sm:grid-cols-5">
            {[
              { l: 'Rating', v: fmtNum(user.rating), sub: `最高 ${fmtNum(user.maxRating ?? user.rating)}` },
              { l: '全球排名', v: `#${currentUserStats.globalRank}`, sub: `TOP ${(100 - currentUserStats.percentile).toFixed(1)}%` },
              { l: '累计 AC', v: fmtNum(user.solved), sub: `通过率 ${currentUserStats.acRate}%` },
              { l: '参赛场次', v: String(user.contests ?? 0), sub: '本赛季 12 场' },
              { l: '荣誉勋章', v: String(badgeDefs.filter((b) => b.earned).length), sub: `共 ${badgeDefs.length} 枚` },
            ].map((s, i) => (
              <div key={s.l} className={cn('px-3 text-center', i === 4 && 'col-span-2 border-t border-line sm:col-span-1 sm:border-t-0')}>
                <div className="font-display text-[18px] font-semibold leading-none text-ink">{s.v}</div>
                <div className="mt-1 text-[9px] text-muted">{s.l}</div>
                <div className="mt-0.5 font-mono text-[8px] text-faint">{s.sub}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: '我的报名', value: Object.keys(registrations).length, sub: '全部报名记录', to: '/my-registrations' },
          { label: '我的队伍', value: teams.filter((team) => team.members.some((member) => member.playerId === user.id)).length, sub: '团队赛队伍', to: '/my-teams' },
          { label: '累计通过', value: user.solved, sub: '题库 AC', to: '/profile' },
          { label: '参赛场次', value: user.contests ?? 0, sub: '累计赛事', to: '/contests' },
        ].map((item) => <Link key={item.label} to={item.to}><Panel className="p-4 transition hover:border-brand/30"><div className="mono-label">{item.label}</div><div className="mt-2 font-display text-[24px] font-semibold text-ink">{item.value}</div><div className="mt-1 text-[10px] text-faint">{item.sub}</div></Panel></Link>)}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <Tabs
            variant="underline"
            tabs={[
              { key: 'overview', label: '概览' },
              { key: 'submissions', label: '提交记录', count: submissions.length },
              { key: 'contests', label: '参赛历史', count: contestHistory.length },
              { key: 'favorites', label: '收藏题目', count: favorites.length },
              { key: 'honors', label: '荣誉勋章', count: badgeDefs.filter((b) => b.earned).length },
            ]}
            value={tab}
            onChange={(v) => setTab(v as ProfileTab)}
          />

          <div className="mt-4 space-y-5">
            {tab === 'overview' && (
              <>
                <Panel className="p-4 sm:p-5">
                  <SectionTitle
                    eyebrow="RATING / TRAJECTORY"
                    title="Rating 趋势"
                    action={<span className="font-mono text-[10px] text-green">近 24 周 +448</span>}
                  />
                  <div className="mb-2 flex flex-wrap items-end justify-between gap-3">
                    <div className="flex items-baseline gap-2">
                      <span className="font-display text-[32px] font-semibold leading-none text-ink">{fmtNum(user.rating)}</span>
                      <span className="font-mono text-[10px] text-green">本周 +{user.weeklyGain}</span>
                    </div>
                    <div className="flex items-center gap-3 font-mono text-[9px] text-faint">
                      <span>最高 {fmtNum(user.maxRating ?? user.rating)}</span>
                      <span className="h-0.5 w-0.5 rounded-full bg-faint" />
                      <span>全球 #{currentUserStats.globalRank}</span>
                    </div>
                  </div>
                  <RatingArea data={ratingHistory} height={210} domain={[1900, 2450]} ticks={[1900, 2000, 2100, 2200, 2300, 2400]} animate />
                  <div className="mt-2 flex items-center justify-between border-t border-line pt-2.5 font-mono text-[9px] text-faint">
                    <span>W1 · 1964</span>
                    <span className="text-brand-300">W24 · {fmtNum(user.rating)}</span>
                  </div>
                </Panel>

                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <Panel className="p-4">
                    <SectionTitle eyebrow="ABILITY / SIGNAL" title="能力雷达" />
                    <AbilityRadar data={userAbility} height={220} />
                    <div className="mt-1 grid grid-cols-2 gap-2">
                      <div className="rounded-lg bg-white/[0.025] px-2.5 py-2">
                        <div className="mono-label">最强维度</div>
                        <div className="mt-1 text-[11px] text-ink">数组/字符串 <span className="font-mono text-[9px] text-green">88</span></div>
                      </div>
                      <Link to="/training?plan=graph" className="rounded-lg border border-brand/20 bg-brand/[0.06] px-2.5 py-2 transition hover:border-brand/40">
                        <div className="text-[10px] text-faint">下一步 · 针对性训练</div>
                        <div className="mt-1 flex items-center justify-between text-[11px] text-ink">图论 <span className="font-mono text-[9px] text-amber">68 →</span></div>
                      </Link>
                    </div>
                  </Panel>

                  <Panel className="p-4">
                    <SectionTitle eyebrow="CONSISTENCY" title="训练热力" action={<span className="font-mono text-[9px] text-faint">18 WEEKS</span>} />
                    <div className="scrollbar-none overflow-x-auto">
                      <div className="grid w-max grid-flow-col grid-rows-7 gap-[3px]">
                        {heat.map((cell) => (
                          <div
                            key={cell.key}
                            className={cn('h-[10px] w-[10px] rounded-[2px]', `heat-${cell.value}`)}
                            title={`${fmtDate(cell.date)} · ${cell.value * 2} 次提交`}
                          />
                        ))}
                      </div>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <div className="font-mono text-[9px] text-faint">过去 126 天 · <span className="text-muted">{totalHeat}</span> 次提交</div>
                      <div className="flex items-center gap-1">
                        <span className="text-[8px] text-faint">少</span>
                        {[0, 1, 2, 3, 4].map((v) => <span key={v} className={cn('h-2 w-2 rounded-[2px]', `heat-${v}`)} />)}
                        <span className="text-[8px] text-faint">多</span>
                      </div>
                    </div>
                    <div className="mt-3">
                      <ActivityBars data={weeklyActivity} height={120} />
                    </div>
                  </Panel>
                </div>

                <Panel className="p-4 sm:p-5">
                  <SectionTitle eyebrow="HONORS / COLLECTION" title="荣誉墙" action={<button onClick={() => setTab('honors')} className="text-[10px] text-faint transition hover:text-ink">全部 {badgeDefs.length} 枚 →</button>} />
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {badgeDefs.slice(0, 6).map((b) => (
                      <div key={b.id} className={cn('flex items-center gap-2.5 rounded-xl border p-2.5', b.earned ? 'border-line bg-white/[0.025]' : 'border-line bg-ghost opacity-45')}>
                        <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border', b.tone)}>
                          <b.icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-[11px] font-medium text-ink">{b.name}</div>
                          <div className="truncate text-[8.5px] text-faint">{b.earned ? b.date : '未解锁'}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </Panel>

                <Panel className="overflow-hidden">
                  <div className="flex items-center justify-between border-b border-line px-4 py-3">
                    <SectionTitle eyebrow="RECENT / AC" title="最近 AC 记录" className="mb-0" />
                    <button onClick={() => setTab('submissions')} className="text-[10px] text-faint transition hover:text-ink">全部提交 →</button>
                  </div>
                  <div className="divide-y divide-line">
                    {submissions.filter((s) => s.status === 'Accepted').slice(0, 4).map((s) => (
                      <Link key={s.id} to={`/problems/${s.problemId}`} className="flex items-center gap-3 px-4 py-2.5 transition hover:bg-white/[0.025]">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-green" />
                        <span className="font-mono text-[9px] text-faint">#{s.problemId}</span>
                        <span className="min-w-0 flex-1 truncate text-[12px] text-ink">{s.problemTitle}</span>
                        <span className="font-mono text-[9px] text-faint">{relTime(s.timestamp)}</span>
                        <ChevronRight className="h-3 w-3 text-faint" />
                      </Link>
                    ))}
                    {submissions.filter((s) => s.status === 'Accepted').length === 0 && (
                      <div className="px-4 py-8 text-center text-[11px] text-faint">还没有 AC 记录，去题库开一道题吧。</div>
                    )}
                  </div>
                </Panel>
              </>
            )}

            {tab === 'submissions' && (
              <Panel className="overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
                  <div>
                    <div className="text-[13px] font-medium text-ink">提交记录</div>
                    <div className="mt-0.5 font-mono text-[9px] text-faint">{submissions.length} SUBMISSIONS · AC RATE {acRate}%</div>
                  </div>
                  <div className="flex gap-2">
                    <Badge tone="green" dot>{acCount} AC</Badge>
                    <Badge tone="neutral">{submissions.length - acCount} 未通过</Badge>
                  </div>
                </div>
                <div className="hidden grid-cols-[minmax(0,1fr)_90px_60px_70px_70px_70px] gap-2 border-b border-line px-4 py-2 md:grid">
                  <span className="table-head">题目</span>
                  <span className="table-head">结果</span>
                  <span className="table-head">语言</span>
                  <span className="table-head text-right">耗时</span>
                  <span className="table-head text-right">内存</span>
                  <span className="table-head text-right">时间</span>
                </div>
                <div className="divide-y divide-line">
                  {submissions.map((s) => (
                    <Link key={s.id} to={`/problems/${s.problemId}`} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-4 py-2.5 transition hover:bg-white/[0.025] md:grid-cols-[minmax(0,1fr)_90px_60px_70px_70px_70px]">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="font-mono text-[9px] text-faint">#{s.problemId}</span>
                        <span className="truncate text-[12px] text-ink">{s.problemTitle}</span>
                      </div>
                      <VerdictBadge status={s.status} />
                      <span className="hidden font-mono text-[9.5px] text-muted md:block">{langMeta[s.lang].label.split(' ')[0]}</span>
                      <span className="hidden text-right font-mono text-[9.5px] text-faint md:block">{s.runtimeMs ? `${s.runtimeMs}ms` : '—'}</span>
                      <span className="hidden text-right font-mono text-[9.5px] text-faint md:block">{s.memoryMb ? `${s.memoryMb}MB` : '—'}</span>
                      <span className="hidden text-right font-mono text-[9px] text-faint md:block">{relTime(s.timestamp)}</span>
                    </Link>
                  ))}
                </div>
                <div className="border-t border-line px-4 py-2.5 text-[9px] text-faint">仅展示当前演示会话中的提交记录。</div>
              </Panel>
            )}

            {tab === 'contests' && (
              <Panel className="overflow-hidden">
                <div className="border-b border-line px-4 py-3">
                  <div className="text-[13px] font-medium text-ink">参赛历史</div>
                  <div className="mt-0.5 font-mono text-[9px] text-faint">36 CONTESTS · BEST RANK #6</div>
                </div>
                <div className="divide-y divide-line">
                  {contestHistory.map((h) => {
                    const inner = (
                      <>
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-white/[0.025] text-muted">
                            <Trophy className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <div className="truncate text-[12px] font-medium text-ink">{h.title}</div>
                            <div className="mt-0.5 flex items-center gap-2 font-mono text-[8.5px] text-faint">
                              <span>{h.date}</span>
                              <span className="h-0.5 w-0.5 rounded-full bg-faint" />
                              <span>{h.solved}/{h.totalProblems} 题通过</span>
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-mono text-[11px] text-ink">#{h.rank} <span className="text-[8px] text-faint">/ {fmtNum(h.total)}</span></div>
                          <div className="font-mono text-[9px] text-green">+{h.rating} Rating</div>
                        </div>
                        <ChevronRight className="h-3.5 w-3.5 text-faint" />
                      </>
                    )
                    return h.to ? (
                      <Link key={h.title} to={h.to} className="flex items-center justify-between gap-2 px-4 py-3 transition hover:bg-white/[0.025]">{inner}</Link>
                    ) : (
                      <div key={h.title} className="flex items-center justify-between gap-2 px-4 py-3">{inner}</div>
                    )
                  })}
                </div>
                <div className="border-t border-line px-4 py-2.5">
                  <div className="mb-2 font-mono text-[9px] text-faint">最近 12 个月 Rating 变化</div>
                  <RatingArea data={ratingHistory.slice(-12)} height={130} />
                </div>
              </Panel>
            )}

            {tab === 'favorites' && (
              <Panel className="overflow-hidden">
                <div className="flex items-center justify-between border-b border-line px-4 py-3">
                  <div className="text-[13px] font-medium text-ink">收藏题目</div>
                  <span className="font-mono text-[9px] text-faint">{favorites.length} 道</span>
                </div>
                {favoriteProblems.length === 0 ? (
                  <div className="p-6">
                    <EmptyState icon={<Star className="h-5 w-5" />} title="还没有收藏题目" description="在题库中点击星标，题目会出现在这里，方便赛后复盘。" action={<Link to="/problems"><Button variant="secondary">去题库</Button></Link>} />
                  </div>
                ) : (
                  <div className="divide-y divide-line">
                    {favoriteProblems.map((p) => p && (
                      <div key={p.id} className="flex items-center gap-3 px-4 py-3 transition hover:bg-white/[0.025]">
                        <Star className="h-3.5 w-3.5 shrink-0 fill-amber text-amber" />
                        <Link to={`/problems/${p.id}`} className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-[12px] font-medium text-ink">{p.title}</span>
                            <span className="font-mono text-[9px] text-faint">#{p.id}</span>
                          </div>
                          <div className="mt-0.5 flex items-center gap-2 text-[9px] text-faint">
                            <DifficultyBadge difficulty={p.difficulty} />
                            <span>{p.category}</span>
                            <span>通过率 {p.acceptance}%</span>
                          </div>
                        </Link>
                        {solved.includes(p.id) ? <Badge tone="green">已通过</Badge> : <Badge tone="neutral">未通过</Badge>}
                        <button onClick={() => toggleFavorite(p.id)} className="rounded p-1 text-faint transition hover:text-rose" aria-label="取消收藏">
                          <Star className="h-3.5 w-3.5 fill-amber text-amber" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </Panel>
            )}

            {tab === 'honors' && (
              <Panel className="p-4 sm:p-5">
                <div className="mb-4 flex items-end justify-between">
                  <div>
                    <div className="mono-label">HONORS / ARCHIVE</div>
                    <h2 className="mt-1 text-[16px] font-semibold text-ink">荣誉勋章</h2>
                  </div>
                  <span className="font-mono text-[10px] text-faint">{badgeDefs.filter((b) => b.earned).length} / {badgeDefs.length} 已解锁</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {badgeDefs.map((b) => (
                    <div key={b.id} className={cn('relative overflow-hidden rounded-xl border p-3', b.earned ? 'border-line-strong bg-ghost' : 'border-line bg-ghost')}>
                      <div className={cn('flex h-10 w-10 items-center justify-center rounded-xl border', b.tone, !b.earned && 'opacity-40 grayscale')}>
                        <b.icon className="h-5 w-5" />
                      </div>
                      <div className={cn('mt-2.5 text-[12px] font-medium', b.earned ? 'text-ink' : 'text-faint')}>{b.name}</div>
                      <div className="mt-0.5 text-[9px] leading-4 text-faint">{b.desc}</div>
                      <div className="mt-2 font-mono text-[8px] text-faint">{b.earned ? `解锁于 ${b.date}` : '尚未解锁'}</div>
                      {!b.earned && <div className="absolute right-2 top-2 rounded bg-ghost px-1 py-0.5 font-mono text-[7px] text-faint">LOCKED</div>}
                    </div>
                  ))}
                </div>
                <div className="mt-4 rounded-xl border border-amber/15 bg-amber/[0.04] p-3.5">
                  <div className="flex items-center gap-2 text-[11px] text-amber"><Award className="h-3.5 w-3.5" /> 赛季荣誉</div>
                  <p className="mt-1.5 text-[10.5px] leading-5 text-muted">当前赛季已获得「Div.1 选手」「完美提交」等 6 枚勋章。再完成 40 道图论题即可解锁「图论大师」。</p>
                </div>
              </Panel>
            )}
          </div>
        </div>

        {/* right sidebar */}
        <div className="space-y-4 lg:col-span-4">
          <Panel className="p-4">
            <div className="flex items-center justify-between">
              <span className="mono-label">TIER PROGRESS</span>
              <span className="font-mono text-[9px]" style={{ color: tierInfo.tier.color }}>{tierInfo.tier.en}</span>
            </div>
            <div className="mt-3 flex items-center gap-4">
              <RankSigil rating={user.rating} size={80} />
              <div>
                <div className="font-display text-[24px] font-semibold leading-none text-ink">{fmtNum(user.rating)}</div>
                <div className="mt-1 text-[10px] text-muted">距离 {tierInfo.next?.cn ?? '最高段位'} {tierInfo.toNext > 0 ? `${tierInfo.toNext} 分` : '已封顶'}</div>
              </div>
            </div>
            <Progress value={tierInfo.progress} className="mt-3" height="h-1.5" />
            <div className="mt-2 flex justify-between font-mono text-[8.5px] text-faint">
              <span>{tierInfo.tier.cn} {tierInfo.tier.min}</span>
              <span>{tierInfo.next?.cn ?? 'MAX'} {tierInfo.next?.min ?? ''}</span>
            </div>
            <div className="mt-3 flex items-center justify-between rounded-lg bg-white/[0.025] px-2.5 py-2">
              <span className="text-[10px] text-faint">赛季最高</span>
              <span className="font-mono text-[11px] text-ink">{fmtNum(user.maxRating ?? user.rating)}</span>
            </div>
          </Panel>

          <Panel className="p-4">
            <SectionTitle eyebrow="LEARNING / PROGRESS" title="学习进度" action={<Link to="/training" className="text-[10px] text-faint hover:text-ink">计划 →</Link>} />
            <div className="space-y-3">
              {[
                { l: '本周训练目标', v: 23, max: 35, tone: 'brand' as const, sub: '23 / 35 题' },
                { l: '图论突破 · 第 3 周', v: graphProgress.percent, max: 100, tone: 'cyan' as const, sub: `${graphProgress.completed}/${graphProgress.total} · ${graphProgress.percent}%` },
                { l: '每日一题连续', v: 23, max: 30, tone: 'rose' as const, sub: '23 / 30 天' },
              ].map((p) => (
                <div key={p.l}>
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-[10.5px] text-muted">{p.l}</span>
                    <span className="font-mono text-[9px] text-faint">{p.sub}</span>
                  </div>
                  <Progress value={p.v} max={p.max} tone={p.tone} height="h-1.5" />
                </div>
              ))}
            </div>
            <Link to="/training?plan=graph"><Button variant="secondary" size="sm" className="mt-3 w-full"><GraduationCap className="h-3.5 w-3.5" /> 针对弱项开始训练</Button></Link>
          </Panel>

          <Panel className="p-4">
            <div className="flex items-center justify-between">
              <span className="mono-label">MY TEAM</span>
              <Link to="/my-teams" className="text-[9px] text-faint hover:text-ink">我的队伍 →</Link>
            </div>
            {myCompetitionTeam ? (
              <>
                <div className="mt-2.5 flex items-center gap-2.5">
                  <div className="flex -space-x-2">{myCompetitionTeam.members.slice(0, 3).map((member, i) => <Avatar key={member.playerId} name={member.name} hue={[210, 258, 160][i]} size="sm" className="ring-2 ring-card" />)}</div>
                  <div><div className="text-[12px] font-medium text-ink">{myCompetitionTeam.name}</div><div className="font-mono text-[9px] text-faint">{myCompetitionTeam.members.length} 名成员 · {contests.find((contest) => contest.id === myCompetitionTeam.contestId)?.title}</div></div>
                </div>
                <Link to="/my-teams"><Button variant="secondary" size="sm" className="mt-3 w-full">管理队伍</Button></Link>
              </>
            ) : (
              <div className="mt-3 text-[11px] text-faint">尚未加入队伍。<Link to="/team-square" className="ml-1 text-brand-300">去组队广场</Link></div>
            )}
          </Panel>

          
        </div>
      </div>
      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="编辑资料" description="姓名与学校为身份字段；学号修改会提示重新审核。报名提交后锁定，撤回后可重新编辑。" footer={<><Button variant="ghost" onClick={() => setEditOpen(false)}>取消</Button><Button variant="primary" onClick={() => { updateProfile(profileForm); setEditOpen(false) }}>保存资料</Button></>}>
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="学号" hint="修改后需重新审核"><Input value={profileForm.studentNo} onChange={(e) => setProfileForm((prev) => ({ ...prev, studentNo: e.target.value }))} /></Field>
            <Field label="年级"><Input value={profileForm.grade} onChange={(e) => setProfileForm((prev) => ({ ...prev, grade: e.target.value }))} /></Field>
            <Field label="学院"><Input value={profileForm.college} onChange={(e) => setProfileForm((prev) => ({ ...prev, college: e.target.value }))} /></Field>
            <Field label="专业"><Input value={profileForm.major} onChange={(e) => setProfileForm((prev) => ({ ...prev, major: e.target.value }))} /></Field>
            <Field label="联系电话"><Input value={profileForm.phone} onChange={(e) => setProfileForm((prev) => ({ ...prev, phone: e.target.value }))} /></Field>
            <Field label="邮箱"><Input value={profileForm.email} onChange={(e) => setProfileForm((prev) => ({ ...prev, email: e.target.value }))} /></Field>
          </div>
          <div className="rounded-lg border border-amber/20 bg-amber/[0.05] px-3 py-2 text-[11px] leading-5 text-amber">报名提交后，姓名、学号和队伍信息将锁定；如需修改，请先撤回对应报名。</div>
        </div>
      </Modal>
    </div>
  )
}