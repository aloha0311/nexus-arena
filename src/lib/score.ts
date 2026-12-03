import { getScoreboard, type ScoreRow } from './data'
import type { Player, Submission } from './types'

/**
 * 在模拟榜单基础上叠加当前用户在赛事中的真实提交，
 * 使竞赛详情与竞赛工作台展示同一份排名数据。
 */
export function buildContestBoard(
  contestId: string,
  submissions: Submission[],
  user: Player,
): ScoreRow[] {
  const base = getScoreboard(contestId).filter((row) => !row.isMe)
  const mine = submissions.filter((s) => s.contestId === contestId)
  const solved = new Set(mine.filter((s) => s.status === 'Accepted').map((s) => s.problemId)).size
  const wrongAttempts = mine.filter((s) => s.status !== 'Accepted').length
  const penalty = solved * 40 + wrongAttempts * 20

  const rows: ScoreRow[] = [
    ...base,
    {
      rank: 0,
      name: user.name,
      handle: user.handle,
      school: user.school,
      solved,
      penalty,
      hue: user.hue,
      isMe: true,
    },
  ]

  rows.sort((a, b) => b.solved - a.solved || a.penalty - b.penalty || (a.isMe ? -1 : 1))
  return rows.map((row, i) => ({ ...row, rank: i + 1 }))
}