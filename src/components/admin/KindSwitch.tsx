import type { ReactNode } from 'react'
import { Flag, Swords } from 'lucide-react'
import { cn } from '../../lib/utils'
import { Badge } from '../../components/ui/Badge'

export type ContestKind = 'oj' | 'ctf'

/**
 * 一级模块内的并列类别切换。
 * 赛事管理下为「OJ 赛事 / CTF 赛事」，题目与题库下为「OJ 题库 / CTF 题库」。
 * 两种类别是平级入口，一期 CTF 标记为暂未开放。
 */
export function KindSwitch({
  value,
  onChange,
  labels,
  ctfBadge = '暂未开放',
  className,
}: {
  value: ContestKind
  onChange: (next: ContestKind) => void
  labels: { oj: string; ctf: string }
  ctfBadge?: string
  className?: string
}) {
  const items: { key: ContestKind; label: string; icon: ReactNode; badge?: string }[] = [
    { key: 'oj', label: labels.oj, icon: <Swords className="h-3.5 w-3.5" /> },
    { key: 'ctf', label: labels.ctf, icon: <Flag className="h-3.5 w-3.5" />, badge: ctfBadge },
  ]
  return (
    <div className={cn('grid grid-cols-1 gap-2 sm:grid-cols-2', className)} role="tablist" aria-label="类别">
      {items.map((item) => {
        const active = item.key === value
        return (
          <button
            key={item.key}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.key)}
            className={cn(
              'flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition',
              active ? 'border-brand/40 bg-brand/[0.06] shadow-[0_1px_0_rgba(37,99,235,.06)]' : 'border-line bg-card hover:border-line-strong',
            )}
          >
            <span className={cn('flex h-7 w-7 items-center justify-center rounded-lg border', active ? 'border-brand/30 bg-brand/10 text-brand' : 'border-line bg-ghost text-faint')}>
              {item.icon}
            </span>
            <span className="min-w-0 flex-1">
              <span className={cn('block text-[12.5px] font-medium', active ? 'text-ink' : 'text-muted')}>{item.label}</span>
              <span className="block text-[9.5px] text-faint">{item.key === 'oj' ? '一期完整开放' : '二期开放'}</span>
            </span>
            {item.badge && <Badge tone={active ? 'brand' : 'neutral'}>{item.badge}</Badge>}
          </button>
        )
      })}
    </div>
  )
}
