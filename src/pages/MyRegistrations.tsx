import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertCircle, ArrowRight, CheckCircle2, ClipboardList, Clock3, RotateCcw, XCircle } from 'lucide-react'
import { useApp } from '../lib/store'
import type { Registration, RegistrationStatus } from '../lib/types'
import { cn, fmtDateTime, relTime } from '../lib/utils'
import { PageHeader, Panel, EmptyState } from '../components/ui/Panel'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'

const labels: Record<RegistrationStatus, { label: string; tone: 'amber' | 'green' | 'rose' | 'neutral' | 'brand' }> = {
  pending: { label: '待审核', tone: 'amber' },
  approved: { label: '已通过', tone: 'green' },
  rejected: { label: '已驳回', tone: 'rose' },
  withdrawn: { label: '已撤回', tone: 'neutral' },
  completed: { label: '已完赛', tone: 'brand' },
}

export function MyRegistrations() {
  const { registrations, contests, withdrawRegistration, toast } = useApp()
  const navigate = useNavigate()
  const rows = Object.values(registrations).sort((a, b) => b.updatedAt - a.updatedAt)
  const [filter, setFilter] = useState<'all' | RegistrationStatus>('all')
  const visibleRows = filter === 'all' ? rows : rows.filter((row) => row.status === filter)
  const counts = {
    pending: rows.filter((r) => r.status === 'pending').length,
    approved: rows.filter((r) => r.status === 'approved').length,
    rejected: rows.filter((r) => r.status === 'rejected').length,
  }

  const handleWithdraw = (record: Registration) => {
    if (!window.confirm(`确认撤回「${record.contestTitle}」的报名吗？`)) return
    withdrawRegistration(record.contestId)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="MY REGISTRATIONS"
        title="我的报名"
        description="这里统一展示个人报名和队长提交的团队报名。审核结果、撤回和重报都会同步到赛事详情。"
        actions={<Button variant="primary" onClick={() => navigate('/contests')}>去发现赛事 <ArrowRight className="h-4 w-4" /></Button>}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { key: 'rejected' as const, label: '需处理', value: counts.rejected, tone: 'text-rose' },
          { key: 'pending' as const, label: '待审核', value: counts.pending, tone: 'text-amber' },
          { key: 'approved' as const, label: '已通过', value: counts.approved, tone: 'text-green' },
          { key: 'all' as const, label: '全部报名', value: rows.length, tone: 'text-ink' },
        ].map((item) => (
          <button key={item.label} onClick={() => setFilter(item.key)} className={cn('panel p-4 text-left transition hover:border-brand/30', filter === item.key && 'border-brand/40 bg-brand/[0.05]')}>
            <div className="mono-label">{item.label}</div><div className={cn('mt-2 font-display text-[28px] font-semibold', item.tone)}>{item.value}</div>
          </button>
        ))}
      </div>

      {visibleRows.length === 0 ? (
        <Panel className="p-5">
          <EmptyState icon={<ClipboardList className="h-5 w-5" />} title="还没有报名记录" description="从竞赛中心选择一场开放报名的赛事。" action={<Button variant="primary" onClick={() => navigate('/contests')}>去发现赛事</Button>} />
        </Panel>
      ) : (
        <div className="space-y-3">
          {visibleRows.map((record) => {
            const contest = contests.find((c) => c.id === record.contestId)
            const meta = labels[record.status]
            const closed = contest ? Date.now() > contest.registerBy : true
            return (
              <Panel key={record.id} className="p-4 sm:p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-ghost text-brand-300"><ClipboardList className="h-4 w-4" /></div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link to={`/contests/${record.contestId}`} className="text-[14px] font-semibold text-ink hover:text-brand-300">{record.contestTitle}</Link>
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                      <Badge tone="neutral">{record.type === 'team' ? '团队赛' : '个人赛'}</Badge>
                    </div>
                    <div className="mt-2 grid gap-x-5 gap-y-1 text-[11px] text-faint sm:grid-cols-2">
                      <span>提交时间：{fmtDateTime(record.at)}</span>
                      <span>报名方式：{record.reviewMode === 'manual' ? '需审核' : '直接报名'}</span>
                      {record.teamName && <span>队伍：{record.teamName}</span>}
                      {record.profile.studentNo && <span>学号：{record.profile.studentNo}</span>}
                    </div>
                    {record.status === 'rejected' && (
                      <div className="mt-3 flex gap-2 rounded-lg border border-rose/20 bg-rose/[0.05] px-3 py-2 text-[11px] leading-5 text-rose"><AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />{record.rejectReason || '审核未通过，请修改资料后重新提交。'}</div>
                    )}
                    {record.status === 'withdrawn' && <div className="mt-3 flex items-center gap-2 text-[11px] text-faint"><RotateCcw className="h-3.5 w-3.5" />报名已撤回{closed ? '，报名已截止。' : '，截止前可重新报名。'}</div>}
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col sm:items-stretch">
                    {record.status === 'pending' && <Button size="sm" variant="secondary" disabled={closed} onClick={() => handleWithdraw(record)}>撤回报名</Button>}
                    {record.status === 'approved' && <Button size="sm" variant="secondary" disabled={closed} onClick={() => handleWithdraw(record)}>撤回报名</Button>}
                    {(record.status === 'rejected' || record.status === 'withdrawn') && <Button size="sm" variant="primary" disabled={closed} onClick={() => navigate(`/contests/${record.contestId}?register=1`)}>{record.status === 'rejected' ? '修改并重报' : '重新报名'}</Button>}
                    <Button size="sm" variant="ghost" onClick={() => navigate(`/contests/${record.contestId}`)}>查看赛事 <ArrowRight className="h-3.5 w-3.5" /></Button>
                  </div>
                </div>
              </Panel>
            )
          })}
        </div>
      )}
      <p className="flex items-center gap-1.5 text-[10px] text-faint"><Clock3 className="h-3 w-3" />报名状态保存在本地演示数据中；截止后报名操作会锁定。</p>
    </div>
  )
}
