import {
  Binary,
  Boxes,
  Cpu,
  GitBranch,
  Layers,
  Route,
  Search,
  Shapes,
  Sigma,
  Type,
  type LucideIcon,
} from 'lucide-react'

export interface AlgorithmCategory {
  name: string
  short: string
  icon: LucideIcon
  description: string
}

/** 题库十个算法大类共用一套图标与中文名称。 */
export const algorithmCategories: AlgorithmCategory[] = [
  { name: '数组与字符串', short: '数组', icon: Boxes, description: '线性结构、双指针与字符串基础' },
  { name: '数据结构', short: '结构', icon: Layers, description: '栈、队列、哈希、树与高级结构' },
  { name: '动态规划', short: 'DP', icon: GitBranch, description: '状态设计、转移与优化' },
  { name: '贪心', short: '贪心', icon: Shapes, description: '局部最优与交换论证' },
  { name: '图论', short: '图论', icon: Route, description: '最短路、生成树与拓扑排序' },
  { name: '搜索', short: '搜索', icon: Search, description: 'DFS、BFS、剪枝与回溯' },
  { name: '数学', short: '数学', icon: Sigma, description: '数论、组合计数与概率' },
  { name: '计算几何', short: '几何', icon: Binary, description: '凸包、扫描线与向量运算' },
  { name: '字符串算法', short: '字符串', icon: Type, description: 'KMP、后缀数组与自动机' },
  { name: '高级算法', short: '高级', icon: Cpu, description: '线段树、网络流与分治' },
]

export const categoryByName = (name: string) =>
  algorithmCategories.find((c) => c.name === name) ?? algorithmCategories[0]

/** 分类 → 默认核心算法，用于题库紧凑列表。 */
export const coreAlgorithmOf = (category: string, tags: string[]) =>
  tags[0] ?? categoryByName(category).short