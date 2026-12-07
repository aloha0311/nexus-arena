import { useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  Clock3,
  Compass,
  History,
  Plus,
  RotateCcw,
  Search,
  Shield,
  SlidersHorizontal,
  Swords,
  Trophy,
  Users,
  X,
} from 'lucide-react'
import { useApp } from '../lib/store'
import {
  cn,
  contestStatusOf,
  fmtDate,
  fmtNum,
  fmtTime,
  registrationStateOf,
  relTime,
} from '../lib/utils'
import type { Contest, ContestType, Difficulty } from '../lib/types'
import { PageHeader, Panel, EmptyState } from '../components/ui/Panel'
import { Badge, ContestStatusBadge, DifficultyBadge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Input, Select } from '../components/ui/Form'
import { Tabs } from '../components/ui/Tabs'
import { Countdown, CountdownCells } from '../components/ui/Countdown'
import { Avatar } from '../components/ui/Avatar'
import { ContestCard } from '../components/shared/ContestCard'
import { ContestCover } from '../components/shared/ContestCover'
import { players } from '../lib/data'
import { studentVisibleContests } from '../lib/teacher'

const typeLabel: Record<ContestType, string> = {
  individual: '个人赛',
  team: '团队赛',
  university: '高校赛',
  ctf: 'CTF 攻防',
}

type View = 'discover' | 'mine' | 'simulation' | 'history'
type Sort = 'deadline' | 'start' | 'popular'

const FILTER_KEY = 'nexus.contests.filters'
const SCROLL_KEY = 'nexus.contests.scroll'

interface Filters {
  view: View
  query: string
  type: 'all' | Extract<ContestType, 'individual' | 'team'>
  source: 'all' | 'official' | 'teacher-led' | 'teacher-hosted'
  registrationMode: 'all' | 'auto' | 'manual'
  difficulty: 'all' | Difficulty
  sort: Sort
}

const defaultFilters: Filters = { view: 'discover', query: '', type: 'all', source: 'all', registrationMode: 'all', difficulty: 'all', sort: 'deadline' }

function readFilters(): Filters {
  try {
    const raw = sessionStorage.getItem(FILTER_KEY)
    if (!raw) return defaultFilters
    return { ...defaultFilters, ...(JSON.parse(raw) as Partial<Filters>) }
  } catch {
    return defaultFilters
  }
}

export function Contests() {
  const { contests: allContests, registrations, role, isRegistered, registrationOf } = useApp()
  const contests = useMemo(() => studentVisibleContests(allContests), [allContests])
  const navigate = useNavigate()
  const [filters, setFilters] = useState<Filters>(readFilters)
  const { view, query, type, source, registrationMode, difficulty, sort } = filters

  useEffect(() => {
    try {
      sessionStorage.setItem(FILTER_KEY, JSON.stringify(filters))
    } catch {
      /* session storage unavailable */
    }
  }, [filters])

  useLayoutEffect(() => {
    const saved = Number(sessionStorage.getItem(SCROLL_KEY) ?? '0')
    if (saved > 0) {
      window.setTimeout(() => window.scrollTo({ top: saved, behavior: 'auto' }), 30)
    }
    const onScroll = () => {
      try {
        sessionStorage.setItem(SCROLL_KEY, String(window.scrollY))
      } catch {
        /* ignore */
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const counts = useMemo(() => {
    const mine = contests.filter((c) => registrations[c.id])
    const ended = contests.filter((c) => contestStatusOf(c) === 'ended' && c.form !== 'simulation')
    return {
      discover: contests.filter((c) => contestStatusOf(c) !== 'ended' && c.form !== 'simulation').length,
      mine: mine.length,
      simulation: contests.filter((c) => c.form === 'simulation').length,
      history: ended.length,
    }
  }, [contests, registrations])

  /** 顶部概览：优先展示进行中的赛事，其次展示最近的即将开赛赛事 */
  const { liveContests, upcomingContests, feature, featuredUpcoming, secondaryLive } = useMemo(() => {
    const live = contests.filter((c) => contestStatusOf(c) === 'live')
    const upcoming = contests
      .filter((c) => contestStatusOf(c) === 'upcoming')
      .sort((a, b) => a.startAt - b.startAt)
    const featured = live[0] ?? upcoming[0] ?? contests[0]
    return {
      liveContests: live,
      upcomingContests: upcoming,
      feature: featured,
      featuredUpcoming: upcoming.filter((c) => c.id !== featured?.id).slice(0, 2),
      secondaryLive: live.find((c) => c.id !== featured?.id),
    }
  }, [contests])

  const result = useMemo(() => {
    const q = query.trim().toLowerCase()
    let list = contests.filter((c) => {
      const status = contestStatusOf(c)
      if (view === 'discover' && (status === 'ended' || c.form === 'simulation')) return false
      if (view === 'mine' && !registrations[c.id]) return false
      if (view === 'simulation' && c.form !== 'simulation') return false
      if (view === 'history' && (status !== 'ended' || c.form === 'simulation')) return false
      if (type !== 'all' && c.type !== type) return false
      if (source !== 'all' && (c.source ?? 'official') !== source) return false
      if (registrationMode !== 'all' && (c.registrationMode ?? 'auto') !== registrationMode) return false
      if (difficulty !== 'all' && c.difficulty !== difficulty) return false
      if (q && !`${c.title} ${c.subtitle} ${c.organizer} ${c.tags.join(' ')} ${c.code}`.toLowerCase().includes(q)) return false
      return true
    })
    list = [...list].sort((a, b) => {
      if (sort === 'start') return a.startAt - b.startAt
      if (sort === 'popular') return b.participantCount - a.participantCount
      const aDeadline = registrations[a.id] ? Number.MAX_SAFE_INTEGER : a.registerBy
      const bDeadline = registrations[b.id] ? Number.MAX_SAFE_INTEGER : b.registerBy
      return aDeadline - bDeadline || a.startAt - b.startAt
    })
    return list
  }, [contests, difficulty, query, registrations, registrationMode, sort, source, type, view])

  const activeChips = [
    type !== 'all' ? { key: 'type', label: `赛制：${type === 'team' ? '团队赛' : '个人赛'}` } : null,
    source !== 'all' ? { key: 'source', label: `来源：${source === 'official' ? '官方举办' : source === 'teacher-led' ? '老师带队' : '老师自办'}` } : null,
    registrationMode !== 'all' ? { key: 'registrationMode', label: `报名：${registrationMode === 'auto' ? '直接报名' : '需审核'}` } : null,
    difficulty !== 'all' ? { key: 'difficulty', label: `难度：${difficulty === 'Easy' ? '简单' : difficulty === 'Medium' ? '中等' : '困难'}` } : null,
    query.trim() ? { key: 'query', label: `搜索：“${query.trim()}”` } : null,
  ].filter(Boolean) as { key: string; label: string }[]

  const patch = (updates: Partial<Filters>) => setFilters((prev) => ({ ...prev, ...updates }))
  const clearAll = () => setFilters({ ...defaultFilters, view })

  const notices = useMemo(() => {
    return Object.values(registrations)
      .filter((r) => ['pending', 'approved'].includes(r.status))
      .map((r) => contests.find((c) => c.id === r.contestId))
      .filter((c): c is Contest => Boolean(c) && contestStatusOf(c!) !== 'ended')
      .sort((a, b) => a.startAt - b.startAt)
      .slice(0, 1)
  }, [contests, registrations])

  const featureStatus = feature ? contestStatusOf(feature) : 'ended'
  const featureRecord = feature ? registrationOf(feature.id) : undefined
  const featureState = feature ? featureRecord?.status === 'pending' ? 'pending' : featureRecord?.status === 'rejected' ? 'rejected' : featureRecord?.status === 'withdrawn' ? 'withdrawn' : registrationStateOf(feature, isRegistered(feature.id)) : 'closed'
  const featureHref = feature
    ? featureState === 'pending'
      ? '/my-registrations'
      : featureState === 'registered-live'
      ? `/contests/${feature.id}/arena`
      : featureState === 'open' || featureState === 'late-open'
        ? `/contests/${feature.id}?register=1`
        : `/contests/${feature.id}`
    : '#'
  const featureCta =
    featureState === 'pending'
      ? '查看审核进度'
      : featureState === 'rejected' || featureState === 'withdrawn'
        ? '修改后重报'
        : featureState === 'registered-live'
      ? '进入赛场'
      : featureState === 'registered-prep'
        ? '查看准备'
        : featureState === 'registered-ended'
          ? '查看战报'
          : featureState === 'open'
            ? '立即报名'
            : featureState === 'late-open'
              ? '赛中报名'
              : '查看详情'

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="竞赛中心"
        title="找到下一场比赛"
        description="查看报名截止与开赛时间，找到适合自己的下一场比赛。"
        actions={
          <>
            <Button variant="secondary" onClick={() => navigate('/training')}>
              <Trophy className="h-4 w-4" /> 训练计划
            </Button>
            {role === 'admin' && (
              <Link to="/admin/contests?create=1">
                <Button variant="secondary">
                  <Plus className="h-4 w-4" /> 创建赛事
                </Button>
              </Link>
            )}
          </>
        }
      />

      {feature && (
        <div className="grid gap-4 xl:grid-cols-12">
          <div className="relative overflow-hidden rounded-2xl border border-line xl:col-span-8">
            <ContestCover cover={feature.cover} code={feature.code} className="min-h-[330px] sm:min-h-[380px]">
              <div className="absolute left-5 top-5 flex flex-wrap items-center gap-2">
                <ContestStatusBadge status={featureStatus} />
                <span className="rounded-md border border-white/10 bg-black/25 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] text-white/60 backdrop-blur">
                  {typeLabel[feature.type]}
                </span>
                <DifficultyBadge difficulty={feature.difficulty} />
              </div>
              <div className="absolute right-4 top-4 hidden rounded-xl border border-white/15 bg-black/35 px-3 py-2 backdrop-blur-md sm:block">
                <div className="font-mono text-[8px] uppercase tracking-[0.16em] text-white/45">
                  {featureStatus === 'live' ? 'Ends in' : 'Starts in'}
                </div>
                <Countdown
                  target={featureStatus === 'live' ? feature.endAt : feature.startAt}
                  className="mt-1 block text-[18px] font-semibold text-white"
                  placeholder="已开始"
                />
              </div>
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#080D18] via-[#080D18]/50 to-transparent p-5 pt-20 sm:p-7">
                <div className="font-mono text-[9px] uppercase tracking-[0.2em] text-white/40">
                  Featured arena · {feature.organizer}
                </div>
                <h2 className="mt-2 max-w-2xl font-display text-[26px] font-semibold leading-tight tracking-[-0.02em] text-white sm:text-[34px]">
                  {feature.title}
                </h2>
                <p className="mt-1 text-[11.5px] text-white/50">{feature.subtitle}</p>
                <div className="mt-3 grid max-w-xl gap-2 rounded-lg border border-white/15 bg-black/25 px-3 py-2 text-[10px] text-white/75 sm:grid-cols-2">
                  <div><span className="text-white/40">报名截止</span><div className="mt-0.5 font-mono text-[12px] font-medium text-white">{fmtDate(feature.registerBy)} {fmtTime(feature.registerBy)}</div></div>
                  <div><span className="text-white/40">比赛时间</span><div className="mt-0.5 font-mono text-[12px] font-medium text-white">{fmtDate(feature.startAt)} {fmtTime(feature.startAt)}–{fmtTime(feature.endAt)}</div></div>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[9px] text-white/45">
                  <span className="flex items-center gap-1.5">
                    <CalendarClock className="h-3 w-3" /> {fmtDate(feature.startAt)} {fmtTime(feature.startAt)} – {fmtTime(feature.endAt)}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Users className="h-3 w-3" /> {fmtNum(feature.participantCount)} 人已报名
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Swords className="h-3 w-3" /> {feature.problemIds.length} 题
                  </span>
                </div>
                <div className="mt-5 flex flex-wrap items-center gap-2">
                  <div className="flex -space-x-2">
                    {players.slice(4, 8).map((player) => (
                      <Avatar key={player.id} name={player.name} hue={player.hue} size="xs" ring />
                    ))}
                  </div>
                  <span className="mr-3 text-[9.5px] text-white/40">正在关注这场比赛</span>
                  <Button size="sm" variant="primary" onClick={() => navigate(featureHref)}>
                    {featureCta}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => navigate(`/contests/${feature.id}`)}>
                    赛事详情
                  </Button>
                </div>
              </div>
            </ContestCover>
          </div>

          <div className="flex flex-col gap-4 xl:col-span-4">
            {featuredUpcoming.map((contest) => (
              <button
                key={contest.id}
                onClick={() => navigate(`/contests/${contest.id}`)}
                className="group flex flex-1 items-stretch overflow-hidden rounded-2xl border border-line bg-card/40 text-left transition duration-300 hover:border-brand/30 hover:bg-card/60"
              >
                <ContestCover cover={contest.cover} code={contest.code} className="w-[34%] min-h-[130px]">
                  <div className="absolute inset-0 flex items-center justify-center font-display text-[40px] font-semibold text-white/[0.12]">
                    {contest.code.slice(0, 2)}
                  </div>
                </ContestCover>
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="flex items-center justify-between">
                      <ContestStatusBadge status="upcoming" />
                      <span className="font-mono text-[8px] text-faint">{contest.code}</span>
                    </div>
                    <div className="mt-2.5 text-[12.5px] font-semibold leading-snug text-ink transition group-hover:text-brand-300">
                      {contest.title}
                    </div>
                    <div className="mt-1 text-[9.5px] text-faint">{contest.organizer}</div>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-line pt-2.5">
                    <div>
                      <div className="font-mono text-[8px] uppercase tracking-[0.12em] text-faint">Starts in</div>
                      <Countdown target={contest.startAt} className="mt-1 block text-[10.5px] text-cyan" placeholder="进行中" />
                    </div>
                    <ArrowUpRight className="h-3.5 w-3.5 text-faint transition group-hover:-translate-y-0.5 group-hover:text-brand-300" />
                  </div>
                </div>
              </button>
            ))}
            {featuredUpcoming.length < 2 && secondaryLive && (
              <button
                onClick={() => navigate(`/contests/${secondaryLive.id}`)}
                className="group flex flex-1 items-center gap-3 rounded-2xl border border-line bg-card/40 p-4 text-left transition hover:border-brand/30"
              >
                <ContestCover cover={secondaryLive.cover} className="h-12 w-12 shrink-0 rounded-lg">
                  <div className="absolute inset-0 flex items-center justify-center font-mono text-[9px] text-white/60">
                    {secondaryLive.code.slice(0, 2)}
                  </div>
                </ContestCover>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <ContestStatusBadge status="live" />
                    <span className="font-mono text-[8px] text-faint">LIVE</span>
                  </div>
                  <div className="mt-1.5 truncate text-[11.5px] text-ink">{secondaryLive.title}</div>
                  <CountdownCells target={secondaryLive.endAt} tone="rose" className="mt-2" />
                </div>
              </button>
            )}

          </div>
        </div>
      )}

      {notices.length > 0 && (
        <Panel className="flex flex-col gap-3 border-brand/20 bg-brand/[0.05] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand/15 text-brand-300">
              <Clock3 className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="truncate text-[12.5px] font-medium text-ink">{notices[0].title}</div>
              <div className="mt-0.5 text-[11px] text-muted">
                {registrationOf(notices[0].id)?.status === 'pending'
                  ? '报名审核中 · 审核通过后才能进入赛场'
                  : contestStatusOf(notices[0]) === 'live'
                    ? '正在进行 · 报名已通过，可进入赛场'
                    : `报名已通过 · ${fmtDate(notices[0].startAt)} ${fmtTime(notices[0].startAt)} 开赛`}
              </div>
            </div>
          </div>
          <Button size="sm" variant="primary" className="shrink-0" onClick={() => navigate(registrationOf(notices[0].id)?.status === 'pending' ? '/my-registrations' : contestStatusOf(notices[0]) === 'live' ? `/contests/${notices[0].id}/arena` : `/contests/${notices[0].id}`)}>
            {registrationOf(notices[0].id)?.status === 'pending' ? '查看审核进度' : contestStatusOf(notices[0]) === 'live' ? '进入赛场' : '查看准备事项'}
          </Button>
        </Panel>
      )}

      <div className="flex flex-col gap-3 2xl:flex-row 2xl:items-center 2xl:justify-between">
        <Tabs
          tabs={[
            { key: 'discover', label: '发现赛事', count: counts.discover },
            { key: 'mine', label: '我的赛程', count: counts.mine },
            { key: 'simulation', label: '模拟赛', count: counts.simulation },
            { key: 'history', label: '历史赛事', count: counts.history },
          ]}
          value={view}
          onChange={(v) => patch({ view: v as View })}
        />
        <div className="flex flex-1 flex-wrap items-center gap-2 2xl:max-w-[620px]">
          <div className="relative min-w-[180px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
            <Input
              value={query}
              onChange={(e) => patch({ query: e.target.value })}
              placeholder="搜索赛事、主办方或标签…"
              className="h-9 pl-9 text-[12px]"
              aria-label="搜索赛事"
            />
          </div>
          <Select value={type} onChange={(e) => patch({ type: e.target.value as Filters['type'] })} className="h-9 w-[108px] text-[11.5px]" aria-label="赛事类型">
            <option value="all">全部赛制</option>
            <option value="individual">个人赛</option>
            <option value="team">团队赛</option>
          </Select>
          <Select value={source} onChange={(e) => patch({ source: e.target.value as Filters['source'] })} className="h-9 w-[118px] text-[11.5px]" aria-label="赛事来源">
            <option value="all">全部来源</option>
            <option value="official">官方举办</option>
            <option value="teacher-led">老师带队</option>
            <option value="teacher-hosted">老师自办</option>
          </Select>
          <Select value={registrationMode} onChange={(e) => patch({ registrationMode: e.target.value as Filters['registrationMode'] })} className="h-9 w-[112px] text-[11.5px]" aria-label="报名方式">
            <option value="all">全部报名</option>
            <option value="auto">直接报名</option>
            <option value="manual">需审核</option>
          </Select>
          <Select value={difficulty} onChange={(e) => patch({ difficulty: e.target.value as Filters['difficulty'] })} className="h-9 w-[100px] text-[11.5px]" aria-label="难度">
            <option value="all">全部难度</option>
            <option value="Easy">简单</option>
            <option value="Medium">中等</option>
            <option value="Hard">困难</option>
          </Select>
          <Select value={sort} onChange={(e) => patch({ sort: e.target.value as Sort })} className="h-9 w-[124px] text-[11.5px]" aria-label="排序">
            <option value="deadline">按报名截止</option>
            <option value="start">按开赛时间</option>
            <option value="popular">按热度</option>
          </Select>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-y border-line py-2">
        <span className="flex items-center gap-1.5 text-[11px] text-muted">
          <SlidersHorizontal className="h-3.5 w-3.5" /> 已选条件
        </span>
        {activeChips.length === 0 ? (
          <span className="text-[11px] text-faint">全部赛事</span>
        ) : (
          activeChips.map((chip) => (
            <span key={chip.key} className="inline-flex items-center gap-1 rounded-md border border-brand/25 bg-brand/[0.08] px-2 py-0.5 text-[11px] text-brand-300">
              {chip.label}
              <button
                onClick={() => patch({ [chip.key]: chip.key === 'query' ? '' : 'all' } as Partial<Filters>)}
                className="rounded p-0.5 hover:bg-brand/15"
                aria-label={`移除条件 ${chip.label}`}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))
        )}
        <span className="ml-auto flex items-center gap-2 text-[11px] text-faint">
          共 <span className="font-mono text-ink">{result.length}</span> 场
          {(activeChips.length > 0 || view !== 'discover') && (
            <button onClick={clearAll} className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-brand-300 transition hover:bg-brand/10">
              <RotateCcw className="h-3 w-3" /> 清空筛选
            </button>
          )}
        </span>
      </div>

      {result.length === 0 ? (
        <Panel className="p-4">
          <EmptyState
            icon={view === 'mine' ? <Trophy className="h-5 w-5" /> : view === 'history' ? <History className="h-5 w-5" /> : <Compass className="h-5 w-5" />}
            title={view === 'mine' ? '还没有报名任何赛事' : view === 'history' ? '没有符合条件的历史赛事' : '没有符合条件的新赛事'}
            description={
              activeChips.length
                ? `当前条件：${activeChips.map((c) => c.label).join(' · ')}。可以清空筛选查看全部赛事。`
                : view === 'mine'
                  ? '去「发现赛事」看看近期开放报名的比赛，报名后会出现在这里。'
                  : '换个时间或类型试试。'
            }
            action={
              <div className="flex gap-2">
                {activeChips.length > 0 && <Button variant="secondary" onClick={clearAll}>清空筛选</Button>}
                {view === 'mine' && <Button variant="primary" onClick={() => patch({ view: 'discover' })}>发现赛事</Button>}
              </div>
            }
          />
        </Panel>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
          {result.map((contest) => (
            <ContestCard key={contest.id} contest={contest} />
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 text-[11px] text-faint">
        <span className="inline-flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5 text-green" /> 状态同时以文字标注</span>
        <span className="inline-flex items-center gap-1"><Shield className="h-3.5 w-3.5" /> 演示数据 · 报名仅保存在当前会话</span>
        <span className="inline-flex items-center gap-1"><CalendarClock className="h-3.5 w-3.5" /> 最近更新 {relTime(Date.now())}</span>
      </div>
    </div>
  )
}
