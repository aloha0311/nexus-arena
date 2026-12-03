import type { HTMLAttributes, ReactNode } from 'react'
import { cn, difficultyMeta, verdictMeta } from '../../lib/utils'
import type { ContestStatus, ContestType, Difficulty, Verdict } from '../../lib/types'

type Tone = 'brand' | 'cyan' | 'green' | 'amber' | 'rose' | 'neutral'

const tones: Record<Tone, string> = {
  brand: 'border-brand/25 bg-brand/10 text-brand-300',
  cyan: 'border-cyan/25 bg-cyan/10 text-cyan',
  green: 'border-green/25 bg-green/10 text-green',
  amber: 'border-amber/25 bg-amber/10 text-amber',
  rose: 'border-rose/25 bg-rose/10 text-rose',
  neutral: 'border-line-strong bg-ghost text-muted',
}

export function Badge({
  tone = 'neutral',
  dot,
  pulse,
  className,
  children,
  ...props
}: HTMLAttributes<HTMLSpanElement> & {
  tone?: Tone
  dot?: boolean
  pulse?: boolean
  children: ReactNode
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em]',
        tones[tone],
        className,
      )}
      {...props}
    >
      {dot && (
        <span className="relative flex h-1.5 w-1.5">
          {pulse && <span className={cn('absolute inline-flex h-full w-full rounded-full opacity-60', dotClass(tone), 'animate-pulse-ring')} />}
          <span className={cn('relative inline-flex h-1.5 w-1.5 rounded-full', dotClass(tone))} />
        </span>
      )}
      {children}
    </span>
  )
}

function dotClass(tone: Tone) {
  return {
    brand: 'bg-brand',
    cyan: 'bg-cyan',
    green: 'bg-green',
    amber: 'bg-amber',
    rose: 'bg-rose',
    neutral: 'bg-muted',
  }[tone]
}

export function DifficultyBadge({ difficulty, withLabel }: { difficulty: Difficulty; withLabel?: boolean }) {
  const meta = difficultyMeta[difficulty]
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em]',
        meta.bg,
        meta.ring,
        meta.text,
      )}
    >
      <span className="h-1 w-1 rounded-full" style={{ background: meta.color }} />
      {withLabel ? `${meta.cn}难度` : meta.cn}
    </span>
  )
}

export function VerdictBadge({ status, withLabel }: { status: Verdict; withLabel?: boolean }) {
  const meta = verdictMeta[status]
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[10px] tracking-[0.06em]',
        meta.bg,
        meta.border,
        meta.text,
      )}
    >
      <span className={cn('h-1 w-1 rounded-full', meta.dot)} />
      {withLabel ? meta.label : meta.short}
    </span>
  )
}

const statusTone: Record<ContestStatus, Tone> = {
  live: 'rose',
  upcoming: 'cyan',
  ended: 'neutral',
}

const statusLabel: Record<ContestStatus, string> = {
  live: '进行中',
  upcoming: '即将开始',
  ended: '已结束',
}

export function ContestStatusBadge({ status }: { status: ContestStatus }) {
  return (
    <Badge tone={statusTone[status]} dot pulse={status === 'live'}>
      {statusLabel[status]}
    </Badge>
  )
}

const typeLabel: Record<ContestType, string> = {
  individual: '个人赛',
  team: '团队赛',
  university: '高校赛',
  ctf: 'CTF 攻防',
}

export function ContestTypeBadge({ type }: { type: ContestType }) {
  return <Badge tone="neutral">{typeLabel[type]}</Badge>
}

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded border border-line-strong bg-ghost px-1.5 font-mono text-[10px] text-faint">
      {children}
    </kbd>
  )
}