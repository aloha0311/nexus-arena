import { Link, useNavigate } from 'react-router-dom'
import { ArrowUpRight, CalendarClock, Check, Clock3, Users, UserPlus } from 'lucide-react'
import type { Contest } from '../../lib/types'
import { useApp } from '../../lib/store'
import {
  cn,
  fmtDate,
  fmtNum,
  fmtTime,
  registrationCopy,
  registrationStateOf,
} from '../../lib/utils'
import { ContestCover } from './ContestCover'
import { Badge, ContestStatusBadge, DifficultyBadge } from '../ui/Badge'
import { Button } from '../ui/Button'

const typeLabel: Record<Contest['type'], string> = {
  individual: '个人赛',
  team: '团队赛',
  university: '高校赛',
  ctf: 'CTF 攻防',
}

const canRegisterLate = (state: string) => state === 'late-open'

const stateLabel = {
  open: '未报名 · 可报名',
  'late-open': '未报名 · 赛中报名',
  closed: '未报名 · 已截止',
  'registered-prep': '已报名 · 待开赛',
  'registered-live': '已报名 · 进行中',
  'registered-ended': '已报名 · 已完赛',
  'live-unregistered-closed': '未报名 · 报名关闭',
  pending: '已报名 · 待审核',
  rejected: '报名被驳回',
  withdrawn: '报名已撤回',
} as const

export function ContestCard({
  contest,
  className,
  onRegister,
}: {
  contest: Contest
  className?: string
  onRegister?: (contest: Contest) => void
}) {
  const { isRegistered, registerContest, registrationOf } = useApp()
  const navigate = useNavigate()
  const record = registrationOf(contest.id)
  const registered = isRegistered(contest.id)
  const approved = record?.status === 'approved' || record?.status === 'completed'
  const state = record?.status === 'pending' ? 'pending' : record?.status === 'rejected' ? 'rejected' : record?.status === 'withdrawn' ? 'withdrawn' : registrationStateOf(contest, approved)
  const copy = registrationCopy(contest, state)
  const isTeam = contest.type === 'team'
  const status = contest.paused ? 'live' : state.includes('ended') ? 'ended' : contest.startAt > Date.now() ? 'upcoming' : 'live'

  const handlePrimary = () => {
    if (contest.form === 'simulation') { navigate(`/contests/${contest.id}?register=1`); return }
    if (state === 'pending') { navigate('/my-registrations'); return }
    if (state === 'registered-live') {
      navigate(`/contests/${contest.id}/arena`)
      return
    }
    if (state === 'rejected' || state === 'withdrawn') { navigate(`/contests/${contest.id}?register=1`); return }
    if (state === 'registered-prep' || state === 'registered-ended') {
      navigate(`/contests/${contest.id}`)
      return
    }
    if (state === 'open' || state === 'late-open') {
      if (onRegister) onRegister(contest)
      else if (isTeam) navigate(`/contests/${contest.id}?register=1`)
      else registerContest(contest)
      return
    }
    navigate(`/contests/${contest.id}`)
  }

  return (
    <article
      className={cn(
        'group flex flex-col overflow-hidden rounded-xl border border-line bg-card/55 transition duration-200 hover:border-line-strong hover:bg-card/75',
        className,
      )}
    >
      <ContestCover cover={contest.cover} code={contest.code} className="h-[128px]">
        <div className="absolute left-4 top-3 flex flex-wrap items-center gap-1.5">
          <ContestStatusBadge status={status} />
          <span className="rounded-md border border-line-strong bg-black/25 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-white/60 backdrop-blur">
            {typeLabel[contest.type]}
          </span>
        </div>
        <div className="absolute bottom-3 left-4 flex items-center gap-2">
          <DifficultyBadge difficulty={contest.difficulty} />
          <Badge tone="neutral">{contest.source === 'teacher-led' ? '老师带队' : contest.source === 'teacher-hosted' ? '老师自办' : '官方举办'}</Badge>
        </div>
        <div className="absolute bottom-3 right-4 flex items-center gap-1 font-mono text-[10px] text-white/55">
          <Users className="h-3 w-3" />
          {fmtNum(contest.participantCount)}
          {contest.capacity ? <span className="text-white/25">/ {fmtNum(contest.capacity)}</span> : null}
        </div>
      </ContestCover>

      <div className="flex flex-1 flex-col p-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Link
              to={`/contests/${contest.id}`}
              className="block truncate text-[14.5px] font-semibold tracking-[-0.01em] text-ink transition hover:text-brand-300"
            >
              {contest.title}
            </Link>
            <p className="mt-0.5 truncate text-[11px] text-muted">{contest.subtitle}</p>
          </div>
          <ArrowUpRight className="mt-1 h-3.5 w-3.5 shrink-0 text-faint transition group-hover:text-brand-300" />
        </div>

        <div className="mt-2.5 flex items-center gap-2">
          <span
            className={cn(
              'inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10.5px]',
              state === 'pending'
                ? 'border-amber/25 bg-amber/10 text-amber'
                : state === 'rejected'
                  ? 'border-rose/25 bg-rose/10 text-rose'
                  : registered
                    ? 'border-green/25 bg-green/10 text-green'
                : state === 'late-open'
                  ? 'border-amber/25 bg-amber/10 text-amber'
                  : 'border-line-strong bg-ghost text-muted',
            )}
          >
            {state === 'pending' ? <Clock3 className="h-3 w-3" /> : registered ? <Check className="h-3 w-3" /> : <UserPlus className="h-3 w-3" />}
            {stateLabel[state]}
          </span>
          {isTeam && (
            <span className="inline-flex items-center gap-1 text-[10.5px] text-faint">
              <Users className="h-3 w-3" /> 每队 {contest.teamSize ?? 3} 人
            </span>
          )}
        </div>

        <dl className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[10.5px]">
          <div className="min-w-0">
            <dt className="text-faint">报名截止</dt>
            <dd className={cn('mt-0.5 font-mono', Date.now() <= contest.registerBy && !registered ? 'text-amber' : 'text-muted')}>
              {fmtDate(contest.registerBy)} {fmtTime(contest.registerBy)}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-faint">报名方式</dt>
            <dd className="mt-0.5 text-muted">{contest.registrationMode === 'manual' ? '需老师审核' : '直接报名'}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-faint">开赛时间</dt>
            <dd className="mt-0.5 font-mono text-muted">{fmtDate(contest.startAt)} {fmtTime(contest.startAt)}</dd>
          </div>
        </dl>

        {state === 'late-open' && (
          <p className="mt-2 flex items-start gap-1.5 rounded-md border border-amber/20 bg-amber/[0.06] px-2 py-1.5 text-[10px] leading-4 text-amber">
            <Clock3 className="mt-0.5 h-3 w-3 shrink-0" />
            赛中报名于 {fmtDate(contest.registerBy)} {fmtTime(contest.registerBy)} 截止；成绩按 Rating ×{contest.lateRatingMultiplier ?? 0.75} 结算，不计系数加成。
          </p>
        )}

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-line pt-3">
          <div className="min-w-0">
            <div className="text-[10px] text-faint">
              {contest.type === 'team'
                ? `${fmtNum(Math.round(contest.participantCount / (contest.teamSize ?? 3)))} 支队伍`
                : `${fmtNum(contest.participantCount)} 人已报名`}
              {contest.capacity ? ` · 余 ${fmtNum(Math.max(0, contest.capacity - contest.participantCount))}` : ''}
            </div>
            <div className="mt-0.5 flex items-center gap-1 text-[10px] text-faint">
              <CalendarClock className="h-3 w-3" />
              {state === 'pending' ? '审核中，不能进入赛场' : state === 'rejected' ? '查看原因后可重报' : state === 'withdrawn' ? '截止前可重新报名' : registered ? '已加入我的赛程' : canRegisterLate(state) ? '赛中报名入口开放' : state === 'open' ? '报名通道开放' : state === 'closed' || state === 'live-unregistered-closed' ? '报名已截止' : '等待开赛'}
            </div>
          </div>
          <Button size="sm" variant={state === 'pending' ? 'secondary' : (state === 'rejected' || state === 'withdrawn') ? 'primary' : state === 'late-open' ? 'secondary' : registered ? 'secondary' : 'primary'} className="h-8 shrink-0" onClick={handlePrimary}>
            {state === 'late-open' && <Clock3 className="h-3.5 w-3.5" />}
            {contest.form === 'simulation' ? '开始模拟赛' : copy.label}
          </Button>
        </div>
      </div>
    </article>
  )
}