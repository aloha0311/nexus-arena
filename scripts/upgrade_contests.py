from pathlib import Path

p = Path('src/pages/Contests.tsx')
s = p.read_text(encoding='utf-8')

s = s.replace("import { Link } from 'react-router-dom'", "import { Link, useNavigate } from 'react-router-dom'")
s = s.replace("import { Badge } from '../components/ui/Badge'", "import { Badge, ContestStatusBadge, DifficultyBadge } from '../components/ui/Badge'")
s = s.replace("import { ContestCard } from '../components/shared/ContestCard'", "import { ContestCard } from '../components/shared/ContestCard'\nimport { ContestCover } from '../components/shared/ContestCover'\nimport { Countdown, CountdownCells } from '../components/ui/Countdown'\nimport { Avatar } from '../components/ui/Avatar'\nimport { getScoreboard, players } from '../lib/data'")
s = s.replace("  CalendarClock,\n  Plus,", "  CalendarClock,\n  Crown,\n  Plus,")
s = s.replace("const { contests, registrations } = useApp()", "const { contests, registrations, role, isRegistered } = useApp()\n  const navigate = useNavigate()")

s = s.replace(
"  const myCount = Object.keys(registrations).length",
"""  const myCount = Object.keys(registrations).length
  const liveContests = contests.filter((c) => contestStatusOf(c) === 'live')
  const feature = liveContests[0] ?? contests.find((c) => contestStatusOf(c) === 'upcoming') ?? contests[0]
  const featuredUpcoming = contests
    .filter((c) => contestStatusOf(c) === 'upcoming')
    .sort((a, b) => a.startAt - b.startAt)
    .slice(0, 2)
  const endedContests = contests.filter((c) => contestStatusOf(c) === 'ended').slice(0, 5)""")

s = s.replace(
"""            <Link to="/admin/contests">
              <Button variant="secondary">
                <Plus className="h-4 w-4" /> 创建赛事
              </Button>
            </Link>""",
"""            {role === 'admin' && (
              <Link to="/admin/contests">
                <Button variant="secondary">
                  <Plus className="h-4 w-4" /> 创建赛事
                </Button>
              </Link>
            )}""")

feature_block = """      {/* Featured arena */}
      {feature && (
        <div className="mb-5 grid gap-4 xl:grid-cols-12">
          <div className="relative overflow-hidden rounded-2xl border border-line xl:col-span-8">
            <ContestCover cover={feature.cover} code={feature.code} className="min-h-[330px] sm:min-h-[380px]">
              <div className="absolute left-5 top-5 flex flex-wrap items-center gap-2">
                <ContestStatusBadge status={contestStatusOf(feature)} />
                <span className="rounded-md border border-white/10 bg-black/25 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] text-white/60 backdrop-blur">
                  {feature.type === 'team' ? '团队赛' : feature.type === 'university' ? '高校赛' : feature.type === 'ctf' ? 'CTF 攻防' : '个人赛'}
                </span>
                <DifficultyBadge difficulty={feature.difficulty} />
              </div>
              <div className="absolute right-4 top-4 hidden rounded-xl border border-white/15 bg-black/35 px-3 py-2 backdrop-blur-md sm:block">
                <div className="font-mono text-[8px] uppercase tracking-[0.16em] text-white/45">{contestStatusOf(feature) === 'live' ? 'Ends in' : 'Starts in'}</div>
                <Countdown
                  target={contestStatusOf(feature) === 'live' ? feature.endAt : feature.startAt}
                  className="mt-1 block text-[15px] font-semibold text-white"
                  placeholder="已开始"
                />
              </div>
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#080D18] via-[#080D18]/50 to-transparent p-5 pt-20 sm:p-7">
                <div className="font-mono text-[9px] uppercase tracking-[0.2em] text-white/40">Featured arena · {feature.organizer}</div>
                <h2 className="mt-2 max-w-2xl font-display text-[26px] font-semibold leading-tight tracking-[-0.02em] text-white sm:text-[34px]">
                  {feature.title}
                </h2>
                <p className="mt-1 text-[11.5px] text-white/50">{feature.subtitle}</p>
                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[9px] text-white/45">
                  <span className="flex items-center gap-1.5"><CalendarClock className="h-3 w-3" /> {fmtDate(feature.startAt)} {fmtTime(feature.startAt)} – {fmtTime(feature.endAt)}</span>
                  <span className="flex items-center gap-1.5"><Users className="h-3 w-3" /> {fmtNum(feature.participantCount)} 人已报名</span>
                  <span className="flex items-center gap-1.5"><Swords className="h-3 w-3" /> {feature.problemIds.length} 题</span>
                </div>
                <div className="mt-5 flex flex-wrap items-center gap-2">
                  <div className="flex -space-x-2">
                    {players.slice(4, 8).map((player) => <Avatar key={player.id} name={player.name} hue={player.hue} size="xs" className="ring-2 ring-[#080D18]" />)}
                  </div>
                  <span className="mr-3 text-[9.5px] text-white/40">正在关注这场比赛</span>
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => {
                      if (isRegistered(feature.id) && contestStatusOf(feature) === 'live') navigate(`/contests/${feature.id}/arena`)
                      else if (contestStatusOf(feature) === 'ended') navigate(`/contests/${feature.id}`)
                      else navigate(`/contests/${feature.id}?register=1`)
                    }}
                  >
                    {isRegistered(feature.id) && contestStatusOf(feature) === 'live' ? '进入赛场' : contestStatusOf(feature) === 'ended' ? '查看战报' : '立即报名'}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => navigate(`/contests/${feature.id}`)}>赛事详情</Button>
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
                  <div className="absolute inset-0 flex items-center justify-center font-display text-[40px] font-semibold text-white/[0.12]">{contest.code.slice(0, 2)}</div>
                </ContestCover>
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="flex items-center justify-between">
                      <ContestStatusBadge status="upcoming" />
                      <span className="font-mono text-[8px] text-faint">{contest.code}</span>
                    </div>
                    <div className="mt-2.5 text-[12.5px] font-semibold leading-snug text-ink transition group-hover:text-brand-300">{contest.title}</div>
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
            {featuredUpcoming.length < 2 && liveContests[1] && (
              <button onClick={() => navigate(`/contests/${liveContests[1].id}`)} className="group flex flex-1 items-center gap-3 rounded-2xl border border-line bg-card/40 p-4 text-left transition hover:border-brand/30">
                <ContestCover cover={liveContests[1].cover} className="h-12 w-12 shrink-0 rounded-lg">
                  <div className="absolute inset-0 flex items-center justify-center font-mono text-[9px] text-white/60">{liveContests[1].code.slice(0, 2)}</div>
                </ContestCover>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2"><ContestStatusBadge status="live" /><span className="font-mono text-[8px] text-faint">LIVE</span></div>
                  <div className="mt-1.5 truncate text-[11.5px] text-ink">{liveContests[1].title}</div>
                  <CountdownCells target={liveContests[1].endAt} tone="rose" className="mt-2" />
                </div>
              </button>
            )}
            <div className="flex items-center justify-between rounded-xl border border-line bg-ghost px-3 py-2.5">
              <span className="font-mono text-[8px] uppercase tracking-[0.14em] text-faint">Season pulse</span>
              <span className="flex items-center gap-1.5 font-mono text-[9px] text-green"><span className="h-1 w-1 rounded-full bg-green" /> {counts.live + counts.upcoming} arenas ahead</span>
            </div>
          </div>
        </div>
      )}

      {/* Season overview */}"""

anchor = '      {/* Season overview */}'
if anchor not in s:
    raise SystemExit('season anchor missing')
s = s.replace(anchor, feature_block, 1)

ended_block = """      {endedContests.length > 0 && (
        <Panel className="mt-6 overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <div>
              <div className="mono-label">ARCHIVE / RECENT RESULTS</div>
              <div className="mt-1 text-[13px] font-semibold text-ink">历史赛事</div>
            </div>
            <span className="font-mono text-[8.5px] uppercase tracking-[0.14em] text-faint">Final standings</span>
          </div>
          <div className="hidden grid-cols-[minmax(0,1fr)_120px_100px_140px_80px] gap-3 border-b border-line px-4 py-2 md:grid">
            {['赛事', '结束时间', '参赛', '冠军', ''].map((h) => <span key={h} className="table-head">{h}</span>)}
          </div>
          <div className="divide-y divide-line">
            {endedContests.map((contest) => {
              const champion = getScoreboard(contest.id)[0]
              return (
                <button key={contest.id} onClick={() => navigate(`/contests/${contest.id}`)} className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 text-left transition hover:bg-ghost md:grid-cols-[minmax(0,1fr)_120px_100px_140px_80px]">
                  <div className="min-w-0">
                    <div className="truncate text-[11.5px] font-medium text-ink">{contest.title}</div>
                    <div className="mt-0.5 font-mono text-[8px] text-faint">{contest.code} · {contest.organizer}</div>
                  </div>
                  <span className="hidden font-mono text-[9px] text-faint md:block">{fmtDate(contest.endAt)}</span>
                  <span className="hidden font-mono text-[9px] text-muted md:block">{fmtNum(contest.participantCount)}</span>
                  <span className="hidden items-center gap-1.5 md:flex"><Crown className="h-3 w-3 text-amber" /><span className="truncate text-[10px] text-muted">{champion?.name ?? '待定'}</span></span>
                  <span className="flex justify-end"><ArrowRight className="h-3.5 w-3.5 text-faint" /></span>
                </button>
              )
            })}
          </div>
        </Panel>
      )}

      {/* Organizer CTA */}"""

anchor2 = '      {/* Organizer CTA */}'
if anchor2 not in s:
    raise SystemExit('organizer anchor missing')
s = s.replace(anchor2, ended_block, 1)

p.write_text(s, encoding='utf-8')
print('contests upgraded')