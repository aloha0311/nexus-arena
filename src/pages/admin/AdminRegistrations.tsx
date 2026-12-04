import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Download,
  Search,
  Users,
  X,
} from 'lucide-react'
import { useApp } from '../../lib/store'
import { players, teams } from '../../lib/data'
import type { AdminRegistration, Team } from '../../lib/types'
import { cn, downloadText, fmtNum, relTime } from '../../lib/utils'
import { PageHeader, Panel } from '../../components/ui/Panel'
import { MetricsBand } from '../../components/admin/MetricsBand'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Input, Select } from '../../components/ui/Form'
import { Tabs } from '../../components/ui/Tabs'
import { Drawer, Modal } from '../../components/ui/Overlay'
import { Avatar } from '../../components/ui/Avatar'

const statusTone: Record<AdminRegistration['status'], 'green' | 'amber' | 'rose'> = {
  已通过: 'green',
  待审核: 'amber',
  已拒绝: 'rose',
  已撤回: 'amber',
}

type Tab = 'queue' | 'all' | 'teams'

export function AdminRegistrations() {
  const { contests, adminRegistrations, setRegistrationStatus, bulkApproveRegistrations, toast } = useApp()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const source = params.get('source')
  const initialContest = params.get('contest') ?? 'all'
  const [tab, setTab] = useState<Tab>('queue')
  const [query, setQuery] = useState('')
  const [contestFilter, setContestFilter] = useState(initialContest)
  const [statusFilter, setStatusFilter] = useState<'all' | AdminRegistration['status']>('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [checked, setChecked] = useState<Set<string>>(new Set())
  const [batchOpen, setBatchOpen] = useState(false)
  const [teamSelected, setTeamSelected] = useState<Team | null>(null)
  const [justProcessed, setJustProcessed] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const counts = useMemo(
    () => ({
      all: adminRegistrations.length,
      pending: adminRegistrations.filter((r) => r.status === '待审核').length,
      approved: adminRegistrations.filter((r) => r.status === '已通过').length,
      rejected: adminRegistrations.filter((r) => r.status === '已拒绝').length,
    }),
    [adminRegistrations],
  )

  const pendingQueue = useMemo(() => {
    const q = query.trim().toLowerCase()
    return adminRegistrations.filter((r) => {
      if (r.status !== '待审核') return false
      if (contestFilter !== 'all' && r.contestId !== contestFilter) return false
      if (q && !`${r.name} ${r.handle} ${r.school} ${r.team ?? ''}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [adminRegistrations, query, contestFilter])

  useEffect(() => {
    if (selectedId && pendingQueue.some((r) => r.id === selectedId)) return
    setSelectedId(pendingQueue[0]?.id ?? null)
  }, [pendingQueue, selectedId])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return adminRegistrations.filter((r) => {
      if (contestFilter !== 'all' && r.contestId !== contestFilter) return false
      if (statusFilter !== 'all' && r.status !== statusFilter) return false
      if (q && !`${r.name} ${r.handle} ${r.school} ${r.team ?? ''}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [adminRegistrations, query, contestFilter, statusFilter])

  const filteredTeams = useMemo(() => {
    const q = query.trim().toLowerCase()
    return teams.filter((t) => !q || `${t.name} ${t.school} ${t.members.join(' ')}`.toLowerCase().includes(q))
  }, [query])

  const active = adminRegistrations.find((r) => r.id === selectedId) ?? pendingQueue[0] ?? null
  const activePlayer = active ? players.find((p) => p.handle === active.handle) : undefined
  const selectedRows = adminRegistrations.filter((r) => checked.has(r.id) && r.status === '待审核')
  const selectedContests = Array.from(new Set(selectedRows.map((r) => r.contestTitle)))
  const visibleChecked = pendingQueue.filter((r) => checked.has(r.id))

  const processOne = (status: AdminRegistration['status']) => {
    if (!active) return
    const currentIndex = pendingQueue.findIndex((r) => r.id === active.id)
    setSaving(true)
    window.setTimeout(() => {
      setRegistrationStatus(active.id, status)
      const next = pendingQueue[currentIndex + 1] ?? pendingQueue[currentIndex - 1] ?? null
      setSelectedId(next?.id ?? null)
      setChecked((prev) => {
        const copy = new Set(prev)
        copy.delete(active.id)
        return copy
      })
      setJustProcessed(`${active.name} · ${status}`)
      setSaving(false)
      toast(status === '已通过' ? 'success' : 'warning', `报名${status}`, `${active.name} · ${active.contestTitle}。已定位到下一条待审记录。`)
    }, 380)
  }

  const confirmBatch = () => {
    const count = selectedRows.length
    const done = bulkApproveRegistrations(selectedRows.map((r) => r.id))
    setBatchOpen(false)
    setChecked(new Set())
    setJustProcessed(`批量通过 ${done} 条报名`)
    toast('success', `已通过 ${done} 条报名`, `范围：${selectedContests.slice(0, 2).join(' · ')}${selectedContests.length > 2 ? ' 等' : ''}。`)
    if (count > 0) {
      const remaining = pendingQueue.filter((r) => !selectedRows.some((s) => s.id === r.id))
      setSelectedId(remaining[0]?.id ?? null)
    }
  }

  const exportRegistrations = () => {
    const header = '姓名,handle,学校,赛事,队伍,状态,提交时间\n'
    const rows = filtered.map((r) => [r.name, r.handle, r.school, r.contestTitle, r.team ?? '', r.status, new Date(r.at).toLocaleString('zh-CN')].join(',')).join('\n')
    downloadText('nexus-registrations.csv', '﻿' + header + rows, 'text/csv;charset=utf-8')
    toast('success', '报名名单已导出', `共 ${filtered.length} 条记录。`)
  }

  const toggleCheck = (id: string) => {
    setChecked((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <div>
      <PageHeader
        eyebrow="运营 / 报名审核"
        title="处理报名与队伍"
        description="左侧是待审队列，右侧是选手资料。处理完一条会自动定位到下一条，总览计数同步更新。"
        actions={
          <>
            <Button variant="secondary" size="sm" className="h-9" onClick={exportRegistrations}><Download className="h-3.5 w-3.5" /> 导出名单</Button>
            <Button variant="primary" size="sm" className="h-9" onClick={() => setBatchOpen(true)} disabled={selectedRows.length === 0}>
              <Check className="h-3.5 w-3.5" /> 批量通过 ({selectedRows.length})
            </Button>
          </>
        }
      />

      {source === 'overview' && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-brand/20 bg-brand/[0.05] px-3.5 py-2.5">
          <span className="text-[11.5px] text-muted">从「需要我处理 · 报名待审批」进入。来源与待审筛选已保留。</span>
          <Link to="/admin" className="inline-flex items-center gap-1 text-[11px] text-brand-300 hover:text-ink"><ArrowLeft className="h-3.5 w-3.5" /> 返回总览</Link>
        </div>
      )}

      {justProcessed && (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-green/20 bg-green/[0.05] px-3.5 py-2.5 text-[11.5px] text-green">
          <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5" /> 已处理：{justProcessed}。队列剩余 {counts.pending} 条。</span>
          <button onClick={() => setJustProcessed(null)} className="rounded p-0.5 hover:bg-green/10" aria-label="关闭提示"><X className="h-3.5 w-3.5" /></button>
        </div>
      )}

      <MetricsBand
        items={[
          { label: '报名总数', value: counts.all, icon: ClipboardList, tone: 'text-ink', sub: '全部记录' },
          { label: '待审核', value: counts.pending, icon: Search, tone: 'text-amber', sub: '需要处理' },
          { label: '已通过', value: counts.approved, icon: Check, tone: 'text-green', sub: '已同步' },
          { label: '参赛队伍', value: teams.length, icon: Users, tone: 'text-cyan', sub: '团队赛' },
        ]}
      />

      <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <Tabs
          tabs={[
            { key: 'queue', label: '待审核队列', count: counts.pending },
            { key: 'all', label: '全部报名', count: counts.all },
            { key: 'teams', label: '队伍管理', count: teams.length },
          ]}
          value={tab}
          onChange={(v) => setTab(v as Tab)}
        />
        <div className="flex flex-1 items-center gap-2 xl:max-w-[560px]">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="搜索报名人、handle、学校或队伍…" className="h-9 pl-8 text-[11.5px]" />
          </div>
          {tab !== 'teams' && (
            <>
              <Select value={contestFilter} onChange={(e) => setContestFilter(e.target.value)} className="h-9 w-[190px] text-[11px]" aria-label="赛事">
                <option value="all">全部赛事</option>
                {contests.slice(0, 12).map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
              </Select>
              {tab === 'all' && (
                <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)} className="h-9 w-[104px] text-[11px]" aria-label="状态">
                  <option value="all">全部状态</option>
                  <option value="待审核">待审核</option>
                  <option value="已通过">已通过</option>
                  <option value="已拒绝">已拒绝</option>
                </Select>
              )}
            </>
          )}
        </div>
      </div>

      {tab === 'queue' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <Panel className="overflow-hidden lg:col-span-4">
            <div className="flex items-center justify-between border-b border-line px-3.5 py-2.5">
              <div className="text-[12px] font-medium text-ink">待审队列 · {pendingQueue.length}</div>
              {pendingQueue.length > 0 && (
                <button
                  onClick={() => setChecked(checked.size === pendingQueue.length ? new Set() : new Set(pendingQueue.map((r) => r.id)))}
                  className="text-[10.5px] text-brand-300 hover:text-ink"
                >
                  {checked.size === pendingQueue.length ? '取消全选' : '全选'}
                </button>
              )}
            </div>
            <div className="max-h-[560px] divide-y divide-line overflow-y-auto">
              {pendingQueue.map((r) => {
                const isActive = active?.id === r.id
                return (
                  <div key={r.id} className={cn('flex items-start gap-2 px-3 py-2.5 transition', isActive ? 'bg-brand/[0.07]' : 'hover:bg-ghost-strong')}>
                    <input
                      type="checkbox"
                      checked={checked.has(r.id)}
                      onChange={() => toggleCheck(r.id)}
                      aria-label={`选择 ${r.name}`}
                      className="mt-1 h-3.5 w-3.5 accent-[rgb(var(--brand))]"
                    />
                    <button onClick={() => setSelectedId(r.id)} className="min-w-0 flex-1 text-left">
                      <div className="flex items-center gap-2">
                        <Avatar name={r.name} hue={(r.name.charCodeAt(0) * 7) % 360} size="xs" />
                        <span className="truncate text-[12px] font-medium text-ink">{r.name}</span>
                        <span className="ml-auto shrink-0 text-[10px] text-faint">{relTime(r.at)}</span>
                      </div>
                      <div className="mt-1 truncate text-[10.5px] text-muted">{r.contestTitle}</div>
                      <div className="mt-0.5 flex items-center gap-2 text-[10px] text-faint">
                        <span className="font-mono">@{r.handle}</span>
                        <span className="truncate">{r.school}</span>
                      </div>
                    </button>
                  </div>
                )
              })}
              {pendingQueue.length === 0 && (
                <div className="px-4 py-14 text-center text-[11.5px] text-faint">当前筛选下没有待审核报名，队列已清空。</div>
              )}
            </div>
            {visibleChecked.length > 0 && (
              <div className="border-t border-line bg-brand/[0.05] px-3.5 py-2.5">
                <div className="text-[10.5px] text-muted">已选择 <span className="font-mono text-ink">{visibleChecked.length}</span> 条 · 范围：{Array.from(new Set(visibleChecked.map((r) => r.contestTitle))).slice(0, 1).join('')}{new Set(visibleChecked.map((r) => r.contestTitle)).size > 1 ? ' 等' : ''}</div>
                <Button size="sm" variant="primary" className="mt-2 w-full" onClick={() => setBatchOpen(true)}>批量通过 {visibleChecked.length} 条</Button>
              </div>
            )}
          </Panel>

          <Panel className="overflow-hidden lg:col-span-8">
            {!active ? (
              <div className="flex min-h-[360px] flex-col items-center justify-center gap-2 p-8 text-center">
                <CheckCircle2 className="h-8 w-8 text-green" />
                <div className="text-[13px] font-medium text-ink">待审队列已处理完</div>
                <p className="max-w-sm text-[11.5px] leading-5 text-muted">你可以切换到「全部报名」查看历史记录，或返回总览处理其他待办。</p>
                <Link to="/admin" className="mt-2 text-[11.5px] text-brand-300 hover:text-ink">返回运营总览 →</Link>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-4 py-3.5">
                  <div className="flex items-center gap-3">
                    <Avatar name={active.name} hue={(active.name.charCodeAt(0) * 7) % 360} size="lg" isMe={active.handle === 'nova'} />
                    <div>
                      <div className="text-[15px] font-semibold text-ink">{active.name} <span className="font-mono text-[10.5px] text-faint">@{active.handle}</span></div>
                      <div className="mt-0.5 text-[11px] text-muted">{active.school}{active.team ? ` · ${active.team}` : ''}</div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[10.5px] text-faint">
                        <span>提交于 {relTime(active.at)}</span>
                        <span>·</span>
                        <span>{active.contestTitle}</span>
                      </div>
                    </div>
                  </div>
                  <Badge tone="amber" dot>待审核</Badge>
                </div>

                <div className="p-4">
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {[
                      { label: 'Rating', value: activePlayer ? fmtNum(activePlayer.rating) : '—' },
                      { label: '累计 AC', value: activePlayer ? fmtNum(activePlayer.solved) : '—' },
                      { label: '参赛场次', value: activePlayer ? String(activePlayer.contests ?? 0) : '—' },
                      { label: '连续签到', value: activePlayer ? `${activePlayer.streak} 天` : '—' },
                    ].map((item) => (
                      <div key={item.label} className="rounded-lg border border-line bg-ghost px-3 py-2">
                        <div className="text-[10px] text-faint">{item.label}</div>
                        <div className="mt-1 font-display text-[15px] font-semibold text-ink">{item.value}</div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div className="rounded-lg border border-line px-3 py-2.5">
                      <div className="text-[10px] text-faint">报名赛事</div>
                      <div className="mt-1 text-[12px] font-medium text-ink">{active.contestTitle}</div>
                      <div className="mt-0.5 text-[10px] text-faint">{active.team ? `队伍：${active.team}` : '个人赛'}</div>
                    </div>
                    <div className="rounded-lg border border-line px-3 py-2.5">
                      <div className="text-[10px] text-faint">下一步</div>
                      <div className="mt-1 text-[12px] text-muted">核对学校与学号；通过后选手立即获得赛场权限。</div>
                    </div>
                  </div>

                  <div className="mt-4 rounded-lg border border-amber/15 bg-amber/[0.05] px-3 py-2.5 text-[11px] leading-5 text-amber/90">
                    审核范围：{active.contestTitle}。此操作会写入操作日志，并同步总览中的待办数量。
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3.5">
                    <Button variant="success" onClick={() => processOne('已通过')} loading={saving} disabled={saving}>
                      <Check className="h-4 w-4" /> 通过并处理下一条
                    </Button>
                    <Button variant="danger" onClick={() => processOne('已拒绝')} disabled={saving}>
                      <X className="h-4 w-4" /> 拒绝
                    </Button>
                    <Link to={`/contests/${active.contestId}`} className="ml-auto text-[10.5px] text-faint hover:text-ink">查看赛事详情 →</Link>
                  </div>
                </div>
              </>
            )}
          </Panel>
        </div>
      )}

      {tab === 'all' && (
        <Panel className="overflow-hidden">
          <div className="overflow-x-auto">
            <div className="min-w-[900px]">
              <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)_100px_110px_90px_100px_110px] items-center gap-3 border-b border-line bg-ghost px-4 py-2.5">
                {['报名人', '赛事', '队伍', '学校', '提交时间', '状态', '操作'].map((h) => <span key={h} className="table-head">{h}</span>)}
              </div>
              <div className="divide-y divide-line">
                {filtered.map((r) => (
                  <div key={r.id} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)_100px_110px_90px_100px_110px] items-center gap-3 px-4 py-2.5 transition hover:bg-ghost-strong">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Avatar name={r.name} hue={(r.name.charCodeAt(0) * 7) % 360} size="xs" isMe={r.handle === 'nova'} />
                      <div className="min-w-0">
                        <div className="truncate text-[11.5px] text-ink">{r.name}</div>
                        <div className="truncate font-mono text-[9px] text-faint">@{r.handle}</div>
                      </div>
                    </div>
                    <span className="truncate text-[10.5px] text-muted">{r.contestTitle}</span>
                    <span className="truncate text-[10.5px] text-faint">{r.team ?? '—'}</span>
                    <span className="truncate text-[10.5px] text-faint">{r.school}</span>
                    <span className="text-[9.5px] text-faint">{relTime(r.at)}</span>
                    <Badge tone={statusTone[r.status]}>{r.status}</Badge>
                    <div className="flex items-center gap-1">
                      {r.status === '待审核' ? (
                        <>
                          <button onClick={() => setRegistrationStatus(r.id, '已通过')} className="rounded-md border border-green/20 bg-green/[0.06] p-1.5 text-green transition hover:bg-green/[0.12]" title="通过报名"><Check className="h-3 w-3" /></button>
                          <button onClick={() => setRegistrationStatus(r.id, '已拒绝')} className="rounded-md border border-rose/20 bg-rose/[0.06] p-1.5 text-rose transition hover:bg-rose/[0.12]" title="拒绝报名"><X className="h-3 w-3" /></button>
                        </>
                      ) : (
                        <button onClick={() => setRegistrationStatus(r.id, '待审核')} className="rounded-md border border-line-strong px-1.5 py-1 text-[9px] text-faint transition hover:text-ink">重置</button>
                      )}
                    </div>
                  </div>
                ))}
                {filtered.length === 0 && <div className="px-4 py-14 text-center text-[11.5px] text-faint">没有匹配的报名记录。</div>}
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between border-t border-line bg-ghost px-4 py-2.5 text-[10.5px] text-faint">
            <span>{filtered.length} / {adminRegistrations.length} 条报名</span>
            <span>通过后选手即可进入竞赛工作台</span>
          </div>
        </Panel>
      )}

      {tab === 'teams' && (
        <Panel className="overflow-hidden">
          <div className="overflow-x-auto">
            <div className="min-w-[820px]">
              <div className="grid grid-cols-[minmax(0,1fr)_1fr_120px_80px_80px_80px] items-center gap-3 border-b border-line bg-ghost px-4 py-2.5">
                {['队伍', '学校', '成员', '赛事', '冠军', '操作'].map((h) => <span key={h} className="table-head">{h}</span>)}
              </div>
              <div className="divide-y divide-line">
                {filteredTeams.map((team) => (
                  <div key={team.id} className="grid grid-cols-[minmax(0,1fr)_1fr_120px_80px_80px_80px] items-center gap-3 px-4 py-3 transition hover:bg-ghost-strong">
                    <span className="truncate text-[12px] text-ink">{team.name}</span>
                    <span className="truncate text-[10.5px] text-faint">{team.school}</span>
                    <div className="flex -space-x-1.5">
                      {team.members.map((m, i) => <Avatar key={m} name={m} hue={[268, 195, 160][i % 3]} size="xs" className="ring-2 ring-card" />)}
                    </div>
                    <span className="font-mono text-[10px] text-muted">{team.contests}</span>
                    <span className="font-mono text-[10px] text-amber">{team.wins}</span>
                    <button onClick={() => setTeamSelected(team)} className="flex items-center gap-1 text-[10px] text-brand-300 transition hover:text-ink">查看 <ChevronRight className="h-3 w-3" /></button>
                  </div>
                ))}
                {filteredTeams.length === 0 && <div className="px-4 py-14 text-center text-[11px] text-faint">没有匹配的队伍。</div>}
              </div>
            </div>
          </div>
          <div className="border-t border-line bg-ghost px-4 py-2.5 text-[10.5px] text-faint">{filteredTeams.length} / {teams.length} 支队伍</div>
        </Panel>
      )}

      <Modal
        open={batchOpen}
        onClose={() => setBatchOpen(false)}
        title="批量通过报名"
        description="通过前请确认选中数量与赛事范围。"
        footer={
          <>
            <Button variant="ghost" onClick={() => setBatchOpen(false)}>取消</Button>
            <Button variant="primary" onClick={confirmBatch} disabled={selectedRows.length === 0}>
              确认通过 {selectedRows.length} 条
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg border border-line bg-ghost px-3 py-2.5">
              <div className="text-[10px] text-faint">选中数量</div>
              <div className="mt-1 font-display text-[20px] font-semibold text-ink">{selectedRows.length}</div>
            </div>
            <div className="rounded-lg border border-line bg-ghost px-3 py-2.5">
              <div className="text-[10px] text-faint">涉及赛事</div>
              <div className="mt-1 text-[12px] font-medium text-ink">{selectedContests.length} 场</div>
            </div>
          </div>
          <div className="rounded-lg border border-line p-3">
            <div className="text-[10.5px] text-faint">范围</div>
            <ul className="mt-1.5 space-y-1">
              {selectedContests.map((title) => (
                <li key={title} className="text-[11.5px] text-muted">· {title}</li>
              ))}
              {selectedContests.length === 0 && <li className="text-[11.5px] text-faint">尚未选择待审核记录。</li>}
            </ul>
          </div>
          <p className="text-[10.5px] leading-5 text-faint">批量通过只处理状态为「待审核」的记录；已通过或已拒绝的记录不会被覆盖。</p>
        </div>
      </Modal>

      <Drawer
        open={Boolean(teamSelected)}
        onClose={() => setTeamSelected(null)}
        title={teamSelected ? teamSelected.name : '队伍详情'}
        description={teamSelected ? `${teamSelected.school} · 团队 Rating ${fmtNum(teamSelected.rating)}` : undefined}
        size="md"
        footer={<Button variant="ghost" onClick={() => setTeamSelected(null)}>关闭</Button>}
      >
        {teamSelected && (
          <div className="space-y-4 p-4">
            <div className="grid grid-cols-3 divide-x divide-line rounded-xl border border-line bg-ghost py-3">
              {[
                { l: '团队 Rating', v: fmtNum(teamSelected.rating) },
                { l: '出战赛事', v: teamSelected.contests },
                { l: '冠军次数', v: teamSelected.wins },
              ].map((s) => (
                <div key={s.l} className="text-center">
                  <div className="font-display text-[16px] font-semibold text-ink">{s.v}</div>
                  <div className="mt-1 text-[9px] text-faint">{s.l}</div>
                </div>
              ))}
            </div>
            <div>
              <div className="mb-2 text-[11px] text-muted">成员</div>
              <div className="space-y-1.5">
                {teamSelected.members.map((m, i) => (
                  <div key={m} className="flex items-center gap-2.5 rounded-lg border border-line bg-ghost p-2.5">
                    <Avatar name={m} hue={[268, 195, 160][i % 3]} size="sm" />
                    <div className="flex-1">
                      <div className="text-[11.5px] text-ink">{m}</div>
                      <div className="text-[9.5px] text-faint">队员 {i + 1} · 已通过审核</div>
                    </div>
                    <Badge tone="green">正常</Badge>
                  </div>
                ))}
              </div>
            </div>
            <Button variant="secondary" className="w-full" onClick={() => { setTeamSelected(null); navigate('/admin/contests') }}>查看相关赛事</Button>
          </div>
        )}
      </Drawer>
    </div>
  )
}