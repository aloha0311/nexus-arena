import type { Difficulty } from './types'

export interface TrainingTask {
  title: string
  problemId: number
  minutes: number
  /** 该任务对应的可读知识点全名 */
  topic: string
}

export interface TrainingPlan {
  key: string
  title: string
  short: string
  subtitle: string
  desc: string
  abilityKey: string
  abilityLabel: string
  abilityScore: number
  weeklyTarget: number
  tone: 'brand' | 'cyan' | 'green'
  tasks: TrainingTask[]
}

export const trainingPlans: TrainingPlan[] = [
  {
    key: 'graph',
    title: '图论突破 · 第 3 周',
    short: '图论训练',
    subtitle: '最短路 · 生成树 · 拓扑排序',
    desc: '每天安排一点时间练习最短路、生成树与图的遍历，从经典题逐步过渡到综合题。',
    abilityKey: 'graph',
    abilityLabel: '图论',
    abilityScore: 68,
    weeklyTarget: 4,
    tone: 'brand',
    tasks: [
      { title: 'Dijkstra 与堆优化', problemId: 1021, minutes: 25, topic: '单源最短路 · Dijkstra' },
      { title: '最小生成树 · Kruskal', problemId: 1017, minutes: 25, topic: '最小生成树 · Kruskal' },
      { title: '拓扑排序 · 课程表', problemId: 1025, minutes: 30, topic: '拓扑排序 · 有向无环图' },
      { title: '综合训练：岛屿数量', problemId: 1004, minutes: 25, topic: '图的遍历 · 连通块' },
    ],
  },
  {
    key: 'dp',
    title: '动态规划进阶 · 第 2 周',
    short: 'DP 训练',
    subtitle: '线性 DP · 区间 DP · 状态机',
    desc: '从状态设计出发，建立可复用的 DP 建模框架。适合已完成 20 道 DP 基础题的选手。',
    abilityKey: 'dp',
    abilityLabel: '动态规划',
    abilityScore: 74,
    weeklyTarget: 3,
    tone: 'cyan',
    tasks: [
      { title: '完全背包与零钱兑换', problemId: 1005, minutes: 30, topic: '完全背包 · 状态转移' },
      { title: '双串 DP：编辑距离', problemId: 1009, minutes: 35, topic: '双串动态规划' },
      { title: '状态机 DP：正则匹配', problemId: 1022, minutes: 40, topic: '状态机动态规划' },
    ],
  },
  {
    key: 'ds',
    title: '数据结构热身 · 第 1 周',
    short: '结构训练',
    subtitle: '栈 · 链表 · 哈希 · 线段树',
    desc: '用高通过率的经典题保持手感，同时为线段树与高级结构打基础。',
    abilityKey: 'ds',
    abilityLabel: '数据结构',
    abilityScore: 82,
    weeklyTarget: 4,
    tone: 'green',
    tasks: [
      { title: '栈：有效的括号', problemId: 1010, minutes: 15, topic: '栈 · 括号匹配' },
      { title: '单调栈：每日温度', problemId: 1008, minutes: 20, topic: '单调栈' },
      { title: '设计 LRU 缓存', problemId: 1020, minutes: 30, topic: '哈希表 · 双向链表' },
      { title: '回溯：全排列', problemId: 1014, minutes: 25, topic: '回溯 · 排列枚举' },
    ],
  },
  {
    key: 'basics',
    title: '算法入门 · 第 1 周',
    short: '基础入门',
    subtitle: '数组 · 字符串 · 栈 · 基础动态规划',
    desc: '适合刚开始练习的同学。先用四道基础题熟悉读题、提交和查看结果的流程。',
    abilityKey: 'basics',
    abilityLabel: '基础',
    abilityScore: 0,
    weeklyTarget: 4,
    tone: 'brand',
    tasks: [
      { title: '数组：两数之和', problemId: 1001, minutes: 20, topic: '数组 · 哈希表' },
      { title: '栈：有效的括号', problemId: 1010, minutes: 20, topic: '栈 · 括号匹配' },
      { title: '最大子数组和', problemId: 1013, minutes: 25, topic: '数组 · 基础动态规划' },
      { title: '基础练习：爬楼梯', problemId: 1006, minutes: 25, topic: '基础动态规划' },
    ],
  },
]

export const planById = (key?: string | null) =>
  trainingPlans.find((p) => p.key === key) ?? trainingPlans[0]

export function planProgress(plan: TrainingPlan, solvedIds: number[]) {
  const done = plan.tasks.filter((task) => solvedIds.includes(task.problemId))
  const total = plan.tasks.length
  const completed = done.length
  const percent = total ? Math.round((completed / total) * 100) : 0
  const next = plan.tasks.find((task) => !solvedIds.includes(task.problemId))
  const minutes = plan.tasks.reduce((sum, task) => sum + task.minutes, 0)
  return {
    completed,
    total,
    percent,
    minutes,
    next,
    doneIds: done.map((task) => task.problemId),
  }
}

export const difficultyLabel: Record<Difficulty, string> = {
  Easy: '简单',
  Medium: '中等',
  Hard: '困难',
}
