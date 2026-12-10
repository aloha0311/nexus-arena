import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, MessageCircle, MessageSquarePlus, Send } from 'lucide-react'
import { useApp } from '../../lib/store'
import { isProblemForumStorageKey, readProblemForum, saveProblemForum, type ForumPost, type ForumPostKind, type ForumReply } from '../../lib/problemForum'
import { cn, relTime } from '../../lib/utils'
import { Button } from '../ui/Button'
import { Field, Input, Textarea } from '../ui/Form'
import { Markdown } from '../ui/Markdown'

const newId = () => window.crypto.randomUUID()

export function ProblemForum({ problemId, solved }: { problemId: number; solved: boolean }) {
  const { authed, user, toast } = useApp()
  const [posts, setPosts] = useState<ForumPost[]>(() => readProblemForum(problemId))
  const [kind, setKind] = useState<ForumPostKind>('discussion')
  const [composing, setComposing] = useState(false)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [openPostId, setOpenPostId] = useState<string | null>(null)
  const [replyBody, setReplyBody] = useState('')

  useEffect(() => {
    setPosts(readProblemForum(problemId))
    setKind('discussion')
    setComposing(false)
    setTitle('')
    setBody('')
    setOpenPostId(null)
    setReplyBody('')
    const onStorage = (event: StorageEvent) => {
      if (isProblemForumStorageKey(event.key, problemId)) setPosts(readProblemForum(problemId))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [problemId])

  const discussionCount = posts.filter((post) => post.problemId === problemId && post.kind === 'discussion').length
  const solutionCount = posts.filter((post) => post.problemId === problemId && post.kind === 'solution').length
  const visiblePosts = useMemo(
    () => posts.filter((post) => post.problemId === problemId && post.kind === kind).sort((a, b) => b.createdAt - a.createdAt),
    [posts, problemId, kind],
  )
  const loginPath = `/login?redirect=${encodeURIComponent(`/problems/${problemId}?forum=1`)}`

  const startPost = () => {
    if (!authed) return
    if (kind === 'solution' && !solved) return
    setComposing(true)
    setTitle('')
    setBody('')
  }

  const publish = (event: FormEvent) => {
    event.preventDefault()
    if (!authed || (kind === 'solution' && !solved)) return
    const nextTitle = title.trim()
    const nextBody = body.trim()
    if (nextTitle.length < 4 || nextBody.length < 10) {
      toast('warning', '内容太短', '标题至少 4 个字，正文至少 10 个字。')
      return
    }
    const post: ForumPost = {
      id: newId(),
      problemId,
      kind,
      authorId: user.id,
      authorName: user.name,
      authorHandle: user.handle,
      title: nextTitle,
      body: nextBody,
      createdAt: Date.now(),
      replies: [],
    }
    const next = [post, ...readProblemForum(problemId)]
    if (!saveProblemForum(problemId, next)) {
      toast('error', '发布失败', '浏览器无法保存内容，请稍后再试。')
      return
    }
    setPosts(next)
    setComposing(false)
    setTitle('')
    setBody('')
    setOpenPostId(post.id)
    toast('success', kind === 'solution' ? '题解已发布' : '讨论已发布')
  }

  const reply = (postId: string) => {
    if (!authed) return
    const nextBody = replyBody.trim()
    if (nextBody.length < 2) {
      toast('warning', '回复太短', '至少写 2 个字。')
      return
    }
    const response: ForumReply = {
      id: newId(),
      authorId: user.id,
      authorName: user.name,
      authorHandle: user.handle,
      body: nextBody,
      createdAt: Date.now(),
    }
    const next = readProblemForum(problemId).map((post) =>
      post.id === postId ? { ...post, replies: [...post.replies, response] } : post,
    )
    if (!saveProblemForum(problemId, next)) {
      toast('error', '回复失败', '浏览器无法保存内容，请稍后再试。')
      return
    }
    setPosts(next)
    setReplyBody('')
    toast('success', '回复已发布')
  }

  return (
    <div className="p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
        <div>
          <div className="mono-label">PROBLEM FORUM</div>
          <h2 className="mt-1 text-[16px] font-semibold text-ink">题目论坛</h2>
        </div>
        {authed ? (
          <Button size="sm" variant="primary" onClick={startPost} disabled={kind === 'solution' && !solved}>
            <MessageSquarePlus className="h-3.5 w-3.5" /> {kind === 'solution' ? '发布题解' : '发起讨论'}
          </Button>
        ) : (
          <Link to={loginPath} className="inline-flex h-8 items-center rounded-lg border border-line-strong bg-ghost px-3 text-xs font-medium text-ink transition hover:bg-ghost-strong">登录后发帖</Link>
        )}
      </div>

      <div className="mt-4 flex gap-1 rounded-lg border border-line bg-ghost p-1" role="tablist" aria-label="论坛内容">
        {([
          { value: 'discussion', label: '讨论', count: discussionCount, icon: MessageCircle },
          { value: 'solution', label: '题解', count: solutionCount, icon: BookOpen },
        ] as const).map((tab) => (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={kind === tab.value}
            onClick={() => { setKind(tab.value); setComposing(false); setOpenPostId(null) }}
            className={cn('flex h-8 flex-1 items-center justify-center gap-1.5 rounded-md text-[11px] transition', kind === tab.value ? 'bg-ghost-strong text-ink' : 'text-muted hover:text-ink')}
          >
            <tab.icon className="h-3.5 w-3.5" /> {tab.label} <span className="font-mono text-faint">{tab.count}</span>
          </button>
        ))}
      </div>

      {kind === 'solution' && !solved && (
        <p className="mt-3 text-[11px] leading-5 text-muted">通过这道题后即可发布题解；现在可以阅读和回复已有题解。</p>
      )}

      {composing && (
        <form onSubmit={publish} className="mt-4 space-y-3 border-b border-line pb-5">
          <h3 className="text-[13px] font-semibold text-ink">{kind === 'solution' ? '发布题解' : '发起讨论'}</h3>
          <Field label="标题" required>
            <Input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={80} placeholder={kind === 'solution' ? '概括解题思路' : '描述你的问题或发现'} />
          </Field>
          <Field label="正文" required>
            <Textarea value={body} onChange={(event) => setBody(event.target.value)} maxLength={8000} className="min-h-[150px]" placeholder={kind === 'solution' ? '说明思路、复杂度和关键实现。可使用 Markdown。' : '写清楚题目条件、尝试过的方法和遇到的问题。'} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="ghost" onClick={() => setComposing(false)}>取消</Button>
            <Button size="sm" variant="primary" type="submit" disabled={!title.trim() || !body.trim()}><Send className="h-3.5 w-3.5" /> 发布</Button>
          </div>
        </form>
      )}

      <div className="mt-4">
        {visiblePosts.length === 0 ? (
          <div className="flex flex-col items-center border-y border-line px-5 py-12 text-center">
            {kind === 'solution' ? <BookOpen className="h-5 w-5 text-faint" /> : <MessageCircle className="h-5 w-5 text-faint" />}
            <p className="mt-3 text-[13px] font-medium text-ink">{kind === 'solution' ? '还没有学生题解' : '还没有讨论'}</p>
            <p className="mt-1 text-[11px] leading-5 text-muted">{kind === 'solution' ? '通过题目的同学可以分享解题思路。' : '可以在这里交流这道题的思路和疑问。'}</p>
          </div>
        ) : (
          <div className="divide-y divide-line border-y border-line">
            {visiblePosts.map((post) => {
              const expanded = openPostId === post.id
              return (
                <article key={post.id} className="py-4">
                  <button type="button" aria-expanded={expanded} onClick={() => { setOpenPostId(expanded ? null : post.id); setReplyBody('') }} className="w-full text-left">
                    <h3 className="break-words text-[13px] font-semibold text-ink hover:text-brand-300">{post.title}</h3>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-faint">
                      <span>{post.authorName} · @{post.authorHandle}</span>
                      <span>{relTime(post.createdAt)}</span>
                      <span>{post.replies.length} 条回复</span>
                    </div>
                  </button>
                  {expanded && (
                    <div className="mt-4 border-t border-line pt-4">
                      <Markdown content={post.body} className="break-words text-[12px]" />
                      <div className="mt-5 border-t border-line pt-4">
                        <h4 className="text-[11px] font-semibold text-ink">回复 · {post.replies.length}</h4>
                        {post.replies.length > 0 && (
                          <div className="mt-2 divide-y divide-line">
                            {post.replies.map((response) => (
                              <div key={response.id} className="py-3">
                                <div className="text-[10px] text-faint">{response.authorName} · @{response.authorHandle} · {relTime(response.createdAt)}</div>
                                <p className="mt-1.5 whitespace-pre-wrap break-words text-[11px] leading-5 text-muted">{response.body}</p>
                              </div>
                            ))}
                          </div>
                        )}
                        {authed ? (
                          <div className="mt-3 space-y-2">
                            <label htmlFor={`reply-${post.id}`} className="sr-only">回复内容</label>
                            <Textarea id={`reply-${post.id}`} value={replyBody} onChange={(event) => setReplyBody(event.target.value)} maxLength={2000} className="min-h-[76px]" placeholder="写下你的回复" />
                            <div className="flex justify-end"><Button size="sm" variant="secondary" onClick={() => reply(post.id)} disabled={!replyBody.trim()}><Send className="h-3.5 w-3.5" /> 回复</Button></div>
                          </div>
                        ) : (
                          <Link to={loginPath} className="mt-3 inline-block text-[11px] text-brand-300">登录后回复</Link>
                        )}
                      </div>
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
