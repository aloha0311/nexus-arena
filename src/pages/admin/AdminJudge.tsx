import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, CheckCircle2, Play, RefreshCw, Server, Swords, Activity } from 'lucide-react'
import { useApp } from '../../lib/store'
import { cn, relTime } from '../../lib/utils'
import { PageHeader, Panel, SectionTitle } from '../../components/ui/Panel'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Field, Textarea } from '../../components/ui/Form'
import { Modal } from '../../components/ui/Overlay'
import { adminContestStatusLabel, adminContestStatusOf, contestFormatLabel } from '../../lib/teacher'

export function AdminJudge() {
  const { judgeNodes, contests, can, visibleContestsFor, teacher, checkJudgeService, restoreJudgeNode, setContestPaused, toast } = useApp()
  const [target, setTarget] = useState<string | null>(null)
  const [reason, setReason] = useState('')

  const offline = judgeNodes.filter((n) => !n.online)
  const running = contests.filter((c) => adminContestStatusOf(c) === 'live' || adminContestStatusOf(c) === 'paused')
  const liveContests = running.filter((c) => adminContestStatusOf(c) === 'live')
  const pausedLive = running.filter((c) => adminContestStatusOf(c) === 'paused')

  const mineIds = new Set(visibleContestsFor(teacher.id).map((c) => c.id))
  const affected = (contestId: string) => {
    if (offline.length === 0) return false
    const contest = contests.find((c) => c.id === contestId)
    return Boolean(contest && (contest.format === 'ioi' || contest.problemIds.length > 0))
  }

  const targetContest = contests.find((c) => c.id === target)

  const doEmergencyPause = () => {
    if (!target) return
    if (!mineIds.has(target) || !can('contest.control', { contestId: target })) {
      toast('warning', '没有紧急暂停权限', '需要该赛事的「比赛控制」权限。')
      setTarget(null)
      return
    }
    setContestPaused(target, true, reason.trim() || '判题服务异常，紧急暂停', { emergency: true })
    setTarget(null)
    setReason('')
  }

  return (
    <div>
      <PageHeader
        eyebrow="异常处理"
        title="判题服务与紧急暂停"
        description="一期只提供判题服务在线状态、服务器心跳、异常定位、受影响赛事查询与紧急暂停入口。"
        actions={
          <Button variant="secondary" size="sm" className="h-9" onClick={checkJudgeService}>
            <RefreshCw className="h-3.5 w-3.5" /> 检查服务状态
          </Button>
        }
      />

      {offline.length > 0 && (
        <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose/25 bg-rose/[0.05] px-3.5 py-2.5 text-[11.5px] leading-5 text-rose">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            检测到 {offline.length} 个判题节点异常：{offline.map((n) => n.id).join('、')}。请定位受影响赛事并考虑紧急暂停。
          </div>
        </div>
      )}

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {judgeNodes.map((node) => (
          <Panel key={node.id} className="p-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="relative flex h-1.5 w-1.5">
                  {node.online && <span className="absolute h-full w-full animate-pulse-ring rounded-full bg-green opacity-50" />}
                  <span className={cn('relative h-1.5 w-1.5 rounded-full', node.online ? 'bg-green' : 'bg-rose')} />
                </span>
                <span className="font-mono text-[10px] text-ink">{node.id}</span>
              </div>
              <Badge tone={node.online ? 'green' : 'rose'}>{node.online ? '在线' : '异常'}</Badge>
            </div>
            <div className="mt-3 flex items-center justify-between text-[10px] text-faint">
              <span>最后心跳</span>
              <span className={node.online ? 'text-muted' : 'text-rose'}>{relTime(node.lastHeartbeatAt)}</span>
            </div>
            {node.note && <div className="mt-1.5 text-[10px] text-rose">{node.note}</div>}
            {!node.online && (
              <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-line pt-2">
                <span className="font-mono text-[9px] text-rose">HEARTBEAT LOST</span>
                <Button variant="secondary" size="sm" className="h-7 px-2 text-[10px]" onClick={() => restoreJudgeNode(node.id)}>
                  服务已恢复
                </Button>
              </div>
            )}
          </Panel>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-8">
          <Panel className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <div>
                <div className="text-[12.5px] font-semibold text-ink">受影响赛事</div>
                <div className="mt-0.5 text-[10px] text-faint">正在进行且依赖判题服务的赛事。</div>
              </div>
              <Badge tone={offline.length ? 'rose' : 'green'}>{offline.length ? `${liveContests.filter((c) => affected(c.id)).length} 场受影响` : '无异常'}</Badge>
            </div>
            <div className="divide-y divide-line">
              {running.map((contest) => {
                const status = adminContestStatusOf(contest)
                const hit = affected(contest.id) && offline.length > 0
                return (
                  <div key={contest.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                    <Swords className="h-3.5 w-3.5 shrink-0 text-faint" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <Link to={`/admin/contests/${contest.id}?panel=control`} className="truncate text-[12px] font-medium text-ink hover:text-brand">
                          {contest.title}
                        </Link>
                        <Badge tone={status === 'live' ? 'green' : 'amber'} dot>{adminContestStatusLabel[status]}</Badge>
                        {hit && <Badge tone="rose">受影响</Badge>}
                      </div>
                      <div className="mt-0.5 text-[10px] text-faint">
                        {contestFormatLabel[contest.format ?? 'icpc']} · {contest.problemIds.length} 题 · 已报名 {contest.participantCount} 人
                      </div>
                    </div>
                    {status === 'live' && mineIds.has(contest.id) && can('contest.control', { contestId: contest.id }) && (
                      <Button variant="danger" size="sm" className="h-8" onClick={() => setTarget(contest.id)}>
                        <AlertTriangle className="h-3.5 w-3.5" /> 紧急暂停
                      </Button>
                    )}
                    {status === 'paused' && (
                      <span className="text-[10.5px] text-amber">已暂停 · 等待服务恢复</span>
                    )}
                  </div>
                )
              })}
              {running.length === 0 && <div className="px-4 py-10 text-center text-[11.5px] text-faint">当前没有依赖判题服务的进行中赛事。</div>}
            </div>
          </Panel>

          {pausedLive.length > 0 && (
            <Panel className="p-4">
              <SectionTitle title="等待恢复的赛事" />
              <div className="space-y-2">
                {pausedLive.map((contest) => (
                  <div key={contest.id} className="flex items-center justify-between rounded-lg border border-amber/20 bg-amber/[0.04] px-3 py-2.5">
                    <div>
                      <div className="text-[11.5px] text-ink">{contest.title}</div>
                      <div className="mt-0.5 text-[10px] text-amber">{contest.pauseReason}</div>
                    </div>
                    <Link to={`/admin/contests/${contest.id}?panel=control`}>
                      <Button variant="secondary" size="sm" className="h-8">
                        <Play className="h-3.5 w-3.5" /> 恢复比赛
                      </Button>
                    </Link>
                  </div>
                ))}
              </div>
            </Panel>
          )}
        </div>

        <div className="space-y-4 xl:col-span-4">
          <Panel className="p-4">
            <SectionTitle title="异常处理流程" />
            <ol className="space-y-2.5">
              {[
                '系统检测判题服务异常并定位服务器',
                '管理员查询受影响赛事范围',
                '确认后执行紧急暂停（服务端执行）',
                '通知参赛选手暂停原因',
                '服务恢复后管理员确认恢复比赛',
              ].map((step, i) => (
                <li key={step} className="flex gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand/10 text-[10px] font-medium text-brand">{i + 1}</span>
                  <span className="text-[11px] leading-5 text-muted">{step}</span>
                </li>
              ))}
            </ol>
            <div className="mt-3 rounded-lg border border-line bg-ghost px-3 py-2.5 text-[10px] leading-5 text-faint">
              紧急暂停由服务端执行，不只是修改前端状态；暂停期间冻结剩余比赛时间。
            </div>
          </Panel>

          <Panel className="p-4">
            <SectionTitle title="服务概况" action={<Badge tone="neutral">基础监控</Badge>} />
            <div className="space-y-2">
              {[
                { l: '在线节点', v: `${judgeNodes.filter((n) => n.online).length} / ${judgeNodes.length}`, icon: Server, tone: judgeNodes.every((n) => n.online) ? 'text-green' : 'text-rose' },
                { l: '服务状态', v: offline.length ? '部分异常' : '正常', icon: Activity, tone: offline.length ? 'text-rose' : 'text-green' },
                { l: '进行中赛事', v: String(liveContests.length), icon: CheckCircle2, tone: 'text-brand' },
              ].map((s) => (
                <div key={s.l} className="flex items-center gap-2.5 rounded-lg border border-line bg-ghost px-2.5 py-2">
                  <s.icon className={cn('h-3.5 w-3.5', s.tone)} />
                  <span className="flex-1 text-[10.5px] text-muted">{s.l}</span>
                  <span className={cn('font-mono text-[10px]', s.tone)}>{s.v}</span>
                </div>
              ))}
            </div>
            <div className="mt-3 text-[9.5px] leading-5 text-faint">
              一期不提供 CPU / 内存动态图表、任务日志与自动故障诊断。
            </div>
          </Panel>
        </div>
      </div>

      <Modal
        open={Boolean(target)}
        onClose={() => setTarget(null)}
        size="sm"
        title="紧急暂停赛事"
        description={targetContest?.title}
        footer={
          <>
            <Button variant="ghost" onClick={() => setTarget(null)}>取消</Button>
            <Button variant="danger" onClick={doEmergencyPause}>确认紧急暂停</Button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="rounded-lg border border-rose/20 bg-rose/[0.05] px-3 py-2.5 text-[10.5px] leading-5 text-rose">
            暂停后停止接受新提交、冻结剩余比赛时间，并向参赛选手发送暂停通知。
          </div>
          <Field label="暂停原因" hint="会展示给参赛选手">
            <Textarea value={reason} onChange={(e) => setReason(e.target.value)} className="min-h-[80px]" placeholder="例如：判题服务节点故障，正在紧急处理。" />
          </Field>
          <button
            onClick={() => toast('info', '已通知参赛选手', '选手端会显示暂停弹窗与当前状态。')}
            className="text-[10.5px] text-brand hover:underline"
          >
            预览选手端暂停通知
          </button>
        </div>
      </Modal>
    </div>
  )
}
