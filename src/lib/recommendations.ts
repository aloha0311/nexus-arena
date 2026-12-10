import type { Difficulty, Problem } from './types'
import { algorithmCategories } from './algorithms'

const DIRECTION_KEY = 'nexus.preferred-direction.v1'
const DIRECTION_EVENT = 'nexus:preferred-direction'

const difficultyOrder: Record<Difficulty, number> = { Easy: 0, Medium: 1, Hard: 2 }

const isPublic = (problem: Problem) =>
  (problem.status ?? 'published') === 'published' && problem.visibleToStudents !== false

export function readPreferredDirection(): string {
  try {
    const saved = window.localStorage.getItem(DIRECTION_KEY) ?? ''
    return algorithmCategories.some(({ name }) => name === saved) ? saved : ''
  } catch {
    return ''
  }
}

export function savePreferredDirection(direction: string): void {
  try {
    window.localStorage.setItem(DIRECTION_KEY, direction)
  } catch {
    // The current view can still use the selected direction without storage.
  }
  window.dispatchEvent(new Event(DIRECTION_EVENT))
}

export function onPreferredDirectionChange(listener: () => void): () => void {
  window.addEventListener(DIRECTION_EVENT, listener)
  window.addEventListener('storage', listener)
  return () => {
    window.removeEventListener(DIRECTION_EVENT, listener)
    window.removeEventListener('storage', listener)
  }
}

/** Exact category match, tag match, easier difficulty, higher acceptance, newer edit, id. */
export function recommendByDirection(
  problems: Problem[],
  direction: string,
  solvedIds: number[],
  limit = 4,
): Problem[] {
  if (!direction) return []
  const solved = new Set(solvedIds)
  return problems
    .filter((problem) => isPublic(problem) && !solved.has(problem.id))
    .filter((problem) => problem.category === direction || problem.tags.includes(direction))
    .sort((a, b) =>
      Number(b.category === direction) - Number(a.category === direction)
      || difficultyOrder[a.difficulty] - difficultyOrder[b.difficulty]
      || b.acceptance - a.acceptance
      || (b.updatedAt ?? 0) - (a.updatedAt ?? 0)
      || a.id - b.id,
    )
    .slice(0, limit)
}

/** Recently published or edited problems, with id as a stable tie-breaker. */
export function recommendLatest(problems: Problem[], solvedIds: number[], limit = 4): Problem[] {
  const solved = new Set(solvedIds)
  return problems
    .filter((problem) => isPublic(problem) && !solved.has(problem.id))
    .sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0) || b.id - a.id)
    .slice(0, limit)
}

