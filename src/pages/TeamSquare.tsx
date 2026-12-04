import { Link } from 'react-router-dom'
import { ArrowRight, Search, Users, UserPlus } from 'lucide-react'
import { useApp } from '../lib/store'
import { fmtDate, fmtTime } from '../lib/utils'
import { PageHeader, Panel } from '../components/ui/Panel'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'

export function TeamSquare() {
  const { teams, contests } = useApp()
  const recruiting = teams.filter((team) => {
    const contest = contests.find((c) => c.id === team.contestId)
    return contest && Date.now() <= contest.registerBy && team.members.length < (contest.teamMax ?? contest.teamSize ?? 3)
  })

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="TEAM SQUARE" title="组队广场" description="发现正在招募的团队赛队伍。一期通过邀请码和队伍申请完成组队，不提供实时聊天。" actions={<Link to="/my-teams"><Button variant="primary"><Users className="h-4 w-4" />管理我的队伍</Button></Link>} />
      <Panel className="p-4">
        <div className="flex items-center gap-2 rounded-lg border border-line bg-ghost px-3 py-2 text-[11px] text-faint"><Search className="h-3.5 w-3.5" />可按赛事、队伍和学校筛选；申请入口需教师端提供招募审批契约。</div>
      </Panel>
      {recruiting.length === 0 ? (
        <Panel className="p-10 text-center"><Users className="mx-auto h-6 w-6 text-faint" /><div className="mt-3 text-sm text-ink">暂无公开招募队伍</div><p className="mt-1 text-[11px] text-faint">你可以在「我的队伍」创建队伍并分享邀请码。</p></Panel>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {recruiting.map((team) => {
            const contest = contests.find((c) => c.id === team.contestId)
            const max = contest?.teamMax ?? contest?.teamSize ?? 3
            return (
              <Panel key={team.id} className="p-4">
                <div className="flex items-start justify-between gap-3"><div><div className="flex items-center gap-2"><h2 className="text-[14px] font-semibold text-ink">{team.name}</h2><Badge tone="brand">招募中</Badge></div><div className="mt-1 text-[11px] text-muted">{contest?.title}</div></div><Badge tone="neutral">{team.members.length}/{max} 人</Badge></div>
                <div className="mt-3 flex flex-wrap gap-2 text-[10px] text-faint"><span>缺 {Math.max(0, max - team.members.length)} 人</span>{contest && <span>报名截止 {fmtDate(contest.registerBy)} {fmtTime(contest.registerBy)}</span>}<span>队长 @{team.members.find((m) => m.role === 'leader')?.handle}</span></div>
                <div className="mt-3 flex gap-2"><Link to="/my-teams" className="flex-1"><Button size="sm" variant="primary" className="w-full"><UserPlus className="h-3.5 w-3.5" />申请加入</Button></Link><Link to={`/contests/${team.contestId}`} className="flex-1"><Button size="sm" variant="secondary" className="w-full">赛事详情 <ArrowRight className="h-3.5 w-3.5" /></Button></Link></div>
              </Panel>
            )
          })}
        </div>
      )}
    </div>
  )
}
