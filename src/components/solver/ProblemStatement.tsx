import { useEffect, useState } from 'react'
import { Check, Copy, Clock3, HardDrive, MessagesSquare, BookOpen, Star } from 'lucide-react'
import type { Problem } from '../../lib/types'
import { cn, fmtNum, difficultyMeta } from '../../lib/utils'
import { useApp } from '../../lib/store'
import { formatProblemForCopy } from '../../lib/problemCopy'
import { Badge, DifficultyBadge } from '../ui/Badge'
import { Button } from '../ui/Button'

function CopyButton({ text, label = '复制' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      /* ignore */
    }
  }
  return (
    <button onClick={copy} className="flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[9px] text-faint transition hover:bg-ghost-strong hover:text-ink" aria-label={label}>
      {copied ? <Check className="h-2.5 w-2.5 text-green" /> : <Copy className="h-2.5 w-2.5" />}
      {copied ? '已复制' : label}
    </button>
  )
}

export function ProblemStatement({
  problem,
  showHeader = true,
  contestMode = false,
  practice = false,
  onOpenEditorial,
  onOpenSolutions,
}: {
  problem: Problem
  showHeader?: boolean
  contestMode?: boolean
  practice?: boolean
  onOpenEditorial?: () => void
  onOpenSolutions?: () => void
}) {
  const { isFavorite, toggleFavorite, toast } = useApp()
  const fav = isFavorite(problem.id)
  const [revealed, setRevealed] = useState(0)
  const [problemCopied, setProblemCopied] = useState(false)

  useEffect(() => {
    setRevealed(0)
    setProblemCopied(false)
  }, [problem.id])

  const copyProblem = async () => {
    try {
      await navigator.clipboard.writeText(formatProblemForCopy(problem))
      setProblemCopied(true)
      window.setTimeout(() => setProblemCopied(false), 1600)
      toast('success', '题目已复制', '可直接粘贴到 AI 工具中分析。')
    } catch {
      toast('error', '复制失败', '请检查浏览器的剪贴板权限。')
    }
  }

  return (
    <div className="p-5 sm:p-6">
      {showHeader && (
        <div className="border-b border-line pb-4">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] text-faint">#{problem.id}</span>
                <DifficultyBadge difficulty={problem.difficulty} withLabel />
                {problem.daily && <Badge tone="rose">每日一题</Badge>}
                {contestMode && <Badge tone="cyan">赛事题</Badge>}
              </div>
              <h1 className="mt-2 text-[21px] font-semibold leading-snug tracking-[-0.01em] text-ink">{problem.title}</h1>
              <div className="mt-0.5 font-mono text-[10px] tracking-wide text-faint">{problem.titleEn}</div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={copyProblem}
                className="flex h-9 items-center gap-1.5 rounded-lg border border-line-strong px-2.5 text-[11px] text-muted transition hover:border-brand/40 hover:bg-ghost hover:text-ink"
                aria-label="复制完整题目"
                title="复制完整题目，可直接粘贴到 AI 工具中分析"
              >
                {problemCopied ? <Check className="h-3.5 w-3.5 text-green" /> : <Copy className="h-3.5 w-3.5" />}
                <span className="hidden sm:inline">{problemCopied ? '已复制' : '复制题目'}</span>
              </button>
              {!contestMode && (
                <button
                  onClick={() => toggleFavorite(problem.id)}
                  className={cn('shrink-0 rounded-lg border p-2 transition', fav ? 'border-amber/25 bg-amber/10 text-amber' : 'border-line-strong text-faint hover:text-amber')}
                  aria-label={fav ? '取消收藏' : '收藏题目'}
                >
                  <Star className={cn('h-4 w-4', fav && 'fill-amber')} />
                </button>
              )}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[10.5px] text-faint">
            <span className="flex items-center gap-1.5"><Clock3 className="h-3 w-3" /> {problem.timeLimit}</span>
            <span className="flex items-center gap-1.5"><HardDrive className="h-3 w-3" /> {problem.memoryLimit}</span>
            <span className="font-mono">通过率 <span className="text-muted">{problem.acceptance}%</span></span>
            <span className="font-mono">提交 <span className="text-muted">{fmtNum(problem.submissionCount)}</span></span>
            <span className="font-mono">标签 <span className="text-muted">{problem.category}</span></span>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {problem.tags.map((tag) => {
              const meta = difficultyMeta[problem.difficulty]
              return (
                <span key={tag} className="rounded-md border border-line bg-ghost px-2 py-0.5 text-[10px] text-muted">
                  {tag}
                </span>
              )
            })}
          </div>
        </div>
      )}

      <section className="mt-4 space-y-3 text-[13.5px] leading-7 text-muted">
        {problem.statement.split('\n\n').map((para, i) => (
          <p key={i}>{para}</p>
        ))}
      </section>

      <Section title="输入格式">
        <p className="text-[12.5px] leading-7 text-muted">{problem.inputFormat}</p>
      </Section>

      <Section title="输出格式">
        <p className="text-[12.5px] leading-7 text-muted">{problem.outputFormat}</p>
      </Section>

      <Section title="示例">
        <div className="space-y-3">
          {problem.examples.map((ex, i) => (
            <div key={i} className="overflow-hidden rounded-xl border border-line bg-ghost">
              <div className="flex items-center justify-between border-b border-line bg-ghost px-3 py-1.5">
                <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-faint">EXAMPLE {i + 1}</span>
                <div className="flex items-center gap-3">
                  <CopyButton text={ex.input} label="输入" />
                  <CopyButton text={ex.output} label="输出" />
                </div>
              </div>
              <div className="grid gap-px bg-ghost-strong sm:grid-cols-2">
                <div className="bg-surface p-3">
                  <div className="mb-1.5 font-mono text-[9px] text-faint">INPUT</div>
                  <pre className="overflow-x-auto whitespace-pre-wrap font-mono text-[11.5px] leading-6 text-ink">{ex.input}</pre>
                </div>
                <div className="bg-surface p-3">
                  <div className="mb-1.5 font-mono text-[9px] text-faint">OUTPUT</div>
                  <pre className="overflow-x-auto whitespace-pre-wrap font-mono text-[11.5px] leading-6 text-green">{ex.output}</pre>
                </div>
              </div>
              {ex.note && <div className="border-t border-line px-3 py-2 text-[10.5px] leading-5 text-faint">说明：{ex.note}</div>}
            </div>
          ))}
        </div>
      </Section>

      <Section title="约束条件">
        <ul className="grid gap-1.5 sm:grid-cols-2">
          {problem.constraints.map((c) => (
            <li key={c} className="flex items-start gap-2 rounded-lg border border-line bg-ghost px-2.5 py-1.5 font-mono text-[10.5px] leading-5 text-muted">
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-brand/70" />
              {c}
            </li>
          ))}
        </ul>
      </Section>

      {practice && !contestMode && (
        <Section title="分层提示">
          <div className="space-y-2">
            {problem.hints.slice(0, revealed).map((hint, i) => (
              <div key={i} className="rounded-lg border border-line bg-ghost px-3 py-2.5">
                <div className="text-[10px] text-brand-300">第 {i + 1} 层提示</div>
                <p className="mt-1 text-[12px] leading-6 text-muted">{hint}</p>
              </div>
            ))}
            {revealed < problem.hints.length ? (
              <Button variant="secondary" size="sm" onClick={() => setRevealed((n) => n + 1)}>
                展开第 {revealed + 1} 层提示
              </Button>
            ) : (
              <p className="text-[10.5px] text-faint">已展开全部 {problem.hints.length} 层提示。提示只描述思路，不提供完整代码。</p>
            )}
          </div>
        </Section>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-4">
        {!contestMode ? (
          <>
            <Button variant="ghost" size="sm" onClick={onOpenSolutions}>
              <MessagesSquare className="h-3.5 w-3.5" /> 题目论坛
            </Button>
            <Button variant="ghost" size="sm" onClick={onOpenEditorial}>
              <BookOpen className="h-3.5 w-3.5" /> 官方题解
            </Button>
          </>
        ) : (
          <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-faint">CONTEST MODE · 题解与讨论在赛后开放</span>
        )}
      </div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-5">
      <h2 className="mb-2.5 flex items-center gap-2 text-[13px] font-semibold text-ink">
        <span className="h-3 w-[2px] rounded-full bg-gradient-to-b from-brand to-cyan" />
        {title}
      </h2>
      {children}
    </section>
  )
}
