import { Link } from 'react-router-dom'
import { Bell, CheckCheck, ClipboardCheck, Megaphone, Users, ArrowRight } from 'lucide-react'
import { useApp } from '../lib/store'
import { cn, relTime } from '../lib/utils'
import { PageHeader, Panel, EmptyState } from '../components/ui/Panel'
import { Button } from '../components/ui/Button'

const iconOf = { registration: ClipboardCheck, team: Users, contest: Megaphone, system: Bell }

export function Messages() {
  const { notifications, markAllNotificationsRead, markNotificationRead } = useApp()
  const unread = notifications.filter((n) => !n.read).length

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="MESSAGE CENTER" title="消息中心" description="审核结果、开赛提醒、组队变化和赛事公告会在这里汇总。" actions={<Button variant="secondary" disabled={unread === 0} onClick={markAllNotificationsRead}><CheckCheck className="h-4 w-4" />全部已读</Button>} />
      <Panel className="p-4"><div className="text-[11px] text-muted">未读消息 <span className="font-mono text-ink">{unread}</span> 条</div></Panel>
      {notifications.length === 0 ? <Panel className="p-5"><EmptyState icon={<Bell className="h-5 w-5" />} title="暂无消息" description="报名审核、队伍变化和新赛事公告会出现在这里。" /></Panel> : (
        <div className="space-y-2">
          {notifications.map((item) => {
            const Icon = iconOf[item.kind]
            return (
              <Panel key={item.id} className={cn('p-4', !item.read && 'border-brand/25')}>
                <div className="flex gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-brand/20 bg-brand/[0.06] text-brand-300"><Icon className="h-4 w-4" /></div>
                  <div className="min-w-0 flex-1"><div className="flex items-center gap-2"><span className="text-[13px] font-medium text-ink">{item.title}</span>{!item.read && <span className="h-1.5 w-1.5 rounded-full bg-brand" />}</div><p className="mt-1 text-[11px] leading-5 text-muted">{item.body}</p><div className="mt-1.5 flex items-center gap-3"><span className="text-[9px] text-faint">{relTime(item.at)}</span>{item.href && <Link to={item.href} onClick={() => markNotificationRead(item.id)} className="inline-flex items-center gap-1 text-[10px] text-brand-300">查看详情 <ArrowRight className="h-3 w-3" /></Link>}</div></div>
                  {!item.read && <button onClick={() => markNotificationRead(item.id)} className="self-start text-[10px] text-faint hover:text-brand-300">标为已读</button>}
                </div>
              </Panel>
            )
          })}
        </div>
      )}
    </div>
  )
}
