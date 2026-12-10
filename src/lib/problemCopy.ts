import type { Problem } from './types'

const difficultyLabels: Record<Problem['difficulty'], string> = {
  Easy: '简单',
  Medium: '中等',
  Hard: '困难',
}

/** 将题面整理成适合粘贴到 AI 工具中的纯文本，避免把页面导航和交互文案一并带入。 */
export function formatProblemForCopy(problem: Problem) {
  const lines = [
    `#${problem.id} ${problem.title}`,
    problem.titleEn ? `英文名：${problem.titleEn}` : '',
    `难度：${difficultyLabels[problem.difficulty]}（${problem.difficulty}）`,
    `方向：${problem.category}`,
    problem.tags.length ? `标签：${problem.tags.join('、')}` : '',
    `时间限制：${problem.timeLimit}`,
    `内存限制：${problem.memoryLimit}`,
    '',
    '## 题目描述',
    problem.statement,
    '',
    '## 输入格式',
    problem.inputFormat,
    '',
    '## 输出格式',
    problem.outputFormat,
  ]

  problem.examples.forEach((example, index) => {
    lines.push('', `## 样例 ${index + 1}`, '输入：', '```text', example.input, '```', '输出：', '```text', example.output, '```')
    if (example.note) lines.push(`说明：${example.note}`)
  })

  if (problem.constraints.length) {
    lines.push('', '## 约束条件', ...problem.constraints.map((constraint) => `- ${constraint}`))
  }

  if (problem.hints.length) {
    lines.push('', '## 提示（可能包含解题思路）', ...problem.hints.map((hint, index) => `${index + 1}. ${hint}`))
  }

  return `${lines.filter((line, index, all) => line !== '' || (index > 0 && all[index - 1] !== '')).join('\n').trim()}\n`
}
