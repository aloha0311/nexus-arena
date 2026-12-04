import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Crown,
  FileText,
  Lock,
  Medal,
  Megaphone,
  Play,
  Share2,
  ShieldCheck,
  Trophy,
  UserPlus,
  Users,
} from 'lucide-react'
import { useApp } from '../lib/store'
import { buildContestBoard } from '../lib/score'
import { teams } from '../lib/data'
import type { Contest } from '../lib/types'
import {
  cn,
  contestStatusOf,
  contestTypeMeta,
  fmtDate,
  fmtDateTime,
  fmtNum,
  fmtTime,
  registrationCopy,
  registrationStateOf,
  scheduleFocus,
  tierOf,
} from '../lib/utils'
import { ContestCover } from '../components/shared/ContestCover'
import { Badge, ContestStatusBadge, DifficultyBadge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Countdown, CountdownCells } from '../components/ui/Countdown'
import { Panel, Progress } from '../components/ui/Panel'
import { Avatar } from '../components/ui/Avatar'
import { Modal } from '../components/ui/Overlay'
import { Input, Field } from '../components/ui/Form'
import { RankSigil } from '../components/ui/RankSigil'
import { Tabs } from '../components/ui/Tabs'

export function ContestDetail() {
  const { id } = useParams()
  const { contests, problems, isRegistered, registrationOf, registerContest, withdrawRegistration, user, submissions, registrations, isSolved, teamsForContest } = useApp()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const contest = contests.find((c) => c.id === id)
  const [registerOpen, setRegisterOpen] = useState(false)
  const [teamId, setTeamId] = useState('')
  const [teamError, setTeamError] = useState('')
  const [regForm, setRegForm] = useState({
    name: user.name,
    school: user.school,
    studentNo: user.studentNo ?? '',
    college: user.college ?? '',
    major: user.major ?? '',
    grade: user.grade ?? '',
    phone: user.phone ?? '',
    email: user.email ?? '',
    promise: false,
  })
  const [tab, setTab] = useState<'overview' | 'problems' | 'board'>('overview')
  const [prepDone, setPrepDone] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [regError, setRegError] = useState('')
  const { toast } = useApp()
  const registration = contest ? registrationOf(contest.id) : undefined

  useEffect(() => {
    if (searchParams.get('register') === '1' && contest && !isRegistered(contest.id) && registration?.status !== 'pending') {
      setRegisterOpen(true)
    }
  }, [searchParams, contest, isRegistered, registration?.status])

  const scoreboard = useMemo(
    () => (contest ? buildContestBoard(contest.id, submissions, user) : []),
    [contest, submissions, user],
  )
  const myRow = scoreboard.find((r) => r.isMe)
  const myRank = myRow?.rank ?? 1

  if (!contest) {
    return (
      <Panel className="p-10 text-center">
        <div className="text-sm text-ink">赛事不存在</div>
        <Link to="/contests" className="mt-3 inline-block text-xs text-brand-300">返回竞赛中心</Link>
      </Panel>
    )
  }

  const status = contestStatusOf(contest)
  const registered = isRegistered(contest.id)
  const approved = registration?.status === 'approved' || registration?.status === 'completed'
  const typeMeta = contestTypeMeta[contest.type]
  const derivedState = registration?.status === 'pending' ? 'pending' : registration?.status === 'rejected' ? 'rejected' : registration?.status === 'withdrawn' ? 'withdrawn' : registrationStateOf(contest, approved)
  const regState = derivedState
  const regCopy = registrationCopy(contest, regState)
  const isSimulation = contest.form === 'simulation'
  const canRegister = !registration || regState === 'rejected' || regState === 'withdrawn' || regState === 'open' || regState === 'late-open'
  const lateOpen = regState === 'late-open'
  const isTeam = contest.type === 'team'
  const problemsUnlocked = approved && status === 'live' || status === 'ended'
  const live = status === 'live' && approved
  const timeline = scheduleFocus(contest.schedule)
  const myTeams = isTeam ? teamsForContest(contest.id).filter((team) => team.members.some((member) => member.playerId === user.id)) : []
  const selectedTeam = myTeams.find((team) => team.id === teamId) ?? myTeams[0]
  const teamMin = contest.teamMin ?? contest.teamSize ?? 1
  const teamMax = contest.teamMax ?? contest.teamSize ?? teamMin
  const missingMembers = selectedTeam ? Math.max(0, teamMin - selectedTeam.members.length) : teamMin

  const handleRegister = () => {
    if (registration?.status === 'pending') { navigate('/my-registrations'); return }
    setRegisterOpen(true)
  }

  const handleWithdraw = () => {
    if (!window.confirm('确认撤回报名？名额会释放，截止前可重新报名。')) return
    withdrawRegistration(contest.id)
  }

  const confirmRegister = () => {
    if (!regForm.name.trim() || !regForm.school.trim() || !regForm.studentNo.trim() || !regForm.college.trim() || !regForm.grade.trim() || !regForm.phone.trim()) {
      setRegError('请补充姓名、学校、学号、学院、年级和联系电话。')
      return
    }
    if (!regForm.promise) {
      setRegError('请勾选参赛承诺后再提交。')
      return
    }
    if (isTeam && !selectedTeam) {
      setTeamError('请先创建或加入队伍')
      return
    }
    if (isTeam && selectedTeam?.leaderId !== user.id) {
      setTeamError('团队报名需由队长提交，请联系队长。')
      return
    }
    if (isTeam && selectedTeam && (selectedTeam.members.length < teamMin || selectedTeam.members.length > teamMax)) {
      setTeamError(`本场要求 ${teamMin}–${teamMax} 人，当前 ${selectedTeam.members.length} 人。`)
      return
    }
    setTeamError('')
    setRegError('')
    setSubmitting(true)
    window.setTimeout(() => {
      const profile = {
        name: regForm.name.trim(), school: regForm.school.trim(), studentNo: regForm.studentNo.trim(),
        college: regForm.college.trim(), major: regForm.major.trim(), grade: regForm.grade.trim(),
        phone: regForm.phone.trim(), email: regForm.email.trim(),
      }
      const record = registerContest(contest, isTeam ? { teamId: selectedTeam?.id, profile } : { profile })
      setSubmitting(false)
      if (!record) {
        setRegError('报名未完成，请检查队伍人数、截止时间和赛事名额。')
        return
      }
      setRegisterOpen(false)
      setTeamError('')
    }, 450)
  }

  const completedPrep = () => {
    setPrepDone(true)
    toast('success', '准备事项已完成', '开赛前 15 分钟会再次提醒你进入赛场。')
  }

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      toast('success', '链接已复制', '可以把这场赛事分享给你的队友。')
    } catch {
      toast('info', '复制失败', '请手动复制浏览器地址栏链接。')
    }
  }

  const scrollToBoard = () => {
    setTab('board')
    window.setTimeout(() => document.getElementById('contest-board')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
  }

  return (
    <div className="space-y-5">
      <Link to="/contests" className="inline-flex items-center gap-1.5 text-[11px] text-faint transition hover:text-ink">
        <ArrowLeft className="h-3.5 w-3.5" /> 返回竞赛中心
      </Link>

      {/* HERO */}
      <ContestCover cover={contest.cover} code={contest.code} className="relative overflow-hidden rounded-2xl border border-line">
        <div className="absolute inset-0 bg-gradient-to-t from-[#080D18] via-[#080D18]/55 to-transparent" />
        <div className="relative flex flex-col gap-6 p-5 sm:p-7 lg:flex-row lg:items-end lg:justify-between lg:p-8">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <ContestStatusBadge status={status} />
              <Badge tone="neutral">{typeMeta.label}</Badge>
              <DifficultyBadge difficulty={contest.difficulty} withLabel />
              {contest.ctfPreview && <Badge tone="amber">BETA ARCHITECTURE</Badge>}
            </div>
            <div className="mt-3 font-mono text-[10px] uppercase tracking-[0.22em] text-white/40">{contest.code} · SEASON 2025–26</div>
            <h1 className="mt-1.5 text-[26px] font-semibold leading-tight tracking-[-0.02em] text-white sm:text-[34px]">{contest.title}</h1>
            <p className="mt-1.5 text-[13px] text-white/55">{contest.subtitle}</p>
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-white/55">
              <span className="flex items-center gap-1.5"><Building2 className="h-3.5 w-3.5" /> {contest.organizer}</span>
              <span className="flex items-center gap-1.5"><CalendarClock className="h-3.5 w-3.5" /> {fmtDate(contest.startAt)} {fmtTime(contest.startAt)} – {fmtTime(contest.endAt)}</span>
              <span className="flex items-center gap-1.5"><Users className="h-3.5 w-3.5" /> {contest.type === 'team' ? `${fmtNum(Math.round(contest.participantCount / (contest.teamSize ?? 3)))} 支队伍` : `${fmtNum(contest.participantCount)} 人已报名`}</span>
              <button type="button" onClick={handleShare} className="inline-flex items-center gap-1.5 text-white/55 transition hover:text-white"><Share2 className="h-3.5 w-3.5" /> 分享赛事</button>
            </div>
          </div>

          <div className="dark-visual flex w-full shrink-0 flex-col gap-3 rounded-2xl border border-line-strong bg-[#080D18]/70 p-4 backdrop-blur-md lg:w-[326px]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-white/50">报名状态</span>
              <span className={cn(
                'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px]',
                registered && !approved
                  ? 'border-amber/30 bg-amber/10 text-amber'
                  : approved
                    ? 'border-green/30 bg-green/10 text-green'
                    : lateOpen
                      ? 'border-amber/30 bg-amber/10 text-amber'
                      : canRegister
                        ? 'border-brand/30 bg-brand/10 text-[#c3b8ff]'
                        : 'border-white/15 bg-white/[0.04] text-white/60',
              )}>
                <span className={cn('h-1.5 w-1.5 rounded-full', registered && !approved ? 'bg-amber' : approved ? 'bg-green' : lateOpen ? 'bg-amber' : canRegister ? 'bg-brand' : 'bg-white/40')} />
                {isSimulation ? (registration ? '模拟赛进行中' : '可开始模拟') : registered && !approved ? '报名审核中' : approved ? '已通过' : regState === 'rejected' ? '已驳回' : regState === 'withdrawn' ? '已撤回' : lateOpen ? '可赛中报名' : canRegister ? '可报名' : '未报名 · 已截止'}
              </span>
            </div>
            {status === 'ended' ? (
              <div>
                <div className="font-display text-lg font-semibold text-white">赛事已结束</div>
                <div className="mt-1 text-[10px] text-white/40">{fmtDateTime(contest.endAt)} 封榜</div>
              </div>
            ) : (
              <CountdownCells target={live ? contest.endAt : contest.startAt} label={live ? '距结束' : '距开始'} tone={live ? 'rose' : 'cyan'} />
            )}
            <dl className="space-y-2 border-t border-white/10 pt-3 text-[11px]">
              <div className="flex items-start justify-between gap-3">
                <dt className="shrink-0 text-white/40">现在能否报名</dt>
                <dd className={cn('text-right', lateOpen ? 'text-amber' : registered ? 'text-green' : canRegister ? 'text-white' : 'text-white/55')}>
                  {isSimulation ? (registration ? '模拟赛不占正式名额，不计 Rating' : '随时开始，不占正式名额') : registered && !approved ? '审核中，暂不可报名' : approved ? '报名已通过' : regState === 'rejected' ? '可修改资料后重报' : regState === 'withdrawn' ? '截止前可以重新报名' : canRegister ? (lateOpen ? '可以，赛中报名通道开放' : '可以，报名通道开放') : status === 'ended' ? '赛事已结束' : '不可以，报名已截止'}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="shrink-0 text-white/40">报名截止</dt>
                <dd className="text-right font-mono text-white/80">{fmtDateTime(contest.registerBy)}</dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="shrink-0 text-white/40">中途参赛影响</dt>
                <dd className={cn('max-w-[190px] text-right leading-5', lateOpen ? 'text-amber' : 'text-white/70')}>
                  {isSimulation
                    ? '模拟赛为练习形态，不计 Rating，不影响正式排名。'
                    : !contest.lateRegistration
                    ? '本场不支持赛中报名，开赛后无法加入。'
                    : registered
                      ? `赛前报名已锁定 · Rating ×${contest.ratingMultiplier ?? 1}`
                      : lateOpen
                        ? `成绩按 Rating ×${contest.lateRatingMultiplier ?? 0.75} 结算，不计系数加成。`
                        : `开赛后仍可报名，但成绩按 Rating ×${contest.lateRatingMultiplier ?? 0.75} 结算；赛前报名为 ×${contest.ratingMultiplier ?? 1}。`}
                </dd>
              </div>
            </dl>
            <div className="space-y-2">
              {registered && !approved ? (
                <>
                  <Button variant="secondary" className="w-full" onClick={() => navigate('/my-registrations')}>
                    <Clock3 className="h-4 w-4" /> 查看审核进度
                  </Button>
                  <Button variant="ghost" className="w-full" onClick={handleWithdraw}>撤回报名</Button>
                </>
              ) : regState === 'rejected' || regState === 'withdrawn' ? (
                <Button variant="primary" className="w-full" onClick={handleRegister}>
                  <UserPlus className="h-4 w-4" /> {regState === 'rejected' ? '修改后重报' : '重新报名'}
                </Button>
              ) : approved ? (
                live ? (
                  <Button variant="primary" className="w-full" onClick={() => navigate(`/contests/${contest.id}/arena`)}>
                    <Play className="h-4 w-4" /> 进入竞赛工作台
                  </Button>
                ) : status === 'ended' ? (
                  <Button variant="primary" className="w-full" onClick={() => document.getElementById('battle-report')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
                    <Trophy className="h-4 w-4" /> 查看战报与补题
                  </Button>
                ) : (
                  <Button variant="primary" className="w-full" onClick={() => document.getElementById('prep')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
                    <Check className="h-4 w-4" /> 查看准备事项
                  </Button>
                )
              ) : canRegister ? (
                <Button variant="primary" className="w-full" onClick={handleRegister}>
                  {lateOpen ? <Clock3 className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
                  {contest.form === 'simulation' ? '开始模拟赛' : lateOpen ? '赛中报名' : isTeam ? '组队报名' : '立即报名'}
                </Button>
              ) : (
                <Button variant="secondary" className="w-full" disabled>
                  {status === 'ended' ? '赛事已结束' : '报名已截止'}
                </Button>
              )}

            </div>
            {lateOpen && !isSimulation && (
              <div className="flex items-start gap-1.5 rounded-md border border-amber/20 bg-amber/[0.06] px-2.5 py-2 text-[10px] leading-4 text-amber">
                <Clock3 className="mt-0.5 h-3 w-3 shrink-0" />
                赛中报名截止 {fmtDateTime(contest.registerBy)}。之后报名关闭，但仍可赛后补题。
              </div>
            )}
            {!registered && status !== 'ended' && (
              <div className="flex items-center gap-1.5 text-[9.5px] text-white/35">
                <AlertCircle className="h-3 w-3" /> 演示环境，报名不涉及真实身份
              </div>
            )}
          </div>
        </div>
      </ContestCover>

      {/* body */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-8">
          <div className="flex items-center justify-between">
            <Tabs
              tabs={status === 'upcoming'
                ? [{ key: 'overview', label: '赛事概览' }]
                : [
                    { key: 'overview', label: '赛事概览' },
                    { key: 'problems', label: status === 'ended' ? '赛后题目' : '题目列表', count: contest.problemIds.length },
                    { key: 'board', label: status === 'ended' ? '最终榜单' : '排行榜', count: scoreboard.length },
                  ]}
              value={tab}
              onChange={(v) => setTab(v as typeof tab)}
            />
            <span className="hidden font-mono text-[9px] text-faint sm:block">{contest.code}</span>
          </div>

          {(registered || registration) && (
            <Panel className="p-4 sm:p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex items-center gap-2"><span className="text-[13px] font-medium text-ink">报名状态</span><Badge tone={registration?.status === 'pending' ? 'amber' : registration?.status === 'rejected' ? 'rose' : registration?.status === 'withdrawn' ? 'neutral' : 'green'}>{registration?.status === 'pending' ? '待审核' : registration?.status === 'rejected' ? '已驳回' : registration?.status === 'withdrawn' ? '已撤回' : registration?.status === 'completed' ? '已完赛' : '已通过'}</Badge></div>
                  <p className="mt-2 text-[11px] leading-5 text-muted">{registration?.status === 'pending' ? '已提交报名，老师审核通过后才能进入赛场。' : registration?.status === 'rejected' ? registration.rejectReason || '审核未通过，请修改资料后重报。' : registration?.status === 'withdrawn' ? '报名已撤回，截止前可以重新提交。' : '报名已通过，开赛后可使用赛场。'}</p>
                </div>
                <div className="flex gap-2">
                  {registration?.status === 'pending' && <Button size="sm" variant="secondary" onClick={handleWithdraw}>撤回报名</Button>}
                  {(registration?.status === 'rejected' || registration?.status === 'withdrawn') && <Button size="sm" variant="primary" onClick={handleRegister}>{registration.status === 'rejected' ? '修改并重报' : '重新报名'}</Button>}
                  <Button size="sm" variant="ghost" onClick={() => navigate('/my-registrations')}>我的报名</Button>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 text-center text-[10px]">
                {['提交报名', '等待审核', registration?.status === 'approved' || registration?.status === 'completed' ? '审核通过' : '审核结果'].map((step, i) => <div key={step} className={cn('rounded-lg border px-2 py-2', i === 0 || (i === 1 && registration?.status === 'pending') || (i === 2 && (registration?.status === 'approved' || registration?.status === 'completed')) ? 'border-brand/25 bg-brand/[0.06] text-brand-300' : 'border-line bg-ghost text-faint')}>{step}</div>)}
              </div>
            </Panel>
          )}

          {isTeam && (
            <Panel className="p-4 sm:p-5">
              <SectionH title="我的队伍" icon={<Users className="h-3.5 w-3.5" />} action={<Button size="sm" variant="ghost" onClick={() => navigate('/my-teams')}>管理队伍</Button>} />
              {myTeams.length === 0 ? <div className="flex items-center justify-between gap-3 rounded-lg border border-dashed border-line-strong px-3 py-3"><span className="text-[11px] text-faint">尚未创建或加入队伍，团队赛需由队长提交报名。</span><Button size="sm" variant="secondary" onClick={() => navigate('/my-teams')}>去组队</Button></div> : <div className="space-y-2">{myTeams.map((team) => <div key={team.id} className="flex items-center gap-2 rounded-lg border border-line bg-ghost px-3 py-2"><Crown className="h-3.5 w-3.5 text-amber" /><span className="text-[12px] text-ink">{team.name}</span><span className="text-[10px] text-faint">{team.members.length}/{contest.teamMax ?? contest.teamSize ?? 3} 人</span>{team.members.length < (contest.teamMin ?? contest.teamSize ?? 1) && <span className="ml-auto text-[10px] text-amber">还差 {(contest.teamMin ?? contest.teamSize ?? 1) - team.members.length} 人</span>}</div>)}</div>}
            </Panel>
          )}

          {tab === 'overview' && (
            <>
              <Panel className="p-5 sm:p-6">
                <SectionH title="赛事介绍" icon={<FileText className="h-3.5 w-3.5" />} />
                <div className="space-y-3 text-[13px] leading-7 text-muted">
                  {contest.description.split('\n\n').map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {contest.tags.map((t) => (
                    <span key={t} className="rounded border border-line bg-ghost px-2 py-0.5 text-[10px] text-muted">{t}</span>
                  ))}
                </div>
              </Panel>

              <Panel className="p-5 sm:p-6">
                <SectionH title="赛程安排" icon={<Clock3 className="h-3.5 w-3.5" />} />
                <ol className="relative ml-1 space-y-4 border-l border-line pl-5">
                  {timeline.sorted.map((item, i) => {
                    const isCurrent = i === timeline.current
                    const isNext = i === timeline.next
                    const emphasized = isCurrent || isNext
                    return (
                      <li key={`${item.label}-${i}`} className={cn('relative rounded-lg px-2 py-1.5 transition', emphasized && 'bg-ghost')}>
                        <span className={cn(
                          'absolute -left-[27px] top-2.5 h-2.5 w-2.5 rounded-full border-2',
                          isCurrent ? 'border-brand bg-brand' : isNext ? 'border-amber bg-bg' : 'border-line-strong bg-card',
                        )} />
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span className={cn('flex items-center gap-2 text-[12.5px]', emphasized ? 'font-medium text-ink' : 'text-muted')}>
                            {item.label}
                            {isCurrent && <span className="rounded bg-brand/15 px-1.5 py-0.5 text-[9.5px] text-brand-300">当前阶段</span>}
                            {isNext && <span className="rounded bg-amber/10 px-1.5 py-0.5 text-[9.5px] text-amber">下一节点</span>}
                          </span>
                          <span className={cn('font-mono text-[10px]', emphasized ? 'text-muted' : 'text-faint')}>{item.time}</span>
                        </div>
                        {item.desc && <p className={cn('mt-1 text-[11px] leading-5', emphasized ? 'text-muted' : 'text-faint')}>{item.desc}</p>}
                      </li>
                    )
                  })}
                </ol>
                <p className="mt-3 text-[10.5px] leading-5 text-faint">时间线按时间排序，仅强调当前阶段与下一节点；其余节点保持可读但不抢注意力。</p>
              </Panel>

              <Panel className="p-5 sm:p-6">
                <SectionH title="赛事规则与参赛须知" icon={<ShieldCheck className="h-3.5 w-3.5" />} />
                <ol className="space-y-2.5">
                  {contest.rules.map((rule, i) => (
                    <li key={i} className="flex gap-3 text-[12px] leading-6 text-muted">
                      <span className="mt-0.5 w-4 shrink-0 font-mono text-[10px] text-brand-300">{String(i + 1).padStart(2, '0')}</span>
                      <span>{rule}</span>
                    </li>
                  ))}
                </ol>
                <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber/15 bg-amber/[0.05] px-3.5 py-2.5">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber" />
                  <p className="text-[11px] leading-5 text-amber/90">
                    这是原型演示环境：评测结果与排名由前端模拟，报名、组队与提交仅保存在当前会话，不会产生真实赛事记录。
                  </p>
                </div>
              </Panel>


            </>
          )}

          {tab === 'problems' && (
            <Panel className="overflow-hidden">
              <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
                <div>
                  <div className="text-[13px] font-medium text-ink">赛事题目</div>
                  <div className="mt-0.5 text-[10px] text-faint">
                    {!problemsUnlocked ? '报名审核通过且开赛后解锁题目' : live ? '比赛进行中 · 题目已解锁' : status === 'ended' ? '赛后补题已开放' : '等待开赛'}
                  </div>
                </div>
                <Badge tone={problemsUnlocked ? 'green' : 'neutral'} dot>{problemsUnlocked ? 'UNLOCKED' : 'LOCKED'}</Badge>
              </div>
              {contest.problemIds.length === 0 ? (
                <div className="p-8 text-center text-[12px] text-muted">CTF 赛题将在内测环境中开放，当前为架构预览。</div>
              ) : (
                <div className="divide-y divide-line">
                  {contest.problemIds.map((pid, i) => {
                    const p = problems.find((x) => x.id === pid)
                    if (!p) return null
                    return (
                      <div key={pid} className="flex items-center gap-3 px-5 py-3.5 transition hover:bg-ghost-strong">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-line font-mono text-[11px] text-brand-300">
                          {String.fromCharCode(65 + i)}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className={cn('text-[13px] font-medium', problemsUnlocked ? 'text-ink' : 'text-muted')}>
                            {problemsUnlocked ? p.title : '题目已加密'}
                          </div>
                          <div className="mt-0.5 flex items-center gap-2 text-[10px] text-faint">
                            <span className="font-mono">#{p.id}</span>
                            {problemsUnlocked && <><span>·</span><span>{p.tags.slice(0, 2).join(' / ')}</span></>}
                          </div>
                        </div>
                        {problemsUnlocked ? (
                          <>
                            <DifficultyBadge difficulty={p.difficulty} />
                            <span className="hidden w-16 text-right font-mono text-[10px] text-faint sm:block">{p.acceptance}% AC</span>
                            <Button size="sm" variant="ghost" onClick={() => navigate(live ? `/contests/${contest.id}/arena?problem=${pid}` : `/problems/${pid}`)}>
                              {live ? '去作答' : '打开'} <ChevronRight className="h-3 w-3" />
                            </Button>
                          </>
                        ) : (
                          <Lock className="h-3.5 w-3.5 text-faint" />
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
              {!problemsUnlocked && status === 'upcoming' && (
                <div className="flex items-center justify-center gap-2 border-t border-line py-3 text-[10px] text-faint">
                  <Clock3 className="h-3 w-3" /> 比赛开始后自动解锁 · <Countdown target={contest.startAt} className="text-cyan" />
                </div>
              )}
            </Panel>
          )}

          {tab === 'board' && (
            <Panel id="contest-board" className="overflow-hidden">
              <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
                <div className="flex items-center gap-2">
                  <Trophy className="h-4 w-4 text-amber" />
                  <div>
                    <div className="text-[13px] font-medium text-ink">{live ? '实时排行榜' : '最终榜单'}</div>
                    <div className="font-mono text-[9px] text-faint">{live ? 'LIVE STANDINGS · REFRESH 30S' : 'FINAL STANDINGS'}</div>
                  </div>
                </div>
                <Badge tone={live ? 'rose' : 'neutral'} dot pulse={live}>{live ? 'LIVE' : 'FINAL'}</Badge>
              </div>
              <div className="grid grid-cols-[40px_1fr_70px_80px] gap-3 border-b border-line px-5 py-2.5 text-[10px] text-faint sm:grid-cols-[48px_1fr_100px_80px_90px]">
                <span className="table-head">排名</span>
                <span className="table-head">选手</span>
                <span className="table-head">通过</span>
                <span className="table-head text-right">罚时</span>
                <span className="hidden text-right sm:block table-head">Rating</span>
              </div>
              <div className="divide-y divide-line">
                {scoreboard.slice(0, 8).map((row) => (
                  <div key={row.handle} className={cn('grid grid-cols-[40px_1fr_70px_80px] items-center gap-3 px-5 py-2.5 sm:grid-cols-[48px_1fr_100px_80px_90px]', row.isMe && 'bg-brand/[0.06]')}>
                    <span className={cn('font-display text-[13px] font-semibold', row.rank === 1 ? 'text-amber' : row.rank === 2 ? 'text-[#CDD6E6]' : row.rank === 3 ? 'text-[#D8956B]' : 'text-faint')}>
                      {row.rank <= 3 ? <Medal className="h-4 w-4" /> : String(row.rank).padStart(2, '0')}
                    </span>
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Avatar name={row.name} hue={row.hue} size="xs" />
                      <div className="min-w-0">
                        <div className="truncate text-[12px] text-ink">{row.name} {row.isMe && <span className="ml-1 rounded bg-brand/20 px-1 font-mono text-[8px] text-brand-300">YOU</span>}</div>
                        <div className="truncate text-[9px] text-faint">@{row.handle} · {row.school}</div>
                      </div>
                    </div>
                    <span className="font-mono text-[12px] text-green">{row.solved}</span>
                    <span className="text-right font-mono text-[11px] text-muted">{row.penalty}</span>
                    <span className="hidden text-right font-mono text-[11px] text-faint sm:block">{2300 + ((row.hue * 7) % 500)}</span>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between border-t border-line bg-ghost px-5 py-3">
                <div className="flex items-center gap-2">
                  <RankSigil rating={user.rating} size={24} showTier={false} glow={false} />
                  <span className="text-[10px] text-faint">你的排名</span>
                  <span className="font-mono text-[11px] text-brand-300">#{myRank}</span>
                </div>
                <button onClick={() => navigate(live && registered ? `/contests/${contest.id}/arena` : '/rankings')} className="text-[10px] text-brand-300 transition hover:text-ink">
                  {live && registered ? '进入赛场查看完整榜单 →' : '查看全球排行榜 →'}
                </button>
              </div>
            </Panel>
          )}
        </div>

        {/* sidebar */}
        <div className="space-y-5 lg:col-span-4">
          <Panel className="p-5 sm:p-6">
                <SectionH title="赛事公告" icon={<Megaphone className="h-3.5 w-3.5" />} action={<Badge tone="cyan">{contest.announcements.length} 条</Badge>} />
                <div className="space-y-3">
                  {contest.announcements.map((a, i) => (
                    <div key={i} className="rounded-xl border border-line bg-ghost p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[12px] font-medium text-ink">{a.title}</span>
                        <span className="font-mono text-[9px] text-faint">{a.time}</span>
                      </div>
                      <p className="mt-1.5 text-[11px] leading-5 text-muted">{a.body}</p>
                    </div>
                  ))}
                </div>
              </Panel>

          <Panel className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium text-ink">报名条件</span>
              <span className={cn(
                'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[10.5px]',
                registered ? 'border-green/25 bg-green/10 text-green' : lateOpen ? 'border-amber/25 bg-amber/10 text-amber' : canRegister ? 'border-brand/25 bg-brand/10 text-brand-300' : 'border-line-strong bg-ghost text-muted',
              )}>
                <span className={cn('h-1.5 w-1.5 rounded-full', registered ? 'bg-green' : lateOpen ? 'bg-amber' : canRegister ? 'bg-brand' : 'bg-muted')} />
                {registered ? '已报名' : lateOpen ? '可赛中报名' : canRegister ? '可报名' : '已截止'}
              </span>
            </div>
            <p className="mt-2 text-[12px] leading-5 text-muted">{regCopy.detail}</p>
            <div className="mt-3">
              <div className="flex items-end justify-between">
                <span className="text-[11px] text-muted">报名容量</span>
                <span className="font-mono text-[11px] text-ink">{fmtNum(contest.participantCount)}<span className="text-faint"> / {fmtNum(contest.capacity ?? contest.participantCount)}</span></span>
              </div>
              <Progress value={contest.participantCount} max={contest.capacity ?? contest.participantCount} className="mt-2" height="h-1.5" tone={registered ? 'green' : 'brand'} />
            </div>
            <dl className="mt-4 space-y-2.5 border-t border-line pt-3.5 text-[11px]">
              <div className="flex justify-between gap-3">
                <dt className="text-faint">参赛形式</dt>
                <dd className="text-right text-muted">{typeMeta.label}{contest.teamSize ? ` · 每队 ${contest.teamSize} 人` : ''}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-faint">赛制</dt>
                <dd className="text-right text-muted">ICPC · 按题数与罚时</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-faint">报名截止</dt>
                <dd className={cn('text-right font-mono', Date.now() <= contest.registerBy && !registered ? 'text-amber' : 'text-muted')}>{fmtDateTime(contest.registerBy)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-faint">Rating 影响</dt>
                <dd className="text-right text-muted">
                  {contest.ratingMultiplier ? `赛前 ×${contest.ratingMultiplier} / 赛中 ×${contest.lateRatingMultiplier ?? 0.75}` : '不计 Rating'}
                </dd>
              </div>
            </dl>
            {registered && (
              <div className="mt-3 rounded-lg border border-green/15 bg-green/[0.05] px-3 py-2 text-[10.5px] leading-5 text-green/90">
                {live ? '你已报名并可以进入赛场。' : contest.ctfPreview ? '席位已预约，内测开放时通知你。' : '报名成功，开赛前 30 分钟会提醒你。'}
              </div>
            )}
          </Panel>

          {registered && status === 'upcoming' && (
            <Panel id="prep" className="scroll-mt-24 p-4">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-green" />
                  <span className="text-[12px] font-medium text-ink">赛前准备事项</span>
                </div>
                {prepDone && <Badge tone="green" dot>已完成</Badge>}
              </div>
              <ul className="space-y-2">
                {[
                  '确认比赛时间并预留 3 小时连续作答',
                  '在个人中心检查默认语言与代码模板',
                  '阅读规则：本场禁用 AI 与代码补全',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2 text-[11px] leading-5 text-muted">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-green" /> {item}
                  </li>
                ))}
                <li className="flex items-start gap-2 text-[11px] leading-5 text-muted">
                  <Clock3 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber" /> 开赛前 15 分钟回到赛事页刷新题目
                </li>
              </ul>
              <Button variant={prepDone ? 'secondary' : 'primary'} size="sm" className="mt-3 w-full" disabled={prepDone} onClick={completedPrep}>
                {prepDone ? '准备事项已完成' : '我已完成准备'}
              </Button>
            </Panel>
          )}

          {registered && status === 'ended' && (
            <Panel id="battle-report" className="scroll-mt-24 p-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-[12px] font-medium text-ink">战报与补题</span>
                <Badge tone="neutral">已结算</Badge>
              </div>
              <div className="grid grid-cols-2 gap-2 rounded-lg border border-line bg-ghost p-2.5 text-center">
                <div><div className="font-display text-[18px] font-semibold text-ink">{myRow?.solved ?? 0} 题</div><div className="text-[10px] text-faint">本场通过</div></div>
                <div><div className="font-display text-[18px] font-semibold text-ink">#{myRank}</div><div className="text-[10px] text-faint">最终排名</div></div>
              </div>
              <div className="mt-3 space-y-1.5">
                {contest.problemIds.filter((pid) => !isSolved(pid)).slice(0, 3).map((pid, i) => {
                  const p = problems.find((x) => x.id === pid)
                  return p ? (
                    <button key={pid} onClick={() => navigate(`/problems/${pid}?from=battle`)} className="flex w-full items-center gap-2 rounded-lg border border-line px-2.5 py-2 text-left transition hover:border-brand/30">
                      <span className="font-mono text-[10px] text-amber">{String.fromCharCode(65 + i)}</span>
                      <span className="min-w-0 flex-1 truncate text-[11px] text-ink">{p.title}</span>
                      <span className="text-[10px] text-brand-300">去补题</span>
                    </button>
                  ) : null
                })}
                {contest.problemIds.every((pid) => isSolved(pid)) && <p className="text-[11px] text-green">本场题目已全部通过。</p>}
              </div>
            </Panel>
          )}

          {contest.prizes && (
            <Panel className="p-4">
              <div className="mb-3 flex items-center gap-2">
                <Crown className="h-3.5 w-3.5 text-amber" />
                <span className="text-[12px] font-medium text-ink">赛事奖励</span>
              </div>
              <div className="space-y-2">
                {contest.prizes.map((prize) => (
                  <div key={prize.place} className="flex items-center justify-between gap-3 rounded-lg border border-line bg-ghost px-3 py-2">
                    <span className="text-[11px] text-muted">{prize.place}</span>
                    <span className="text-right text-[10.5px] text-ink">{prize.reward}</span>
                  </div>
                ))}
              </div>
            </Panel>
          )}

          {contest.type === 'team' && (
            <Panel className="p-4">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="h-3.5 w-3.5 text-cyan" />
                  <span className="text-[12px] font-medium text-ink">队伍与组队</span>
                </div>
                <Badge tone="neutral">{Math.round(contest.participantCount / (contest.teamSize ?? 3))} 支</Badge>
              </div>
              <div className="rounded-lg border border-line bg-ghost px-3 py-2.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-muted">每队 {contest.teamSize ?? 3} 人</span>
                  <span className={missingMembers > 0 && !registered ? 'text-amber' : 'text-green'}>
                    {registered ? '队伍已建立' : `还差 ${missingMembers} 名队员`}
                  </span>
                </div>
                <div className="mt-2 flex items-center gap-1.5">
                  {Array.from({ length: contest.teamSize ?? 3 }).map((_, i) => (
                    <span key={i} className={cn('flex h-7 flex-1 items-center justify-center rounded-md border text-[10px]', i === 0 ? 'border-brand/30 bg-brand/10 text-brand-300' : 'border-dashed border-line-strong text-faint')}>
                      {i === 0 ? '我' : registered ? `队员 ${i + 1}` : '待邀请'}
                    </span>
                  ))}
                </div>
                <Button variant="secondary" size="sm" className="mt-2.5 w-full" onClick={() => { if (registered) toast('info', '组队入口已打开', '可复制邀请链接发送给队友。'); else setRegisterOpen(true) }}>
                  <UserPlus className="h-3.5 w-3.5" /> {registered ? '邀请队友' : '组队报名'}
                </Button>
              </div>
              <div className="mt-2 space-y-2">
                {teams.slice(2, 5).map((team) => (
                  <div key={team.id} className="flex items-center gap-2.5 rounded-lg border border-line bg-ghost px-2.5 py-2">
                    <div className="flex -space-x-1.5">
                      {team.members.slice(0, 3).map((m, i) => <Avatar key={m} name={m} hue={[210, 258, 160][i]} size="xs" className="ring-2 ring-card" />)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[11px] text-ink">{team.name}</div>
                      <div className="truncate text-[8.5px] text-faint">{team.school}</div>
                    </div>
                    <span className="font-mono text-[10px] text-muted">{fmtNum(team.rating)}</span>
                  </div>
                ))}
              </div>
              <Link to="/rankings" className="mt-2 flex items-center justify-center gap-1 rounded-lg border border-line py-2 text-[10px] text-faint transition hover:text-ink">
                查看团队排行榜 <ChevronRight className="h-3 w-3" />
              </Link>
            </Panel>
          )}

          <Panel className="p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="h-3.5 w-3.5 text-cyan" />
                <span className="text-[12px] font-medium text-ink">{live ? '实时排名' : '排行榜'}</span>
              </div>
              <button onClick={() => setTab('board')} className="font-mono text-[9px] text-faint transition hover:text-ink">ALL</button>
            </div>
            <div className="space-y-1">
              {scoreboard.slice(0, 5).map((row) => (
                <div key={row.handle} className="flex items-center gap-2.5 rounded-lg px-1 py-1.5">
                  <span className={cn('w-4 font-display text-[11px] font-semibold', row.rank === 1 ? 'text-amber' : row.rank === 2 ? 'text-[#CDD6E6]' : row.rank === 3 ? 'text-[#D8956B]' : 'text-faint')}>{row.rank}</span>
                  <Avatar name={row.name} hue={row.hue} size="xs" />
                  <span className="min-w-0 flex-1 truncate text-[11px] text-ink">{row.name}</span>
                  <span className="font-mono text-[10px] text-green">{row.solved} 题</span>
                </div>
              ))}
            </div>
            <button onClick={() => setTab('board')} className="mt-2 w-full rounded-lg border border-line py-2 text-[10px] text-faint transition hover:text-ink">
              查看完整榜单 <ChevronRight className="inline h-3 w-3" />
            </button>
          </Panel>

          <Panel className="p-4">
            <div className="mono-label mb-2">ORGANIZER</div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-ghost text-muted">
                <Building2 className="h-4 w-4" />
              </span>
              <div>
                <div className="text-[12px] font-medium text-ink">{contest.organizer}</div>
                <div className="mt-0.5 text-[10px] text-faint">赛事主办方 · 已认证</div>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-lg bg-white/[0.025] px-2.5 py-2">
                <div className="font-display text-[15px] font-semibold text-ink">32</div>
                <div className="text-[9px] text-faint">已办赛事</div>
              </div>
              <div className="rounded-lg bg-white/[0.025] px-2.5 py-2">
                <div className="font-display text-[15px] font-semibold text-ink">98.6%</div>
                <div className="text-[9px] text-faint">准时开赛率</div>
              </div>
            </div>
          </Panel>
        </div>
      </div>

      {/* Registration modal */}
      <Modal
        open={registerOpen}
        onClose={() => setRegisterOpen(false)}
        title={contest.ctfPreview ? '预约 CTF 内测席位' : isSimulation ? '开始模拟赛' : isTeam ? '团队报名' : lateOpen ? '赛中个人报名' : '个人报名'}
        description={contest.title}
        footer={
          <>
            <Button variant="ghost" onClick={() => setRegisterOpen(false)} disabled={submitting}>取消</Button>
            <Button variant="primary" onClick={confirmRegister} loading={submitting} disabled={submitting}>
              <UserPlus className="h-4 w-4" /> {contest.ctfPreview ? '确认预约' : isSimulation ? '开始计时' : isTeam ? '提交团队报名' : lateOpen ? '确认赛中报名' : '提交个人报名'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-line bg-ghost p-3">
            <div className="text-[12px] font-medium text-ink">{isTeam ? '队长报名资料' : '个人报名资料'}</div>
            <div className="mt-0.5 text-[10px] text-faint">已有资料已自动带入；{isTeam ? '队伍由队长统一提交，队员信息以队伍成员为准。' : '请核对姓名与学籍信息后提交。'}</div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="姓名" required><Input value={regForm.name} onChange={(e) => setRegForm((prev) => ({ ...prev, name: e.target.value }))} /></Field>
            <Field label="学校" required><Input value={regForm.school} onChange={(e) => setRegForm((prev) => ({ ...prev, school: e.target.value }))} /></Field>
            <Field label="学号" required><Input value={regForm.studentNo} onChange={(e) => setRegForm((prev) => ({ ...prev, studentNo: e.target.value }))} /></Field>
            <Field label="学院" required><Input value={regForm.college} onChange={(e) => setRegForm((prev) => ({ ...prev, college: e.target.value }))} /></Field>
            <Field label="专业"><Input value={regForm.major} onChange={(e) => setRegForm((prev) => ({ ...prev, major: e.target.value }))} /></Field>
            <Field label="年级" required><Input value={regForm.grade} onChange={(e) => setRegForm((prev) => ({ ...prev, grade: e.target.value }))} /></Field>
            <Field label="联系电话" required><Input value={regForm.phone} onChange={(e) => setRegForm((prev) => ({ ...prev, phone: e.target.value }))} /></Field>
            <Field label="邮箱"><Input value={regForm.email} onChange={(e) => setRegForm((prev) => ({ ...prev, email: e.target.value }))} /></Field>
          </div>
          {isTeam && !contest.ctfPreview && (
            myTeams.length > 0 ? (
              <Field label="参赛队伍" required hint={`每队 ${teamMin}–${teamMax} 人；只有队长可以提交团队报名。`} error={teamError}>
                <select className="input" value={selectedTeam?.id ?? ''} onChange={(e) => { setTeamId(e.target.value); setTeamError('') }}>
                  {myTeams.map((team) => <option key={team.id} value={team.id}>{team.name} · {team.members.length}/{teamMax} 人{team.leaderId === user.id ? ' · 我是队长' : ' · 我是队员'}</option>)}
                </select>
              </Field>
            ) : (
              <div className="rounded-xl border border-dashed border-line-strong bg-ghost p-3 text-[11px] leading-5 text-muted">本场为团队赛，每队 {teamMin}–{teamMax} 人。你还没有加入本场比赛的队伍。<Button size="sm" variant="secondary" className="mt-2 w-full" onClick={() => navigate('/my-teams?view=mine')}>去组队</Button></div>
            )
          )}
          {isTeam && selectedTeam && <div className="rounded-lg border border-line bg-ghost px-3 py-2 text-[11px] text-muted">队伍成员：{selectedTeam.members.map((member) => member.name).join('、')} · {selectedTeam.members.length}/{teamMax} 人</div>}

          <div className="rounded-xl border border-line p-3.5 text-[11px] leading-6 text-muted">
            <div className="mb-1 font-medium text-ink">参赛确认</div>
            <ul className="space-y-1">
              <li>· 比赛时间：{fmtDateTime(contest.startAt)} – {fmtTime(contest.endAt)}</li>
              <li>· 赛制：{typeMeta.label} · ICPC 排名</li>
              <li>· 报名方式：{contest.registrationMode === 'manual' ? '提交后等待审核' : '提交后直接通过'}</li>
              {isTeam && <li>· 团队报名由队长提交，审核结果适用于整支队伍。</li>}
              {isSimulation && (
                <li className="text-brand-300">· 模拟赛：开始后计时，不计 Rating，不影响正式排名。</li>
              )}
              {lateOpen && !isSimulation && (
                <li className="text-amber">· 赛中报名：成绩按 Rating ×{contest.lateRatingMultiplier ?? 0.75} 结算，不计系数加成。</li>
              )}
              {!lateOpen && (contest.ratingMultiplier ?? 1) !== 1 && (
                <li className="text-green">· 赛前报名：Rating ×{contest.ratingMultiplier} 系数已锁定。</li>
              )}
              <li>· 请确认已阅读赛事规则，并承诺独立完成比赛。</li>
            </ul>
          </div>

          <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-line px-3 py-2.5 text-[11px] leading-5 text-muted"><input type="checkbox" className="mt-0.5 h-3.5 w-3.5 accent-[rgb(var(--brand))]" checked={regForm.promise} onChange={(e) => setRegForm((prev) => ({ ...prev, promise: e.target.checked }))} /><span>我已阅读并同意赛事规则与参赛承诺。</span></label>

          {regError && (
            <div role="alert" className="flex items-center justify-between gap-3 rounded-lg border border-rose/25 bg-rose/[0.06] px-3 py-2 text-[11px] text-rose">
              <span>{regError}</span>
              <Button size="sm" variant="ghost" onClick={confirmRegister}>重试</Button>
            </div>
          )}

          <p className="text-[10px] leading-5 text-faint">
            这是原型演示：报名会立即反映在你的赛程与后台报名列表中，刷新页面后重置。
          </p>
        </div>
      </Modal>
    </div>
  )
}

function SectionH({ title, icon, action }: { title: string; icon?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-3.5 flex items-center justify-between border-b border-line pb-3">
      <div className="flex items-center gap-2">
        <span className="text-brand-300">{icon}</span>
        <h2 className="text-[14px] font-semibold text-ink">{title}</h2>
      </div>
      {action}
    </div>
  )
}
