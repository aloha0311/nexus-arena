export type ForumPostKind = 'discussion' | 'solution'

export interface ForumReply {
  id: string
  authorId: string
  authorName: string
  authorHandle: string
  body: string
  createdAt: number
}

export interface ForumPost {
  id: string
  problemId: number
  kind: ForumPostKind
  authorId: string
  authorName: string
  authorHandle: string
  title: string
  body: string
  createdAt: number
  replies: ForumReply[]
}

const storageKey = (problemId: number) => `nexus.problem-forum.v1.${problemId}`

export function readProblemForum(problemId: number): ForumPost[] {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(storageKey(problemId)) ?? '[]')
    if (!Array.isArray(value)) return []
    return value.filter((post): post is ForumPost =>
      typeof post === 'object' && post !== null &&
      post.problemId === problemId &&
      (post.kind === 'discussion' || post.kind === 'solution') &&
      typeof post.id === 'string' &&
      typeof post.title === 'string' &&
      typeof post.body === 'string' &&
      Array.isArray(post.replies),
    )
  } catch {
    return []
  }
}

export function saveProblemForum(problemId: number, posts: ForumPost[]): boolean {
  try {
    window.localStorage.setItem(storageKey(problemId), JSON.stringify(posts))
    return true
  } catch {
    return false
  }
}

export function isProblemForumStorageKey(key: string | null, problemId: number): boolean {
  return key === storageKey(problemId)
}
