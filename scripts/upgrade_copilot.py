from pathlib import Path

p = Path('src/pages/Copilot.tsx')
s = p.read_text(encoding='utf-8')

s = s.replace("import { useEffect, useRef, useState } from 'react'", "import { useEffect, useMemo, useRef, useState } from 'react'")
s = s.replace("const { messages, streaming, send, stop, reset } = useAiChat(welcome)", "const { messages, streaming, thinking, send, stop, reset, load } = useAiChat(welcome)")

# add thread data after modeIcons map
anchor = "const sampleCode = `#include <bits/stdc++.h>"
threads = """const historyThreads: { id: string; title: string; mode: AiMode; time: string; preview: string; messages: { role: 'user' | 'assistant'; content: string }[] }[] = [
  {
    id: 'h1',
    title: '单调栈 · 每日温度',
    mode: 'hint',
    time: '今天 14:20',
    preview: '第二层提示：栈内保留未找到更高温度的下标',
    messages: [
      { role: 'assistant', content: '这题的关键是维护一个仍然“有希望”的下标集合。\\n\\n你可以先问自己：新元素到来时，哪些下标可以被确定答案？' },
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
      { role: 'assistant', content: '当前实现是标准的二维 DP，时间复杂度 O(|s|·|t|)。\\n\\n空间可以压缩到两行：转移只依赖上一行与当前行左侧。' },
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
      { role: 'assistant', content: '你的图论维度目前为 68，建议用 7 天完成一次从模板到综合题的补强。\\n\\nD1–D2 最短路，D3–D4 生成树，D5 拓扑排序，D6 综合训练，D7 复盘。' },
      { role: 'user', content: '每天只有 45 分钟够吗？' },
      { role: 'assistant', content: '够。把 45 分钟拆成 10 分钟阅读、25 分钟做题、10 分钟写复盘，坚持一周比一次刷 4 小时更有效。' },
    ],
  },
]

""" + anchor
s = s.replace(anchor, threads, 1)

# state additions
s = s.replace("  const [hintLevel, setHintLevel] = useState(1)", "  const [hintLevel, setHintLevel] = useState(1)\n  const [activeThread, setActiveThread] = useState<string | null>(null)")
s = s.replace("  const selectedProblem = problems.find((p) => p.id === selectedProblemId) ?? problems[0]", """  const selectedProblem = problems.find((p) => p.id === selectedProblemId) ?? problems[0]
  const codeInsight = useMemo(() => {
    const nested = /for[\\s\\S]{0,500}for/.test(code)
    const hasSort = /sort|priority_queue|heap/i.test(code)
    const hasRecursion = /dfs|recursion|backtrack/i.test(code)
    return {
      time: nested ? 'O(n²)' : hasSort ? 'O(n log n)' : 'O(n)',
      space: hasRecursion ? 'O(n)' : nested ? 'O(1)' : 'O(n)',
      lines: code.split('\\n').length,
    }
  }, [code])""")

s = s.replace("  }, [messages, streaming])", "  }, [messages, streaming, thinking])")

# newChat clears active thread
s = s.replace("""  const newChat = () => {
    reset(welcome)
    setHintLevel(1)
    toast('info', '已开始新对话', '上下文保持不变，你可以继续追问。')
  }""", """  const newChat = () => {
    reset(welcome)
    setHintLevel(1)
    setActiveThread(null)
    toast('info', '已开始新对话', '上下文保持不变，你可以继续追问。')
  }

  const openThread = (thread: (typeof historyThreads)[number]) => {
    setActiveThread(thread.id)
    setMode(thread.mode)
    load(thread.messages, thread.mode)
  }""")

# add recent threads under capabilities before context card
s = s.replace("""          <div className="m-2 mt-1 rounded-lg border border-line bg-ghost p-2.5">
            <div className="mono-label">CONTEXT</div>""", """          <div className="border-t border-line px-3.5 pb-2 pt-3">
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
                  <div className="mt-0.5 flex items-center gap-1.5 pl-2.5 font-mono text-[7.5px] text-faint">
                    <span>{thread.time}</span>
                    <span className="text-white/10">·</span>
                    <span className="truncate">{thread.preview}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
          <div className="m-2 mt-1 rounded-lg border border-line bg-ghost p-2.5">
            <div className="mono-label">CONTEXT</div>""")

# thinking indicator + streaming button condition + preset disabled
s = s.replace("""            {streaming && (
              <button onClick={stop} className="mx-auto flex items-center gap-1.5 rounded-full border border-line-strong bg-surface px-3 py-1 text-[9px] text-faint transition hover:text-ink">
                <Square className="h-2.5 w-2.5" /> 停止生成
              </button>
            )}""", """            {thinking && (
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
            )}""")
s = s.replace("disabled={streaming}\n                  onClick={() => dispatch(preset)}", "disabled={streaming || thinking}\n                  onClick={() => dispatch(preset)}")
s = s.replace("{streaming ? (\n                <Button variant=\"secondary\" size=\"icon\" className=\"h-10 w-10\" onClick={stop} aria-label=\"停止\">", "{(streaming || thinking) ? (\n                <Button variant=\"secondary\" size=\"icon\" className=\"h-10 w-10\" onClick={stop} aria-label=\"停止\">")
s = s.replace("onClick={submit} disabled={!input.trim()}", "onClick={submit} disabled={!input.trim() || thinking}")

# replace weekly signal with knowledge + complexity
start = s.index('          <div className="panel p-3.5">\n            <div className="mono-label mb-2">WEEKLY SIGNAL</div>')
end = s.index('          <div className="panel p-3.5">\n            <div className="flex items-center gap-1.5">\n              <Info className="h-3 w-3 text-amber" />', start)
replacement = """          <div className="panel p-3.5">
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

"""
s = s[:start] + replacement + s[end:]

p.write_text(s, encoding='utf-8')
print('copilot upgraded')