import { useMemo, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Check,
  Crown,
  Flame,
  MapPin,
  Medal,
  Minus,
  Search,
  Star,
  Target,
  Trophy,
  UserPlus,
  Users,
} from 'lucide-react'
import { useApp } from '../lib/store'
import {
  contests,
  currentUser,
  currentUserStats,
  getScoreboard,
  players,
  schools,
  teams,
  userAbility,
} from '../lib/data'
import type { Player } from '../lib/types'
import { cn, contestStatusOf, fmtDate, fmtNum, tierOf, clamp } from '../lib/utils'
import { PageHeader, Panel, SectionTitle } from '../components/ui/Panel'
import { Badge, ContestStatusBadge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Form'
import { Tabs } from '../components/ui/Tabs'
import { Avatar } from '../components/ui/Avatar'
import { RankSigil } from '../components/ui/RankSigil'
import { Drawer } from '../components/ui/Overlay'
import { AbilityRadar, RankTrend } from '../components/charts/Charts'
import { Sparkline } from '../components/ui/Sparkline'

type RankTab = 'global' | 'weekly' | 'monthly' | 'schools' | 'teams' | 'contests'

const rankHistory = [
  { label: 'W14', rank: 128 },
  { label: 'W15', rank: 121 },
  { label: 'W16', rank: 118 },
  { label: 'W17', rank: 104 },
  { label: 'W18', rank: 96 },
  { label: 'W19', rank: 88 },
  { label: 'W20', rank: 82 },
  { label: 'W21', rank: 72 },
  { label: 'W22', rank: 63 },
  { label: 'W23', rank: 54 },
  { label: 'W24', rank: 47 },
]

export function Rankings() {
  const { toast } = useApp()
  const navigate = useNavigate()
  const [tab, setTab] = useState<RankTab>('global')
  const [query, setQuery] = useState('')
  const [onlySchool, setOnlySchool] = useState(false)
  const [selected, setSelected] = useState<Player | null>(null)
  const [following, setFollowing] = useState<Set<string>>(new Set())
  const reduceMotion = useReducedMotion()
  const myRowRef = useRef<HTMLButtonElement>(null)
  const [locateFlash, setLocateFlash] = useState(false)
  const locateMe = () => {
    myRowRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    setLocateFlash(true)
    window.setTimeout(() => setLocateFlash(false), 1600)
  }

  const sortedPlayers = useMemo(() => {
    const list = [...players]
    if (tab === 'weekly') return list.sort((a, b) => b.weeklyGain - a.weeklyGain)
    if (tab === 'monthly') return list.sort((a, b) => b.monthlyGain - a.monthlyGain)
    return list.sort((a, b) => b.rating - a.rating)
  }, [tab])

  const filteredPlayers = useMemo(() => {
    const q = query.trim().toLowerCase()
    return sortedPlayers.filter((p) => {
      if (onlySchool && p.school !== currentUser.school) return false
      if (q && !`${p.name} ${p.handle} ${p.school}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [sortedPlayers, query, onlySchool])

  const filteredSchools = useMemo(() => {
    const q = query.trim().toLowerCase()
    return schools.filter((s) => !q || `${s.name} ${s.short} ${s.region}`.toLowerCase().includes(q))
  }, [query])

  const filteredTeams = useMemo(() => {
    const q = query.trim().toLowerCase()
    return [...teams]
      .sort((a, b) => b.rating - a.rating)
      .filter((t) => !q || `${t.name} ${t.school} ${t.members.join(' ')}`.toLowerCase().includes(q))
  }, [query])

  const playerPodium = sortedPlayers.slice(0, 3)
  const schoolPodium = [...schools].sort((a, b) => b.avgRating - a.avgRating).slice(0, 3)
  const teamPodium = [...teams].sort((a, b) => b.rating - a.rating).slice(0, 3)
  const playerMetric = tab === 'weekly' ? '本周增分' : tab === 'monthly' ? '本月增分' : 'Rating'
  const playerMetricValue = (p: Player) =>
    tab === 'weekly' ? p.weeklyGain : tab === 'monthly' ? p.monthlyGain : p.rating
  const tableMetricLabel = tab === 'monthly' ? '本月增分' : '本周增分'
  const tableMetricValue = (p: Player) => (tab === 'monthly' ? p.monthlyGain : p.weeklyGain)

  const contestRows = useMemo(
    () =>
      [...contests]
        .sort((a, b) => {
          const order = { live: 0, upcoming: 1, ended: 2 }
          return order[contestStatusOf(a)] - order[contestStatusOf(b)] || b.startAt - a.startAt
        })
        .slice(0, 8)
        .map((c) => ({ contest: c, champion: getScoreboard(c.id)[0] })),
    [],
  )

  const toggleFollow = (id: string, name: string) => {
    setFollowing((prev) => {
      const copy = new Set(prev)
      if (copy.has(id)) {
        copy.delete(id)
        toast('info', '已取消关注', name)
      } else {
        copy.add(id)
        toast('success', '已关注选手', `${name} 的新赛事与新题解将出现在你的通知中。`)
      }
      return copy
    })
  }

  return (
    <div>
      <PageHeader
        eyebrow="LEAGUE / RANKINGS"
        title="排行榜"
        description="全球 Rating、周榜、月榜、高校与团队多维度排名。每个数字都来自一场场比赛，也记录着你正在靠近的位置。"
        actions={
          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-2 rounded-xl border border-line bg-surface/60 px-3 py-2 sm:flex">
              <span className="h-1.5 w-1.5 rounded-full bg-green" />
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">SEASON 2025–26</span>
            </div>
            <Link to="/profile">
              <Button variant="secondary"><Trophy className="h-4 w-4" /> 我的荣誉</Button>
            </Link>
          </div>
        }
      />

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs
          variant="underline"
          className="w-full lg:w-auto"
          tabs={[
            { key: 'global', label: '全球榜' },
            { key: 'weekly', label: '周榜' },
            { key: 'monthly', label: '月榜' },
            { key: 'schools', label: '高校榜' },
            { key: 'teams', label: '团队榜' },
            { key: 'contests', label: '赛事榜' },
          ]}
          value={tab}
          onChange={(v) => setTab(v as RankTab)}
        />
        <div className="flex items-center gap-2">
          {tab !== 'contests' && (
            <div className="relative flex-1 sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={tab === 'schools' ? '搜索高校或地区…' : tab === 'teams' ? '搜索队伍、学校或成员…' : '搜索选手、学校或 handle…'}
                className="h-9 pl-8 text-[11.5px]"
              />
            </div>
          )}
          {(tab === 'global' || tab === 'weekly' || tab === 'monthly') && (
            <button
              onClick={locateMe}
              className="flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-brand/30 bg-brand/[0.08] px-2.5 text-[10.5px] text-brand-300 transition hover:bg-brand/[0.14]"
            >
              <Target className="h-3 w-3" /> 定位到我
            </button>
          )}
          {(tab === 'global' || tab === 'weekly' || tab === 'monthly') && (
            <button
              onClick={() => setOnlySchool((v) => !v)}
              className={cn(
                'flex h-9 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-[10.5px] transition',
                onlySchool ? 'border-brand/35 bg-brand/10 text-brand-300' : 'border-line text-faint hover:text-ink',
              )}
            >
              <MapPin className="h-3 w-3" /> 我的学校
            </button>
          )}
        </div>
      </div>

      {/* Podium */}
      {(tab === 'global' || tab === 'weekly' || tab === 'monthly') && (
        <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[playerPodium[1], playerPodium[0], playerPodium[2]].filter(Boolean).map((p, displayIndex) => {
            if (!p) return null
            const rank = playerPodium.findIndex((x) => x.id === p.id) + 1
            const tier = tierOf(p.rating)
            const champion = rank === 1
            const orderClass = rank === 1 ? 'order-first sm:order-2' : rank === 2 ? 'sm:order-1' : 'sm:order-3'
            return (
              <motion.div
                key={`${tab}-${p.id}`}
                layout
                initial={reduceMotion ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                onClick={() => setSelected(p)}
                className={cn(
                  'group relative cursor-pointer overflow-hidden rounded-2xl border bg-card/60 p-4 transition duration-300 hover:-translate-y-0.5',
                  champion
                    ? 'border-[#E6A93E]/35 shadow-[0_20px_60px_-30px_rgba(230,169,62,.35)] sm:-mt-2'
                    : rank === 2
                      ? 'border-line-strong'
                      : 'border-[#D8956B]/25',
                  orderClass,
                )}
              >
                <div
                  className={cn(
                    'pointer-events-none absolute right-16 top-0 font-display text-[88px] font-bold leading-none opacity-[0.18]',
                    champion ? 'text-[#E6A93E]' : rank === 2 ? 'text-[#A9B7CC]' : 'text-[#C98A5E]',
                  )}
                >
                  {rank}
                </div>
                <div className={cn('pointer-events-none absolute inset-x-0 top-0 h-px', champion ? 'bg-gradient-to-r from-transparent via-[#E6A93E]/70 to-transparent' : 'bg-gradient-to-r from-transparent via-white/20 to-transparent')} />
                <div className="relative flex items-center gap-3">
                  <div className="relative">
                    <Avatar name={p.name} hue={p.hue} size="lg" />
                    <span className={cn('absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border border-bg font-display text-[9px] font-bold', champion ? 'bg-[#F5C451] text-[#3B2603]' : rank === 2 ? 'bg-[#CBD5E4] text-[#111827]' : 'bg-[#C98A5E] text-[#231006]')}>
                      {rank}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-[14px] font-semibold text-ink">{p.name}</span>
                      {champion && <Crown className="h-3.5 w-3.5 shrink-0 text-[#E6A93E]" />}
                    </div>
                    <div className="mt-0.5 truncate font-mono text-[9px] text-faint">@{p.handle} · {p.school}</div>
                    <div className="mt-1.5 flex items-center gap-1.5">
                      <span className="rounded border px-1.5 py-0.5 font-mono text-[8.5px]" style={{ color: tier.tier.color, borderColor: `${tier.tier.color}33`, background: `${tier.tier.color}12` }}>
                        {tier.tier.cn}
                      </span>
                      <span className={cn('flex items-center gap-0.5 font-mono text-[9px]', p.weeklyGain >= 0 ? 'text-green' : 'text-rose')}>
                        {p.weeklyGain >= 0 ? <ArrowUp className="h-2.5 w-2.5" /> : <ArrowDown className="h-2.5 w-2.5" />}
                        {Math.abs(p.weeklyGain)}
                      </span>
                    </div>
                  </div>
                  <RankSigil rating={p.rating} size={54} showTier={false} glow={false} />
                </div>
                <div className="relative mt-3 flex items-end justify-between border-t border-line pt-2.5">
                  <div>
                    <div className="mono-label">{playerMetric}</div>
                    <div className="mt-0.5 font-display text-[21px] font-semibold leading-none text-ink">
                      {playerMetric === 'Rating' ? fmtNum(p.rating) : `+${Math.max(0, playerMetricValue(p))}`}
                    </div>
                  </div>
                  <div className="text-right font-mono text-[9px] text-faint">
                    <div>{fmtNum(p.solved)} AC</div>
                    <div className="mt-0.5">{p.contests} 场赛事</div>
                  </div>
                </div>
              </motion.div>
            )
          })}
        </div>
      )}

      {tab === 'schools' && (
        <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[schoolPodium[1], schoolPodium[0], schoolPodium[2]].filter(Boolean).map((s) => {
            if (!s) return null
            const rank = schoolPodium.findIndex((x) => x.id === s.id) + 1
            const hue = [42, 200, 28][rank - 1]
            return (
              <div key={s.id} className={cn('relative overflow-hidden rounded-2xl border bg-card/60 p-4', rank === 1 ? 'border-[#E6A93E]/35 sm:-mt-2' : 'border-line-strong', rank === 1 ? 'order-first sm:order-2' : rank === 2 ? 'sm:order-1' : 'sm:order-3')}>
                <div className={cn('pointer-events-none absolute right-10 top-0 font-display text-[76px] font-bold leading-none opacity-[0.18]', rank === 1 ? 'text-[#E6A93E]' : rank === 2 ? 'text-[#A9B7CC]' : 'text-[#C98A5E]')}>{rank}</div>
                <div className="relative flex items-center gap-3">
                  <Avatar name={s.name} hue={hue} size="lg" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-[14px] font-semibold text-ink">{s.name}</span>
                      {rank === 1 && <Crown className="h-3.5 w-3.5 text-[#E6A93E]" />}
                    </div>
                    <div className="mt-0.5 font-mono text-[9px] text-faint">{s.short} · {s.region} · {fmtNum(s.members)} 成员</div>
                  </div>
                </div>
                <div className="mt-3 flex items-end justify-between border-t border-line pt-2.5">
                  <div>
                    <div className="mono-label">平均 Rating</div>
                    <div className="mt-0.5 font-display text-[20px] font-semibold text-ink">{fmtNum(s.avgRating)}</div>
                  </div>
                  <div className="text-right">
                    <div className={cn('font-mono text-[10px]', s.trend >= 0 ? 'text-green' : 'text-rose')}>{s.trend >= 0 ? '+' : ''}{s.trend}</div>
                    <div className="text-[8.5px] text-faint">本月排名变化</div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {tab === 'teams' && (
        <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[teamPodium[1], teamPodium[0], teamPodium[2]].filter(Boolean).map((t) => {
            if (!t) return null
            const rank = teamPodium.findIndex((x) => x.id === t.id) + 1
            return (
              <div key={t.id} className={cn('relative overflow-hidden rounded-2xl border bg-card/60 p-4', rank === 1 ? 'border-[#E6A93E]/35 sm:-mt-2' : 'border-line-strong', rank === 1 ? 'order-first sm:order-2' : rank === 2 ? 'sm:order-1' : 'sm:order-3')}>
                <div className={cn('pointer-events-none absolute right-10 top-0 font-display text-[76px] font-bold leading-none opacity-[0.18]', rank === 1 ? 'text-[#E6A93E]' : rank === 2 ? 'text-[#A9B7CC]' : 'text-[#C98A5E]')}>{rank}</div>
                <div className="relative flex items-center gap-3">
                  <div className="flex -space-x-2">
                    {t.members.slice(0, 3).map((m, i) => (
                      <Avatar key={m} name={m} hue={[210, 268, 160][i]} size="md" className="ring-2 ring-card" />
                    ))}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-[14px] font-semibold text-ink">{t.name}</span>
                      {rank === 1 && <Crown className="h-3.5 w-3.5 text-[#E6A93E]" />}
                    </div>
                    <div className="mt-0.5 font-mono text-[9px] text-faint">{t.school} · {t.members.join(' / ')}</div>
                  </div>
                </div>
                <div className="mt-3 flex items-end justify-between border-t border-line pt-2.5">
                  <div>
                    <div className="mono-label">团队 Rating</div>
                    <div className="mt-0.5 font-display text-[20px] font-semibold text-ink">{fmtNum(t.rating)}</div>
                  </div>
                  <div className="text-right font-mono text-[9px] text-faint">
                    <div>{t.wins} 次冠军</div>
                    <div className="mt-0.5">{t.contests} 场赛事</div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-8">
          {/* player table */}
          {(tab === 'global' || tab === 'weekly' || tab === 'monthly') && (
            <Panel className="overflow-hidden">
              <div className="flex items-center justify-between border-b border-line px-4 py-3">
                <div className="flex items-center gap-2">
                  <Trophy className="h-3.5 w-3.5 text-amber" />
                  <span className="text-[12.5px] font-medium text-ink">{tab === 'global' ? '全球选手排名' : tab === 'weekly' ? '本周增分榜' : '本月增分榜'}</span>
                </div>
                <div className="flex items-center gap-2 font-mono text-[9px] text-faint">
                  <span className="flex items-center gap-1"><ArrowUp className="h-2.5 w-2.5 text-green" /> 上升</span>
                  <span className="flex items-center gap-1"><ArrowDown className="h-2.5 w-2.5 text-rose" /> 下降</span>
                </div>
              </div>
              <div className="hidden grid-cols-[42px_minmax(0,1fr)_110px_70px_80px_80px] gap-3 border-b border-line px-4 py-2 md:grid">
                <span className="table-head">#</span>
                <span className="table-head">选手</span>
                <span className="table-head">学校</span>
                <span className="table-head">通过</span>
                <span className="table-head text-right">{tableMetricLabel}</span>
                <span className="table-head text-right">Rating</span>
              </div>
              <div className="divide-y divide-line">
                {filteredPlayers.map((p, index) => {
                  const rank = sortedPlayers.findIndex((x) => x.id === p.id) + 1
                  const tier = tierOf(p.rating)
                  return (
                    <button
                      key={p.id}
                      onClick={() => setSelected(p)}
                      className={cn(
                        'grid w-full grid-cols-[32px_minmax(0,1fr)_auto] items-center gap-3 px-4 py-2.5 text-left transition hover:bg-white/[0.025] md:grid-cols-[42px_minmax(0,1fr)_110px_70px_80px_80px]',
                        index < 3 && 'bg-white/[0.015]',
                      )}
                    >
                      <span className={cn('font-display text-[12px] font-semibold', rank === 1 ? 'text-amber' : rank === 2 ? 'text-[#CBD5E4]' : rank === 3 ? 'text-[#D8956B]' : 'text-faint')}>
                        {rank <= 3 ? <Medal className="h-3.5 w-3.5" /> : String(rank).padStart(2, '0')}
                      </span>
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Avatar name={p.name} hue={p.hue} size="sm" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-[12px] font-medium text-ink">{p.name}</span>
                            <span className="hidden font-mono text-[9px] text-faint sm:inline">@{p.handle}</span>
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[8.5px] text-faint">
                            <span style={{ color: tier.tier.color }}>{tier.tier.cn}</span>
                            <span className="text-white/15">·</span>
                            <span className="md:hidden">{p.school}</span>
                            <span className="hidden md:inline">连续 {p.streak} 天</span>
                          </div>
                        </div>
                      </div>
                      <span className="hidden truncate text-[10.5px] text-faint md:block">{p.school}</span>
                      <span className="hidden font-mono text-[10.5px] text-muted md:block">{fmtNum(p.solved)}</span>
                      <span className={cn('hidden text-right font-mono text-[10.5px] md:block', tableMetricValue(p) >= 0 ? 'text-green' : 'text-rose')}>
                        {`${tableMetricValue(p) >= 0 ? '+' : ''}${tableMetricValue(p)}`}
                      </span>
                      <span className="flex items-center justify-end gap-1.5 font-mono text-[11px] text-ink">
                        {fmtNum(p.rating)}
                        {p.weeklyGain > 0 ? <ArrowUp className="h-2.5 w-2.5 text-green" /> : p.weeklyGain < 0 ? <ArrowDown className="h-2.5 w-2.5 text-rose" /> : <Minus className="h-2.5 w-2.5 text-faint" />}
                      </span>
                    </button>
                  )
                })}
                <button
                  ref={myRowRef}
                  onClick={() => setSelected(currentUser as Player)}
                  className={cn(
                    'grid w-full grid-cols-[32px_minmax(0,1fr)_auto] items-center gap-3 border-t-2 border-brand/30 bg-brand/[0.07] px-4 py-3 text-left transition hover:bg-brand/[0.1] md:grid-cols-[42px_minmax(0,1fr)_110px_70px_80px_80px]',
                    locateFlash && 'ring-2 ring-brand/60 ring-offset-1 ring-offset-bg',
                  )}
                  aria-label="我的排名，点击查看个人资料"
                >
                  <span className="font-display text-[12px] font-semibold text-brand-300">47</span>
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Avatar name={currentUser.name} hue={currentUser.hue} size="sm" isMe id={currentUser.id} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-[12px] font-medium text-ink">{currentUser.name}</span>
                        <span className="rounded bg-brand/20 px-1 font-mono text-[8px] text-brand-300">我</span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[8.5px] text-faint">
                        <span style={{ color: tierOf(currentUser.rating).tier.color }}>{tierOf(currentUser.rating).tier.cn}</span>
                        <span className="text-white/15">·</span>
                        <span>我的位置</span>
                      </div>
                    </div>
                  </div>
                  <span className="hidden truncate text-[10.5px] text-faint md:block">{currentUser.school}</span>
                  <span className="hidden font-mono text-[10.5px] text-muted md:block">{fmtNum(currentUser.solved)}</span>
                  <span className="hidden text-right font-mono text-[10.5px] text-green md:block">+{currentUser.weeklyGain}</span>
                  <span className="flex items-center justify-end gap-1.5 font-mono text-[11px] text-ink">{fmtNum(currentUser.rating)} <ArrowUp className="h-2.5 w-2.5 text-green" /></span>
                </button>
              </div>
              {filteredPlayers.length === 0 && (
                <div className="px-4 py-10 text-center text-[11px] text-faint">没有匹配的选手，试试清空搜索。</div>
              )}
              <div className="border-t border-line bg-white/[0.015] px-4 py-2.5 font-mono text-[9px] text-faint">
                仅展示前 {filteredPlayers.length} 位 · 我的位置已固定标注
              </div>
            </Panel>
          )}

          {/* school table */}
          {tab === 'schools' && (
            <Panel className="overflow-hidden">
              <div className="flex items-center justify-between border-b border-line px-4 py-3">
                <div className="flex items-center gap-2">
                  <Trophy className="h-3.5 w-3.5 text-cyan" />
                  <span className="text-[12.5px] font-medium text-ink">高校综合排名</span>
                </div>
                <span className="font-mono text-[9px] text-faint">按平均 Rating 排序</span>
              </div>
              <div className="hidden grid-cols-[42px_minmax(0,1fr)_90px_80px_100px_70px] gap-3 border-b border-line px-4 py-2 md:grid">
                <span className="table-head">#</span>
                <span className="table-head">高校</span>
                <span className="table-head">地区</span>
                <span className="table-head">成员</span>
                <span className="table-head">解题总量</span>
                <span className="table-head text-right">均分</span>
              </div>
              <div className="divide-y divide-line">
                {filteredSchools.map((s) => {
                  const rank = filteredSchools.findIndex((x) => x.id === s.id) + 1
                  return (
                    <div key={s.id} className="grid grid-cols-[32px_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 md:grid-cols-[42px_minmax(0,1fr)_90px_80px_100px_70px]">
                      <span className={cn('font-display text-[12px] font-semibold', rank === 1 ? 'text-amber' : rank === 2 ? 'text-[#CBD5E4]' : rank === 3 ? 'text-[#D8956B]' : 'text-faint')}>{String(rank).padStart(2, '0')}</span>
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Avatar name={s.short} hue={[42, 195, 268, 160, 300, 220][rank % 6]} size="sm" />
                        <div className="min-w-0">
                          <div className="truncate text-[12px] font-medium text-ink">{s.name}</div>
                          <div className="font-mono text-[8.5px] text-faint">{s.short} · {s.contests} 场赛事</div>
                        </div>
                      </div>
                      <span className="hidden text-[10.5px] text-faint md:block">{s.region}</span>
                      <span className="hidden font-mono text-[10.5px] text-muted md:block">{fmtNum(s.members)}</span>
                      <span className="hidden font-mono text-[10.5px] text-muted md:block">{fmtNum(s.solved)}</span>
                      <span className="text-right font-mono text-[11px] text-ink">
                        {fmtNum(s.avgRating)}
                        <span className={cn('ml-1.5 text-[9px]', s.trend >= 0 ? 'text-green' : 'text-rose')}>{s.trend >= 0 ? '+' : ''}{s.trend}</span>
                      </span>
                    </div>
                  )
                })}
              </div>
            </Panel>
          )}

          {/* team table */}
          {tab === 'teams' && (
            <Panel className="overflow-hidden">
              <div className="flex items-center justify-between border-b border-line px-4 py-3">
                <div className="flex items-center gap-2">
                  <Users className="h-3.5 w-3.5 text-brand-300" />
                  <span className="text-[12.5px] font-medium text-ink">团队排行榜</span>
                </div>
                <span className="font-mono text-[9px] text-faint">3 人制 · 年度累计</span>
              </div>
              <div className="hidden grid-cols-[42px_minmax(0,1fr)_120px_80px_80px_80px] gap-3 border-b border-line px-4 py-2 md:grid">
                <span className="table-head">#</span>
                <span className="table-head">队伍</span>
                <span className="table-head">成员</span>
                <span className="table-head">冠军</span>
                <span className="table-head">赛事</span>
                <span className="table-head text-right">Rating</span>
              </div>
              <div className="divide-y divide-line">
                {filteredTeams.map((t, index) => (
                  <div key={t.id} className="grid grid-cols-[32px_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 md:grid-cols-[42px_minmax(0,1fr)_120px_80px_80px_80px]">
                    <span className={cn('font-display text-[12px] font-semibold', index === 0 ? 'text-amber' : index === 1 ? 'text-[#CBD5E4]' : index === 2 ? 'text-[#D8956B]' : 'text-faint')}>{String(index + 1).padStart(2, '0')}</span>
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="flex -space-x-1.5">
                        {t.members.slice(0, 2).map((m, i) => <Avatar key={m} name={m} hue={[268, 195][i]} size="xs" className="ring-2 ring-card" />)}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-[12px] font-medium text-ink">{t.name}</div>
                        <div className="font-mono text-[8.5px] text-faint">{t.school}</div>
                      </div>
                    </div>
                    <span className="hidden truncate text-[10px] text-faint md:block">{t.members.join(' · ')}</span>
                    <span className="hidden font-mono text-[10.5px] text-amber md:block">{t.wins}</span>
                    <span className="hidden font-mono text-[10.5px] text-muted md:block">{t.contests}</span>
                    <span className="text-right font-mono text-[11px] text-ink">{fmtNum(t.rating)}</span>
                  </div>
                ))}
              </div>
            </Panel>
          )}

          {/* contest table */}
          {tab === 'contests' && (
            <Panel className="overflow-hidden">
              <div className="flex items-center justify-between border-b border-line px-4 py-3">
                <div className="flex items-center gap-2">
                  <Crown className="h-3.5 w-3.5 text-amber" />
                  <span className="text-[12.5px] font-medium text-ink">赛事冠军榜</span>
                </div>
                <span className="font-mono text-[9px] text-faint">近期赛事 · 实时更新</span>
              </div>
              <div className="hidden grid-cols-[minmax(0,1fr)_130px_100px_90px_64px] gap-3 border-b border-line px-4 py-2 md:grid">
                <span className="table-head">赛事</span>
                <span className="table-head">冠军</span>
                <span className="table-head">日期</span>
                <span className="table-head">参赛</span>
                <span className="table-head text-right">状态</span>
              </div>
              <div className="divide-y divide-line">
                {contestRows.map(({ contest: c, champion }) => (
                  <button key={c.id} onClick={() => navigate(`/contests/${c.id}`)} className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 text-left transition hover:bg-white/[0.025] md:grid-cols-[minmax(0,1fr)_130px_100px_90px_64px]">
                    <div className="min-w-0">
                      <div className="truncate text-[12px] font-medium text-ink">{c.title}</div>
                      <div className="mt-0.5 font-mono text-[8.5px] text-faint">{c.organizer}</div>
                    </div>
                    <div className="hidden items-center gap-1.5 md:flex">
                      {champion ? (
                        <>
                          <Crown className="h-3 w-3 text-amber" />
                          <span className="truncate text-[10.5px] text-muted">{champion.name}</span>
                        </>
                      ) : <span className="text-[10px] text-faint">待决出</span>}
                    </div>
                    <span className="hidden font-mono text-[9.5px] text-faint md:block">{fmtDate(c.startAt)}</span>
                    <span className="hidden font-mono text-[9.5px] text-faint md:block">{fmtNum(c.participantCount)}</span>
                    <span className="flex justify-end"><ContestStatusBadge status={contestStatusOf(c)} /></span>
                  </button>
                ))}
              </div>
            </Panel>
          )}
        </div>

        {/* sidebar */}
        <div className="space-y-4 lg:col-span-4">
          <Panel className="relative overflow-hidden border-brand/20 p-4">
            <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-brand/15 blur-3xl" />
            <div className="flex items-center justify-between">
              <span className="mono-label">YOUR POSITION</span>
              <Badge tone="brand">TOP {(100 - currentUserStats.percentile).toFixed(1)}%</Badge>
            </div>
            <div className="mt-3 flex items-center gap-4">
              <RankSigil rating={currentUser.rating} size={74} />
              <div>
                <div className="flex items-baseline gap-1.5">
                  <span className="font-display text-[30px] font-semibold leading-none text-ink">#{currentUserStats.globalRank}</span>
                  <span className="font-mono text-[9px] text-faint">GLOBAL</span>
                </div>
                <div className="mt-1.5 text-[11px] text-muted">{currentUser.name} · {currentUser.school}</div>
                <div className="mt-1 flex items-center gap-2 font-mono text-[9px]">
                  <span className="text-green">本周 +{currentUser.weeklyGain}</span>
                  <span className="text-faint">学校 #3</span>
                </div>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 border-t border-line pt-3">
              {[
                { v: fmtNum(currentUser.rating), l: 'Rating' },
                { v: fmtNum(currentUser.solved), l: 'AC' },
                { v: `${currentUser.streak}d`, l: '连续' },
              ].map((s) => (
                <div key={s.l} className="rounded-lg bg-white/[0.025] px-2 py-1.5 text-center">
                  <div className="font-mono text-[12px] text-ink">{s.v}</div>
                  <div className="mt-0.5 text-[8px] text-faint">{s.l}</div>
                </div>
              ))}
            </div>
            <Link to="/profile" className="mt-3 flex items-center justify-between rounded-lg border border-line px-3 py-2 text-[10px] text-muted transition hover:text-ink">
              查看个人主页 <ArrowUpRight className="h-3 w-3" />
            </Link>
          </Panel>

          <Panel className="p-4">
            <div className="mb-1 flex items-center justify-between">
              <span className="mono-label">RANK TREND</span>
              <span className="flex items-center gap-1 font-mono text-[9px] text-green"><ArrowUp className="h-2.5 w-2.5" /> 81 位</span>
            </div>
            <div className="text-[11px] text-muted">最近 11 周全球排名</div>
            <RankTrend data={rankHistory} height={170} />
            <div className="flex items-center justify-between border-t border-line pt-2 font-mono text-[9px] text-faint">
              <span>W14 #128</span>
              <span className="text-cyan">W24 #47</span>
            </div>
          </Panel>

          <Panel className="p-4">
            <div className="flex items-center gap-2">
              <Flame className="h-3.5 w-3.5 text-amber" />
              <span className="text-[12px] font-medium text-ink">赛季里程碑</span>
            </div>
            <div className="mt-3 space-y-2">
              {[
                { label: '进入全球前 50', done: true },
                { label: '本赛季完成 100 道新题', done: false, progress: 72 },
                { label: '参加一场 Div.1 赛事', done: true },
              ].map((m) => (
                <div key={m.label} className="flex items-center gap-2 text-[10.5px]">
                  <span className={cn('flex h-4 w-4 items-center justify-center rounded-full border', m.done ? 'border-green/30 bg-green/10 text-green' : 'border-line-strong text-faint')}>
                    {m.done ? <Check className="h-2.5 w-2.5" /> : <Star className="h-2.5 w-2.5" />}
                  </span>
                  <span className={m.done ? 'text-faint line-through' : 'text-muted'}>{m.label}</span>
                  {typeof m.progress === 'number' && <span className="ml-auto font-mono text-[9px] text-faint">{m.progress}%</span>}
                </div>
              ))}
            </div>
            <div className="mt-3 h-px bg-ghost-strong" />
            <div className="mt-2.5 flex items-center justify-between text-[9px] text-faint">
              <span>赛季结束还有</span>
              <span className="font-mono text-muted">24 天</span>
            </div>
          </Panel>
        </div>
      </div>

      {/* player drawer */}
      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        size="md"
        title={selected ? `${selected.name} · @${selected.handle}` : '选手资料'}
        description={selected ? `${selected.school} · 第 ${players.findIndex((p) => p.id === selected.id) + 1} 名` : undefined}
        footer={
          selected ? (
            <>
              <Button variant="ghost" onClick={() => setSelected(null)}>关闭</Button>
              <Button variant={following.has(selected.id) ? 'success' : 'primary'} onClick={() => toggleFollow(selected.id, selected.name)}>
                {following.has(selected.id) ? <Check className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
                {following.has(selected.id) ? '已关注' : '关注选手'}
              </Button>
            </>
          ) : null
        }
      >
        {selected && (
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              <Avatar name={selected.name} hue={selected.hue} size="xl" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-[16px] font-semibold text-ink">{selected.name}</span>
                  <span className="rounded border px-1.5 py-0.5 font-mono text-[9px]" style={{ color: tierOf(selected.rating).tier.color, borderColor: `${tierOf(selected.rating).tier.color}35`, background: `${tierOf(selected.rating).tier.color}10` }}>
                    {tierOf(selected.rating).tier.cn}
                  </span>
                </div>
                <div className="mt-0.5 font-mono text-[10px] text-faint">@{selected.handle}</div>
                <div className="mt-1 text-[11px] text-muted">{selected.school}</div>
              </div>
              <RankSigil rating={selected.rating} size={68} />
            </div>

            <div className="grid grid-cols-2 gap-2">
              {[
                { l: '当前 Rating', v: fmtNum(selected.rating) },
                { l: '最高 Rating', v: fmtNum(selected.maxRating ?? selected.rating) },
                { l: '累计 AC', v: fmtNum(selected.solved) },
                { l: '连续签到', v: `${selected.streak} 天` },
                { l: '参赛场次', v: `${selected.contests ?? 0} 场` },
                { l: '本周增分', v: `${selected.weeklyGain >= 0 ? '+' : ''}${selected.weeklyGain}` },
              ].map((s) => (
                <div key={s.l} className="rounded-xl border border-line bg-ghost p-2.5">
                  <div className="font-display text-[15px] font-semibold text-ink">{s.v}</div>
                  <div className="mt-0.5 text-[9px] text-faint">{s.l}</div>
                </div>
              ))}
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="mono-label">ABILITY PROFILE</span>
                <span className="font-mono text-[8.5px] text-faint">SIMULATED</span>
              </div>
              <div className="rounded-xl border border-line bg-white/[0.015] p-2">
                <AbilityRadar
                  data={userAbility.map((a, i) => ({
                    ...a,
                    score: clamp(Math.round(a.score + (selected.rating - currentUser.rating) / 45 + ((selected.hue * (i + 3)) % 9) - 4), 42, 99),
                  }))}
                  height={210}
                  compare={false}
                />
              </div>
            </div>

            <div>
              <div className="mono-label mb-2">HONORS</div>
              <div className="flex flex-wrap gap-1.5">
                {['Div.1 选手', `全球前 ${Math.max(1, players.findIndex((p) => p.id === selected.id) + 1)}`, '连续 30 天', '赛季 MVP'].map((h) => (
                  <span key={h} className="rounded-md border border-amber/20 bg-amber/[0.06] px-2 py-0.5 text-[9px] text-amber/90">{h}</span>
                ))}
              </div>
            </div>
          </div>
        )}
      </Drawer>

      <div className="mt-4 flex items-center justify-between border-t border-line pt-4 text-[9px] text-faint">
        <span className="font-mono uppercase tracking-[0.16em]">LEAGUE TABLES · SEASON 2025–26</span>
        <span className="flex items-center gap-1"><Sparkline values={[3, 5, 4, 7, 6, 9, 8]} color="#00D9FF" width={40} height={14} /> 排名数据为模拟</span>
      </div>
    </div>
  )
}