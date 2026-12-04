import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, Check, Copy, Crown, LogOut, Plus, UserMinus, Users, UserPlus } from 'lucide-react'
import { useApp } from '../lib/store'
import type { CompetitionTeam } from '../lib/types'
import { fmtDateTime } from '../lib/utils'
import { PageHeader, Panel, EmptyState } from '../components/ui/Panel'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Input, Field } from '../components/ui/Form'
import { Modal } from '../components/ui/Overlay'
import { Avatar } from '../components/ui/Avatar'
import { Tabs } from '../components/ui/Tabs'

const sampleRecruitments = [
  { id: 'sample-1', contestId: 'univ-east-2025', name: '算法研习社', leader: 'entropy', members: 1, max: 3, note: '希望找有图论基础的同学，周中晚上一起训练。' },
  { id: 'sample-2', contestId: 'univ-east-2025', name: '代码先锋队', leader: 'kite', members: 2, max: 3, note: '缺一名熟悉动态规划的同学，比赛前可一起复盘。' },
]

export function MyTeams() {
  const { user, teams, contests, createTeam, joinTeam, leaveTeam, removeTeamMember, transferCaptain, disbandTeam, registrationOf, toast } = useApp()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const view = params.get('view') === 'mine' ? 'mine' : 'square'
  const changeView = (next: 'square' | 'mine') => setParams(next === 'mine' ? { view: 'mine' } : {}, { replace: true })
  const [createOpen, setCreateOpen] = useState(false)
  const [joinOpen, setJoinOpen] = useState(false)
  const [contestId, setContestId] = useState('')
  const [teamName, setTeamName] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [recruitNote, setRecruitNote] = useState('')
  const [publishedRecruitments, setPublishedRecruitments] = useState<{ id: string; contestId: string; name: string; leader: string; members: number; max: number; note: string }[]>([])

  const myTeams = teams.filter((team) => team.members.some((member) => member.playerId === user.id))

  const copyCode = async (code: string) => {
    try { await navigator.clipboard.writeText(code); toast('success', '邀请码已复制', code) } catch { toast('info', '邀请码', code) }
  }

  const submitCreate = () => {
    const team = createTeam(contestId, teamName)
    if (!team) return
    const contest = contests.find((c) => c.id === contestId)
    if (contest) setPublishedRecruitments((prev) => [...prev, { id: 'published-' + Date.now(), contestId, name: team.name, leader: user.handle, members: 1, max: contest.teamMax ?? contest.teamSize ?? 3, note: recruitNote || '新队伍招募中，欢迎志同道合的同学加入。' }])
    setCreateOpen(false); setContestId(''); setTeamName(''); setRecruitNote('')
    changeView('square')
  }

  const submitJoin = () => {
    const team = joinTeam(inviteCode)
    if (!team) return
    setJoinOpen(false); setInviteCode('')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="组队与队伍"
        title={view === 'square' ? '组队广场' : '我的队伍'}
        description={view === 'square' ? '寻找一起参赛的队友，或发布自己的招募要求。' : '查看队伍成员、邀请码和团队赛报名进度。'}
        actions={<><Button variant="secondary" onClick={() => setJoinOpen(true)}><UserPlus className="h-4 w-4" />邀请码加入</Button><Button variant="primary" onClick={() => setCreateOpen(true)}><Plus className="h-4 w-4" />创建队伍</Button></>}
      />
      <Tabs tabs={[{ key: 'square', label: '组队广场' }, { key: 'mine', label: '我的队伍', count: myTeams.length }]} value={view} onChange={changeView} />
      {view === 'mine' && (myTeams.length === 0 ? (
        <Panel className="p-5"><EmptyState icon={<Users className="h-5 w-5" />} title="还没有加入队伍" description="创建一支队伍，或使用队长提供的邀请码加入。" action={<Button variant="primary" onClick={() => setCreateOpen(true)}>创建队伍</Button>} /></Panel>
      ) : (
        <div className="space-y-4">
          {myTeams.map((team) => <TeamCard key={team.id} team={team} />)}
        </div>
      ))}

      {view === 'square' && <section className="space-y-3">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="text-[14px] font-semibold text-ink">正在招募</h2>
            <p className="mt-1 text-[11px] text-muted">找到合适的队伍后，使用队长提供的邀请码加入。</p>
          </div>
          <div className="flex gap-2"><Button variant="secondary" size="sm" onClick={() => setJoinOpen(true)}><UserPlus className="h-3.5 w-3.5" /> 邀请码加入</Button><Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}><Plus className="h-3.5 w-3.5" /> 发布组队</Button></div>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {teams.filter((team) => !team.members.some((member) => member.playerId === user.id) && team.members.length < (contests.find((c) => c.id === team.contestId)?.teamMax ?? 3)).map((team) => {
            const contest = contests.find((c) => c.id === team.contestId)
            const max = contest?.teamMax ?? contest?.teamSize ?? 3
            return (
              <Panel key={team.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div><div className="flex items-center gap-2"><h3 className="text-[13px] font-semibold text-ink">{team.name}</h3><Badge tone="brand">招募中</Badge></div><div className="mt-1 text-[11px] text-muted">{contest?.title}</div></div>
                  <Badge tone="neutral">{team.members.length}/{max} 人</Badge>
                </div>
                <div className="mt-3 text-[10px] text-faint">还差 {Math.max(0, max - team.members.length)} 人 · 队长 {team.members.find((x) => x.role === 'leader')?.name}</div>
                <div className="mt-3 flex gap-2">
                  <Button size="sm" variant="primary" className="flex-1" onClick={() => { setInviteCode(team.inviteCode); setJoinOpen(true) }}><UserPlus className="h-3.5 w-3.5" /> 申请加入</Button>
                  <Button size="sm" variant="secondary" className="flex-1" onClick={() => navigate('/contests/' + team.contestId)}>赛事详情</Button>
                </div>
              </Panel>
            )
          })}
          {sampleRecruitments.map((item) => (
            <Panel key={item.id} className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div><div className="flex items-center gap-2"><h3 className="text-[13px] font-semibold text-ink">{item.name}</h3><Badge tone="brand">招募中</Badge></div><div className="mt-1 text-[11px] text-muted">{contests.find((c) => c.id === item.contestId)?.title}</div></div>
                <Badge tone="neutral">{item.members}/{item.max} 人</Badge>
              </div>
              <p className="mt-2 text-[10.5px] leading-5 text-muted">{item.note}</p>
              <div className="mt-3 flex items-center justify-between"><span className="text-[10px] text-faint">队长 @{item.leader} · 还差 {item.max - item.members} 人</span><Button size="sm" variant="secondary" onClick={() => setJoinOpen(true)}>申请加入</Button></div>
            </Panel>
          ))}
          {publishedRecruitments.map((item) => <Panel key={item.id} className="p-4"><div className="flex items-start justify-between gap-3"><div><div className="flex items-center gap-2"><h3 className="text-[13px] font-semibold text-ink">{item.name}</h3><Badge tone="brand">我的招募</Badge></div><div className="mt-1 text-[11px] text-muted">{contests.find((c) => c.id === item.contestId)?.title}</div></div><Badge tone="neutral">{item.members}/{item.max} 人</Badge></div><p className="mt-2 text-[10.5px] leading-5 text-muted">{item.note}</p><div className="mt-3 text-[10px] text-faint">队长 @{item.leader} · 还差 {item.max - item.members} 人</div></Panel>)}
        </div>
      </section>}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="创建队伍" description="选择团队赛并填写队名，创建后你会成为队长。" footer={<><Button variant="ghost" onClick={() => setCreateOpen(false)}>取消</Button><Button variant="primary" onClick={submitCreate} disabled={!contestId || !teamName.trim()}>创建队伍</Button></>}>
        <div className="space-y-4">
          <Field label="选择赛事" required>
            <select className="input" value={contestId} onChange={(e) => setContestId(e.target.value)}>
              <option value="">请选择团队赛</option>
              {contests.filter((c) => c.type === 'team' && Date.now() <= c.registerBy).map((c) => <option key={c.id} value={c.id}>{c.title} · 每队 {c.teamMin ?? c.teamSize ?? 3}–{c.teamMax ?? c.teamSize ?? 3} 人</option>)}
            </select>
          </Field>
          <Field label="队伍名称" required hint="同一赛事内队伍名称不可重复。"><Input value={teamName} onChange={(e) => setTeamName(e.target.value)} placeholder="例如：交大夜航" maxLength={20} /></Field>
          <Field label="招募要求" hint="例如：希望有图论基础、周末可一起训练"><Input value={recruitNote} onChange={(e) => setRecruitNote(e.target.value)} placeholder="填写想找的队员要求" maxLength={80} /></Field>
        </div>
      </Modal>

      <Modal open={joinOpen} onClose={() => setJoinOpen(false)} title="邀请码加入" description="输入队长提供的 6 位邀请码。" footer={<><Button variant="ghost" onClick={() => setJoinOpen(false)}>取消</Button><Button variant="primary" onClick={submitJoin} disabled={!inviteCode.trim()}>加入队伍</Button></>}>
        <Field label="邀请码" required hint="演示队伍邀请码：SJTU26"><Input value={inviteCode} onChange={(e) => setInviteCode(e.target.value.toUpperCase())} placeholder="例如：SJTU26" maxLength={8} /></Field>
      </Modal>
    </div>
  )
}

function TeamCard({ team }: { team: CompetitionTeam }) {
  const navigate = useNavigate()
  const { user, contests, registrationOf, leaveTeam, removeTeamMember, transferCaptain, disbandTeam, toast } = useApp()
  const contest = contests.find((c) => c.id === team.contestId)
  const registration = registrationOf(team.contestId)
  const isLeader = team.leaderId === user.id
  const min = contest?.teamMin ?? contest?.teamSize ?? 1
  const max = contest?.teamMax ?? contest?.teamSize ?? 3
  const closed = contest ? Date.now() > contest.registerBy : false
  const submitted = registration && ['pending', 'approved', 'completed'].includes(registration.status)

  return (
    <Panel className="p-5">
      <div className="flex flex-col gap-3 border-b border-line pb-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2"><h2 className="text-[16px] font-semibold text-ink">{team.name}</h2>{isLeader ? <Badge tone="brand">队长</Badge> : <Badge tone="neutral">队员</Badge>}{submitted ? <Badge tone={registration.status === 'pending' ? 'amber' : 'green'}>{registration.status === 'pending' ? '报名审核中' : '已提交报名'}</Badge> : <Badge tone="neutral">组队中</Badge>}</div>
          <Link to={`/contests/${team.contestId}`} className="mt-1 block text-[12px] text-muted hover:text-brand-300">{contest?.title ?? team.contestId}</Link>
        </div>
        <div className="flex flex-wrap gap-2"><Button size="sm" variant="ghost" onClick={() => navigateTeam(team, contest?.id)}>查看赛事 <ArrowRight className="h-3.5 w-3.5" /></Button>{isLeader && <Button size="sm" variant="secondary" onClick={() => copyTeamCode(team.inviteCode)}><Copy className="h-3.5 w-3.5" /> {team.inviteCode}</Button>}</div>
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_250px]">
        <div>
          <div className="mb-2 flex items-center justify-between"><span className="text-[12px] font-medium text-ink">成员 · {team.members.length}/{max}</span><span className="text-[10px] text-faint">报名要求 {min}–{max} 人</span></div>
          <div className="space-y-2">{team.members.map((member) => (
            <div key={member.playerId} className="flex items-center gap-2.5 rounded-lg border border-line bg-ghost px-3 py-2">
              <Avatar name={member.name} size="xs" id={member.playerId} /><div className="min-w-0 flex-1"><div className="flex items-center gap-1.5 text-[11.5px] text-ink">{member.name}{member.role === 'leader' && <Crown className="h-3 w-3 text-amber" />}</div><div className="text-[9px] text-faint">{member.school}</div></div>
              {isLeader && member.playerId !== user.id && <><button onClick={() => transferCaptain(team.id, member.playerId)} className="text-[10px] text-faint hover:text-brand-300">设为队长</button>{!submitted && <button onClick={() => removeTeamMember(team.id, member.playerId)} className="text-faint hover:text-rose" aria-label="移除队员"><UserMinus className="h-3.5 w-3.5" /></button>}</>}
            </div>
          ))}</div>
        </div>
        <div className="rounded-xl border border-line bg-ghost p-3.5">
          <div className="text-[11px] font-medium text-ink">报名状态</div>
          <p className="mt-2 text-[11px] leading-5 text-muted">{submitted ? registration.status === 'pending' ? '已由队长提交，等待老师审核。审核结果会通过消息通知全队。' : '报名已通过，开赛前会收到提醒。' : team.members.length < min ? `还差 ${min - team.members.length} 人，人数满足后才能提交报名。` : isLeader ? '人数已满足，可以提交团队报名。' : '等待队长提交团队报名。'}</p>
          <div className="mt-3 space-y-2">{isLeader && !submitted && <Button size="sm" variant="primary" className="w-full" disabled={closed || team.members.length < min || team.members.length > max} onClick={() => navigate(`/contests/${team.contestId}?register=1`)}>提交团队报名</Button>}{!isLeader && !submitted && <Button size="sm" variant="secondary" className="w-full" disabled={closed} onClick={() => leaveTeam(team.id)}><LogOut className="h-3.5 w-3.5" />退出队伍</Button>}{isLeader && !submitted && <Button size="sm" variant="ghost" className="w-full text-rose" disabled={closed} onClick={() => { if (confirm('确认解散队伍？')) disbandTeam(team.id) }}>解散队伍</Button>}</div>
        </div>
      </div>
      {registration?.rejectReason && <div className="mt-3 rounded-lg border border-rose/20 bg-rose/[0.05] px-3 py-2 text-[11px] text-rose">驳回原因：{registration.rejectReason}</div>}
    </Panel>
  )
}

function copyTeamCode(code: string) { navigator.clipboard?.writeText(code) }
function navigateTeam(team: CompetitionTeam, contestId?: string) { window.location.assign(`/contests/${contestId ?? team.contestId}`) }
