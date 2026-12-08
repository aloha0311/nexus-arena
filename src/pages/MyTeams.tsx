import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, Check, Copy, Crown, Inbox, LogOut, Plus, Send, UserMinus, Users, UserPlus } from 'lucide-react'
import { useApp } from '../lib/store'
import type { CompetitionTeam } from '../lib/types'
import { PageHeader, Panel, EmptyState } from '../components/ui/Panel'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Input, Field, Textarea } from '../components/ui/Form'
import { Modal } from '../components/ui/Overlay'
import { Avatar } from '../components/ui/Avatar'
import { Tabs } from '../components/ui/Tabs'

export function MyTeams() {
  const { user, teams, contests, teamApplications, createTeam, joinTeam, applyToTeam, toast } = useApp()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const view = params.get('view') === 'mine' ? 'mine' : 'square'
  const targetContestId = params.get('contest')
  const targetContest = contests.find((contest) => contest.id === targetContestId)
  const changeView = (next: 'square' | 'mine') => setParams(next === 'mine' ? { view: 'mine' } : {}, { replace: true })
  const [createOpen, setCreateOpen] = useState(false)
  const [joinOpen, setJoinOpen] = useState(false)
  const [applyOpen, setApplyOpen] = useState(false)
  const [applyTeamId, setApplyTeamId] = useState('')
  const [contestId, setContestId] = useState(params.get('contest') ?? '')
  const [teamName, setTeamName] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [applyContact, setApplyContact] = useState(user.email || user.phone || '')
  const [applyExpertise, setApplyExpertise] = useState('')
  const [applyMessage, setApplyMessage] = useState('')
  const [recruitNote, setRecruitNote] = useState('')
  const [visibility, setVisibility] = useState<'public' | 'private'>('public')
  const [guidanceTeacher, setGuidanceTeacher] = useState('')

  const myTeams = teams.filter((team) => team.members.some((member) => member.playerId === user.id))
  const pendingApplications = teamApplications.filter((application) => application.applicantId === user.id && application.status === 'pending')

  const submitCreate = () => {
    const team = createTeam(contestId, teamName, { visibility, guidanceTeacher, recruitNote })
    if (!team) return
    setCreateOpen(false); setContestId(''); setTeamName(''); setRecruitNote(''); setGuidanceTeacher(''); setVisibility('public')
    changeView('mine')
  }

  const submitJoin = () => {
    const team = joinTeam(inviteCode)
    if (!team) return
    setJoinOpen(false); setInviteCode('')
    changeView('mine')
  }

  const openApplication = (teamId: string) => {
    setApplyTeamId(teamId)
    setApplyContact(user.email || user.phone || '')
    setApplyExpertise('')
    setApplyMessage('')
    setApplyOpen(true)
  }

  const submitApplication = () => {
    if (!applyTeamId || !applyContact.trim() || !applyExpertise.trim()) return
    const application = applyToTeam(applyTeamId, { contact: applyContact, expertise: applyExpertise, message: applyMessage })
    if (!application) return
    setApplyOpen(false)
    setApplyTeamId('')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="组队与队伍"
        title={view === 'square' ? '组队广场' : '我的队伍'}
        description={view === 'square' ? targetContest ? `为「${targetContest.title}」寻找队友，或创建自己的队伍。` : '寻找一起参赛的队友，或发布自己的招募要求。' : '查看队伍成员、邀请码和团队赛报名进度。'}
        actions={<><Button variant="secondary" onClick={() => setJoinOpen(true)}><UserPlus className="h-4 w-4" />邀请码加入</Button><Button variant="primary" onClick={() => setCreateOpen(true)}><Plus className="h-4 w-4" />创建队伍</Button></>}
      />
      <Tabs tabs={[{ key: 'square', label: '组队广场' }, { key: 'mine', label: '我的队伍', count: myTeams.length }]} value={view} onChange={changeView} />
      {view === 'square' && targetContest && <button type="button" onClick={() => setParams({}, { replace: true })} className="text-[11px] text-brand-300 hover:text-ink">查看全部赛事的招募 →</button>}
      {view === 'mine' && pendingApplications.length > 0 && (
        <Panel className="p-4">
          <div className="flex items-center gap-2 text-[12px] font-medium text-ink"><Inbox className="h-4 w-4 text-brand-300" /> 已提交的入队申请</div>
          <div className="mt-3 space-y-2">
            {pendingApplications.map((application) => {
              const team = teams.find((item) => item.id === application.teamId)
              return <div key={application.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-ghost px-3 py-2.5"><div><div className="text-[11.5px] text-ink">{team?.name ?? '队伍'}</div><div className="mt-0.5 text-[10px] text-faint">擅长 {application.expertise} · 等待队长处理</div></div><Badge tone="amber">审核中</Badge></div>
            })}
          </div>
        </Panel>
      )}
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
            <p className="mt-1 text-[11px] text-muted">没有邀请码时，可以提交申请信息，等队长审核后加入。</p>
          </div>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {teams.filter((team) => (!targetContestId || team.contestId === targetContestId) && (team.visibility ?? 'public') === 'public' && team.members.length < (contests.find((c) => c.id === team.contestId)?.teamMax ?? 3) && !registrationOfTeam(team)).map((team) => {
            const contest = contests.find((c) => c.id === team.contestId)
            const max = contest?.teamMax ?? contest?.teamSize ?? 3
            const mine = team.members.some((member) => member.playerId === user.id)
            return (
              <Panel key={team.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div><div className="flex items-center gap-2"><h3 className="text-[13px] font-semibold text-ink">{team.name}</h3><Badge tone="brand">{mine ? '我的招募' : '招募中'}</Badge></div><div className="mt-1 text-[11px] text-muted">{contest?.title}</div></div>
                  <Badge tone="neutral">{team.members.length}/{max} 人</Badge>
                </div>
                {team.recruitNote && <p className="mt-2 text-[10.5px] leading-5 text-muted">{team.recruitNote}</p>}
                {team.guidanceTeacher && <div className="mt-2 text-[10.5px] text-muted">指导老师：{team.guidanceTeacher}</div>}
                <div className="mt-3 text-[10px] text-faint">还差 {Math.max(0, max - team.members.length)} 人 · 队长 {team.members.find((x) => x.role === 'leader')?.name}</div>
                <div className="mt-3 flex gap-2">
                  {mine ? <Button size="sm" variant="primary" className="flex-1" onClick={() => changeView('mine')}>管理队伍</Button> : pendingApplications.some((application) => application.teamId === team.id) ? <Button size="sm" variant="secondary" className="flex-1" disabled><Check className="h-3.5 w-3.5" /> 等待队长处理</Button> : <Button size="sm" variant="primary" className="flex-1" onClick={() => openApplication(team.id)}><Send className="h-3.5 w-3.5" /> 申请加入</Button>}
                  <Button size="sm" variant="secondary" className="flex-1" onClick={() => navigate('/contests/' + team.contestId)}>赛事详情</Button>
                </div>
              </Panel>
            )
          })}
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
          <Field label="队伍可见性" hint="公开队伍展示在组队广场；私有队伍只能通过邀请码加入。"><select className="input" value={visibility} onChange={(e) => setVisibility(e.target.value as 'public' | 'private')}><option value="public">公开 · 允许在组队广场发现</option><option value="private">私有 · 仅邀请码加入</option></select></Field>
          <Field label="指导老师（选填）"><Input value={guidanceTeacher} onChange={(e) => setGuidanceTeacher(e.target.value)} placeholder="例如：王老师" maxLength={30} /></Field>
          <Field label="招募要求" hint="例如：希望有图论基础、周末可一起训练"><Input value={recruitNote} onChange={(e) => setRecruitNote(e.target.value)} placeholder="填写想找的队员要求" maxLength={80} /></Field>
        </div>
      </Modal>

      <Modal open={joinOpen} onClose={() => setJoinOpen(false)} title="邀请码加入" description="已有队长提供的邀请码时，直接加入队伍。" footer={<><Button variant="ghost" onClick={() => setJoinOpen(false)}>取消</Button><Button variant="primary" onClick={submitJoin} disabled={!inviteCode.trim()}><Check className="h-4 w-4" /> 使用邀请码加入</Button></>}>
        <Field label="邀请码" required hint="邀请码由队长分享，提交后无需再次审核。"><Input value={inviteCode} onChange={(e) => setInviteCode(e.target.value.toUpperCase())} placeholder="输入邀请码" maxLength={8} /></Field>
      </Modal>

      <Modal open={applyOpen} onClose={() => setApplyOpen(false)} title="申请加入队伍" description={teams.find((team) => team.id === applyTeamId) ? `向「${teams.find((team) => team.id === applyTeamId)?.name}」队长提交申请。` : '填写申请信息，提交后由队长处理。'} footer={<><Button variant="ghost" onClick={() => setApplyOpen(false)}>取消</Button><Button variant="primary" onClick={submitApplication} disabled={!applyContact.trim() || !applyExpertise.trim()}><Send className="h-4 w-4" /> 提交申请</Button></>}>
        <div className="space-y-4">
          <div className="flex items-center gap-3 rounded-xl border border-line bg-ghost p-3">
            <Avatar name={user.name} size="sm" id={user.id} />
            <div className="min-w-0 flex-1">
              <div className="truncate text-[12px] font-medium text-ink">{user.name}</div>
              <div className="mt-0.5 truncate font-mono text-[9.5px] text-faint">@{user.handle} · {user.school}</div>
            </div>
            <Badge tone="neutral">申请人</Badge>
          </div>
          <Field label="联系方式" required hint="填写邮箱或其他可联系到你的方式。"><Input value={applyContact} onChange={(event) => setApplyContact(event.target.value)} placeholder="例如：name@example.com" maxLength={80} /></Field>
          <Field label="擅长方向" required hint="例如：图论、动态规划、数据结构。"><Input value={applyExpertise} onChange={(event) => setApplyExpertise(event.target.value)} placeholder="你希望为队伍带来什么能力" maxLength={40} /></Field>
          <Field label="申请说明（选填）"><Textarea value={applyMessage} onChange={(event) => setApplyMessage(event.target.value)} placeholder="介绍比赛经历、可训练时间或希望承担的题目方向" maxLength={240} className="min-h-[100px]" /></Field>
        </div>
      </Modal>

    </div>
  )
}

const registrationOfTeam = (team: CompetitionTeam) => team.status === 'submitted' || team.status === 'locked'

function TeamCard({ team }: { team: CompetitionTeam }) {
  const navigate = useNavigate()
  const { user, contests, registrationOf, teamApplications, leaveTeam, removeTeamMember, transferCaptain, disbandTeam, updateTeamDetails, reviewTeamApplication } = useApp()
  const [editOpen, setEditOpen] = useState(false)
  const [editVisibility, setEditVisibility] = useState<'public' | 'private'>(team.visibility ?? 'public')
  const [editTeacher, setEditTeacher] = useState(team.guidanceTeacher ?? '')
  const contest = contests.find((c) => c.id === team.contestId)
  const registration = registrationOf(team.contestId)
  const isLeader = team.leaderId === user.id
  const min = contest?.teamMin ?? contest?.teamSize ?? 1
  const max = contest?.teamMax ?? contest?.teamSize ?? 3
  const closed = contest ? Date.now() > contest.registerBy : false
  const submitted = registration && ['pending', 'approved', 'completed'].includes(registration.status)
  const applications = teamApplications.filter((application) => application.teamId === team.id && application.status === 'pending')

  return (
    <Panel className="p-5">
      <div className="flex flex-col gap-3 border-b border-line pb-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2"><h2 className="text-[16px] font-semibold text-ink">{team.name}</h2>{isLeader ? <Badge tone="brand">队长</Badge> : <Badge tone="neutral">队员</Badge>}<Badge tone="neutral">{(team.visibility ?? 'public') === 'public' ? '公开' : '私有'}</Badge>{submitted ? <Badge tone={registration.status === 'pending' ? 'amber' : 'green'}>{registration.status === 'pending' ? '报名审核中' : '已提交报名'}</Badge> : <Badge tone="neutral">组队中</Badge>}</div>
          <Link to={`/contests/${team.contestId}`} className="mt-1 block text-[12px] text-muted hover:text-brand-300">{contest?.title ?? team.contestId}</Link>
          <div className="mt-1 text-[11px] text-muted">指导老师：{team.guidanceTeacher || '未设置'}</div>
        </div>
        <div className="flex flex-wrap gap-2"><Button size="sm" variant="ghost" onClick={() => navigate(`/contests/${team.contestId}`)}>查看赛事 <ArrowRight className="h-3.5 w-3.5" /></Button>{isLeader && <><Button size="sm" variant="secondary" onClick={() => setEditOpen(true)}>队伍设置</Button><Button size="sm" variant="secondary" onClick={() => copyTeamCode(team.inviteCode)}><Copy className="h-3.5 w-3.5" /> {team.inviteCode}</Button></>}</div>
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_250px]">
        <div>
          <div className="mb-2 flex items-center justify-between"><span className="text-[12px] font-medium text-ink">成员 · {team.members.length}/{max}</span><span className="text-[10px] text-faint">报名要求 {min}–{max} 人</span></div>
          <div className="space-y-2">{team.members.map((member) => (
            <div key={member.playerId} className="flex items-center gap-2.5 rounded-lg border border-line bg-ghost px-3 py-2">
              <Avatar name={member.name} size="xs" id={member.playerId} /><div className="min-w-0 flex-1"><div className="flex items-center gap-1.5 text-[11.5px] text-ink">{member.name}{member.role === 'leader' && <Crown className="h-3 w-3 text-amber" />}</div><div className="text-[9px] text-faint">{member.school}</div></div>
              {isLeader && member.playerId !== user.id && <><button onClick={() => { if (window.confirm(`确认将「${team.name}」队长移交给 ${member.name}？`)) transferCaptain(team.id, member.playerId) }} className="text-[10px] text-faint hover:text-brand-300">移交队长</button>{!submitted && <button onClick={() => removeTeamMember(team.id, member.playerId)} className="text-faint hover:text-rose" aria-label="移除队员"><UserMinus className="h-3.5 w-3.5" /></button>}</>}
            </div>
          ))}</div>
        </div>
        <div className="rounded-xl border border-line bg-ghost p-3.5">
          <div className="text-[11px] font-medium text-ink">报名状态</div>
          <p className="mt-2 text-[11px] leading-5 text-muted">{submitted ? registration.status === 'pending' ? '已由队长提交，等待老师审核。审核结果会通过消息通知全队。' : '报名已通过，开赛前会收到提醒。' : team.members.length < min ? `还差 ${min - team.members.length} 人，人数满足后才能提交报名。` : isLeader ? '人数已满足，可以提交团队报名。' : '等待队长提交团队报名。'}</p>
          <div className="mt-3 space-y-2">{isLeader && !submitted && <Button size="sm" variant="primary" className="w-full" disabled={closed || team.members.length < min || team.members.length > max} onClick={() => navigate(`/contests/${team.contestId}?register=1`)}>提交团队报名</Button>}{!isLeader && !submitted && <Button size="sm" variant="secondary" className="w-full" disabled={closed} onClick={() => leaveTeam(team.id)}><LogOut className="h-3.5 w-3.5" />退出队伍</Button>}{isLeader && !submitted && <Button size="sm" variant="ghost" className="w-full text-rose" disabled={closed} onClick={() => { if (confirm('确认解散队伍？')) disbandTeam(team.id) }}>解散队伍</Button>}</div>
        </div>
      </div>
      {isLeader && applications.length > 0 && (
        <div className="mt-4 rounded-xl border border-brand/15 bg-brand/[0.035] p-3.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-[12px] font-medium text-ink"><Inbox className="h-4 w-4 text-brand-300" /> 入队申请</div>
            <Badge tone="amber">{applications.length} 条待处理</Badge>
          </div>
          <div className="mt-3 space-y-2">
            {applications.map((application) => (
              <div key={application.id} className="rounded-lg border border-line bg-surface px-3 py-2.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="text-[11.5px] font-medium text-ink">{application.name} <span className="ml-1 font-mono text-[9px] font-normal text-faint">@{application.handle}</span></div>
                    <div className="mt-0.5 text-[10px] text-muted">{application.school} · 擅长 {application.expertise}</div>
                    {application.message && <p className="mt-1 text-[10.5px] leading-5 text-muted">{application.message}</p>}
                    <div className="mt-1 text-[9.5px] text-faint">联系方式：{application.contact}</div>
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    <Button size="sm" variant="primary" onClick={() => reviewTeamApplication(application.id, 'approved')}><Check className="h-3.5 w-3.5" /> 通过</Button>
                    <Button size="sm" variant="ghost" onClick={() => reviewTeamApplication(application.id, 'rejected')}>拒绝</Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      {registration?.rejectReason && <div className="mt-3 rounded-lg border border-rose/20 bg-rose/[0.05] px-3 py-2 text-[11px] text-rose">驳回原因：{registration.rejectReason}</div>}
      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="队伍设置" footer={<><Button variant="ghost" onClick={() => setEditOpen(false)}>取消</Button><Button variant="primary" onClick={() => { if (updateTeamDetails(team.id, { visibility: editVisibility, guidanceTeacher: editTeacher })) setEditOpen(false) }}>保存</Button></>}>
        <div className="space-y-4"><Field label="队伍可见性" hint="私有队伍不会出现在组队广场，仍可通过邀请码加入。"><select className="input" value={editVisibility} onChange={(event) => setEditVisibility(event.target.value as 'public' | 'private')}><option value="public">公开</option><option value="private">私有</option></select></Field><Field label="指导老师（选填）"><Input value={editTeacher} onChange={(event) => setEditTeacher(event.target.value)} maxLength={30} placeholder="未设置" /></Field></div>
      </Modal>
    </Panel>
  )
}

function copyTeamCode(code: string) { navigator.clipboard?.writeText(code) }
