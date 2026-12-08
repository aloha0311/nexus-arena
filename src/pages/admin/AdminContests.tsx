import { Fragment, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CalendarClock,
  ClipboardList,
  Download,
  Eye,
  Flag,
  Lock,
  Play,
  Plus,
  Search,
  Settings2,
  Trash2,
  Trophy,
} from 'lucide-react'
import { useApp } from '../../lib/store'
import type { Contest } from '../../lib/types'
import { downloadText, fmtDate, fmtNum, fmtTime } from '../../lib/utils'
import { PageHeader, Panel, Progress, SectionTitle } from '../../components/ui/Panel'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Form'
import { Tabs } from '../../components/ui/Tabs'
import { Modal } from '../../components/ui/Overlay'
import { KindSwitch, type ContestKind } from '../../components/admin/KindSwitch'
import {
  adminContestStatusLabel,
  adminContestStatusOf,
  registrationWindowOf,
  type AdminContestStatus,
} from '../../lib/teacher'
import { ContestWizard } from './ContestWizard'

const formatLabel = { icpc: 'ICPC', ioi: 'IOI' } as const

export function AdminContests() {
  const { adminRegistrations, can, deleteContestDraft, saveContest, visibleContestsFor, teacher, contests } = useApp()
  const [kind, setKind] = useState<ContestKind>('oj')
  const [statusFilter, setStatusFilter] = useState<'all' | AdminContestStatus>('all')
  const [query, setQuery] = useState('')
  const [createOpen, setCreateOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState<Contest | null>(null)

  // 全部赛事：有权限的排在前面，无权限的作为只读区块
  const all = useMemo(
    () => contests.filter((c) => (kind === 'ctf' ? c.type === 'ctf' : c.type !== 'ctf')),
    [contests, kind],
  )
  const mineIds = useMemo(() => new Set(visibleContestsFor(teacher.id).map((c) => c.id)), [visibleContestsFor, teacher.id])
  const visible = all

  const counts = useMemo(() => {
    const base: Record<'all' | AdminContestStatus, number> = {
      all: visible.length,
      draft: 0,
      upcoming: 0,
      live: 0,
      paused: 0,
      ended: 0,
    }
    visible.forEach((c) => {
      base[adminContestStatusOf(c)] += 1
    })
    return base
  }, [visible])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = visible.filter((c) => {
      if (statusFilter !== 'all' && adminContestStatusOf(c) !== statusFilter) return false
      if (q && !`${c.title} ${c.code} ${c.organizer}`.toLowerCase().includes(q)) return false
      return true
    })
    return [...list].sort((a, b) => Number(mineIds.has(b.id)) - Number(mineIds.has(a.id)))
  }, [visible, statusFilter, query, mineIds])

  /** 我在某场赛事上的权限标签。 */
  const permsOf = (contestId: string) => {
    if (teacher.role === 'super') return ['超管权限']
    const labels: string[] = []
    if (visible.find((c) => c.id === contestId)?.createdBy === teacher.id) labels.push('创建者')
    if (can('contest.review', { contestId })) labels.push('报名审核')
    if (can('contest.control', { contestId })) labels.push('比赛控制')
    if (can('contest.announce', { contestId })) labels.push('公告管理')
    if (can('contest.results', { contestId })) labels.push('成绩查看')
    if (can('contest.problems', { contestId })) labels.push('题目配置')
    return labels
  }

  const exportContests = () => {
    const header = '赛事名称,编码,赛制,状态,比赛时间,报名人数,待审核\n'
    const rows = filtered
      .map((c) => {
        const pending = adminRegistrations.filter((r) => r.contestId === c.id && r.status === '待审核').length
        return [
          c.title,
          c.code,
          c.type === 'ctf' ? 'CTF' : formatLabel[c.format ?? 'icpc'],
          adminContestStatusLabel[adminContestStatusOf(c)],
          `${fmtDate(c.startAt)} ${fmtTime(c.startAt)}`,
          c.participantCount,
          pending,
        ].join(',')
      })
      .join('\n')
    downloadText('contests.csv', '﻿' + header + rows, 'text/csv;charset=utf-8')
  }

  return (
    <div>
      <PageHeader
        eyebrow="赛事管理"
        title="赛事全生命周期"
      />

      <KindSwitch
        className="mb-5"
        value={kind}
        onChange={(next) => {
          setKind(next)
          setStatusFilter('all')
        }}
        labels={{ oj: 'OJ 赛事', ctf: 'CTF 赛事' }}
      />

      {kind === 'oj' ? (
        <>
          <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <Tabs
              tabs={[
                { key: 'all', label: '全部', count: counts.all },
                { key: 'draft', label: '草稿', count: counts.draft },
                { key: 'upcoming', label: '待开始', count: counts.upcoming },
                { key: 'live', label: '进行中', count: counts.live },
                { key: 'paused', label: '已暂停', count: counts.paused },
                { key: 'ended', label: '已结束', count: counts.ended },
              ]}
              value={statusFilter}
              onChange={(v) => setStatusFilter(v as typeof statusFilter)}
            />
            <div className="flex flex-1 items-center gap-2 xl:max-w-[420px]">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
                <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="搜索赛事名称或编码…" className="h-9 pl-8 text-[11.5px]" />
              </div>
              <Button variant="secondary" size="sm" className="h-9" onClick={exportContests}>
                <Download className="h-3.5 w-3.5" /> 导出
              </Button>
              <Button variant="primary" size="sm" className="h-9" onClick={() => setCreateOpen(true)}>
                <Plus className="h-3.5 w-3.5" /> 创建赛事
              </Button>
            </div>
          </div>

          <Panel className="overflow-hidden">
            <div className="overflow-x-auto">
              <div className="min-w-[1080px]">
                <div className="grid grid-cols-[minmax(0,1.4fr)_74px_96px_158px_104px_76px_388px] items-center gap-3 border-b border-line bg-ghost px-4 py-2.5">
                  {['赛事名称', '赛制', '状态', '比赛时间', '报名人数', '待审核', '操作'].map((h) => (
                    <span key={h} className="table-head">{h}</span>
                  ))}
                </div>
                <div className="divide-y divide-line">
                  {filtered.map((c, index) => {
                    const isMine = mineIds.has(c.id)
                    const prevMine = index > 0 && mineIds.has(filtered[index - 1].id)
                    const status = adminContestStatusOf(c)
                    const pending = adminRegistrations.filter((r) => r.contestId === c.id && r.status === '待审核').length
                    return (
                      <Fragment key={c.id}>
                      {index === 0 && isMine && (
                        <div className="flex items-center gap-2 bg-ghost px-4 py-2 text-[10.5px] font-medium text-muted">
                          <span className="h-1.5 w-1.5 rounded-full bg-brand" /> 我有权限的赛事
                        </div>
                      )}
                      {(index === 0 && !isMine) || (prevMine && !isMine) ? (
                        <div className="flex items-center gap-2 bg-ghost px-4 py-2 text-[10.5px] font-medium text-faint">
                          <span className="h-1.5 w-1.5 rounded-full bg-line-strong" /> 其他赛事 · 只读
                        </div>
                      ) : null}
                      <div
                        className="grid grid-cols-[minmax(0,1.4fr)_74px_96px_158px_104px_76px_388px] items-center gap-3 px-4 py-3 transition hover:bg-ghost-strong"
                      >
                        <div className="min-w-0">
                          <Link to={`/admin/contests/${c.id}`} className="block truncate text-[12.5px] font-medium text-ink hover:text-brand">
                            {c.title}
                          </Link>
                          <div className="mt-0.5 truncate text-[10px] text-faint">
                            {c.code} · {c.organizer}
                          </div>
                          {isMine && permsOf(c.id).length > 0 && (
                            <div className="mt-1 flex flex-wrap gap-1">
                              {permsOf(c.id).map((p) => <span key={p} className="rounded border border-line px-1 py-px text-[8.5px] text-muted">{p}</span>)}
                            </div>
                          )}
                        </div>
                        <span className="text-[10.5px] text-muted">{formatLabel[c.format ?? 'icpc']}</span>
                        <div>
                          <Badge
                            tone={status === 'live' ? 'green' : status === 'paused' ? 'amber' : status === 'upcoming' ? 'brand' : 'neutral'}
                            dot
                            pulse={status === 'live'}
                          >
                            {adminContestStatusLabel[status]}
                          </Badge>
                        </div>
                        <div>
                          <div className="text-[10.5px] text-muted">{fmtDate(c.startAt)} {fmtTime(c.startAt)}</div>
                          <div className="mt-0.5 text-[10px] text-faint">{registrationWindowOf(c)} · {c.problemIds.length} 题</div>
                        </div>
                        <div>
                          <div className="text-[11px] text-ink">
                            {fmtNum(c.participantCount)}
                            {c.capacity ? <span className="text-faint"> / {fmtNum(c.capacity)}</span> : null}
                          </div>
                          <Progress
                            value={c.participantCount}
                            max={c.capacity ?? Math.max(c.participantCount, 1)}
                            height="h-1"
                            className="mt-1.5"
                            tone={status === 'live' ? 'green' : 'brand'}
                          />
                        </div>
                        <div>
                          {pending > 0 ? (
                            <Link
                              to={`/admin/contests/${c.id}?panel=registrations`}
                              className="inline-block rounded-md border border-amber/25 bg-amber/[0.08] px-1.5 py-0.5 text-[10px] text-amber transition hover:bg-amber/[0.16]"
                              title="处理待审核报名"
                            >
                              {pending}
                            </Link>
                          ) : (
                            <span className="text-[10px] text-faint">—</span>
                          )}
                        </div>
                        {/* 操作：与赛事详情的四个区域一一对应；无权限只读 */}
                        <div className="flex flex-nowrap items-center gap-1 whitespace-nowrap [&>*]:shrink-0">
                          {!isMine ? (
                            <Link to={`/admin/contests/${c.id}`} className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-line-strong px-2 py-1 text-[10.5px] text-muted transition hover:text-ink" title="查看">
                              <Eye className="h-3 w-3" /> 查看
                            </Link>
                          ) : (
                          <>
                          <Link
                            to={`/admin/contests/${c.id}?panel=config`}
                            className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-line-strong px-2 py-1 text-[10.5px] text-muted transition hover:border-brand/40 hover:text-brand"
                            title="基本信息"
                          >
                            <Settings2 className="h-3 w-3" /> 基本信息
                          </Link>
                          <Link
                            to={`/admin/contests/${c.id}?panel=registrations`}
                            className="relative inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-line-strong px-2 py-1 text-[10.5px] text-muted transition hover:border-brand/40 hover:text-brand"
                            title="报名管理"
                          >
                            <ClipboardList className="h-3 w-3" /> 报名管理
                            {pending > 0 && (
                              <span className="absolute -right-1.5 -top-1.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full border border-bg bg-amber px-1 font-mono text-[8px] font-semibold text-white">
                                {pending}
                              </span>
                            )}
                          </Link>
                          <Link
                            to={`/admin/contests/${c.id}?panel=control`}
                            className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-line-strong px-2 py-1 text-[10.5px] text-muted transition hover:border-brand/40 hover:text-brand"
                            title="比赛控制"
                          >
                            <CalendarClock className="h-3 w-3" /> 比赛控制
                          </Link>
                          <Link
                            to={`/admin/contests/${c.id}?panel=results`}
                            className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-line-strong px-2 py-1 text-[10.5px] text-muted transition hover:border-brand/40 hover:text-brand"
                            title="成绩"
                          >
                            <Trophy className="h-3 w-3" /> 成绩
                          </Link>
                          {status === 'draft' && (
                            <>
                              <button
                                onClick={() => saveContest(c, { publish: true })}
                                className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-green/25 bg-green/[0.06] px-2 py-1 text-[10.5px] text-green transition hover:bg-green/[0.12]"
                                title="发布赛事"
                              >
                                <Play className="h-3 w-3" /> 发布赛事
                              </button>
                              <button
                                onClick={() => setConfirmDelete(c)}
                                className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-line-strong px-2 py-1 text-[10.5px] text-faint transition hover:text-rose"
                                title="删除草稿"
                              >
                                <Trash2 className="h-3 w-3" /> 删除草稿
                              </button>
                            </>
                          )}
                          </>
                          )}
                        </div>
                      </div>
                      </Fragment>
                    )
                  })}
                  {filtered.length === 0 && (
                    <div className="px-4 py-14 text-center text-[11.5px] text-faint">没有匹配的赛事，调整筛选条件或创建新赛事。</div>
                  )}
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between border-t border-line bg-ghost px-4 py-2.5 text-[10.5px] text-faint">
              <span>{filtered.length} / {visible.length} 场赛事</span>
              <span>全部赛事 · 无权限赛事只读</span>
            </div>
          </Panel>
        </>
      ) : (
        <CtfContestPanel contests={visible} />
      )}

      {createOpen && (
        <ContestWizard
          open
          contest={null}
          onClose={() => setCreateOpen(false)}
          onSave={(contest, publish) => {
            saveContest(contest, { publish })
            setCreateOpen(false)
          }}
        />
      )}

      <Modal
        open={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        size="sm"
        title="删除赛事草稿？"
        description={confirmDelete?.title}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmDelete(null)}>取消</Button>
            <Button
              variant="danger"
              onClick={() => {
                if (confirmDelete) deleteContestDraft(confirmDelete.id)
                setConfirmDelete(null)
              }}
            >
              删除草稿
            </Button>
          </>
        }
      >
        <div className="rounded-lg border border-line bg-ghost p-3 text-[11px] leading-5 text-muted">
          草稿尚未发布到选手端，删除后不可恢复。已发布的赛事不会被直接删除。
        </div>
      </Modal>
    </div>
  )
}

/** CTF 赛事类别：并列入口，一期只读展示已有预留赛事与二期能力。 */
function CtfContestPanel({ contests }: { contests: Contest[] }) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start gap-2 rounded-xl border border-amber/25 bg-amber/[0.05] px-3.5 py-2.5 text-[11.5px] leading-6 text-amber">
        <Lock className="mt-1 h-4 w-4 shrink-0" />
        <span>
          CTF 攻防赛与 OJ 赛为并列的赛事类别。一期预留赛事类型、团队规模、题目结构与工作台入口，附件分发、动态 Flag 与攻防靶场将在二期开放。
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-8">
          <Panel className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <div>
                <div className="text-[12.5px] font-semibold text-ink">CTF 赛事</div>
                <div className="mt-0.5 text-[10px] text-faint">当前只读，不能创建或控制比赛。</div>
              </div>
              <Button variant="secondary" size="sm" className="h-8" disabled>
                <Plus className="h-3.5 w-3.5" /> 创建 CTF 赛事
              </Button>
            </div>
            <div className="divide-y divide-line">
              {contests.map((c) => (
                <div key={c.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-ghost text-faint">
                    <Flag className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <Link to={`/admin/contests/${c.id}`} className="truncate text-[12.5px] font-medium text-ink hover:text-brand">
                      {c.title}
                    </Link>
                    <div className="mt-0.5 text-[10px] text-faint">
                      {c.organizer} · {c.type === 'ctf' ? 'CTF 攻防' : '团队赛'} · {fmtNum(c.participantCount)} 人
                    </div>
                  </div>
                  <Badge tone="neutral">暂未开放</Badge>
                  <Link to={`/admin/contests/${c.id}`} className="text-[10.5px] text-brand hover:underline">查看详情</Link>
                </div>
              ))}
              {contests.length === 0 && (
                <div className="px-4 py-14 text-center text-[11.5px] text-faint">还没有 CTF 赛事。二期开放后，可在此创建攻防赛事。</div>
              )}
            </div>
            <div className="flex items-center justify-between border-t border-line bg-ghost px-4 py-2.5 text-[10.5px] text-faint">
              <span>{contests.length} 场预留赛事</span>
              <span>CTF 为一等赛制，数据结构已预留</span>
            </div>
          </Panel>
        </div>

        <div className="xl:col-span-4">
          <Panel className="p-4">
            <SectionTitle title="二期计划" />
            <ol className="space-y-2.5">
              {[
                'CTF 赛事创建与赛制配置（解题赛 / 攻防赛）',
                'CTF 题目管理、附件上传与动态 Flag',
                '队伍隔离、分数动态衰减与攻击日志',
                '攻防靶场与实时积分榜',
              ].map((step, i) => (
                <li key={step} className="flex gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand/10 text-[10px] font-medium text-brand">{i + 1}</span>
                  <span className="text-[11px] leading-5 text-muted">{step}</span>
                </li>
              ))}
            </ol>
            <div className="mt-3 rounded-lg border border-line bg-ghost px-3 py-2.5 text-[10px] leading-5 text-faint">
              已预留的赛事类型与数据结构可被二期直接复用，不影响 OJ 主链路。
            </div>
          </Panel>
        </div>
      </div>
    </div>
  )
}
