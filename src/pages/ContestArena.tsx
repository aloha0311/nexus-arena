import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  Bell,
  CheckCircle2,
  Circle,
  Clock3,
  Copy,
  Lock,
  Megaphone,
  ShieldOff,
  Timer,
  Trophy,
  Users,
} from 'lucide-react'
import { useApp } from '../lib/store'
import { buildContestBoard } from '../lib/score'
import { contestFormatLabel } from '../lib/teacher'
import { starterCode } from '../lib/code'
import type { Lang, Submission } from '../lib/types'
import { cn, contestStatusOf, fmtDateTime, fmtNum, fmtTime, langMeta, relTime, verdictMeta } from '../lib/utils'
import { useNow } from '../components/ui/Countdown'
import { Badge, ContestStatusBadge, DifficultyBadge, VerdictBadge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Drawer } from '../components/ui/Overlay'
import { Select } from '../components/ui/Form'
import { ToastHost } from '../components/ui/Toast'
import { Avatar } from '../components/ui/Avatar'
import { Logo } from '../components/layout/Logo'
import { ContestCover } from '../components/shared/ContestCover'
import { ProblemStatement } from '../components/solver/ProblemStatement'
import { EditorConsole } from '../components/solver/EditorConsole'
import { Panel } from '../components/ui/Panel'

export function ContestArena() {
  const { id } = useParams()
  const { contests, problems, submissions, user, registrationOf, registerContest, toast } = useApp()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const now = useNow()
  const contest = contests.find((c) => c.id === id)
  const [lang, setLang] = useState<Lang>('c')
  const [codes, setCodes] = useState<Record<number, string>>(() => {
    try { return JSON.parse(localStorage.getItem('nexus.drafts.v1') ?? '{}') as Record<number, string> } catch { return {} }
  })
  const [mobileView, setMobileView] = useState<'problem' | 'code' | 'result'>('problem')
  const [boardOpen, setBoardOpen] = useState(false)
  const [announceOpen, setAnnounceOpen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [leaveOpen, setLeaveOpen] = useState(false)

  useEffect(() => {
    try { localStorage.setItem('nexus.drafts.v1', JSON.stringify(codes)) } catch { /* ignore */ }
  }, [codes])

  const contestProblems = useMemo(
    () => (contest ? contest.problemIds.map((pid) => problems.find((p) => p.id === pid)).filter(Boolean) : []),
    [contest, problems],
  ) as NonNullable<(typeof problems)[number]>[]

  const initialProblemId = Number(searchParams.get('problem')) || contestProblems[0]?.id
  const [selectedId, setSelectedId] = useState(initialProblemId)
  const selected = (contestProblems.find((p) => p.id === selectedId) ?? contestProblems[0])!

  const contestSubs = useMemo(
    () => (contest ? submissions.filter((s) => s.contestId === contest.id) : []),
    [submissions, contest],
  )
  const acceptedIds = useMemo(
    () => new Set(contestSubs.filter((s) => s.status === 'Accepted').map((s) => s.problemId)),
    [contestSubs],
  )
  const attemptedIds = useMemo(
    () => new Set(contestSubs.map((s) => s.problemId)),
    [contestSubs],
  )
  const board = useMemo(
    () => (contest ? buildContestBoard(contest, submissions, user) : []),
    [contest, submissions, user],
  )
  const myRow = board.find((r) => r.isMe)
  const myRank = myRow?.rank ?? 1
  const totalParticipants = contest?.type === 'team'
    ? Math.round((contest.participantCount ?? 386) / (contest.teamSize ?? 3))
    : contest?.participantCount ?? 0

  const copySubmission = async (submission: Submission, codeOnly: boolean) => {
    const text = codeOnly
      ? submission.code
      : [
          `题目：${submission.problemTitle} (#${submission.problemId})`,
          `评测结果：${verdictMeta[submission.status].label}`,
          `语言：${langMeta[submission.lang].label}`,
          `提交时间：${new Date(submission.timestamp).toLocaleString('zh-CN')}`,
          submission.runtimeMs !== undefined ? `运行时间：${submission.runtimeMs} ms` : null,
          submission.memoryMb !== undefined ? `内存占用：${submission.memoryMb} MB` : null,
          submission.code ? `\n提交代码：\n${submission.code}` : null,
        ].filter(Boolean).join('\n')
    if (!text) return
    try {
      await navigator.clipboard.writeText(text)
      toast('success', codeOnly ? '提交代码已复制' : '提交记录已复制')
    } catch {
      toast('error', '复制失败', '请检查浏览器的剪贴板权限。')
    }
  }

  if (!contest) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg">
        <Panel className="p-8 text-center">
          <div className="text-sm text-ink">赛事不存在</div>
          <Link to="/contests" className="mt-3 inline-block text-xs text-brand-300">返回竞赛中心</Link>
        </Panel>
      </div>
    )
  }

  const status = contestStatusOf(contest)
  const registration = registrationOf(contest.id)
  const approved = registration?.status === 'approved' || registration?.status === 'completed'
  // 非公开赛：学生不能实时查看他人榜单与提交
  const isPublic = contest?.isPublic ?? true
  const registered = Boolean(registration)
  const paused = Boolean(contest.paused) && status !== 'ended'
  const live = status === 'live' && now < contest.endAt
  // 暂停期间冻结剩余时间，恢复后由教师端顺延结束时间
  const remaining = paused
    ? Math.max(0, contest.pausedRemainingMs ?? contest.endAt - now)
    : Math.max(0, contest.endAt - now)
  const hh = Math.floor(remaining / 3_600_000)
  const mm = Math.floor((remaining % 3_600_000) / 60_000)
  const ss = Math.floor((remaining % 60_000) / 1000)
  const timerText = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`

  const blocked = !approved || !live || contest.ctfPreview || !selected
  if (blocked) {
    return (
      <div className="app-bg flex min-h-screen items-center justify-center p-4">
        <Panel className="w-full max-w-xl overflow-hidden">
          <ContestCover cover={contest.cover} code={contest.code} className="h-36">
            <div className="absolute left-5 top-4 flex items-center gap-2">
              <ContestStatusBadge status={status} />
              <Badge tone="neutral">竞赛工作台</Badge>
            </div>
          </ContestCover>
          <div className="p-6 sm:p-7">
            <h1 className="text-[20px] font-semibold text-ink">{contest.title}</h1>
            <p className="mt-1 text-[12px] text-muted">
              {contest.ctfPreview
                ? 'CTF 预览场暂不开放工作台，当前仅提供架构与预约。'
                : !registered
                  ? '进入竞赛工作台需要先完成报名。'
                  : registration?.status === 'pending'
                    ? '报名正在审核中，审核通过且开赛后才能进入赛场。'
                    : registration?.status === 'rejected'
                      ? '报名已被驳回，请返回赛事详情查看原因并重新提交。'
                      : registration?.status === 'withdrawn'
                        ? '报名已撤回，请在报名截止前重新报名。'
                        : status === 'upcoming'
                          ? '报名已通过，比赛尚未开始，题目与工作台将在开赛后解锁。'
                          : status === 'ended'
                            ? '比赛已结束，请从赛事详情进入战报与补题。'
                            : '当前无法进入竞赛工作台。'}
            </p>

            <div className="mt-4 rounded-xl border border-line bg-ghost p-3.5">
              <div className="flex items-center justify-between text-[11px] text-faint">
                <span>比赛时间</span>
                <span className="font-mono text-muted">{fmtDateTime(contest.startAt)} – {fmtTime(contest.endAt)}</span>
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] text-faint">
                <span>题目数量</span>
                <span className="font-mono text-muted">{contest.problemIds.length} 题</span>
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] text-faint">
                <span>参赛人数</span>
                <span className="font-mono text-muted">{fmtNum(contest.participantCount)}</span>
              </div>
              {!live && status === 'upcoming' && (
                <div className="mt-2 flex items-center justify-between text-[11px] text-faint">
                  <span>距离开赛</span>
                  <span className="font-mono text-cyan">
                    {Math.floor((contest.startAt - now) / 3_600_000)}h {Math.floor(((contest.startAt - now) % 3_600_000) / 60_000)}m
                  </span>
                </div>
              )}
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <Button variant="ghost" onClick={() => navigate(`/contests/${contest.id}`)}>
                <ArrowLeft className="h-4 w-4" /> 返回赛事详情
              </Button>
              {!registered && status !== 'ended' && !contest.ctfPreview && (
                <Button variant="primary" onClick={() => navigate(`/contests/${contest.id}?register=1`)}>前往报名</Button>
              )}
              {registration?.status === 'pending' && <Button variant="secondary" onClick={() => navigate('/my-registrations')}>查看审核进度</Button>}
              {(registration?.status === 'rejected' || registration?.status === 'withdrawn') && <Button variant="primary" onClick={() => navigate(`/contests/${contest.id}?register=1`)}>修改后重报</Button>}
              {registration?.status === 'approved' && status === 'upcoming' && <Button variant="success" disabled>报名已通过 · 等待开赛</Button>}
            </div>
          </div>
        </Panel>
        <ToastHost />
      </div>
    )
  }

  const setCurrentCode = (value: string) => {
    setCodes((prev) => ({ ...prev, [selected.id]: value }))
  }
  const currentCode = codes[selected.id] ?? starterCode[lang]
  const totalScore = 500

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-bg text-ink">
      {/* contest top bar */}
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-line bg-bg/95 px-2.5 backdrop-blur sm:gap-3 sm:px-4">
        <Link
          to={`/contests/${contest.id}`}
          onClick={(e) => { e.preventDefault(); setLeaveOpen(true) }}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-line text-muted transition hover:border-line-strong hover:text-ink"
          aria-label="退出赛场"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <Logo size={22} className="hidden sm:block" />
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="hidden font-mono text-[9px] uppercase tracking-[0.16em] text-rose sm:block">LIVE ARENA</span>
            <span className="truncate text-[12px] font-medium text-ink sm:text-[13px]">{contest.title}</span>
            <DifficultyBadge difficulty={contest.difficulty} />
          </div>
          <div className="mono-label mt-0.5 hidden lg:block">{contest.code} · {contestProblems.length} PROBLEMS · {contestFormatLabel[contest.format ?? 'icpc']}</div>
        </div>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          {paused && (
            <div className="flex items-center gap-1.5 rounded-lg border border-amber/30 bg-amber/[0.08] px-2.5 py-1.5 text-[11px] text-amber">
              <span className="h-1.5 w-1.5 rounded-full bg-amber" /> 已暂停
            </div>
          )}
          <div className={cn('flex items-center gap-2 rounded-lg border px-2.5 py-1.5', paused ? 'border-amber/25 bg-amber/[0.06]' : live ? 'border-rose/25 bg-rose/[0.06]' : 'border-line-strong bg-ghost')}>
            <Timer className={cn('h-3.5 w-3.5', paused ? 'text-amber' : live ? 'text-rose' : 'text-faint')} />
            <span className="hidden text-[9px] uppercase tracking-[0.12em] text-faint sm:block">{paused ? '冻结' : '剩余'}</span>
            <span className={cn('font-mono text-[13px] font-semibold tabular-nums', paused ? 'text-amber' : live ? 'text-rose' : 'text-muted')}>{timerText}</span>
          </div>
          <div className="hidden items-center gap-1.5 rounded-lg border border-line bg-ghost px-2.5 py-1.5 md:flex">
            <Trophy className="h-3.5 w-3.5 text-amber" />
            <span className="font-mono text-[12px] text-ink">#{myRank}</span>
            <span className="text-[9px] text-faint">/ {fmtNum(totalParticipants)}</span>
          </div>
          <Button variant="secondary" size="sm" className="h-8 px-2.5" onClick={() => setBoardOpen(true)}>
            <Trophy className="h-3.5 w-3.5" /> <span className="hidden sm:inline">榜单</span>
          </Button>
          <Button variant="secondary" size="sm" className="relative h-8 px-2.5" onClick={() => setAnnounceOpen(true)}>
            <Bell className="h-3.5 w-3.5" /> <span className="hidden sm:inline">公告</span>
            <span className="absolute -right-1 -top-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-rose px-0.5 font-mono text-[7px] text-white">
              {contest.announcements.length}
            </span>
          </Button>

        </div>
      </header>

      {paused && (
        <div className="flex shrink-0 items-start gap-2.5 border-b border-amber/25 bg-amber/[0.07] px-3 py-2.5 sm:px-4">
          <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-amber" />
          <div className="min-w-0 text-[11.5px] leading-5 text-amber">
            <span className="font-medium">比赛已暂停。</span>
            {contest.pauseReason ? ` 原因：${contest.pauseReason}。` : ' '}
            暂停期间停止接受新的提交，剩余比赛时间已冻结；恢复后继续倒计时。
          </div>
        </div>
      )}

      {/* ticker */}
      <button onClick={() => setAnnounceOpen(true)} className="flex h-9 shrink-0 items-center gap-2 border-b border-line bg-white/[0.015] px-3 text-left transition hover:bg-ghost-strong sm:px-4">
        <span className="flex items-center gap-1.5 rounded border border-rose/20 bg-rose/[0.06] px-1.5 py-0.5 font-mono text-[8px] tracking-wider text-rose">
          <Megaphone className="h-2.5 w-2.5" /> 公告
        </span>
        <span className="min-w-0 truncate text-[10.5px] text-muted">{contest.announcements[0]?.title} — {contest.announcements[0]?.body}</span>
        <span className="ml-auto shrink-0 font-mono text-[8.5px] text-faint">{contest.announcements.length} 条 · 点击查看</span>
      </button>

      {/* mobile controls */}
      <div className="flex h-10 shrink-0 items-center gap-2 border-b border-line bg-surface px-3 lg:hidden">
        <span className="flex h-6 w-6 items-center justify-center rounded-md border border-line font-mono text-[10px] text-brand-300">
          {String.fromCharCode(65 + Math.max(0, contestProblems.findIndex((p) => p.id === selected.id)))}
        </span>
        <Select
          value={selected.id}
          onChange={(e) => setSelectedId(Number(e.target.value))}
          className="h-8 flex-1 text-[11px]"
          aria-label="选择题目"
        >
          {contestProblems.map((p, i) => (
            <option key={p.id} value={p.id}>{String.fromCharCode(65 + i)} · {p.title}</option>
          ))}
        </Select>
        <div className="flex items-center rounded-lg border border-line bg-ghost p-0.5">
          {([['problem', '题面'], ['code', '代码'], ['result', '结果']] as const).map(([key, label]) => (
            <button key={key} onClick={() => setMobileView(key)} aria-pressed={mobileView === key} className={cn('rounded-md px-2 py-1 text-[10.5px]', mobileView === key ? 'bg-ghost-strong text-ink' : 'text-faint')}>{label}</button>
          ))}
        </div>
        <div className="flex items-center gap-1 font-mono text-[10px] text-amber">
          <Trophy className="h-3 w-3" /> #{myRank}
        </div>
      </div>

      <div className="flex min-h-0 flex-1">
        {/* problem list */}
        <aside className="hidden w-[258px] shrink-0 flex-col border-r border-line bg-surface/70 lg:flex">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <span className="text-[11px] font-medium text-ink">赛事题目</span>
            <span className="font-mono text-[9px] text-faint">已通过 <span className="text-green">{acceptedIds.size}</span>/{contestProblems.length}</span>
          </div>
          <div className="space-y-1 overflow-y-auto p-2">
            {contestProblems.map((p, i) => {
              const solved = acceptedIds.has(p.id)
              const attempted = attemptedIds.has(p.id)
              const active = p.id === selected.id
              return (
                <button
                  key={p.id}
                  onClick={() => setSelectedId(p.id)}
                  className={cn(
                    'group w-full rounded-xl border px-2.5 py-2.5 text-left transition',
                    active ? 'border-brand/35 bg-brand/[0.1]' : 'border-transparent hover:border-line-strong hover:bg-ghost-strong',
                  )}
                >
                  <div className="flex items-center gap-2">
                    <span className={cn('flex h-6 w-6 shrink-0 items-center justify-center rounded-md border font-mono text-[10px]', solved ? 'border-green/30 bg-green/10 text-green' : active ? 'border-brand/40 bg-brand/15 text-brand-300' : 'border-line-strong text-faint')}>
                      {String.fromCharCode(65 + i)}
                    </span>
                    <span className={cn('min-w-0 flex-1 truncate text-[11.5px]', solved ? 'text-green/90' : 'text-ink')}>{p.title}</span>
                    {solved ? <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-green" /> : attempted ? <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber" /> : <Circle className="h-3 w-3 shrink-0 text-faint" />}
                  </div>
                  <div className="mt-1.5 flex items-center gap-2 pl-8">
                    <DifficultyBadge difficulty={p.difficulty} />
                    <span className="font-mono text-[8.5px] text-faint">{p.acceptance}%</span>
                  </div>
                </button>
              )
            })}
          </div>
          <div className="border-t border-line p-3">
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-line bg-ghost px-2 py-1.5">
                <div className="font-mono text-[11px] text-ink">{fmtNum(myRank)}</div>
                <div className="text-[8px] text-faint">实时排名</div>
              </div>
              <div className="rounded-lg border border-line bg-ghost px-2 py-1.5">
                <div className="font-mono text-[11px] text-amber">{myRow?.solved ?? 0} 题</div>
                <div className="text-[8px] text-faint">已通过</div>
              </div>
            </div>
            <div className="mt-2 flex items-center gap-1.5 text-[8.5px] leading-4 text-faint">
              <Users className="h-2.5 w-2.5" /> {fmtNum(contest.participantCount)} 名选手 · 比赛结束前 30 分钟封榜
            </div>
          </div>
        </aside>

        {/* main split */}
        <div className="flex min-w-0 flex-1">
          <section className={cn('min-h-0 w-full flex-col overflow-y-auto border-r border-line bg-surface/20 lg:flex lg:w-[44%] lg:min-w-[380px] xl:w-[45%]', mobileView === 'problem' ? 'flex' : 'hidden')}>
            <div className="flex shrink-0 items-center justify-between border-b border-line px-4 py-2.5">
              <div className="flex items-center gap-2">
                <span className="rounded-md border border-brand/25 bg-brand/10 px-1.5 py-0.5 font-mono text-[10px] text-brand-300">
                  {String.fromCharCode(65 + contestProblems.findIndex((p) => p.id === selected.id))}
                </span>
                <span className="text-[11px] text-muted">PROBLEM STATEMENT</span>
              </div>
              <span className="font-mono text-[9px] text-faint">{selected.timeLimit} / {selected.memoryLimit}</span>
            </div>
            <ProblemStatement problem={selected} contestMode />
          </section>

          <section className={cn('min-h-0 min-w-0 flex-1 flex-col', mobileView === 'code' || mobileView === 'result' ? 'flex' : 'hidden lg:flex')}>
            <EditorConsole
              key={selected.id}
              problem={selected}
              code={currentCode}
              setCode={setCurrentCode}
              lang={lang}
              setLang={setLang}
              contestId={contest.id}
              aiDisabled
              submitDisabled={paused}
              submitBlockedReason="比赛已暂停，恢复后才能提交"
              resultOnly={mobileView === 'result'}
              onResultView={() => setMobileView('result')}
              onOpenAi={() => toast('warning', '比赛中已禁用 AI', '本场赛事规则禁止使用 AI 生成或代码补全服务。')}
              onOpenHistory={() => setHistoryOpen(true)}
            />
          </section>
        </div>
      </div>

      {/* scoreboard drawer */}
      <Drawer
        open={boardOpen}
        onClose={() => setBoardOpen(false)}
        title={isPublic ? '实时排行榜' : '我的排名'}
        description={isPublic ? `${contest.title} · 提交后自动重算你的名次` : `${contest.title} · 非公开赛，仅显示你的排名`}
        size="md"
      >
        <div className="p-4">
          <div className="flex items-center justify-between rounded-xl border border-amber/20 bg-amber/[0.05] px-3.5 py-3">
            <div className="flex items-center gap-2.5">
              <Trophy className="h-4 w-4 text-amber" />
              <div>
                <div className="text-[11px] text-muted">你的实时排名</div>
                <div className="font-display text-[20px] font-semibold leading-none text-ink">#{myRank}</div>
              </div>
            </div>
            <div className="text-right">
              <div className="font-mono text-[12px] text-amber">{myRow?.solved ?? 0} 题</div>
              <div className="text-[9px] text-faint">{contest.format === 'unlimited' ? '错误提交不罚时' : `罚时 ${myRow?.penalty ?? 0} 分钟`}</div>
            </div>
          </div>
          <div className={cn('mt-3 grid gap-2 border-b border-line px-2 py-2', contest.format === 'unlimited' ? 'grid-cols-[40px_minmax(0,1fr)_50px]' : 'grid-cols-[40px_minmax(0,1fr)_50px_60px]')}>
            <span className="table-head">#</span>
            <span className="table-head">选手</span>
            <span className="table-head">题数</span>
            {contest.format !== 'unlimited' && <span className="table-head text-right">罚时</span>}
          </div>
          <div className="divide-y divide-line">
            {(isPublic ? board : board.filter((row) => row.isMe)).slice(0, 14).map((row) => (
              <div key={row.handle} className={cn('grid items-center gap-2 px-2 py-2.5', contest.format === 'unlimited' ? 'grid-cols-[40px_minmax(0,1fr)_50px]' : 'grid-cols-[40px_minmax(0,1fr)_50px_60px]', row.isMe && 'rounded-lg bg-brand/[0.07]')}>
                <span className={cn('font-display text-[12px] font-semibold', row.rank === 1 ? 'text-amber' : row.rank <= 3 ? 'text-[#D8956B]' : 'text-faint')}>{String(row.rank).padStart(2, '0')}</span>
                <div className="flex min-w-0 items-center gap-2">
                  <Avatar name={row.name} hue={row.hue} size="xs" />
                  <div className="min-w-0">
                    <div className="truncate text-[11px] text-ink">{row.name} {row.isMe && <span className="ml-1 rounded bg-brand/20 px-1 font-mono text-[7px] text-brand-300">YOU</span>}</div>
                    <div className="truncate font-mono text-[8px] text-faint">{row.school}</div>
                  </div>
                </div>
                <span className="font-mono text-[11px] text-green">{row.solved}</span>
                {contest.format !== 'unlimited' && <span className="text-right font-mono text-[10px] text-faint">{row.penalty}</span>}
              </div>
            ))}
          </div>
          <p className="mt-3 text-[9px] leading-4 text-faint">
            {contest.format === 'unlimited' ? '榜单按通过题数排序；错误提交不扣分，同题数并列。' : '榜单按通过题数、罚时排序；仅通过前的错误提交计入该题罚时，同题数同罚时并列。'}
            {!isPublic && ' 非公开赛：仅展示你的排名，其他选手的榜单与提交在赛后统一公开。'}
          </p>
        </div>
      </Drawer>

      {/* announcements drawer */}
      <Drawer
        open={announceOpen}
        onClose={() => setAnnounceOpen(false)}
        title="赛事公告"
        description={contest.title}
        size="sm"
      >
        <div className="space-y-3 p-4">
          {contest.announcements.map((a, i) => (
            <div key={i} className="rounded-xl border border-line bg-ghost p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-medium text-ink">{a.title}</span>
                <span className="font-mono text-[8.5px] text-faint">{a.time}</span>
              </div>
              <p className="mt-1.5 text-[11px] leading-5 text-muted">{a.body}</p>
            </div>
          ))}
          <div className="rounded-xl border border-amber/15 bg-amber/[0.05] p-3.5">
            <div className="flex items-center gap-1.5 text-[10px] text-amber"><ShieldOff className="h-3 w-3" /> 比赛规则提醒</div>
            <p className="mt-1.5 text-[10px] leading-5 text-muted">比赛期间禁止使用 AI 生成或代码补全。系统会记录所有提交，赛后进行相似度检测。</p>
          </div>
        </div>
      </Drawer>

      {/* submission history drawer */}
      <Drawer
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        title="我的提交记录"
        description={`${contest.title} · 当前会话`}
        size="md"
      >
        <div className="p-4">
          {contestSubs.length === 0 ? (
            <div className="flex flex-col items-center py-14 text-center">
              <Clock3 className="mb-3 h-6 w-6 text-faint" />
              <div className="text-[12px] text-ink">还没有提交</div>
              <div className="mt-1 text-[10px] text-faint">在右侧编辑器提交后，记录会出现在这里。</div>
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-line">
              <div className="grid grid-cols-[minmax(0,1fr)_75px_55px] gap-2 border-b border-line bg-ghost px-3 py-2 sm:grid-cols-[minmax(0,1fr)_80px_60px_70px_70px]">
                {['题目', '结果', '语言', '耗时', '时间'].map((h, index) => <span key={h} className={cn('table-head', index > 2 && 'hidden sm:block')}>{h}</span>)}
              </div>
              <div className="divide-y divide-line">
                {contestSubs.map((s) => (
                  <div key={s.id} className="px-3 py-2.5">
                    <div className="grid grid-cols-[minmax(0,1fr)_75px_55px] items-center gap-2 sm:grid-cols-[minmax(0,1fr)_80px_60px_70px_70px]">
                      <div className="min-w-0">
                        <div className="truncate text-[11px] text-ink">{s.problemTitle}</div>
                        <div className="font-mono text-[8px] text-faint">#{s.problemId} · {relTime(s.timestamp)}</div>
                      </div>
                      <VerdictBadge status={s.status} />
                      <span className="font-mono text-[9px] text-muted">{langMeta[s.lang].label.split(' ')[0]}</span>
                      <span className="hidden font-mono text-[9px] text-faint sm:block">{s.runtimeMs ? `${s.runtimeMs}ms` : '—'}</span>
                      <span className="hidden font-mono text-[8.5px] text-faint sm:block">{relTime(s.timestamp)}</span>
                    </div>
                    <div className="mt-2 flex items-center gap-3 text-[10px]">
                      <button type="button" onClick={() => copySubmission(s, false)} className="inline-flex items-center gap-1 text-brand-300 transition hover:text-ink" title="复制评测结果和已保存的代码">
                        <Copy className="h-3 w-3" /> 复制记录
                      </button>
                      <button type="button" onClick={() => copySubmission(s, true)} disabled={!s.code} className="inline-flex items-center gap-1 text-muted transition hover:text-ink disabled:cursor-not-allowed disabled:opacity-40" title={s.code ? '只复制这次提交的代码' : '这条旧记录没有保存代码'}>
                        <Copy className="h-3 w-3" /> 复制代码
                      </button>
                      {!s.code && <span className="text-faint">代码未保存</span>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </Drawer>

      {/* leave confirmation */}
      <Drawer open={leaveOpen} onClose={() => setLeaveOpen(false)} title="退出竞赛工作台？" description="你的代码草稿会保留在当前会话中。" size="sm">
        <div className="space-y-3 p-5">
          <div className="rounded-lg border border-line bg-ghost p-3 text-[11px] leading-5 text-muted">
            比赛仍在进行。退出后计时不会停止，你可以随时从赛事详情页重新进入。
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" className="flex-1" onClick={() => setLeaveOpen(false)}>继续比赛</Button>
            <Button variant="secondary" className="flex-1" onClick={() => navigate(`/contests/${contest.id}`)}>退出赛场</Button>
          </div>
        </div>
      </Drawer>

      <ToastHost />
    </div>
  )
}
