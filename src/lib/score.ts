import { getScoreboard, type ScoreRow } from './data'
import type { Contest, Player, Submission } from './types'

/** 每题只取首次通过；ACM 仅对该次通过之前的错误提交计罚时。 */
export function scoreContestSubmissions(contest: Contest, submissions: Submission[]) {
  const attempts = submissions
    .filter((s) => s.contestId === contest.id && contest.problemIds.includes(s.problemId))
    .sort((a, b) => a.timestamp - b.timestamp)
  let solved = 0
  let penalty = 0
  for (const problemId of contest.problemIds) {
    const problemAttempts = attempts.filter((s) => s.problemId === problemId)
    const accepted = problemAttempts.find((s) => s.status === 'Accepted')
    if (!accepted) continue
    solved += 1
    if (contest.format === 'unlimited' || contest.format === 'ioi') continue
    const wrongBeforeAccepted = problemAttempts.filter((s) =>
      s.timestamp < accepted.timestamp && s.status !== 'Pending' && s.status !== 'Judging',
    ).length
    penalty += Math.max(0, Math.ceil((accepted.timestamp - contest.startAt) / 60_000))
      + wrongBeforeAccepted * (contest.scoring?.penaltyMinutes ?? 20)
  }
  return { solved, penalty }
}

/**
 * 在模拟榜单基础上叠加当前用户在赛事中的真实提交，
 * 使竞赛详情与竞赛工作台展示同一份排名数据。
 */
export function buildContestBoard(
  contest: Contest,
  submissions: Submission[],
  user: Player,
): ScoreRow[] {
  const base = getScoreboard(contest.id)
    .filter((row) => !row.isMe)
    .map((row) => ({ ...row, solved: Math.min(row.solved, contest.problemIds.length), penalty: contest.format === 'unlimited' ? 0 : row.penalty }))
  const { solved, penalty } = scoreContestSubmissions(contest, submissions)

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

  rows.sort((a, b) =>
    b.solved - a.solved
    || (contest.format === 'unlimited' ? a.handle.localeCompare(b.handle) : a.penalty - b.penalty)
    || a.handle.localeCompare(b.handle),
  )
  let rank = 0
  return rows.map((row, i) => {
    const previous = rows[i - 1]
    const tied = previous && previous.solved === row.solved
      && (contest.format === 'unlimited' || previous.penalty === row.penalty)
    if (!tied) rank = i + 1
    return { ...row, rank }
  })
}
