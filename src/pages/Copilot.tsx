import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BookOpen,
  BrainCircuit,
  Bug,
  CalendarRange,
  Check,
  ChevronRight,
  Copy,
  Gauge,
  Info,
  Lightbulb,
  Megaphone,
  PenLine,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Terminal,
} from 'lucide-react'
import { aiModeMeta, aiPresets, type AiMode } from '../lib/ai'
import { useAiChat } from '../lib/useAiChat'
import { useApp } from '../lib/store'
import { cn, difficultyMeta, fmtNum } from '../lib/utils'
import { Badge, DifficultyBadge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Select } from '../components/ui/Form'
import { Markdown } from '../components/ui/Markdown'
import { Sparkline } from '../components/ui/Sparkline'

const modeIcons: Record<AiMode, typeof BrainCircuit> = {
  mentor: BrainCircuit,
  hint: Lightbulb,
  review: Gauge,
  debug: Bug,
  explain: BookOpen,
  plan: CalendarRange,
  author: PenLine,
  contest: Megaphone,
}

const historyThreads: { id: string; title: string; mode: AiMode; time: string; preview: string; messages: { role: 'user' | 'assistant'; content: string }[] }[] = [
  {
    id: 'h1',
    title: '单调栈 · 每日温度',
    mode: 'hint',
    time: '今天 14:20',
    preview: '第二层提示：栈内保留未找到更高温度的下标',
    messages: [
      { role: 'assistant', content: '这题的关键是维护一个仍然“有希望”的下标集合。\n\n你可以先问自己：新元素到来时，哪些下标可以被确定答案？' },
      { role: 'user', content: '那就是比新元素小的栈顶？' },
      { role: 'assistant', content: '对。每次弹出并记录 `ans[st.top()] = i - st.top()`，然后把当前下标入栈，整个数组只需 O(n)。' },
    ],
  },
  {
    id: 'h2',
    title: '编辑距离 · 复杂度审查',
    mode: 'review',
    time: '昨天 21:08',
    preview: '二维 DP 可滚动到 O(min(n,m)) 空间',
    messages: [
      { role: 'assistant', content: '当前实现是标准的二维 DP，时间复杂度 O(|s|·|t|)。\n\n空间可以压缩到两行：转移只依赖上一行与当前行左侧。' },
      { role: 'user', content: '边界怎么处理？' },
      { role: 'assistant', content: '`dp[0][j] = j`，`dp[i][0] = i`。初始化时注意空串也是一条合法前缀。' },
    ],
  },
  {
    id: 'h3',
    title: '一周图论训练计划',
    mode: 'plan',
    time: '11月28日',
    preview: '从最短路到生成树，每天 60 分钟',
    messages: [
      { role: 'assistant', content: '你的图论维度目前为 68，建议用 7 天完成一次从模板到综合题的补强。\n\nD1–D2 最短路，D3–D4 生成树，D5 拓扑排序，D6 综合训练，D7 复盘。' },
      { role: 'user', content: '每天只有 45 分钟够吗？' },
      { role: 'assistant', content: '够。把 45 分钟拆成 10 分钟阅读、25 分钟做题、10 分钟写复盘，坚持一周比一次刷 4 小时更有效。' },
    ],
  },
]

const sampleCode = `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];

    int best = 0;
    for (int i = 0; i < n; i++) {
        int sum = 0;
        for (int j = i; j < n; j++) {
            sum += a[j];
            best = max(best, sum);
        }
    }
    cout << best << endl;
    return 0;
}`

export function Copilot() {
  const { problems, toast } = useApp()
  const [mode, setMode] = useState<AiMode>('mentor')
  const [selectedProblemId, setSelectedProblemId] = useState(1013)
  const [code, setCode] = useState(sampleCode)
  const [codeOpen, setCodeOpen] = useState(false)
  const [input, setInput] = useState('')
  const [hintLevel, setHintLevel] = useState(1)
  const [activeThread, setActiveThread] = useState<string | null>(null)
  const selectedProblem = problems.find((p) => p.id === selectedProblemId) ?? problems[0]
  const codeInsight = useMemo(() => {
    const nested = /for[\s\S]{0,500}for/.test(code)
    const hasSort = /sort|priority_queue|heap/i.test(code)
    const hasRecursion = /dfs|recursion|backtrack/i.test(code)
    return {
      time: nested ? 'O(n²)' : hasSort ? 'O(n log n)' : 'O(n)',
      space: hasRecursion ? 'O(n)' : nested ? 'O(1)' : 'O(n)',
      lines: code.split('\n').length,
    }
  }, [code])

  const welcome = `你好，我是 **NEXUS AI Copilot**，你的算法训练搭档。\n\n当前上下文：**#${selectedProblem.id} ${selectedProblem.title}**（${selectedProblem.tags.join(' · ')}）。我会根据题目与代码给出分阶段提示、审查与讲解。\n\n> ⚠︎ 演示模式：回复由预置内容模拟，不调用真实模型，也没有执行你的代码。`
  const { messages, streaming, thinking, send, stop, reset, load } = useAiChat(welcome)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages, streaming, thinking])

  const dispatch = (prompt: string, overrideMode?: AiMode) => {
    const nextMode = overrideMode ?? mode
    let level = hintLevel
    if (nextMode === 'hint') {
      level = hintLevel
      setHintLevel((v) => Math.min(3, v + 1))
    }
    send(prompt, nextMode, { problem: selectedProblem, code, hintLevel: level })
  }

  const submit = () => {
    const text = input.trim()
    if (!text || streaming || thinking) return
    dispatch(text)
    setInput('')
  }

  const copyConversation = async () => {
    const text = messages
      .map((m) => `${m.role === 'user' ? '我' : 'NEXUS Copilot'}：\n${m.content}`)
      .join('\n\n')
    try {
      await navigator.clipboard.writeText(text)
      toast('success', '对话已复制', '已复制到剪贴板，可用于训练复盘笔记。')
    } catch {
      toast('error', '复制失败', '浏览器未授予剪贴板权限。')
    }
  }

  const newChat = () => {
    reset(welcome)
    setHintLevel(1)
    setActiveThread(null)
    toast('info', '已开始新对话', '上下文保持不变，你可以继续追问。')
  }

  const openThread = (thread: (typeof historyThreads)[number]) => {
    setActiveThread(thread.id)
    setMode(thread.mode)
    load(thread.messages, thread.mode)
  }

  return (
    <div>
      {/* header */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <span className="h-px w-6 bg-gradient-to-r from-brand to-cyan" />
            <span className="eyebrow">INTELLIGENCE / COPILOT</span>
          </div>
          <div className="flex items-center gap-3">
            <h1 className="text-[26px] font-semibold tracking-[-0.02em] text-ink sm:text-[30px]">AI Copilot</h1>
            <Badge tone="brand" dot>DEMO MODE</Badge>
          </div>
          <p className="mt-1.5 max-w-2xl text-[12.5px] leading-6 text-muted">
            一个懂题目、懂代码、也懂你训练数据的算法工作区。提示分层给出，审查直指复杂度，不替你交答案。
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={copyConversation}>
            <Copy className="h-3.5 w-3.5" /> 复制对话
          </Button>
          <Button variant="secondary" size="sm" onClick={newChat}>
            <RotateCcw className="h-3.5 w-3.5" /> 新对话
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[218px_minmax(0,1fr)_300px]">
        {/* capabilities */}
        <aside className="panel hidden overflow-y-auto scrollbar-none xl:block">
          <div className="border-b border-line px-3.5 py-3">
            <div className="mono-label">CAPABILITIES</div>
            <div className="mt-1 text-[12px] font-medium text-ink">能力工作区</div>
          </div>
          <div className="space-y-0.5 p-2">
            {aiModeMeta.map((m) => {
              const Icon = modeIcons[m.id]
              const active = mode === m.id
              return (
                <button
                  key={m.id}
                  onClick={() => setMode(m.id)}
                  className={cn(
                    'group relative flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition',
                    active ? 'bg-brand/[0.12] text-ink' : 'text-muted hover:bg-ghost-strong hover:text-ink',
                  )}
                >
                  {active && <span className="absolute left-0 top-1/2 h-5 w-[2px] -translate-y-1/2 rounded-full bg-brand" />}
                  <Icon className={cn('mt-0.5 h-3.5 w-3.5 shrink-0', active ? 'text-brand-300' : 'text-faint group-hover:text-muted')} />
                  <span className="min-w-0">
                    <span className="block text-[11.5px] font-medium">{m.label}</span>
                    <span className="mt-0.5 block truncate font-mono text-[8px] uppercase tracking-[0.1em] text-faint">{m.en}</span>
                  </span>
                </button>
              )
            })}
          </div>
          <div className="border-t border-line px-3.5 pb-2 pt-3">
            <div className="flex items-center justify-between">
              <span className="mono-label">RECENT THREADS</span>
              <button onClick={newChat} className="font-mono text-[8px] text-faint transition hover:text-ink">NEW</button>
            </div>
            <div className="mt-1.5 space-y-0.5">
              {historyThreads.map((thread) => (
                <button
                  key={thread.id}
                  onClick={() => openThread(thread)}
                  className={cn(
                    'w-full rounded-lg px-2 py-1.5 text-left transition',
                    activeThread === thread.id ? 'bg-ghost-strong' : 'hover:bg-ghost',
                  )}
                >
                  <div className="flex items-center gap-1.5">
                    <span className="h-1 w-1 shrink-0 rounded-full bg-brand/60" />
                    <span className="truncate text-[10px] text-muted">{thread.title}</span>
                  </div>
                  <div className="mt-0.5 truncate pl-2.5 font-mono text-[7.5px] text-faint">
                    {thread.time} · {thread.preview}
                  </div>
                </button>
              ))}
            </div>
          </div>
          <div className="m-2 mt-1 rounded-lg border border-line bg-ghost p-2.5">
            <div className="mono-label">CONTEXT</div>
            <div className="mt-1.5 truncate text-[11px] text-ink">#{selectedProblem.id} {selectedProblem.title}</div>
            <div className="mt-1 flex items-center gap-1.5 text-[9px] text-faint">
              <DifficultyBadge difficulty={selectedProblem.difficulty} />
              <span>{code.split('\n').length} 行代码</span>
            </div>
          </div>
        </aside>

        {/* chat */}
        <section className="panel flex min-h-[620px] flex-col overflow-hidden xl:h-[calc(100vh-238px)]">
          <div className="flex h-12 shrink-0 items-center justify-between border-b border-line px-4">
            <div className="flex items-center gap-2.5">
              <span className="relative flex h-7 w-7 items-center justify-center rounded-lg bg-brand-gradient text-white shadow-[0_0_20px_-4px_rgba(114,91,255,.7)]">
                <Sparkles className="h-3.5 w-3.5" />
              </span>
              <div>
                <div className="text-[12px] font-medium text-ink">NEXUS Copilot</div>
                <div className="flex items-center gap-1.5 font-mono text-[8px] text-faint">
                  <span className="h-1 w-1 rounded-full bg-green" />
                  SIMULATED · {aiModeMeta.find((m) => m.id === mode)?.en}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="hidden rounded border border-line px-1.5 py-0.5 font-mono text-[8px] text-faint sm:block">NEXUS-1 PROTO</span>
              <span className="flex items-center gap-1 text-[9px] text-amber"><Info className="h-3 w-3" /> 非真实模型</span>
            </div>
          </div>

          {/* mobile modes */}
          <div className="scrollbar-none flex items-center gap-1 overflow-x-auto border-b border-line px-3 py-2 xl:hidden">
            {aiModeMeta.map((m) => (
              <button
                key={m.id}
                onClick={() => setMode(m.id)}
                className={cn('shrink-0 rounded-md border px-2 py-1 text-[10px] transition', mode === m.id ? 'border-brand/35 bg-brand/10 text-brand-300' : 'border-line text-faint')}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div ref={scrollRef} className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-6">
            {/* mode banner */}
            <div className="flex items-center gap-2 rounded-lg border border-brand/15 bg-brand/[0.04] px-3 py-2 text-[10.5px] text-muted">
              <Sparkles className="h-3 w-3 shrink-0 text-brand-300" />
              当前能力：<span className="text-ink">{aiModeMeta.find((m) => m.id === mode)?.label}</span>
              <span className="hidden text-faint sm:inline">— {aiModeMeta.find((m) => m.id === mode)?.desc}</span>
            </div>

            {messages.map((message, index) => {
              const isLast = index === messages.length - 1
              if (message.role === 'user') {
                return (
                  <div key={message.id} className="flex justify-end gap-2.5">
                    <div className="max-w-[82%] rounded-2xl rounded-tr-md border border-brand/20 bg-brand/[0.1] px-3.5 py-2.5">
                      <p className="whitespace-pre-wrap text-[12.5px] leading-6 text-ink">{message.content}</p>
                    </div>
                    <span className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-line-strong bg-ghost font-mono text-[7px] text-muted">YOU</span>
                  </div>
                )
              }
              return (
                <div key={message.id} className="flex gap-2.5">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-brand/25 bg-brand/10 text-brand-300">
                    <Sparkles className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0 max-w-[92%]">
                    <div className="mb-1 flex items-center gap-2">
                      <span className="text-[10.5px] font-medium text-ink">NEXUS Copilot</span>
                      <span className="font-mono text-[8px] text-faint">SIMULATED</span>
                    </div>
                    <div className={cn('rounded-2xl rounded-tl-md border border-line bg-white/[0.025] px-4 py-3', streaming && isLast && 'ai-caret')}>
                      <Markdown content={message.content || ' '} />
                    </div>
                  </div>
                </div>
              )
            })}

            {thinking && (
              <div className="flex gap-2.5">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-brand/25 bg-brand/10 text-brand-300">
                  <Sparkles className="h-3.5 w-3.5" />
                </span>
                <div className="rounded-2xl rounded-tl-md border border-line bg-ghost px-4 py-3">
                  <div className="flex items-center gap-2 text-[10px] text-muted">
                    <span className="flex items-center gap-1">
                      <span className="h-1 w-1 animate-bounce rounded-full bg-brand-300" style={{ animationDelay: '0ms' }} />
                      <span className="h-1 w-1 animate-bounce rounded-full bg-brand-300" style={{ animationDelay: '120ms' }} />
                      <span className="h-1 w-1 animate-bounce rounded-full bg-brand-300" style={{ animationDelay: '240ms' }} />
                    </span>
                    正在分析题目上下文 · 检索知识图谱 · 组织分步提示
                  </div>
                </div>
              </div>
            )}

            {(streaming || thinking) && (
              <button onClick={stop} className="mx-auto flex items-center gap-1.5 rounded-full border border-line-strong bg-surface px-3 py-1 text-[9px] text-faint transition hover:text-ink">
                <Square className="h-2.5 w-2.5" /> {thinking ? '取消思考' : '停止生成'}
              </button>
            )}
          </div>

          {/* composer */}
          <div className="shrink-0 border-t border-line bg-surface/60 px-4 py-3">
            <div className="scrollbar-none mb-2 flex gap-1.5 overflow-x-auto">
              {aiPresets[mode].slice(0, 3).map((preset) => (
                <button
                  key={preset}
                  disabled={streaming || thinking}
                  onClick={() => dispatch(preset)}
                  className="shrink-0 rounded-full border border-line bg-ghost px-2.5 py-1 text-[9.5px] text-muted transition hover:border-brand/30 hover:text-ink disabled:opacity-40"
                >
                  {preset}
                </button>
              ))}
            </div>
            <div className="flex items-end gap-2">
              <div className="flex-1 rounded-xl border border-line-strong bg-surface/80 focus-within:border-brand/50">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault()
                      submit()
                    }
                  }}
                  rows={2}
                  placeholder={`向 ${aiModeMeta.find((m) => m.id === mode)?.label} 提问…（Enter 发送，Shift+Enter 换行）`}
                  className="max-h-32 w-full resize-none bg-transparent px-3 pt-2.5 text-[12px] text-ink outline-none placeholder:text-faint"
                />
                <div className="flex items-center justify-between px-3 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="flex items-center gap-1 rounded bg-brand/10 px-1.5 py-0.5 font-mono text-[8px] text-brand-300">
                      {aiModeMeta.find((m) => m.id === mode)?.label}
                    </span>
                    <span className="font-mono text-[8px] text-faint">#{selectedProblem.id}</span>
                  </div>
                  <span className="font-mono text-[8px] text-faint">ENTER ↵</span>
                </div>
              </div>
              {(streaming || thinking) ? (
                <Button variant="secondary" size="icon" className="h-10 w-10" onClick={stop} aria-label="停止">
                  <Square className="h-4 w-4" />
                </Button>
              ) : (
                <Button variant="primary" size="icon" className="h-10 w-10" onClick={submit} disabled={!input.trim() || thinking} aria-label="发送">
                  <Send className="h-4 w-4" />
                </Button>
              )}
            </div>
            <div className="mt-1.5 text-center font-mono text-[8px] text-faint">
              DEMO · 模拟回复不会发送到真实模型 · 请勿输入敏感信息
            </div>
          </div>
        </section>

        {/* context */}
        <aside className="hidden flex-col gap-4 xl:flex">
          <div className="panel p-3.5">
            <div className="flex items-center justify-between">
              <span className="mono-label">PROBLEM CONTEXT</span>
              <Badge tone="cyan">INJECTED</Badge>
            </div>
            <Select
              value={selectedProblemId}
              onChange={(e) => setSelectedProblemId(Number(e.target.value))}
              className="mt-2.5 h-9 text-[11px]"
              aria-label="选择上下文题目"
            >
              {problems.slice(0, 24).map((p) => (
                <option key={p.id} value={p.id}>#{p.id} {p.title}</option>
              ))}
            </Select>
            <div className="mt-2.5 flex items-center gap-1.5">
              <DifficultyBadge difficulty={selectedProblem.difficulty} />
              {selectedProblem.tags.slice(0, 2).map((t) => (
                <span key={t} className="rounded border border-line px-1.5 py-0.5 text-[8.5px] text-faint">{t}</span>
              ))}
            </div>
            <p className="mt-2 line-clamp-3 text-[10px] leading-5 text-faint">{selectedProblem.statement.split('\n')[0]}</p>
            <Link to={`/problems/${selectedProblem.id}`} className="mt-2.5 flex items-center justify-between rounded-lg border border-line px-2.5 py-1.5 text-[10px] text-muted transition hover:text-ink">
              在刷题工作台打开 <ChevronRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="panel p-3.5">
            <button onClick={() => setCodeOpen((v) => !v)} className="flex w-full items-center justify-between">
              <span className="mono-label">CODE CONTEXT</span>
              <span className="flex items-center gap-1.5 font-mono text-[8px] text-faint">
                {code.split('\n').length} LINES {codeOpen ? '▲' : '▼'}
              </span>
            </button>
            {codeOpen ? (
              <>
                <textarea
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  spellCheck={false}
                  className="mt-2 h-40 w-full resize-none rounded-lg border border-line bg-surface p-2.5 font-mono text-[9.5px] leading-4 text-muted outline-none focus:border-brand/40"
                />
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-[8.5px] text-faint">示例：O(n²) 最大子段和</span>
                  <button onClick={() => setCode(sampleCode)} className="text-[8.5px] text-brand-300 hover:text-ink">恢复示例</button>
                </div>
              </>
            ) : (
              <div className="mt-2 rounded-lg border border-line bg-surface p-2.5 font-mono text-[9px] leading-4 text-faint">
                <div className="flex items-center gap-1.5 text-muted"><Terminal className="h-2.5 w-2.5" /> main.cpp · C++17</div>
                <div className="mt-1 line-clamp-4 whitespace-pre-wrap">{code.split('\n').slice(0, 5).join('\n')}</div>
              </div>
            )}
            <Button variant="ghost" size="sm" className="mt-1.5 w-full text-[10px]" onClick={() => setCodeOpen((v) => !v)}>
              <CodeIcon /> {codeOpen ? '收起代码上下文' : '展开代码上下文'}
            </Button>
          </div>

          <div className="panel p-3.5">
            <div className="flex items-center justify-between">
              <span className="mono-label">KNOWLEDGE / COMPLEXITY</span>
              <Badge tone="brand">STATIC</Badge>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1">
              {[selectedProblem.category, ...selectedProblem.tags].slice(0, 5).map((tag) => (
                <span key={tag} className="rounded border border-line bg-ghost px-1.5 py-0.5 text-[8.5px] text-muted">{tag}</span>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-line bg-ghost px-2.5 py-2">
                <div className="font-mono text-[8px] uppercase tracking-[0.12em] text-faint">Time</div>
                <div className="mt-1 font-display text-[15px] font-semibold text-ink">{codeInsight.time}</div>
              </div>
              <div className="rounded-lg border border-line bg-ghost px-2.5 py-2">
                <div className="font-mono text-[8px] uppercase tracking-[0.12em] text-faint">Space</div>
                <div className="mt-1 font-display text-[15px] font-semibold text-ink">{codeInsight.space}</div>
              </div>
            </div>
            <div className="mt-2.5 flex items-center justify-between font-mono text-[8.5px] text-faint">
              <span>{codeInsight.lines} 行代码</span>
              <span>启发式估计</span>
            </div>
          </div>

          <div className="panel p-3.5">
            <div className="flex items-center gap-1.5">
              <Sparkles className="h-3 w-3 text-cyan" />
              <span className="mono-label">LEARNING SUGGESTION</span>
            </div>
            <div className="mt-2 space-y-2">
              {[
                `先用一句话写出「${selectedProblem.tags[0]}」的状态或核心观察`,
                '提交前手动跑一组最小边界与全相同元素',
                '对比 O(n²) 与目标复杂度，思考可消除的重复计算',
              ].map((item) => (
                <div key={item} className="flex gap-2 text-[9.5px] leading-4 text-muted">
                  <Check className="mt-0.5 h-2.5 w-2.5 shrink-0 text-green" />
                  {item}
                </div>
              ))}
            </div>
          </div>

          <div className="panel p-3.5">
            <div className="flex items-center gap-1.5">
              <Info className="h-3 w-3 text-amber" />
              <span className="mono-label">BOUNDARIES</span>
            </div>
            <ul className="mt-2 space-y-1.5 text-[9.5px] leading-4 text-faint">
              <li className="flex gap-1.5"><span className="text-rose">×</span> 不接入真实大模型</li>
              <li className="flex gap-1.5"><span className="text-rose">×</span> 不执行或评测你的代码</li>
              <li className="flex gap-1.5"><span className="text-rose">×</span> 不代写可直接提交的答案</li>
              <li className="flex gap-1.5"><span className="text-green">✓</span> 所有回复均为可交互演示</li>
            </ul>
          </div>
        </aside>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[9px] text-faint">
        <span className="font-mono uppercase tracking-[0.16em]">COPILOT WORKSPACE · PROMPT-DRIVEN · NO REAL INFERENCE</span>
        <span className="flex items-center gap-2">
          <Check className="h-3 w-3 text-green" /> 上下文仅保存在本地会话
        </span>
      </div>
    </div>
  )
}

function CodeIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
      <path d="M5.5 4L2 8l3.5 4M10.5 4L14 8l-3.5 4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}