import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  History,
  List,
  Sparkles,
  Terminal,
} from 'lucide-react'
import { useApp } from '../lib/store'
import { relTime, cn, fmtNum, langMeta, verdictMeta } from '../lib/utils'
import { starterCode } from '../lib/code'
import type { Lang, Submission } from '../lib/types'
import { Badge, DifficultyBadge, VerdictBadge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Tabs } from '../components/ui/Tabs'
import { EmptyState, Panel } from '../components/ui/Panel'
import { Markdown } from '../components/ui/Markdown'
import { ToastHost } from '../components/ui/Toast'
import { ProblemStatement } from '../components/solver/ProblemStatement'
import { ProblemForum } from '../components/solver/ProblemForum'
import { EditorConsole } from '../components/solver/EditorConsole'
import { AiAssistantDrawer } from '../components/solver/AiAssistantDrawer'
import { Logo } from '../components/layout/Logo'

type LeftTab = 'statement' | 'editorial' | 'forum' | 'submissions'

export function ProblemWorkspace() {
  const { id } = useParams()
  const { problems, submissions, isSolved, toast } = useApp()
  const navigate = useNavigate()
  const problem = problems.find((p) => p.id === Number(id))
  const [lang, setLang] = useState<Lang>('c')
  const [code, setCode] = useState(starterCode.c)
  const [leftTab, setLeftTab] = useState<LeftTab>(new URLSearchParams(window.location.search).get('forum') === '1' ? 'forum' : 'statement')
  const [mobileView, setMobileView] = useState<'statement' | 'code' | 'result'>('statement')
  const [aiOpen, setAiOpen] = useState(false)
  const [draftSaved, setDraftSaved] = useState(false)
  const search = new URLSearchParams(window.location.search)
  const from = search.get('from')
  const planKey = search.get('plan') ?? 'graph'
  const backTo =
    from === 'training'
      ? `/training?plan=${encodeURIComponent(planKey)}`
      : from === 'battle'
        ? '/contests'
        : from === 'admin'
          ? '/admin/problems'
          : '/problems'
  const nextProblemPath = (problemId: number) => `/problems/${problemId}${window.location.search}`
  const backLabel =
    from === 'training' ? '返回训练计划' : from === 'battle' ? '返回战报' : from === 'admin' ? '返回管理控制台' : '返回题库'

  const problemSubmissions = useMemo(
    () => (problem ? submissions.filter((s) => s.problemId === problem.id) : []),
    [submissions, problem],
  )

  const navIndex = problem ? problems.findIndex((p) => p.id === problem.id) : -1
  const prev = navIndex > 0 ? problems[navIndex - 1] : null
  const next = navIndex >= 0 && navIndex < problems.length - 1 ? problems[navIndex + 1] : null

  useEffect(() => {
    if (!problem) return
    let restored = ''
    try {
      restored = localStorage.getItem(`nexus.draft.${problem.id}.${lang}`) ?? ''
    } catch {
      restored = ''
    }
    setCode(restored || starterCode[lang])
    setDraftSaved(Boolean(restored))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [problem?.id, lang])

  useEffect(() => {
    setLeftTab(new URLSearchParams(window.location.search).get('forum') === '1' ? 'forum' : 'statement')
    setMobileView('statement')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [problem?.id])

  useEffect(() => {
    if (!problem) return
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem(`nexus.draft.${problem.id}.${lang}`, code)
      } catch {
        /* ignore */
      }
      if (code.trim() && code.trim() !== starterCode[lang].trim()) setDraftSaved(true)
    }, 350)
    return () => window.clearTimeout(timer)
  }, [code, lang, problem])

  const studentVisible = (problem?.status ?? 'published') === 'published' && (problem?.visibleToStudents ?? true)
  const isAdminView = from === 'admin'
  if (problem && !studentVisible && !isAdminView) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg p-6">
        <Panel className="w-full max-w-md p-8 text-center">
          <div className="text-sm text-ink">题目暂不可用</div>
          <p className="mt-2 text-xs text-muted">这道题目尚未发布或已被设为学生不可见。</p>
          <Link to="/problems" className="mt-4 inline-block text-xs text-brand-300">返回题库中心</Link>
        </Panel>
      </div>
    )
  }

  if (!problem) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg p-6">
        <Panel className="w-full max-w-md p-8 text-center">
          <div className="text-sm text-ink">题目不存在</div>
          <p className="mt-2 text-xs text-muted">编号 #{id} 未在题库中找到。</p>
          <Link to="/problems" className="mt-4 inline-block text-xs text-brand-300">返回题库中心</Link>
        </Panel>
      </div>
    )
  }

  const openHistory = () => {
    setLeftTab('submissions')
    setMobileView('statement')
  }

  const openEditorial = () => {
    setLeftTab('editorial')
    setMobileView('statement')
  }

  const openForum = () => {
    setLeftTab('forum')
    setMobileView('statement')
  }

  const copySubmission = async (submission: Submission, codeOnly: boolean) => {
    const text = codeOnly
      ? submission.code
      : [
          `题目：${submission.problemTitle} (#${submission.problemId})`,
          `评测结果：${verdictMeta[submission.status].label}`,
          `语言：${langMeta[submission.lang].label}`,
          `提交时间：${new Date(submission.timestamp).toLocaleString('zh-CN')}`,
          submission.runtimeMs !== undefined ? `运行时间：${submission.runtimeMs} ms` : null,
          submission.memoryMb !== undefined ? `内存占用：${submission.memoryMb} MB` : null,
          submission.code ? `\n提交代码：\n${submission.code}` : null,
        ].filter(Boolean).join('\n')
    if (!text) return
    try {
      await navigator.clipboard.writeText(text)
      toast('success', codeOnly ? '提交代码已复制' : '提交记录已复制')
    } catch {
      toast('error', '复制失败', '请检查浏览器的剪贴板权限。')
    }
  }

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-bg text-ink">
      {/* top bar */}
      <header className="flex h-14 shrink-0 items-center gap-2.5 border-b border-line bg-bg/95 px-3 backdrop-blur sm:gap-4 sm:px-4">
        <Link to={backTo} className="flex h-8 items-center gap-1 rounded-lg border border-line px-2 text-[11.5px] text-muted transition hover:border-line-strong hover:text-ink" aria-label={backLabel}>
          <ArrowLeft className="h-4 w-4" /> <span className="hidden sm:inline">{backLabel}</span>
        </Link>
        <Logo size={24} className="hidden sm:block" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="hidden text-[10.5px] text-faint sm:block">题目</span>
            <span className="font-mono text-[10px] text-faint">#{problem.id}</span>
            <span className="truncate text-[13px] font-medium text-ink">{problem.title}</span>
            <DifficultyBadge difficulty={problem.difficulty} />
            {isSolved(problem.id) && <Badge tone="green" dot className="hidden sm:inline-flex">已通过</Badge>}
            {draftSaved && <span className="hidden items-center gap-1 text-[10px] text-amber md:flex"><span className="h-1.5 w-1.5 rounded-full bg-amber" /> 草稿已保留</span>}
          </div>
          <div className="mt-0.5 hidden text-[10.5px] text-faint lg:block">练习模式 · {problem.category} · 运行样例与提交评测分开</div>
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-1.5">
          <div className="flex shrink-0 items-center rounded-lg border border-line bg-ghost p-0.5 lg:hidden">
            {([
              ['statement', '题面'],
              ['code', '代码'],
              ['result', '结果'],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setMobileView(key)}
                aria-pressed={mobileView === key}
                className={cn('rounded-md px-2.5 py-1 text-[10.5px] transition', mobileView === key ? 'bg-ghost-strong text-ink' : 'text-faint')}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="hidden items-center gap-1 lg:flex">
            <button
              disabled={!prev}
              onClick={() => prev && navigate(nextProblemPath(prev.id))}
              className="rounded-lg p-2 text-faint transition hover:bg-ghost-strong hover:text-ink disabled:opacity-30"
              title={prev ? `上一题：${prev.title}` : '已经是第一题'}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              disabled={!next}
              onClick={() => next && navigate(nextProblemPath(next.id))}
              className="rounded-lg p-2 text-faint transition hover:bg-ghost-strong hover:text-ink disabled:opacity-30"
              title={next ? `下一题：${next.title}` : '已经是最后一题'}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <div className="hidden h-5 w-px bg-ghost-strong sm:block" />
          <Button variant="secondary" size="sm" className="hidden h-8 sm:inline-flex" onClick={openHistory}>
            <History className="h-3.5 w-3.5" /> <span className="hidden sm:inline">提交记录</span>
          </Button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* left */}
        <aside
          className={cn(
            'min-h-0 w-full flex-col border-r border-line bg-surface/20 lg:flex lg:w-[42%] lg:min-w-[400px] xl:w-[44%]',
            mobileView === 'statement' ? 'flex' : 'hidden',
          )}
        >
          <div className="shrink-0 border-b border-line px-4 pt-1">
            <Tabs
              variant="underline"
              tabs={[
                { key: 'statement', label: '题目描述' },
                { key: 'editorial', label: '官方题解' },
                { key: 'forum', label: '题目论坛' },
                { key: 'submissions', label: '提交记录', count: problemSubmissions.length },
              ]}
              value={leftTab}
              onChange={(v) => setLeftTab(v as LeftTab)}
            />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {leftTab === 'statement' && (
              <ProblemStatement
                problem={problem}
                practice
                onOpenEditorial={openEditorial}
                onOpenSolutions={openForum}
              />
            )}

            {leftTab === 'forum' && <ProblemForum problemId={problem.id} solved={isSolved(problem.id)} />}

            {leftTab === 'editorial' && (
              <div className="p-5 sm:p-6">
                <div className="mb-4 flex items-center justify-between border-b border-line pb-3">
                  <div>
                    <div className="mono-label">EDITORIAL</div>
                    <h2 className="mt-1 text-[16px] font-semibold text-ink">官方题解 · {problem.title}</h2>
                  </div>
                  <Badge tone="brand">NEXUS LAB</Badge>
                </div>
                {problem.editorial ? (
                  <>
                    <Markdown content={problem.editorial} />
                    <div className="mt-5 rounded-xl border border-line bg-ghost p-3.5">
                      <div className="mono-label mb-2">LIMITS</div>
                      <div className="grid grid-cols-2 gap-2 text-[11px] text-muted">
                        <span>时间限制 <span className="float-right font-mono text-ink">{problem.timeLimit}</span></span>
                        <span>内存限制 <span className="float-right font-mono text-ink">{problem.memoryLimit}</span></span>
                        <span>通过率 <span className="float-right font-mono text-ink">{problem.acceptance}%</span></span>
                        <span>提交次数 <span className="float-right font-mono text-ink">{fmtNum(problem.submissionCount)}</span></span>
                      </div>
                    </div>
                  </>
                ) : (
                  <EmptyState
                    icon={<BookOpen className="h-5 w-5" />}
                    title="官方题解整理中"
                    description="这道题的官方题解尚未发布，可以先自己尝试或查看分层提示。"
                  />
                )}
                <div className="mt-5 border-t border-line pt-4">
                  <div className="mb-2 font-mono text-[9px] uppercase tracking-[0.14em] text-faint">分层提示</div>
                  <div className="space-y-2">
                    {problem.hints.map((hint, i) => (
                      <details key={i} className="group rounded-lg border border-line bg-ghost px-3 py-2">
                        <summary className="cursor-pointer list-none text-[11.5px] text-muted transition group-open:text-ink">
                          <span className="mr-2 font-mono text-[9px] text-brand-300">HINT {i + 1}</span>
                          展开提示
                        </summary>
                        <p className="mt-2 border-t border-line pt-2 text-[11px] leading-6 text-muted">{hint}</p>
                      </details>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {leftTab === 'submissions' && (
              <div className="p-5">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <div className="mono-label">SUBMISSIONS</div>
                    <div className="mt-1 text-[14px] font-semibold text-ink">我的提交记录</div>
                  </div>
                  <Badge tone="neutral">{problemSubmissions.length} 次</Badge>
                </div>
                {problemSubmissions.length === 0 ? (
                  <EmptyState
                    icon={<History className="h-5 w-5" />}
                    title="还没有提交过这道题"
                    description="在右侧编辑器写代码并点击「提交」，评测结果会出现在这里。"
                    action={<Button variant="secondary" size="sm" onClick={() => { setLeftTab('statement'); setMobileView('code') }}><Terminal className="h-3.5 w-3.5" /> 去写代码</Button>}
                  />
                ) : (
                  <div className="overflow-hidden rounded-xl border border-line">
                    <div className="grid grid-cols-[1fr_64px_70px_56px] gap-2 border-b border-line bg-ghost px-3 py-2 text-[9px] text-faint">
                      <span className="table-head">结果</span>
                      <span className="table-head">语言</span>
                      <span className="table-head text-right">耗时</span>
                      <span className="table-head text-right">时间</span>
                    </div>
                    <div className="divide-y divide-line">
                      {problemSubmissions.map((s) => (
                        <div key={s.id} className="px-3 py-2.5">
                          <div className="grid grid-cols-[1fr_64px_70px_56px] items-center gap-2">
                            <div className="flex items-center gap-2">
                              <VerdictBadge status={s.status} />
                              <span className="hidden text-[10px] text-muted sm:inline">{verdictMeta[s.status].label}</span>
                            </div>
                            <span className="font-mono text-[9.5px] text-muted">{langMeta[s.lang].label.split(' ')[0]}</span>
                            <span className="text-right font-mono text-[9.5px] text-faint">{s.runtimeMs ? `${s.runtimeMs}ms` : '—'}</span>
                            <span className="text-right font-mono text-[9px] text-faint">{relTime(s.timestamp)}</span>
                          </div>
                          <div className="mt-2 flex items-center gap-2 text-[10px]">
                            <button type="button" onClick={() => copySubmission(s, false)} className="inline-flex items-center gap-1 text-brand-300 transition hover:text-ink" title="复制评测结果和已保存的代码">
                              <Copy className="h-3 w-3" /> 复制记录
                            </button>
                            <button type="button" onClick={() => copySubmission(s, true)} disabled={!s.code} className="inline-flex items-center gap-1 text-muted transition hover:text-ink disabled:cursor-not-allowed disabled:opacity-40" title={s.code ? '只复制这次提交的代码' : '这条旧记录没有保存代码'}>
                              <Copy className="h-3 w-3" /> 复制代码
                            </button>
                            {!s.code && <span className="text-faint">代码未保存</span>}
                          </div>
                          {s.code && (
                            <details className="mt-2 text-[10px] text-muted">
                              <summary className="w-fit cursor-pointer hover:text-ink">查看提交代码</summary>
                              <pre className="mt-2 max-h-56 overflow-auto rounded-md bg-ghost p-3 font-mono text-[10px] leading-5 text-ink">{s.code}</pre>
                            </details>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </aside>

        {/* right */}
        <section className={cn('min-h-0 min-w-0 flex-1 flex-col', mobileView === 'code' || mobileView === 'result' ? 'flex' : 'hidden lg:flex')}>
          <EditorConsole
            problem={problem}
            code={code}
            setCode={setCode}
            lang={lang}
            setLang={setLang}
            onOpenAi={() => setAiOpen(true)}
            onOpenHistory={openHistory}
            resultOnly={mobileView === 'result'}
            onResultView={() => setMobileView('result')}
          />
        </section>
      </div>

      {/* AI 将在二期开放；组件保留。 */}
      <AiAssistantDrawer open={false} onClose={() => setAiOpen(false)} problem={problem} code={code} />
      <ToastHost />
    </div>
  )
}
