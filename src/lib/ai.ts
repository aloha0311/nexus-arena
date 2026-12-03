import { currentUser, problemById, userAbility } from './data'
import type { Lang, Player, Problem } from './types'

export type AiMode =
  | 'mentor'
  | 'hint'
  | 'review'
  | 'debug'
  | 'explain'
  | 'plan'
  | 'author'
  | 'contest'

export const aiModeMeta: { id: AiMode; label: string; en: string; desc: string }[] = [
  { id: 'mentor', label: '算法导师', en: 'MENTOR', desc: '解释知识点，用提问引导你建立模型' },
  { id: 'hint', label: '解题提示', en: 'HINTS', desc: '分层提示，不直接泄露完整答案' },
  { id: 'review', label: '代码审查', en: 'REVIEW', desc: '分析正确性、复杂度与工程细节' },
  { id: 'debug', label: '调试诊断', en: 'DEBUG', desc: '定位 WA / TLE / RE 的可能原因' },
  { id: 'explain', label: '题目讲解', en: 'EXPLAIN', desc: '完整题解、思路拆解与复杂度分析' },
  { id: 'plan', label: '学习规划', en: 'PLAN', desc: '基于能力画像生成训练计划' },
  { id: 'author', label: '出题助手', en: 'AUTHOR', desc: '辅助生成题面、数据与测试点' },
  { id: 'contest', label: '赛事助手', en: 'OPERATE', desc: '生成公告、规则与赛制配置建议' },
]

export const aiPresets: Record<AiMode, string[]> = {
  mentor: [
    '解释一下单调栈的核心思想',
    '动态规划的状态设计有什么通用方法？',
    'Dijkstra 为什么不能处理负权边？',
    '如何快速分析一道题的时间复杂度？',
  ],
  hint: ['给我第 1 层提示', '再具体一点，但不要给代码', '我卡在边界条件上了', '这个方向值得继续想吗？'],
  review: ['审查我当前的解法', '我的代码会不会 TLE？', '空间复杂度还能优化吗？', '帮我检查边界情况'],
  debug: ['这段代码为什么 WA？', '我怀疑是边界问题', '帮我找出可能的死循环', '运行错误可能出在哪？'],
  explain: ['完整讲解当前题目', '用一个具体例子走一遍', '这题有几种解法？', '这题的关键观察是什么？'],
  plan: ['根据我的能力制定一周计划', '我想主攻动态规划', '每天只有 45 分钟，怎么练？', '如何从 2100 上到 2400？'],
  author: ['生成一道图论中等题', '为题目补充一组极限数据', '帮我设计题面结构', '检查这组测试数据的强度'],
  contest: ['写一份赛事开始公告', '生成 3 小时个人赛规则', '评估这场比赛的难度配置', '写一段赛前温馨提示'],
}

const FENCE = '```'

export interface AiContext {
  problem?: Problem
  code?: string
  hintLevel?: number
  lang?: Lang
  user?: Player
}

const fallbackProblem = (ctx: AiContext) =>
  ctx.problem ?? (ctx.code ? undefined : problemById(1013))

export function buildAiReply(mode: AiMode, prompt: string, ctx: AiContext = {}): string {
  const problem = fallbackProblem(ctx)
  const user = ctx.user ?? currentUser

  switch (mode) {
    case 'mentor':
      return mentorReply(prompt, ctx)
    case 'hint':
      return hintReply(prompt, ctx, problem)
    case 'review':
      return reviewReply(ctx, problem)
    case 'debug':
      return debugReply(prompt, ctx, problem)
    case 'explain':
      return explainReply(prompt, ctx, problem)
    case 'plan':
      return planReply(prompt, user)
    case 'author':
      return authorReply(prompt)
    case 'contest':
      return contestReply(prompt)
    default:
      return '我在。你可以从左侧选择一个能力，或直接描述你遇到的问题。'
  }
}

function mentorReply(prompt: string, ctx: AiContext) {
  const p = prompt.toLowerCase()

  if (p.includes('单调栈') || p.includes('栈')) {
    return `## 单调栈：把「下一个更大元素」变成线性时间

单调栈的核心不是“栈”，而是**维护一个仍然有希望成为答案的下标集合**。

- 当新元素比栈顶大时，栈顶的“下一个更大元素”就被确定了；
- 确定后就弹出，不会再影响后续；
- 栈内元素因此保持单调，每个元素最多进出一次。

以题目「每日温度」为例，栈中存的是**还没找到更高温度的日子下标**：

${FENCE}cpp
while (!st.empty() && temperatures[i] > temperatures[st.top()]) {
    ans[st.top()] = i - st.top();
    st.pop();
}
st.push(i);
${FENCE}

关键问题留给你：**什么时候应该用单调递增栈，什么时候用单调递减栈？** 试着从“我要找的是左边还是右边、更大还是更小”推导一次，比背结论更有用。`
  }

  if (p.includes('动态规划') || p.includes('dp')) {
    return `## 动态规划：先把“选择”写清楚

DP 不是一种算法，而是一种**避免重复计算的状态化搜索**。我通常按这五步走：

1. **定义状态**：一句话说清 \`dp[i][j]\` 代表什么。必须能覆盖子问题，且无后效性。
2. **写转移**：考虑“最后一步选择”，穷尽所有可能并取最优。
3. **定边界**：空集、0、负数等情况的初值。
4. **确定顺序**：保证转移依赖的状态已计算。
5. **反推答案**：答案不一定是 \`dp[n]\`，也可能是所有状态的最大值。

你在当前题目里可以先回答我一个问题：**最后一步操作/最后一个元素，有哪几种可能？** 把“最后一步”想清楚，转移方程往往就自己出现了。

${ctx.problem ? `当前题目「${ctx.problem.title}」的标签是 ${ctx.problem.tags.join('、')}。如果你愿意，我可以按这个框架陪你推一遍，但不会直接给最终代码。` : ''}`
  }

  if (p.includes('dijkstra') || p.includes('最短路') || p.includes('负权')) {
    return `## 为什么 Dijkstra 怕负权边

Dijkstra 的正确性依赖一个假设：**当前距离最小的未确定节点，其最短距离已经被确定**。非负边权保证“绕路”不会让距离变小，所以这个节点可以安全“定型”。

负权边会打破它：

- 一个已经出堆的节点，可能通过后续的负权边被再次松弛；
- 此时它的距离已参与过其他人的松弛，结果不再可信。

替代方案：

- **Bellman–Ford / SPFA**：允许负权，可检测负环，O(nm)。
- **Johnson 算法**：用势能重标定后，对所有源跑 Dijkstra。
- 若图是 DAG，直接按拓扑序 DP，O(n+m)。

面试追问常是：“如果负权边但无负环，能否改造 Dijkstra？” 答案是能，但需要势能函数——你可以顺着这条线继续想。`
  }

  if (p.includes('二分') || p.includes('binary')) {
    return `## 二分：写对边界的三个习惯

1. **先写出单调谓词**。二分的对象不是“数组”，而是“满足条件的边界”。
2. **统一区间定义**。要么全程 \`[l, r]\` 闭区间，要么全程 \`[l, r)\`，不要混用。
3. **用具体小样例手推**。长度为 0、1、2 的数组，以及目标在两端的情况。

最不容易错的模板是“找第一个满足 check 的位置”：

${FENCE}cpp
int l = 0, r = n;              // [l, r)
while (l < r) {
    int mid = l + (r - l) / 2;
    if (check(mid)) r = mid;
    else l = mid + 1;
}
return l;                       // 可能等于 n
${FENCE}

当前题目如果涉及旋转数组，先问自己：**哪一半一定有序？** 这个问题想明白，区间收缩就非常自然。`
  }

  if (p.includes('复杂度')) {
    return `## 复杂度分析的实用顺序

1. 数循环：嵌套循环相乘；注意内层是否随外层变化（可能是 n log n 而非 n²）。
2. 看数据结构：\`unordered_map\` 平均 O(1)，但最坏 O(n)；\`priority_queue\` 单次 O(log n)。
3. 递归：写递归式，优先考虑主定理；树形 DP 通常是 O(n)。
4. 常数也要命：1e8 次简单操作约 1 秒，递归与哈希的常数更大。

一个实用对照：

- n ≤ 20：指数级可行
- n ≤ 500：O(n³)
- n ≤ 5000：O(n²)
- n ≤ 2e5：O(n log n)
- n ≤ 1e6：O(n)

把你当前代码贴到右侧，我可以结合具体循环帮你估一个真实量级。`
  }

  return `好问题。我们先不急着找答案，先把问题讲清楚：

1. **输入规模是多少？** 它决定了可行的时间复杂度上限。
2. **题目要求的“答案”可以怎样表示？** 计数、最值、方案还是构造？
3. **有没有一个更小的子问题？** 如果去掉最后一个元素/最后一步操作，答案如何变化？

${ctx.problem ? `当前题目是「${ctx.problem.title}」（${ctx.problem.difficulty}，标签：${ctx.problem.tags.join('、')}）。你可以先告诉我你的初步方向，我帮你判断它是否成立，而不是直接给你完整解法。` : '你也可以把题目或思路贴给我，我会按“建模 → 转移 → 边界 → 复杂度”的顺序帮你检查。'}

> 提示：切换到「解题提示」模式，我可以按三层提示逐步引导；需要完整讲解时再切到「题目讲解」。`
}

function hintReply(prompt: string, ctx: AiContext, problem?: Problem) {
  if (!problem) {
    return `当前没有绑定题目。你可以先打开任意题目，或在右侧选择一道题作为上下文。

不过通用提示框架依然有效：

- **第 1 层**：这个问题的输入结构是什么？哪些信息是“必须记住”的？
- **第 2 层**：尝试把暴力解法写出来，找出重复计算的子问题。
- **第 3 层**：用哈希/栈/DP/图论中的哪一个来消除重复？

告诉我题目，我可以给出更具体的分层提示。`
  }

  const level = Math.min(3, Math.max(1, ctx.hintLevel ?? 1))
  const hint = problem.hints[level - 1] ?? problem.hints[0]
  const next = level < 3 ? '\n\n如果这个方向还不够，告诉我「再具体一点」，我不会直接给出完整代码。' : '\n\n这已经是最具体的一层。建议先自己写一版，再切到「代码审查」让我检查。'

  return `### 第 ${level} 层提示 · ${problem.title}

${hint}${next}

> 我只解释思路与方向。完整实现需要你自己完成，这也正是训练发生的地方。`
}

function reviewReply(ctx: AiContext, problem?: Problem) {
  const code = ctx.code?.trim() ?? ''
  const lines = code ? code.split('\n').length : 0
  const isTemplate = !code || /TODO|在这里实现你的解法/.test(code)
  const nestedLoop = /for\s*\([^)]*\)[\s\S]{0,600}?for\s*\(/.test(code)
  const hasSort = /\.sort|sort\s*\(/.test(code)
  const hasRecursion = /\b(dfs|solve|f)\s*\([^)]*\)[\s\S]*\b\1\s*\(/.test(code) || /dfs\s*\(/.test(code)
  const hasMap = /unordered_map|HashMap|dict|Map\(/.test(code)
  const hasLongLong = /long long|int64|BigInteger/.test(code)

  if (isTemplate) {
    return `### 代码审查 · 尚未开始

右上角编辑器里目前还是模板代码（${lines} 行，未检测到有效解法）。

- 请先写出一个能通过样例的版本，哪怕复杂度不优；
- 我会优先检查**正确性**，再讨论优化；
- 如果你需要方向，切换到「解题提示」拿分层提示，而不是直接要代码。

> 当前题目：${problem?.title ?? '未选择'}${problem ? ` · ${problem.timeLimit} / ${problem.memoryLimit}` : ''}`
  }

  return `### 代码审查 · ${problem?.title ?? '当前编辑区'}

**规模**：${lines} 行，${code.length} 字符。

**复杂度评估**

- ${nestedLoop ? '检测到嵌套循环，最坏情况可能是 O(n²)。请确认内层规模是否受题目约束允许。' : '未检测到明显的嵌套循环，时间上大概率是线性或线性对数级。'}
- ${hasSort ? '使用了排序，至少带来 O(n log n) 的代价；如果需要多次查询，考虑离线处理。' : '没有使用排序；如果依赖顺序，请确认输入是否已有序。'}
- ${hasMap ? '使用了哈希结构，平均 O(1)，但注意最坏情况与哈希冲突。' : '可以考虑用哈希表把查找从 O(n) 降到 O(1)。'}
- ${hasRecursion ? '存在递归调用，请确认递归深度不会触及栈上限；树形 DP 通常安全。' : '没有明显递归。'}

**正确性风险**

- 边界：空输入、单元素、全相等元素是否覆盖？
- ${hasLongLong ? '已使用 64 位整数，注意输出格式与取模。' : '若元素可达 1e9 且需要累加，检查是否可能溢出 32 位。'}
- 样例通过不代表正确，尝试构造反例，尤其是与贪心选择相关的场景。

**下一步**：先补充 2 组边界测试，再提交。${problem ? `本题限制 ${problem.timeLimit} / ${problem.memoryLimit}，当前思路在规模上${nestedLoop && problem.constraints.some((c) => /100000|200000|10⁵/.test(c)) ? '存在超时风险。' : '是可接受的。'}` : ''}`
}

function debugReply(prompt: string, ctx: AiContext, problem?: Problem) {
  const code = ctx.code ?? ''
  const suspects: string[] = []

  if (!/long long|int64/.test(code)) suspects.push('**整数溢出**：若答案或中间量可能超过 2×10⁹，`int` 会溢出，改用 `long long`。')
  if (/while\s*\(\s*(true|1)\s*\)/.test(code) && !/\bbreak\b/.test(code)) suspects.push('**死循环**：`while(true)` 中没有检测到 `break`，请确认退出条件。')
  if (/for\s*\([^;]*;[^;]*<=?\s*n\s*;/.test(code) && !/\[n\s*\+\s*1\]/.test(code)) suspects.push('**数组越界**：循环到 `n` 时，长度为 `n` 的数组会发生越界；确认是 0-based 还是 1-based。')
  if (/scanf|cin/.test(code) && !/ios::sync_with_stdio|scanf/.test(code)) suspects.push('**输入同步**：大量输入时建议关闭流同步，避免 TLE 而非逻辑错误。')
  if (/dfs\s*\(|recursion/.test(code) && !/vis|visited|memo/.test(code)) suspects.push('**重复访问**：递归/DFS 中没有看到访问标记或记忆化，可能重复计算或无限递归。')

  if (suspects.length === 0) {
    suspects.push('**边界条件**：先用题目样例、最小规模、最大规模三组输入手推，确认下标与结束条件。')
    suspects.push('**读入格式**：核对换行、空格与多组数据的读取方式，样例通过但隐藏测试失败常源于此。')
  }

  return `### 调试诊断 · ${problem?.title ?? '当前代码'}

我先给出 ${Math.min(3, suspects.length)} 个最可能的方向，按概率排序：

${suspects.map((s, i) => `${i + 1}. ${s}`).join('\n')}

**建议的最小复现步骤**

1. 用题目第一个样例单步执行，打印关键变量；
2. 构造一个“退化输入”（n = 1 或全相同），观察是否符合预期；
3. 若结果随机波动，检查未初始化变量与哈希迭代顺序。

${prompt.includes('TLE') || prompt.includes('超时') ? '\n**TLE 专项**：先估算循环次数上限。如果是 1e8 级别，C++ 可能勉强通过，Python 基本会超时；考虑换算法或降低常数。' : ''}

> 我看不到真实运行数据。把错误信息或反例输入贴给我，判断会更准确。`
}

function explainReply(prompt: string, ctx: AiContext, problem?: Problem) {
  if (!problem) {
    return `请先从题库打开一道题目，或在对话里告诉我题号，我会按「题意 → 关键观察 → 算法 → 复杂度 → 易错点」的结构讲解。`
  }

  const editorial =
    problem.editorial ??
    `本题的核心是${problem.tags[0]}。先确定状态/数据结构，再验证每个操作能否在限制内完成。官方题解尚未发布，但你可以结合分层提示推导。`

  return `## 题目讲解 · ${problem.title}

**题意重述**

${problem.statement.split('\n')[0]}

**关键观察**

${problem.hints[2] ?? problem.hints[0]}

**解法**

${editorial}

**复杂度**

根据上述路径，目标复杂度应与题目限制匹配：时间 ${problem.timeLimit}、空间 ${problem.memoryLimit}。若你的实现高出一档，优先检查重复计算与数据结构选择。

**易错点**

- 输入输出格式与多组数据的处理；
- 边界：${problem.constraints[0]}；
- 不要假设元素互不相同或已排序，除非题目明确说明。

> 这只是讲解。建议你先独立实现，再切到「代码审查」对照检查。`
}

function planReply(prompt: string, user: Player) {
  const weakest = [...userAbility].sort((a, b) => a.score - b.score)[0]
  const strongest = [...userAbility].sort((a, b) => b.score - a.score)[0]
  const focus =
    prompt.includes('动态规划') || prompt.includes('dp')
      ? '动态规划'
      : prompt.includes('图论')
        ? '图论'
        : weakest.subject

  return `## 7 天训练计划 · 目标 +40 Rating

**能力画像**：${user.name}（${user.rating}）。强项是${strongest.subject}（${strongest.score}），当前短板是${weakest.subject}（${weakest.score}）。本次计划以 **${focus}** 为主线。

| 天 | 任务 | 时长 |
|---|---|---|
| D1 | 复习${focus}基础模型，完成 2 道 Easy 建立手感 | 45 min |
| D2 | 完成 2 道 Medium 并写题解摘要（不看答案） | 60 min |
| D3 | 复盘 D2 错题，整理 3 个可复用的状态设计 | 45 min |
| D4 | 参加一场 45 分钟周赛，训练限时决策 | 60 min |
| D5 | 回做 1 道 Hard，允许看提示但不看代码 | 75 min |
| D6 | 混合训练：1 道${focus} + 1 道${strongest.subject} | 60 min |
| D7 | 完整复盘：提交记录、复杂度、失误类型 | 30 min |

**执行建议**

- 每天固定同一时间段，先做 10 分钟热身题；
- 每道题先写 3 行思路再动键盘；
- 错题记录“错因分类”，而不是只抄答案；
- 连续签到已有 ${user.streak} 天，别断。

> 计划会随你的提交数据更新。当前为演示模式，训练计划不会自动写入日历。`
}

const authorTopics: Record<string, { title: string; tags: string[] }> = {
  图论: { title: '最小瓶颈路径', tags: ['图论', '并查集', '二分'] },
  动态规划: { title: '环形房屋打劫', tags: ['动态规划', '状态分类'] },
  字符串: { title: '最短包含子序列', tags: ['字符串', '贪心', '双指针'] },
  贪心: { title: '区间调度最大化', tags: ['贪心', '排序'] },
  数学: { title: '模意义下的线性递推', tags: ['数学', '矩阵快速幂'] },
  数据结构: { title: '带删除的区间中位数', tags: ['数据结构', '对顶堆'] },
}

function authorReply(prompt: string) {
  const key = Object.keys(authorTopics).find((k) => prompt.includes(k)) ?? '图论'
  const topic = authorTopics[key]
  return `## 出题草稿 · ${topic.title}

**建议难度**：Medium
**算法标签**：${topic.tags.join('、')}
**建议时限**：1.5 s / 256 MB，测试点 16 组（含 2 组极限）

**题面骨架**

给定一张包含 n 个节点、m 条边的无向连通图，每条边有正整数权值。定义一条路径的“瓶颈”为路径上边权的最大值。请求出从 1 到 n 的所有路径中，瓶颈的最小可能值。

**输入格式**

第一行两个整数 n、m。接下来 m 行，每行三个整数 u、v、w。

**输出格式**

输出一个整数，表示最小瓶颈值。

**样例设计**

${FENCE}
4 4
1 2 5
2 4 3
1 3 8
3 4 1
${FENCE}

输出：${FENCE}3${FENCE}（路径 1→2→4，瓶颈为 5 与 3 的最大值 3；路径 1→3→4 瓶颈为 8。）

**数据设计建议**

- 30%：n ≤ 100，允许暴力；
- 60%：n ≤ 2000，m ≤ 10⁴；
- 100%：n ≤ 1e5，m ≤ 2e5，链式结构、菊花图、随机图各 1 组；
- 注意生成器避免重边自环，并保证 1 与 n 连通。

**考察点**：最小生成树性质或并查集按边权加边，答案首次连通时的边权。通过率目标 35%–45%。`

}

function contestReply(prompt: string) {
  if (prompt.includes('公告')) {
    return `## 赛事公告草稿

**标题：NEXUS Open 2025 · Round 2 现已开始**

各位选手：

NEXUS Open 2025 第二轮「星轨杯」已于今日正式开赛，比赛时长为 3 小时，共 5 道题目。本轮为 Div.1 难度，计入 Rating。

**注意事项**

- 比赛期间禁止使用任何 AI 代码生成或补全服务；
- 题目按难度递增排列，建议先通读全部题目再决定开题顺序；
- 评测队列当前运行正常，如遇长时间 Pending，请稍候并关注公告；
- 赛后 24 小时内将进行代码相似度检测。

祝各位发挥出色。

—— NEXUS 赛事委员会`
  }

  if (prompt.includes('规则')) {
    return `## 3 小时个人赛 · 规则模板

1. **参赛形式**：个人赛，同一账号仅可报名一次，禁止代打。
2. **赛制**：ICPC 赛制，按通过题数与罚时排名。罚时 = AC 时刻 + 20 分钟 × 错误提交。
3. **题目**：共 5 题，难度从 Medium 到 Hard。
4. **环境**：仅可使用平台内置工作台，禁止本地 IDE、代码模板与外部 AI 服务。
5. **封榜**：结束前 30 分钟封榜，最终成绩以赛后结算为准。
6. **违规处理**：代码共享、多账号参赛、攻击判题系统，一律取消成绩并冻结账号 90 天。

**建议补充**：赛中报名是否计入 Rating、特殊评测（SPJ）说明、题面更正的处理方式。`
  }

  if (prompt.includes('难度') || prompt.includes('配置')) {
    return `## 赛制配置评估

**当前配置**：3 小时 / 5 题 / Div.1 / 预计 1200 人。

**难度分布建议**

- 1 道 Medium：保证参与感，目标 AC 率 55%；
- 1 道 Medium-Hard：区分中段选手，目标 30%；
- 2 道 Hard：核心区分题，目标 12%–18%；
- 1 道 Hard+：为前 5% 准备，目标 3%–6%。

**时间配置**：3 小时对 5 题偏紧，建议将开题顺序引导写入公告，避免选手在最后一题消耗过多时间。

**风险提示**：1200 人同时评测，峰值提交可能达到 800 次/分钟。建议提前 30 分钟扩容判题节点，并准备降级方案（延长评测超时而非比赛时长）。`
  }

  return `## 赛前温馨提示草稿

各位选手，比赛将在 30 分钟后开始：

- 请提前检查网络与浏览器环境，工作台建议使用最新版 Chrome/Edge；
- 报名信息与队伍信息将在此刻锁定，如需修改请立即联系组委会；
- 比赛开始后题目自动解锁，刷新页面不会丢失代码草稿；
- 如遇技术问题，请在赛事公告区反馈，不要重复刷新提交。

预祝比赛顺利。`
}

export { fallbackProblem }