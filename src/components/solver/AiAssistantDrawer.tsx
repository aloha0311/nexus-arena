import { useEffect, useRef, useState } from 'react'
import {
  BookOpen,
  Bug,
  Code2,
  Gauge,
  Lightbulb,
  RotateCcw,
  Send,
  Sparkles,
  Square,
} from 'lucide-react'
import type { AiMode } from '../../lib/ai'
import { useAiChat } from '../../lib/useAiChat'
import type { Problem } from '../../lib/types'
import { cn } from '../../lib/utils'
import { Drawer } from '../ui/Overlay'
import { Markdown } from '../ui/Markdown'
import { Button } from '../ui/Button'
import { Badge } from '../ui/Badge'

const quickActions: { mode: AiMode; label: string; icon: typeof Lightbulb; prompt: string; desc: string }[] = [
  { mode: 'hint', label: '分层提示', icon: Lightbulb, prompt: '给我下一层提示', desc: '不直接泄露代码' },
  { mode: 'review', label: '复杂度审查', icon: Gauge, prompt: '审查我当前的解法，分析时间与空间复杂度', desc: '检查性能瓶颈' },
  { mode: 'debug', label: '定位问题', icon: Bug, prompt: '帮我找出这段代码可能出错的地方', desc: 'WA / TLE / RE' },
  { mode: 'explain', label: '题目讲解', icon: BookOpen, prompt: '完整讲解这道题的关键思路', desc: '关键观察' },
]

const modeLabels: Record<AiMode, string> = {
  mentor: '导师',
  hint: '提示',
  review: '审查',
  debug: '调试',
  explain: '讲解',
  plan: '规划',
  author: '出题',
  contest: '赛事',
}

export function AiAssistantDrawer({
  open,
  onClose,
  problem,
  code,
}: {
  open: boolean
  onClose: () => void
  problem?: Problem
  code?: string
}) {
  const welcome = problem
    ? `已载入题目上下文「#${problem.id} ${problem.title}」。\n\n我是 NEXUS AI 助教。你可以直接要提示、让我审查当前代码，或解释题目思路。\n\n> 演示模式：回复由预设内容模拟，不会调用真实模型，也不会直接替你提交答案。`
    : '我是 NEXUS AI 助教。先打开一道题目，或直接描述你遇到的问题。\n\n> 演示模式：回复由预设内容模拟。'
  const { messages, streaming, thinking, send, stop, reset } = useAiChat(welcome)
  const [input, setInput] = useState('')
  const [mode, setMode] = useState<AiMode>('hint')
  const [hintLevel, setHintLevel] = useState(1)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (open) {
      const el = scrollRef.current
      if (el) el.scrollTop = el.scrollHeight
    }
  }, [messages, streaming, thinking, open])

  const dispatch = (prompt: string, overrideMode?: AiMode) => {
    const nextMode = overrideMode ?? mode
    let level = hintLevel
    if (nextMode === 'hint') {
      level = hintLevel
      setHintLevel((v) => Math.min(3, v + 1))
    }
    send(prompt, nextMode, { problem, code, hintLevel: level })
  }

  const submit = () => {
    const text = input.trim()
    if (!text || streaming || thinking) return
    dispatch(text)
    setInput('')
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      size="lg"
      title={
        <span className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-brand-gradient text-white">
            <Sparkles className="h-3 w-3" />
          </span>
          NEXUS AI 助教
          <Badge tone="brand">DEMO</Badge>
        </span>
      }
      description="基于当前题目与代码上下文的模拟回复"
      footer={
        <div className="w-full">
          <div className="mb-2 flex flex-wrap items-center gap-1">
            {(['mentor', 'hint', 'review', 'debug', 'explain'] as AiMode[]).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={cn(
                  'rounded-md border px-1.5 py-0.5 text-[9.5px] transition',
                  mode === m ? 'border-brand/35 bg-brand/10 text-brand-300' : 'border-line text-faint hover:text-ink',
                )}
              >
                {modeLabels[m]}
              </button>
            ))}
            <button onClick={() => { reset(); setHintLevel(1) }} className="ml-auto flex items-center gap-1 rounded px-1 text-[9.5px] text-faint transition hover:text-ink">
              <RotateCcw className="h-2.5 w-2.5" /> 清空
            </button>
          </div>
          <div className="flex items-end gap-2">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  submit()
                }
              }}
              rows={1}
              placeholder="问一个关于这道题的问题…（Enter 发送，Shift+Enter 换行）"
              className="max-h-24 min-h-[38px] flex-1 resize-none rounded-xl border border-line-strong bg-surface/80 px-3 py-2.5 text-[12px] text-ink outline-none placeholder:text-faint focus:border-brand/50"
            />
            {(streaming || thinking) ? (
              <Button variant="secondary" size="icon" onClick={stop} aria-label="停止生成">
                <Square className="h-3.5 w-3.5" />
              </Button>
            ) : (
              <Button variant="primary" size="icon" onClick={submit} disabled={!input.trim()} aria-label="发送">
                <Send className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>
      }
    >
      <div ref={scrollRef} className="flex h-full flex-col">
        {problem && (
          <div className="shrink-0 border-b border-line bg-white/[0.015] px-4 py-2.5">
            <div className="flex items-center gap-2 text-[10px] text-faint">
              <Code2 className="h-3 w-3" />
              <span className="truncate">上下文：#{problem.id} {problem.title}</span>
              <span className="ml-auto shrink-0 font-mono">{problem.difficulty} · {code ? `${code.split('\n').length} 行代码` : '无代码'}</span>
            </div>
          </div>
        )}

        <div className="flex-1 space-y-4 px-4 py-4">
          <div className="grid grid-cols-2 gap-1.5">
            {quickActions.map((action) => (
              <button
                key={action.mode}
                onClick={() => dispatch(action.prompt, action.mode)}
                disabled={streaming || thinking}
                className="group flex items-start gap-2 rounded-xl border border-line bg-ghost p-2.5 text-left transition hover:border-brand/25 hover:bg-brand/[0.05] disabled:opacity-40"
              >
                <action.icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-300" />
                <span>
                  <span className="block text-[11px] font-medium text-ink">{action.label}</span>
                  <span className="mt-0.5 block text-[9px] text-faint">{action.desc}</span>
                </span>
              </button>
            ))}
          </div>

          {messages.map((message) => (
            <div key={message.id} className={cn('flex gap-2.5', message.role === 'user' && 'flex-row-reverse')}>
              {message.role === 'assistant' ? (
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-brand/25 bg-brand/10 text-brand-300">
                  <Sparkles className="h-3 w-3" />
                </span>
              ) : (
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-line-strong bg-ghost font-mono text-[8px] text-muted">
                  YOU
                </span>
              )}
              <div className={cn('min-w-0 max-w-[88%]', message.role === 'user' && 'rounded-xl border border-brand/20 bg-brand/[0.08] px-3 py-2')}>
                {message.role === 'assistant' ? (
                  <div className={cn(streaming && message === messages[messages.length - 1] && 'ai-caret')}>
                    <Markdown content={message.content || ' '} className="text-[12px]" />
                  </div>
                ) : (
                  <p className="whitespace-pre-wrap text-[12px] leading-6 text-ink">{message.content}</p>
                )}
              </div>
            </div>
          ))}
          {thinking && (
            <div className="flex gap-2.5">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-brand/25 bg-brand/10 text-brand-300">
                <Sparkles className="h-3 w-3" />
              </span>
              <div className="rounded-xl rounded-tl-md border border-line bg-ghost px-3 py-2">
                <div className="flex items-center gap-2 text-[10px] text-muted">
                  <span className="flex items-center gap-1">
                    <span className="h-1 w-1 animate-bounce rounded-full bg-brand-300" style={{ animationDelay: '0ms' }} />
                    <span className="h-1 w-1 animate-bounce rounded-full bg-brand-300" style={{ animationDelay: '120ms' }} />
                    <span className="h-1 w-1 animate-bounce rounded-full bg-brand-300" style={{ animationDelay: '240ms' }} />
                  </span>
                  正在读取题目上下文并组织提示…
                </div>
              </div>
            </div>
          )}
          {(streaming || thinking) && (
            <button onClick={stop} className="mx-auto flex items-center gap-1.5 rounded-full border border-line-strong px-3 py-1 text-[9px] text-faint transition hover:text-ink">
              <Square className="h-2.5 w-2.5" /> {thinking ? '取消思考' : '停止生成'}
            </button>
          )}
        </div>

        <div className="shrink-0 border-t border-line px-4 py-2 text-[9px] leading-4 text-faint">
          AI 回复仅用于演示，不构成判题结论。提示层级 {hintLevel}/3。
        </div>
      </div>
    </Drawer>
  )
}