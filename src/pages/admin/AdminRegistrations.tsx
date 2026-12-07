import { Link } from 'react-router-dom'
import { ClipboardList } from 'lucide-react'
import { useApp } from '../../lib/store'
import { PageHeader, Panel } from '../../components/ui/Panel'
import { Button } from '../../components/ui/Button'

/**
 * 兼容旧入口：一期将报名审核整合进赛事详情。
 * 这里列出所有待审核报名，并跳转到对应赛事的报名管理区域。
 */
export function AdminRegistrations() {
  const { adminRegistrations, can, visibleContestsFor, teacher } = useApp()
  // 只汇总当前身份有报名审核权限的赛事，避免越权查看
  const visibleIds = new Set(visibleContestsFor(teacher.id).map((c) => c.id))
  const pending = adminRegistrations.filter(
    (r) => r.status === '待审核' && visibleIds.has(r.contestId) && can('contest.review', { contestId: r.contestId }),
  )
  const groups = Array.from(new Set(pending.map((r) => r.contestId)))

  return (
    <div>
      <PageHeader
        eyebrow="报名管理"
        title="待审核报名汇总"
        description="报名审核已整合进赛事详情。这里按赛事汇总待审核记录，点击进入对应赛事处理。"
      />
      <div className="space-y-3">
        {groups.map((contestId) => {
          const rows = pending.filter((r) => r.contestId === contestId)
          return (
            <Panel key={contestId} className="flex flex-wrap items-center gap-3 p-4">
              <ClipboardList className="h-4 w-4 text-amber" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[12.5px] font-medium text-ink">{rows[0].contestTitle}</div>
                <div className="mt-0.5 text-[10.5px] text-faint">
                  {rows.filter((r) => r.registrationType === 'team').length} 条队伍报名 · {rows.filter((r) => r.registrationType !== 'team').length} 条个人报名
                </div>
              </div>
              <span className="rounded-md border border-amber/25 bg-amber/[0.08] px-2 py-0.5 text-[11px] text-amber">{rows.length} 待审核</span>
              <Link to={`/admin/contests/${contestId}?panel=registrations`}>
                <Button variant="primary" size="sm" className="h-8">处理报名</Button>
              </Link>
            </Panel>
          )
        })}
        {groups.length === 0 && (
          <Panel className="p-8 text-center text-[11.5px] text-faint">
            {can('contest.review') ? '当前没有待审核报名。' : '你没有报名审核权限，暂无可处理的报名。'}
          </Panel>
        )}
      </div>
    </div>
  )
}
