import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Editor from 'react-simple-code-editor'
import { highlight, languages } from 'prismjs'
import 'prismjs/components/prism-clike'
import 'prismjs/components/prism-c'
import 'prismjs/components/prism-cpp'
import 'prismjs/components/prism-python'
import 'prismjs/components/prism-java'
import 'prismjs/components/prism-javascript'
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock3,
  Code2,
  Copy,
  FileWarning,
  History,
  Minus,
  Palette,
  Play,
  Plus,
  RotateCcw,
  ShieldOff,
  Sparkles,
  Terminal,
  Upload,
  XCircle,
} from 'lucide-react'
import type { JudgeResult } from '../../lib/judge'
import { buildTestProgress, mockRunOutput, simulateJudge } from '../../lib/judge'
import { langOptions, starterCode } from '../../lib/code'
import { useApp } from '../../lib/store'
import type { Lang, Problem, Verdict } from '../../lib/types'
import { cn, fmtNum, langMeta, verdictMeta } from '../../lib/utils'
import { Button } from '../ui/Button'
import { Select, Textarea } from '../ui/Form'
import { Modal } from '../ui/Overlay'
import { Progress, Skeleton } from '../ui/Panel'

const verdictStyles: Record<string, { border: string; bg: string; text: string; icon: typeof CheckCircle2 }> = {
  Accepted: { border: 'border-green/25', bg: 'bg-green/[0.06]', text: 'text-green', icon: CheckCircle2 },
  'Wrong Answer': { border: 'border-rose/25', bg: 'bg-rose/[0.06]', text: 'text-rose', icon: XCircle },
  'Time Limit Exceeded': { border: 'border-amber/25', bg: 'bg-amber/[0.06]', text: 'text-amber', icon: Clock3 },
  'Runtime Error': { border: 'border-rose/25', bg: 'bg-rose/[0.06]', text: 'text-rose', icon: AlertTriangle },
  'Compilation Error': { border: 'border-line-strong', bg: 'bg-ghost', text: 'text-muted', icon: FileWarning },
}

type ConsoleTab = 'custom' | 'run' | 'submit'
type JudgeState = 'idle' | 'pending' | 'judging' | 'done'

export function EditorConsole({
  problem,
  code,
  setCode,
  lang,
  setLang,
  contestId,
  onOpenAi,
  onOpenHistory,
  aiDisabled,
  resultOnly,
  onResultView,
  submitDisabled,
  submitBlockedReason,
}: {
  problem: Problem
  code: string
  setCode: (value: string) => void
  lang: Lang
  setLang: (lang: Lang) => void
  contestId?: string
  onOpenAi: () => void
  onOpenHistory: () => void
  aiDisabled?: boolean
  /** 比赛暂停等场景下禁止提交 */
  submitDisabled?: boolean
  submitBlockedReason?: string
  /** 小屏「结果」视图：只显示控制台 */
  resultOnly?: boolean
  onResultView?: () => void
}) {
  const { authed, recordSubmission, toast } = useApp()
  const navigate = useNavigate()
  const [fontSize, setFontSize] = useState(13)
  const [highContrast, setHighContrast] = useState(false)
  const [consoleTab, setConsoleTab] = useState<ConsoleTab>('custom')
  const [consoleOpen, setConsoleOpen] = useState(true)
  const [customInput, setCustomInput] = useState(problem.examples[0]?.input ?? '')
  const [activeExample, setActiveExample] = useState(0)
  const [runResult, setRunResult] = useState<ReturnType<typeof mockRunOutput> | null>(null)
  const [running, setRunning] = useState(false)
  const [judgeState, setJudgeState] = useState<JudgeState>('idle')
  const [judgeResult, setJudgeResult] = useState<JudgeResult | null>(null)
  const [progress, setProgress] = useState(0)
  const [resetOpen, setResetOpen] = useState(false)
  const timers = useRef<number[]>([])
  const interval = useRef<number | null>(null)
  const lineHeight = fontSize + 9
  const lines = code.split('\n')

  useEffect(() => {
    if (resultOnly) {
      setConsoleOpen(true)
    }
  }, [resultOnly])

  useEffect(() => {
    setCustomInput(problem.examples[0]?.input ?? '')
    setActiveExample(0)
    setRunResult(null)
    setJudgeState('idle')
    setJudgeResult(null)
    setProgress(0)
    setConsoleTab('custom')
  }, [problem.id])

  useEffect(() => {
    return () => {
      timers.current.forEach((t) => window.clearTimeout(t))
      if (interval.current) window.clearInterval(interval.current)
    }
  }, [])

  const prismLang = langMeta[lang].prism

  const handleLangChange = (next: Lang) => {
    const isTemplate = [starterCode.c, starterCode.cpp, starterCode.python, starterCode.java, starterCode.javascript]
      .map((s) => s.trim())
      .includes(code.trim())
    setLang(next)
    if (isTemplate || !code.trim()) {
      setCode(starterCode[next])
      toast('info', `已切换到 ${langMeta[next].label}`, '已载入该语言的模板代码。')
    } else {
      toast('warning', `已切换到 ${langMeta[next].label}`, '检测到当前代码已被编辑，已保留内容，请确认语法兼容。')
    }
  }

  const handleRun = useCallback(() => {
    setRunning(true)
    setRunResult(null)
    setConsoleTab('run')
    setConsoleOpen(true)
    onResultView?.()
    timers.current.push(
      window.setTimeout(() => {
        setRunResult(mockRunOutput(problem, customInput))
        setRunning(false)
      }, 720),
    )
  }, [problem, customInput, onResultView])

  const handleSubmit = useCallback(() => {
    if (submitDisabled) {
      toast('warning', '暂不可提交', submitBlockedReason ?? '当前不允许提交代码。')
      return
    }
    if (!authed) {
      toast('info', '登录后即可提交', '题面和编辑器可以预览，提交记录需要登录。')
      navigate(`/login?redirect=${encodeURIComponent(`/problems/${problem.id}`)}&action=submit`)
      return
    }
    if (!code.trim()) {
      toast('warning', '代码为空', '先写一点代码，或恢复模板后再提交。')
      return
    }
    if (judgeState === 'pending' || judgeState === 'judging') return
    const result = simulateJudge(problem, code, lang)
    setConsoleTab('submit')
    setConsoleOpen(true)
    onResultView?.()
    setJudgeState('pending')
    setJudgeResult(null)
    setProgress(0)
    timers.current.push(window.setTimeout(() => setJudgeState('judging'), 520))
    interval.current = window.setInterval(() => {
      setProgress((p) => Math.min(94, p + 5 + Math.random() * 9))
    }, 170)
    timers.current.push(
      window.setTimeout(() => {
        if (interval.current) window.clearInterval(interval.current)
        setProgress(100)
        setJudgeState('done')
        setJudgeResult(result)
        recordSubmission({
          problemId: problem.id,
          problemTitle: problem.title,
          status: result.status,
          lang,
          code,
          runtimeMs: result.runtimeMs,
          memoryMb: result.memoryMb,
          contestId,
        })
        if (result.status === 'Accepted') {
          toast('success', 'Accepted · 通过', `「${problem.title}」已加入你的 AC 记录。`)
        } else {
          toast('error', `${verdictMeta[result.status].short} · ${verdictMeta[result.status].label}`, '打开「提交结果」查看测试点与诊断信息。')
        }
      }, 2350),
    )
  }, [authed, code, lang, problem, judgeState, navigate, recordSubmission, toast, contestId, onResultView, submitDisabled, submitBlockedReason])

  const applyExample = (index: number) => {
    setActiveExample(index)
    setCustomInput(problem.examples[index]?.input ?? '')
    setConsoleTab('custom')
    setConsoleOpen(true)
  }

  const resetCode = () => {
    setCode(starterCode[lang])
    setResetOpen(false)
    toast('info', '已恢复模板代码', `${langMeta[lang].label} 模板已载入编辑器。`)
  }

  const statusMeta = judgeResult ? verdictStyles[judgeResult.status] ?? verdictStyles['Wrong Answer'] : null
  const StatusIcon = statusMeta?.icon
  const judging = judgeState === 'pending' || judgeState === 'judging'

  const copyCurrentCode = async () => {
    try {
      await navigator.clipboard.writeText(code)
      toast('success', '代码已复制', '可粘贴到分析工具中。')
    } catch {
      toast('error', '复制失败', '请检查浏览器的剪贴板权限。')
    }
  }

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
        event.preventDefault()
        if (event.shiftKey) handleSubmit()
        else handleRun()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [handleRun, handleSubmit])

  return (
    <div className={cn("dark-visual flex h-full min-h-0 flex-col bg-[#0A101D]", highContrast && "editor-high-contrast")}>
      {/* toolbar */}
      <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-line bg-[#0B1220] px-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <Code2 className="hidden h-3.5 w-3.5 shrink-0 text-faint sm:block" />
          <Select
            value={lang}
            onChange={(e) => handleLangChange(e.target.value as Lang)}
            className="h-8 w-[104px] rounded-lg border-line-strong bg-surface/60 px-2 py-0 text-[11px] sm:w-[128px]"
            aria-label="编程语言"
          >
            {langOptions.map((l) => (
              <option key={l.value} value={l.value} disabled={!l.enabled}>{l.label}</option>
            ))}
          </Select>
          <div className="hidden items-center gap-0.5 rounded-lg border border-line xl:flex">
            <button onClick={() => setFontSize((s) => Math.max(11, s - 1))} className="p-1.5 text-faint transition hover:text-ink" aria-label="减小字号">
              <Minus className="h-3 w-3" />
            </button>
            <span className="w-6 text-center font-mono text-[9px] text-faint">{fontSize}</span>
            <button onClick={() => setFontSize((s) => Math.min(18, s + 1))} className="p-1.5 text-faint transition hover:text-ink" aria-label="增大字号">
              <Plus className="h-3 w-3" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button onClick={copyCurrentCode} disabled={!code.trim()} className="rounded-lg p-2 text-faint transition hover:bg-ghost-strong hover:text-ink disabled:opacity-30" title="复制当前代码" aria-label="复制当前代码">
            <Copy className="h-3.5 w-3.5" />
          </button>
          <button onClick={() => setResetOpen(true)} className="rounded-lg p-2 text-faint transition hover:bg-ghost-strong hover:text-ink" title="恢复模板代码" aria-label="恢复模板代码">
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button onClick={() => setHighContrast((v) => !v)} className={cn('hidden rounded-lg p-2 transition sm:block', highContrast ? 'bg-ghost-strong text-cyan' : 'text-faint hover:bg-ghost-strong hover:text-ink')} title="切换编辑器主题" aria-label="切换编辑器主题">
            <Palette className="h-3.5 w-3.5" />
          </button>
          <button onClick={onOpenHistory} className="hidden rounded-lg p-2 text-faint transition hover:bg-ghost-strong hover:text-ink sm:block" title="提交记录" aria-label="提交记录">
            <History className="h-3.5 w-3.5" />
          </button>
          <Button size="sm" variant="secondary" className="h-8 px-2.5" onClick={handleRun} loading={running} title="用当前代码运行题目示例，输出为示例回放">
            <Play className="h-3.5 w-3.5" /> 运行样例
          </Button>
          <Button size="sm" variant="primary" className="h-8 px-3" onClick={handleSubmit} loading={judging} disabled={submitDisabled} title={submitDisabled ? submitBlockedReason : '提交评测'}>
            <Upload className="h-3.5 w-3.5" /> {judging ? '评测中' : submitDisabled ? '已暂停' : '提交评测'}
          </Button>
        </div>
      </div>

      {/* editor */}
      <div className={cn('relative min-h-[220px] flex-1 overflow-auto transition-colors', highContrast ? 'bg-[#04070D]' : 'bg-[#0A101D]', resultOnly && 'hidden')}>
        <div className="flex min-h-full">
          <div
            className={cn('sticky left-0 z-10 shrink-0 select-none border-r border-line pr-2.5 text-right font-mono text-[11px] text-faint', highContrast ? 'bg-[#02050A]' : 'bg-[#080E1A]')}
            style={{ paddingTop: 16, paddingBottom: 16, lineHeight: `${lineHeight}px`, minWidth: 46 }}
            aria-hidden
          >
            {lines.map((_, i) => (
              <div key={i}>{i + 1}</div>
            ))}
          </div>
          <div className="min-w-0 flex-1">
            <Editor
              value={code}
              onValueChange={setCode}
              highlight={(value) => highlight(value, languages[prismLang], prismLang)}
              padding={16}
              className="code-editor"
              textareaClassName="focus:outline-none"
              style={{
                fontFamily: "'JetBrains Mono', monospace",
                fontSize,
                lineHeight: `${lineHeight}px`,
                minHeight: '100%',
                minWidth: '100%',
                color: highContrast ? '#EDF3FF' : '#C6D4E8',
              }}
            />
          </div>
        </div>
      </div>

      {/* console */}
      <div className={cn('flex shrink-0 flex-col border-t border-line bg-[#080E1A] transition-all', resultOnly ? 'min-h-0 flex-1' : consoleOpen ? 'h-[248px]' : 'h-10')}>
        <div className="flex h-10 shrink-0 items-center justify-between border-b border-line px-2 sm:px-3">
          <div className="flex items-center gap-1">
            {([
              { key: 'custom', label: '测试用例', icon: Terminal },
              { key: 'run', label: '运行结果', icon: Play },
              { key: 'submit', label: '提交结果', icon: Upload },
            ] as const).map((tab) => (
              <button
                key={tab.key}
                onClick={() => { setConsoleTab(tab.key); setConsoleOpen(true) }}
                className={cn(
                  'flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[10.5px] transition',
                  consoleTab === tab.key ? 'bg-ghost-strong text-ink' : 'text-faint hover:text-muted',
                )}
              >
                <tab.icon className="h-3 w-3" /> {tab.label}
                {tab.key === 'submit' && judgeState === 'done' && judgeResult && (
                  <span className={cn('ml-0.5 h-1 w-1 rounded-full', verdictMeta[judgeResult.status].dot)} />
                )}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden font-mono text-[8px] uppercase tracking-[0.14em] text-faint sm:block">DEMO JUDGE</span>
            {judging && <span className="font-mono text-[9px] text-cyan">JUDGING {Math.round(progress)}%</span>}
            <button onClick={() => setConsoleOpen((v) => !v)} className="rounded p-1 text-faint transition hover:text-ink" aria-label={consoleOpen ? '收起控制台' : '展开控制台'}>
              {consoleOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        {consoleOpen && (
          <div className="min-h-0 flex-1 overflow-auto p-3">
            {consoleTab === 'custom' && (
              <div className="flex h-full flex-col gap-2.5">
                <div className="flex items-center gap-2">
                  {problem.examples.map((_, i) => (
                    <button
                      key={i}
                      onClick={() => applyExample(i)}
                      className={cn(
                        'rounded-md border px-2 py-1 font-mono text-[9.5px] transition',
                        activeExample === i ? 'border-brand/35 bg-brand/10 text-brand-300' : 'border-line text-faint hover:text-ink',
                      )}
                    >
                      示例 {i + 1}
                    </button>
                  ))}
                  <span className="ml-auto font-mono text-[9px] text-faint">STDIN</span>
                </div>
                <Textarea
                  value={customInput}
                  onChange={(e) => setCustomInput(e.target.value)}
                  spellCheck={false}
                  className="min-h-[84px] flex-1 resize-none bg-[#0A1120] font-mono text-[11px] leading-5"
                  placeholder="输入自定义测试数据…"
                />
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-[9px] text-faint">
                    <span>期望输出</span>
                    <code className="rounded bg-ghost px-1.5 py-0.5 font-mono text-[9px] text-green">{problem.examples[activeExample]?.output || '—'}</code>
                  </div>
                  <Button size="sm" variant="secondary" className="h-7 px-2.5" onClick={handleRun} loading={running}>
                    <Play className="h-3 w-3" /> 运行代码
                  </Button>
                </div>
              </div>
            )}

            {consoleTab === 'run' && (
              <div className="space-y-2.5">
                {running && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-[10px] text-cyan"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cyan" /> 正在执行（演示模拟）…</div>
                    <Skeleton className="h-16 w-full" />
                  </div>
                )}
                {!running && !runResult && (
                  <div className="flex h-full flex-col items-center justify-center gap-2 py-8 text-center">
                    <Terminal className="h-5 w-5 text-faint" />
                    <div className="text-[11px] text-muted">还没有运行结果</div>
                    <div className="text-[9.5px] text-faint">在「测试用例」中点击运行，或按 ⌘↵。</div>
                  </div>
                )}
                {!running && runResult && (
                  <>
                    <div className="flex flex-wrap items-center gap-3 rounded-lg border border-line bg-ghost px-2.5 py-1.5 font-mono text-[9px] text-faint">
                      <span className="text-green">PROCESS EXITED 0</span>
                      <span>耗时 {runResult.timeMs} ms</span>
                      <span>内存 {runResult.memoryMb} MB</span>
                      <span className="ml-auto rounded bg-amber/10 px-1.5 py-0.5 text-amber">演示输出 · 未执行真实代码</span>
                    </div>
                    <div>
                      <div className="mb-1 flex flex-wrap items-center gap-2 font-mono text-[9px] text-faint">
                        <span>STDOUT</span>
                        <span className="rounded border border-amber/30 bg-amber/10 px-1.5 py-0.5 text-[9px] text-amber">示例回放 · 代码未执行</span>
                      </div>
                      <pre className="min-h-[56px] whitespace-pre-wrap rounded-lg border border-line bg-[#0A1120] p-2.5 font-mono text-[11px] leading-5 text-[#C6D4E8]">{runResult.stdout}</pre>
                    </div>
                    <p className="text-[9.5px] leading-4 text-faint">
                      原型不执行真实代码。若输入与题目示例一致，这里展示示例输出；接入真实判题后，该区域将回传沙箱的标准输出。
                    </p>
                  </>
                )}
              </div>
            )}

            {consoleTab === 'submit' && (
              <div className="space-y-3">
                {judgeState === 'idle' && (
                  <div className="flex h-full flex-col items-center justify-center gap-2 py-7 text-center">
                    <Upload className="h-5 w-5 text-faint" />
                    <div className="text-[11px] text-muted">还没有提交记录</div>
                    <div className="text-[9.5px] text-faint">点击右上角「提交」，模拟一次完整评测流程。</div>
                  </div>
                )}

                {judging && (
                  <div className="space-y-3 rounded-xl border border-cyan/15 bg-cyan/[0.03] p-3.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-[11px] text-cyan">
                        <span className="relative flex h-2 w-2">
                          <span className="absolute h-full w-full animate-pulse-ring rounded-full bg-cyan opacity-60" />
                          <span className="relative h-2 w-2 rounded-full bg-cyan" />
                        </span>
                        {judgeState === 'pending' ? '已进入评测队列…' : '正在运行测试点…'}
                      </div>
                      <span className="font-mono text-[10px] text-cyan">{Math.round(progress)}%</span>
                    </div>
                    <Progress value={progress} tone="cyan" />
                    <div className="flex flex-wrap gap-1.5">
                      {Array.from({ length: 12 }).map((_, i) => (
                        <span
                          key={i}
                          className={cn(
                            'h-2 w-2 rounded-full transition',
                            i < Math.floor((progress / 100) * 12) ? 'bg-cyan' : 'bg-ghost-strong',
                            judgeState === 'judging' && i === Math.floor((progress / 100) * 12) && 'animate-pulse',
                          )}
                        />
                      ))}
                    </div>
                    <div className="font-mono text-[9px] text-faint">JUDGE NODE nexus-judge-02 · {judgeState === 'pending' ? 'QUEUED' : 'RUNNING'}</div>
                  </div>
                )}

                {judgeState === 'done' && judgeResult && statusMeta && StatusIcon && (
                  <>
                    <div className={cn('rounded-xl border p-3.5', statusMeta.border, statusMeta.bg)}>
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <StatusIcon className={cn('h-7 w-7', statusMeta.text)} />
                          <div>
                            <div className={cn('text-[17px] font-semibold', statusMeta.text)}>{verdictMeta[judgeResult.status].label}</div>
                            <div className="font-mono text-[9px] uppercase tracking-[0.12em] text-faint">
                              {verdictMeta[judgeResult.status].short} · {judgeResult.status}
                            </div>
                          </div>
                        </div>
                        <div className="flex gap-5 text-right font-mono text-[10px]">
                          <div>
                            <div className="text-ink">{judgeResult.passed}/{judgeResult.total}</div>
                            <div className="text-[8px] text-faint">测试点</div>
                          </div>
                          <div>
                            <div className="text-ink">{judgeResult.runtimeMs} ms</div>
                            <div className="text-[8px] text-faint">耗时</div>
                          </div>
                          <div>
                            <div className="text-ink">{judgeResult.memoryMb} MB</div>
                            <div className="text-[8px] text-faint">内存</div>
                          </div>
                        </div>
                      </div>

                      {judgeResult.status !== 'Compilation Error' && (
                        <div className="mt-3 flex flex-wrap gap-1">
                          {buildTestProgress(judgeResult.total, judgeResult.passed, judgeResult.status, 12, judgeResult.failingCase).map((t) => (
                            <span
                              key={t.index}
                              className={cn(
                                'h-2 w-2 rounded-full',
                                t.state === 'passed' ? 'bg-green' : t.state === 'failed' ? 'bg-rose' : 'bg-ghost-strong',
                              )}
                              title={`测试点 ${t.index}`}
                            />
                          ))}
                        </div>
                      )}

                      {judgeResult.compilerMessage && (
                        <pre className="mt-3 max-h-24 overflow-auto rounded-lg border border-line bg-[#0A1120] p-2.5 font-mono text-[10px] leading-5 text-rose/90">{judgeResult.compilerMessage}</pre>
                      )}
                    </div>
                    {judgeResult.example && (
                      <ExampleCompare example={judgeResult.example} />
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[9.5px] leading-5 text-faint">
                        {judgeResult.note}
                        {judgeResult.failingCase && judgeResult.status !== 'Accepted' ? ` 首次失败：测试点 #${judgeResult.failingCase}。` : ''}
                      </p>
                      <div className="flex items-center gap-1.5">
                        <Button size="sm" variant="secondary" className="h-7 px-2" onClick={handleSubmit} disabled={judging}>
                          <RotateCcw className="h-3 w-3" /> 重新评测
                        </Button>
                        <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => { setJudgeState('idle'); setJudgeResult(null); setProgress(0) }}>
                          清除结果
                        </Button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <Modal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="恢复模板代码？"
        description="当前编辑器中的代码将被清除，并重新载入所选语言模板。"
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setResetOpen(false)}>取消</Button>
            <Button variant="danger" onClick={resetCode}>清除并恢复</Button>
          </>
        }
      >
        <div className="rounded-lg border border-line bg-ghost p-3 font-mono text-[10.5px] text-faint">
          {langOptions.find((l) => l.value === lang)?.label} · 当前代码 {lines.length} 行 / {code.length} 字符
        </div>
      </Modal>
    </div>
  )
}

function DiffText({ text, at, tone }: { text: string; at?: number; tone: 'expected' | 'actual' }) {
  if (at === undefined || at < 0 || at >= text.length) return <>{text}</>
  const before = text.slice(0, at)
  const ch = text[at]
  const after = text.slice(at + 1)
  return (
    <>
      {before}
      <mark className={tone === 'actual' ? 'rounded bg-rose/30 px-0.5 text-rose' : 'rounded bg-amber/20 px-0.5 text-amber'}>{ch}</mark>
      {after}
    </>
  )
}

function ExampleCompare({ example }: { example: NonNullable<JudgeResult['example']> }) {
  return (
    <div className="rounded-xl border border-rose/20 bg-rose/[0.04]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rose/15 px-3 py-2">
        <div className="text-[11px] font-medium text-rose">错误示例 · 第一个差异已标出</div>
        <span className="font-mono text-[9px] text-faint">第 {example.firstDiff + 1} 个字符起不同</span>
      </div>
      <div className="grid gap-px bg-line sm:grid-cols-3">
        <div className="bg-[#0A1120] p-2.5">
          <div className="mb-1 text-[9.5px] text-faint">输入</div>
          <pre className="whitespace-pre-wrap font-mono text-[10.5px] leading-5 text-[#C6D4E8]">{example.input}</pre>
        </div>
        <div className="bg-[#0A1120] p-2.5">
          <div className="mb-1 text-[9.5px] text-faint">期望输出</div>
          <pre className="whitespace-pre-wrap font-mono text-[10.5px] leading-5 text-green"><DiffText text={example.expected} at={example.firstDiff} tone="expected" /></pre>
        </div>
        <div className="bg-[#0A1120] p-2.5">
          <div className="mb-1 text-[9.5px] text-faint">实际输出</div>
          <pre className="whitespace-pre-wrap font-mono text-[10.5px] leading-5 text-rose"><DiffText text={example.actual} at={example.firstDiff} tone="actual" /></pre>
        </div>
      </div>
    </div>
  )
}
