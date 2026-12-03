import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Check,
  Copy,
  FileCode2,
  RefreshCw,
  Sparkles,
  Square,
  Wand2,
} from 'lucide-react'
import { buildAiReply } from '../../lib/ai'
import { useApp } from '../../lib/store'
import type { Difficulty, Example, Problem } from '../../lib/types'
import { cn, difficultyMeta, downloadText } from '../../lib/utils'
import { PageHeader, Panel } from '../../components/ui/Panel'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Field, Input, Select, Textarea } from '../../components/ui/Form'
import { Markdown } from '../../components/ui/Markdown'

const directions = ['图论', '动态规划', '字符串', '贪心', '数学', '数据结构'] as const

const categoryMap: Record<string, string> = {
  图论: '图论',
  动态规划: '动态规划',
  字符串: '字符串算法',
  贪心: '贪心',
  数学: '数学',
  数据结构: '数据结构',
}

interface Draft {
  title: string
  statement: string
  inputFormat: string
  outputFormat: string
  example: Example
  constraints: string[]
  hints: string[]
}

const drafts: Record<string, Draft> = {
  图论: {
    title: '最小瓶颈路径',
    statement:
      '给定一张包含 n 个节点、m 条边的无向连通图，每条边有一个正整数权值。定义一条路径的「瓶颈」为路径上边权的最大值。\n\n请求出从节点 1 到节点 n 的所有路径中，瓶颈的最小可能值。',
    inputFormat: '第一行两个整数 n、m。接下来 m 行，每行三个整数 u、v、w，表示一条连接 u 与 v、权值为 w 的边。',
    outputFormat: '输出一个整数，表示从 1 到 n 的最小瓶颈值。',
    example: { input: '4 4\n1 2 5\n2 4 3\n1 3 8\n3 4 1', output: '3', note: '路径 1→2→4 的瓶颈为 3。' },
    constraints: ['2 ≤ n ≤ 100000', '1 ≤ m ≤ 200000', '1 ≤ w ≤ 10⁹'],
    hints: ['瓶颈由路径上最大的边决定，能否只关心边权不超过某个值的子图？', '把边按权值升序加入并查集，直到 1 与 n 连通。', '答案就是使 1 与 n 首次连通的那条边的权值，复杂度 O(m log m)。'],
  },
  动态规划: {
    title: '环形房屋打劫',
    statement:
      '你是一条环形街道上的规划师，街道上有 n 座房屋首尾相连，第 i 座房屋有非负价值的财物。相邻两座房屋不能在同一晚被进入。\n\n求一晚能获得的最大总价值。',
    inputFormat: '第一行一个整数 n。第二行 n 个非负整数，表示每座房屋的价值。',
    outputFormat: '输出最大总价值。',
    example: { input: '4\n2 3 2 1', output: '4', note: '选择第 1 座与第 3 座，得到 2 + 2 = 4。' },
    constraints: ['1 ≤ n ≤ 100000', '0 ≤ value ≤ 10⁹'],
    hints: ['环形约束的关键在于首尾不能同时选择。可以按是否选择第一座拆分问题。', '分别计算「不选最后一座」与「不选第一座」两条线性链的答案。', '线性链用 dp[i] = max(dp[i−1], dp[i−2] + a[i])，最后取两种情况的较大值。'],
  },
  字符串: {
    title: '最短包含子序列',
    statement:
      '给定一个长字符串 s 和一个短字符串 t，求 s 中长度最短的连续子串，使其包含 t 作为子序列。若不存在，输出 -1。',
    inputFormat: '第一行字符串 s，第二行字符串 t。',
    outputFormat: '输出最短子串的长度，或 -1。',
    example: { input: 'abcdebdde\nbde', output: '5', note: '子串 bcdeb 包含 bde 作为子序列。' },
    constraints: ['1 ≤ |t| ≤ |s| ≤ 20000', '字符串仅包含小写字母'],
    hints: ['先找到每个可能的匹配终点，再向左贪心地寻找最短起点。', '从左到右扫描，记录 t 的匹配进度；一旦完整匹配，就反向回退。', '每次完整匹配后从匹配起点后一位重新扫描，复杂度 O(|s|·|t|) 最坏，但实际很快。'],
  },
  贪心: {
    title: '区间调度最大化',
    statement:
      '给定 n 个闭区间，每个区间代表一项任务。你一次只能执行一项任务，且任务之间不能重叠。求最多能完成多少项任务。',
    inputFormat: '第一行一个整数 n。接下来 n 行，每行两个整数 l、r，表示任务区间。',
    outputFormat: '输出最多可完成的任务数量。',
    example: { input: '3\n1 3\n2 4\n3 5', output: '1', note: '任意两个区间都重叠，因此最多完成 1 项。' },
    constraints: ['1 ≤ n ≤ 100000', '0 ≤ l ≤ r ≤ 10⁹'],
    hints: ['希望为后续任务留下尽可能多的时间。哪一端的排序能保证这个性质？', '按右端点升序排序，每次选择与上一个结束时间不冲突的区间。', '用交换论证可证明该贪心最优，复杂度 O(n log n)。'],
  },
  数学: {
    title: '模意义下的线性递推',
    statement:
      '给定递推关系 f(n) = a·f(n−1) + b·f(n−2)，以及 f(0)、f(1)（均对 p 取模）。请计算 f(n) mod p，其中 n 可能极大。',
    inputFormat: '一行五个整数 a、b、f0、f1、n，以及模数 p。',
    outputFormat: '输出 f(n) mod p。',
    example: { input: '1 1 0 1 10 1000000007', output: '55', note: '这是斐波那契数列，第 10 项为 55。' },
    constraints: ['0 ≤ a, b, f0, f1 < p ≤ 10⁹ + 7', '1 ≤ n ≤ 10¹⁸'],
    hints: ['递推是线性的，n 巨大，考虑矩阵快速幂。', '构造 2×2 转移矩阵 [[a,b],[1,0]]，对向量 [f(n), f(n−1)] 做幂运算。', '用快速幂计算矩阵的 n−1 次方，再乘以初始向量，复杂度 O(log n)。'],
  },
  数据结构: {
    title: '带删除的区间中位数',
    statement:
      '维护一个初始为空的整数集合，支持插入、删除与查询中位数。若集合大小为偶数，中位数取中间两个数中较小的一个。',
    inputFormat: '第一行一个整数 q。接下来 q 行：1 x 表示插入，2 x 表示删除一个 x，3 表示查询中位数。',
    outputFormat: '对每次查询输出当前中位数。',
    example: { input: '5\n1 5\n1 3\n3\n1 9\n3', output: '3\n5', note: '查询时集合分别为 {3,5} 与 {3,5,9}。' },
    constraints: ['1 ≤ q ≤ 100000', '1 ≤ x ≤ 10⁹', '删除操作保证元素存在'],
    hints: ['需要同时支持两侧的极值查询。可以用两个堆，但删除怎么办？', '使用对顶堆 + 延迟删除（lazy deletion），或使用平衡树。', '左堆存较小一半（大根堆），右堆存较大一半（小根堆），用删除计数与重平衡维持大小关系。'],
  },
}

export function AdminAiAuthor() {
  const { addProblem, toast, problems } = useApp()
  const navigate = useNavigate()
  const [direction, setDirection] = useState<string>('图论')
  const [difficulty, setDifficulty] = useState<Difficulty>('Medium')
  const [tags, setTags] = useState('并查集, 二分')
  const [requirements, setRequirements] = useState('面向校赛中等水平，通过率目标 35%–45%。')
  const [output, setOutput] = useState('')
  const [generating, setGenerating] = useState(false)
  const [saved, setSaved] = useState(false)
  const timer = useRef<number | null>(null)

  useEffect(() => () => { if (timer.current) window.clearInterval(timer.current) }, [])

  const prompt = useMemo(
    () => `生成一道${direction}方向的${difficulty}题目，考察 ${tags || direction}。${requirements}`,
    [direction, difficulty, tags, requirements],
  )

  const stop = () => {
    if (timer.current) window.clearInterval(timer.current)
    timer.current = null
    setGenerating(false)
  }

  const generate = () => {
    stop()
    const reply = buildAiReply('author', prompt)
    setOutput('')
    setSaved(false)
    setGenerating(true)
    let cursor = 0
    timer.current = window.setInterval(() => {
      cursor += 3 + Math.floor(Math.random() * 5)
      setOutput(reply.slice(0, cursor))
      if (cursor >= reply.length) {
        if (timer.current) window.clearInterval(timer.current)
        timer.current = null
        setGenerating(false)
      }
    }, 18)
  }

  const copy = async () => {
    if (!output) return
    try {
      await navigator.clipboard.writeText(output)
      toast('success', '草稿已复制', '可以粘贴到题目编辑器或文档中继续修改。')
    } catch {
      toast('error', '复制失败', '浏览器未授予剪贴板权限。')
    }
  }

  const saveDraft = () => {
    const template = drafts[direction]
    if (!template) return
    const problem: Problem = {
      id: Math.max(2000, ...problems.map((p) => p.id)) + 1,
      slug: `ai-${direction}-${Date.now()}`,
      title: template.title,
      titleEn: template.title,
      difficulty,
      category: categoryMap[direction],
      tags: tags.split(/[,，、]/).map((t) => t.trim()).filter(Boolean),
      acceptance: 0,
      submissionCount: 0,
      timeLimit: '1 s',
      memoryLimit: '256 MB',
      statement: template.statement,
      inputFormat: template.inputFormat,
      outputFormat: template.outputFormat,
      examples: [template.example],
      constraints: template.constraints,
      hints: template.hints,
      status: 'review',
      updatedAt: Date.now(),
    }
    addProblem(problem)
    setSaved(true)
    toast('success', '已保存为题目草稿', `#${problem.id} ${problem.title} · 请前往题目管理审核发布。`)
    navigate('/admin/problems')
  }

  const exportMarkdown = () => {
    downloadText(`nexus-problem-draft-${Date.now()}.md`, output || '# 空草稿', 'text/markdown')
    toast('success', 'Markdown 已导出', '草稿可以带入外部编辑流程。')
  }

  return (
    <div>
      <PageHeader
        eyebrow="INTELLIGENCE / AUTHOR"
        title="AI 出题助手"
        description="与出题人协作生成题面、样例、约束与数据建议。所有生成内容都需要人工复核后才能发布。"
        actions={<Badge tone="brand" dot>DEMO MODE · 非真实模型</Badge>}
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-4">
          <Panel className="p-4">
            <div className="mb-3 flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-brand/25 bg-brand/10 text-brand-300"><Wand2 className="h-3.5 w-3.5" /></span>
              <div>
                <div className="text-[12.5px] font-semibold text-ink">出题配置</div>
                <div className="font-mono text-[8px] text-faint">PROMPT BUILDER</div>
              </div>
            </div>
            <div className="space-y-3">
              <Field label="题目方向">
                <Select value={direction} onChange={(e) => setDirection(e.target.value)}>
                  {directions.map((d) => <option key={d} value={d}>{d}</option>)}
                </Select>
              </Field>
              <Field label="建议难度">
                <Select value={difficulty} onChange={(e) => setDifficulty(e.target.value as Difficulty)}>
                  <option value="Easy">简单 · 目标 AC 55%</option>
                  <option value="Medium">中等 · 目标 AC 35%</option>
                  <option value="Hard">困难 · 目标 AC 15%</option>
                </Select>
              </Field>
              <Field label="考察标签" hint="用逗号分隔">
                <Input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="并查集, 二分" />
              </Field>
              <Field label="额外要求">
                <Textarea value={requirements} onChange={(e) => setRequirements(e.target.value)} className="min-h-[76px] text-[11.5px]" />
              </Field>
            </div>
            <div className="mt-3 rounded-lg border border-line bg-surface p-2.5">
              <div className="mono-label mb-1">PROMPT PREVIEW</div>
              <p className="font-mono text-[9px] leading-4 text-faint">{prompt}</p>
            </div>
            <div className="mt-3 flex gap-2">
              <Button variant="primary" className="flex-1" onClick={generate} loading={generating}>
                <Sparkles className="h-4 w-4" /> {generating ? '生成中…' : '生成题目草稿'}
              </Button>
              {generating && <Button variant="secondary" size="icon" onClick={stop} aria-label="停止生成"><Square className="h-3.5 w-3.5" /></Button>}
            </div>
          </Panel>

          <Panel className="p-4">
            <div className="mono-label mb-2">BOUNDARIES</div>
            <ul className="space-y-1.5 text-[9.5px] leading-4 text-faint">
              <li>· 演示模式使用预置模板生成，不调用真实模型。</li>
              <li>· 生成内容必须由出题人复核数论与边界条件。</li>
              <li>· 题面、样例与数据建议不会自动发布。</li>
              <li>· 保存草稿后会进入「待审核」状态。</li>
            </ul>
          </Panel>
        </div>

        <div className="xl:col-span-8">
          <Panel className="flex min-h-[620px] flex-col overflow-hidden xl:h-[calc(100vh-238px)]">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-gradient text-white"><Sparkles className="h-3.5 w-3.5" /></span>
                <div>
                  <div className="text-[12px] font-medium text-ink">生成结果</div>
                  <div className="font-mono text-[8px] text-faint">{direction} · {difficulty} · 草稿</div>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <Button variant="ghost" size="sm" className="h-7" onClick={copy} disabled={!output}><Copy className="h-3 w-3" /> 复制</Button>
                <Button variant="ghost" size="sm" className="h-7" onClick={exportMarkdown} disabled={!output}><FileCode2 className="h-3 w-3" /> 导出</Button>
                <Button variant="ghost" size="sm" className="h-7" onClick={generate}><RefreshCw className="h-3 w-3" /> 重新生成</Button>
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-5">
              {!output && !generating && (
                <div className="flex h-full flex-col items-center justify-center py-16 text-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-brand/25 bg-brand/[0.08] text-brand-300">
                    <Wand2 className="h-5 w-5" />
                  </span>
                  <div className="mt-4 text-[13px] font-medium text-ink">还没有生成题目草稿</div>
                  <p className="mt-1.5 max-w-sm text-[11px] leading-6 text-muted">
                    在左侧选择方向与难度，AI 出题助手会生成题面骨架、输入输出、样例、数据设计建议与考察点。生成完你可以直接保存为待审核题目。
                  </p>
                  <Button variant="secondary" size="sm" className="mt-4" onClick={generate}><Sparkles className="h-3.5 w-3.5" /> 试生成一道图论题</Button>
                </div>
              )}
              {output && (
                <div className={cn(generating && 'ai-caret')}>
                  <Markdown content={output} />
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-3">
              <div className="flex items-center gap-2 text-[9px] text-faint">
                <Badge tone="amber">待人工复核</Badge>
                <span>生成内容不构成可直接发布的题目。</span>
              </div>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" onClick={generate} disabled={generating}>
                  <RefreshCw className="h-3.5 w-3.5" /> 换一版
                </Button>
                <Button variant="primary" size="sm" onClick={saveDraft} disabled={!output || generating || saved}>
                  {saved ? <Check className="h-3.5 w-3.5" /> : <ArrowRight className="h-3.5 w-3.5" />}
                  {saved ? '已保存' : '保存为题目草稿'}
                </Button>
              </div>
            </div>
          </Panel>

          <div className="mt-3 grid grid-cols-3 gap-3">
            {[
              { l: '题面', v: '完整草稿', s: 'statement + examples' },
              { l: '测试建议', v: '16 组', s: '含 2 组极限数据' },
              { l: '目标通过率', v: difficulty === 'Easy' ? '55%' : difficulty === 'Medium' ? '38%' : '16%', s: '按难度估计' },
            ].map((s) => (
              <Panel key={s.l} className="p-3">
                <div className="mono-label">{s.l}</div>
                <div className="mt-1.5 font-display text-[14px] font-semibold text-ink">{s.v}</div>
                <div className="mt-0.5 font-mono text-[8px] text-faint">{s.s}</div>
              </Panel>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}