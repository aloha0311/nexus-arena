import type { Lang, Problem, Verdict } from './types'
import { hashString, mulberry32 } from './utils'

export interface JudgeResult {
  status: Verdict
  passed: number
  total: number
  runtimeMs: number
  memoryMb: number
  failingCase?: number
  compilerMessage?: string
  note: string
  /** 错误示例：输入、期望输出、实际输出与首个差异位置 */
  example?: { input: string; expected: string; actual: string; firstDiff: number }
}

const testCountFor = (problem: Problem) =>
  problem.difficulty === 'Easy' ? 12 : problem.difficulty === 'Medium' ? 16 : 20

function wrongExample(problem: Problem, status: Verdict) {
  const ex = problem.examples[0]
  if (!ex) return undefined
  const expected = ex.output
  if (status === 'Time Limit Exceeded') {
    return { input: ex.input, expected, actual: '（超时，未产生完整输出）', firstDiff: 0 }
  }
  if (status === 'Runtime Error') {
    return { input: ex.input, expected, actual: '（运行错误，无输出）', firstDiff: 0 }
  }
  if (status === 'Compilation Error') return undefined
  const chars = [...expected]
  let diff = chars.findIndex((c) => /[0-9]/.test(c))
  if (diff === -1) diff = chars.length > 0 ? chars.length - 1 : 0
  if (chars.length === 0) chars.push('0')
  const original = chars[diff] ?? ''
  chars[diff] = /[0-9]/.test(original) ? String((Number(original) + 1) % 10) : '0'
  return { input: ex.input, expected, actual: chars.join(''), firstDiff: diff }
}

function compilerMessage(lang: Lang) {
  switch (lang) {
    case 'cpp':
      return "main.cpp:12:5: error: expected ';' before 'return'\n   12 |     return 0\n      |     ^~~~~~\n1 error generated.\nCompilation failed."
    case 'python':
      return '  File "main.py", line 9\n    print(answer\n          ^\nSyntaxError: \'(\' was never closed'
    case 'java':
      return "Main.java:8: error: ';' expected\n        System.out.println(answer)\n                                 ^\n1 error"
    default:
      return "SyntaxError: Unexpected end of input\n    at main.js:6:1"
  }
}

function runtimeMessage(lang: Lang) {
  switch (lang) {
    case 'cpp':
      return 'Segmentation fault (core dumped) — 段错误，可能是数组越界或空指针访问。'
    case 'python':
      return 'IndexError: list index out of range — 访问了不存在的下标。'
    case 'java':
      return 'java.lang.NullPointerException: Cannot invoke method because object is null.'
    default:
      return 'TypeError: Cannot read properties of undefined (reading \'length\')'
  }
}

/**
 * 原型判题模拟器。
 * 结果由代码文本与难度加权生成，不代表真实执行结果。
 * 接入真实判题时，替换此函数即可，数据契约保持不变。
 */
export function simulateJudge(problem: Problem, code: string, lang: Lang): JudgeResult {
  const total = testCountFor(problem)
  const base = {
    status: 'Wrong Answer' as Verdict,
    total,
    passed: 0,
    runtimeMs: 0,
    memoryMb: 0,
    note: '演示判题：结果由前端模拟器生成，未执行真实代码。',
  }

  const trimmed = code.trim()
  if (trimmed.length < 40) {
    return { ...base, status: 'Compilation Error', compilerMessage: compilerMessage(lang) }
  }

  const openBraces = (code.match(/\{/g) ?? []).length
  const closeBraces = (code.match(/\}/g) ?? []).length
  if (lang !== 'python' && openBraces !== closeBraces) {
    return { ...base, status: 'Compilation Error', compilerMessage: compilerMessage(lang) }
  }

  const hasTodo = /TODO|在这里实现你的解法/.test(code)
  if (hasTodo) {
    return {
      ...base,
      status: 'Wrong Answer',
      passed: Math.max(1, Math.floor(total * 0.2)),
      failingCase: 4,
      runtimeMs: 18,
      memoryMb: 7.2,
      example: wrongExample(problem, 'Wrong Answer'),
    }
  }

  const infiniteLoop = /while\s*\(\s*(true|1)\s*\)/.test(code) && !/\bbreak\b/.test(code)
  if (infiniteLoop) {
    return {
      ...base,
      status: 'Time Limit Exceeded',
      passed: Math.max(1, Math.floor(total * 0.35)),
      failingCase: Math.max(1, Math.floor(total * 0.35) + 1),
      runtimeMs: 2000,
      memoryMb: 11.4,
      example: wrongExample(problem, 'Time Limit Exceeded'),
    }
  }

  const seed = hashString(
    `${problem.id}:${lang}:${code}:${Math.floor(Date.now() / 1000)}:${Math.random()}`,
  )
  const rand = mulberry32(seed)

  const acBase = problem.difficulty === 'Easy' ? 0.58 : problem.difficulty === 'Medium' ? 0.44 : 0.3
  const lengthBonus = Math.min(0.2, Math.max(0, (trimmed.length - 160) / 1400))
  const structureBonus = /vector|map|unordered_map|queue|priority_queue|sort|dp|dfs|bfs/i.test(code)
    ? 0.06
    : 0
  const acChance = Math.min(0.86, acBase + lengthBonus + structureBonus)

  if (rand() < acChance) {
    return {
      ...base,
      status: 'Accepted',
      passed: total,
      runtimeMs: Math.round(18 + rand() * 160 + (problem.difficulty === 'Hard' ? 80 : 0)),
      memoryMb: Math.round((7 + rand() * 22) * 10) / 10,
    }
  }

  const roll = rand()
  let status: Verdict
  if (roll < 0.6) status = 'Wrong Answer'
  else if (roll < 0.78) status = 'Time Limit Exceeded'
  else if (roll < 0.9) status = 'Runtime Error'
  else status = 'Compilation Error'

  const passed =
    status === 'Compilation Error'
      ? 0
      : Math.max(1, Math.floor(total * (0.15 + rand() * 0.7)))
  const failingCase = status === 'Compilation Error' ? undefined : Math.min(total, passed + 1)

  return {
    ...base,
    status,
    passed,
    failingCase,
    example: status === 'Wrong Answer' ? wrongExample(problem, status) : undefined,
    runtimeMs:
      status === 'Time Limit Exceeded'
        ? 2000
        : status === 'Compilation Error'
          ? 0
          : Math.round(14 + rand() * 90),
    memoryMb:
      status === 'Compilation Error' ? 0 : Math.round((6 + rand() * 26) * 10) / 10,
    compilerMessage: status === 'Compilation Error' ? compilerMessage(lang) : undefined,
    note:
      status === 'Runtime Error'
        ? runtimeMessage(lang)
        : base.note,
  }
}

export function buildTestProgress(
  total: number,
  passed: number,
  status: Verdict,
  visible = 4,
  failingCase?: number,
) {
  return Array.from({ length: Math.min(total, visible) }, (_, i) => {
    const index = i + 1
    if (status === 'Compilation Error') return { index, state: 'skipped' as const }
    if (status === 'Accepted' || i < passed) return { index, state: 'passed' as const }
    if (failingCase && index === failingCase) return { index, state: 'failed' as const }
    return { index, state: 'skipped' as const }
  })
}

export function mockRunOutput(problem: Problem, input: string) {
  const example = problem.examples[0]
  const normalized = input.trim()
  const matched = problem.examples.find((ex) => ex.input.trim() === normalized) ?? example
  return {
    stdout: matched.output,
    stderr: '',
    timeMs: 12 + Math.round(Math.random() * 24),
    memoryMb: 6.4 + Math.round(Math.random() * 3 * 10) / 10,
    simulated: true,
  }
}