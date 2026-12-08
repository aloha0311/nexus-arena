import { useMemo, useState } from 'react'
import { Check, ChevronRight, History, Search, ShieldCheck, UserRound, X } from 'lucide-react'
import { useApp } from '../../lib/store'
import { cn, fmtDateTime, relTime } from '../../lib/utils'
import { PageHeader, Panel, SectionTitle } from '../../components/ui/Panel'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Checkbox, Input } from '../../components/ui/Form'
import { Modal } from '../../components/ui/Overlay'
import { Avatar } from '../../components/ui/Avatar'
import { permissionGroups, permissionLabel, permissionScope, seedTeachers } from '../../lib/teacher'
import type { Grant, PermissionKey } from '../../lib/types'

export function AdminAccess() {
  const { teacher, grants, contests, grantPermissions, revokeGrant, toast, can } = useApp()
  const [selectedId, setSelectedId] = useState<string>(seedTeachers[1]?.id ?? seedTeachers[0].id)
  const [query, setQuery] = useState('')
  const [permissions, setPermissions] = useState<PermissionKey[]>([])
  const [contestIds, setContestIds] = useState<string[]>([])
  const [scopeQuery, setScopeQuery] = useState('')
  const [confirmRevoke, setConfirmRevoke] = useState<Grant | null>(null)

  const isSuper = can('access.manage')
  const teachers = seedTeachers.filter((t) => t.role === 'teacher')
  const filteredTeachers = teachers.filter((t) => !query || `${t.name} ${t.handle} ${t.school}`.toLowerCase().includes(query.trim().toLowerCase()))
  const selected = teachers.find((t) => t.id === selectedId) ?? teachers[0]
  const activeGrants = grants.filter((g) => g.teacherId === selected?.id && !g.revokedAt)
  const historyGrants = grants.filter((g) => g.teacherId === selected?.id && g.revokedAt)

  const needsContest = permissions.some((p) => permissionScope[p] === 'contest')

  const contestOptions = useMemo(() => contests.filter((c) => c.type !== 'ctf'), [contests])
  const filteredContests = contestOptions.filter((c) => !scopeQuery || c.title.toLowerCase().includes(scopeQuery.trim().toLowerCase()))

  const togglePermission = (key: PermissionKey) => {
    setPermissions((prev) => (prev.includes(key) ? prev.filter((v) => v !== key) : [...prev, key]))
  }
  const toggleId = (list: string[], set: (next: string[]) => void, id: string) =>
    set(list.includes(id) ? list.filter((v) => v !== id) : [...list, id])

  const canSubmit = permissions.length > 0 && (!needsContest || contestIds.length > 0)

  const submit = () => {
    if (!selected || !canSubmit) return
    grantPermissions({ teacherId: selected.id, permissions, contestIds: needsContest ? contestIds : [] })
    setPermissions([])
    setContestIds([])
    setScopeQuery('')
  }

  const scopeNames = (g: Grant) => g.contestIds.map((id) => contests.find((c) => c.id === id)?.title ?? id)

  if (!isSuper) {
    return (
      <div>
        <PageHeader eyebrow="权限管理" title="教师授权" description="权限管理由超级管理员分配。" />
        <Panel className="p-8 text-center text-[12px] text-muted">你没有「权限管理」权限，该模块已对当前身份隐藏。</Panel>
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        eyebrow="权限管理"
        title="教师授权"
        actions={<Badge tone={isSuper ? 'brand' : 'neutral'} dot>{teacher.role === 'super' ? '超级管理员' : isSuper ? '有权限管理资格' : '无权限管理资格'}</Badge>}
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="xl:col-span-4">
          <Panel className="overflow-hidden">
            <div className="border-b border-line px-4 pt-4">
            <SectionTitle title="教师账号" action={<span className="text-[10.5px] text-faint">{teachers.length} 人</span>} />
            </div>
            <div className="border-b border-line p-2.5">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
                <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="搜索教师姓名或学校…" className="h-8 pl-8 text-[11px]" />
              </div>
            </div>
            <div className="divide-y divide-line">
              {filteredTeachers.map((t) => {
                const count = grants.filter((g) => g.teacherId === t.id && !g.revokedAt).length
                return (
                  <button
                    key={t.id}
                    onClick={() => {
                      setSelectedId(t.id)
                      setPermissions([])
                      setContestIds([])
                    }}
                    className={cn('flex w-full items-center gap-2.5 px-3 py-2.5 text-left transition', selected?.id === t.id ? 'bg-brand/[0.06]' : 'hover:bg-ghost-strong')}
                  >
                    <Avatar name={t.name} hue={t.hue} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[12px] font-medium text-ink">{t.name}</div>
                      <div className="truncate text-[9.5px] text-faint">{t.school}</div>
                    </div>
                    {count > 0 ? <Badge tone="green">已分配权限</Badge> : <Badge tone="neutral">未分配权限</Badge>}
                    <ChevronRight className="h-3.5 w-3.5 text-faint" />
                  </button>
                )
              })}
            </div>
          </Panel>
        </div>

        <div className="space-y-4 xl:col-span-8">
          {selected && (
            <Panel className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="flex items-center gap-3">
                <Avatar name={selected.name} hue={selected.hue} size="lg" />
                <div>
                  <div className="text-[14px] font-semibold text-ink">{selected.name}</div>
                  <div className="mt-0.5 text-[10.5px] text-faint">{selected.school} · 普通教师</div>
                </div>
              </div>
              <div className="text-[10.5px] text-faint">有效授权 {activeGrants.length} 条</div>
            </Panel>
          )}

          {isSuper ? (
            <Panel className="p-4">
              <SectionTitle title="分配功能权限" action={<span className="text-[10.5px] text-faint">功能权限 + 按需范围</span>} />

              <div className="space-y-3">
                {permissionGroups.map((group) => (
                  <div key={group.group}>
                    <div className="mb-1.5 text-[10.5px] font-medium text-faint">{group.group}</div>
                    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      {group.items.map((item) => {
                        const checked = permissions.includes(item.key)
                        const scope = permissionScope[item.key]
                        return (
                          <button
                            key={item.key}
                            onClick={() => togglePermission(item.key)}
                            className={cn(
                              'flex items-start gap-2 rounded-lg border px-2.5 py-2 text-left transition',
                              checked ? 'border-brand/35 bg-brand/[0.06]' : 'border-line hover:border-line-strong',
                            )}
                          >
                            <span className={cn('mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border', checked ? 'border-brand bg-brand text-white' : 'border-line-strong')}>
                              {checked && <Check className="h-3 w-3" />}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="flex items-center gap-1.5 text-[11.5px] text-ink">
                                {item.label}
                                {scope !== 'none' && (
                                  <span className="rounded border border-line px-1 py-px text-[8.5px] text-faint">
                                    需赛事范围
                                  </span>
                                )}
                              </span>
                              <span className="block text-[9.5px] text-faint">{item.description}</span>
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {needsContest && (
                <div className="mt-4 border-t border-line pt-3">
                  <div className="mb-2 flex items-center gap-2">
                    <span className="text-[11.5px] font-medium text-ink">选择资源范围</span>
                    <span className="text-[10px] text-faint">仅所选权限需要时出现</span>
                  </div>
                  <Input value={scopeQuery} onChange={(e) => setScopeQuery(e.target.value)} placeholder="搜索赛事…" className="mb-2 h-8 text-[11px]" />
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {needsContest && (
                      <div className="rounded-xl border border-line">
                        <div className="flex items-center justify-between border-b border-line px-3 py-2">
                          <span className="text-[11px] font-medium text-ink">赛事范围</span>
                          <span className="text-[9.5px] text-faint">已选 {contestIds.length}</span>
                        </div>
                        <div className="max-h-[180px] space-y-0.5 overflow-y-auto p-2">
                          {filteredContests.map((c) => (
                            <div key={c.id} className="flex items-center gap-2 rounded-lg px-1.5 py-1.5 hover:bg-ghost">
                              <Checkbox checked={contestIds.includes(c.id)} onChange={() => toggleId(contestIds, setContestIds, c.id)} />
                              <span className="min-w-0 flex-1 truncate text-[11px] text-muted">{c.title}</span>
                            </div>
                          ))}
                          {filteredContests.length === 0 && <div className="py-4 text-center text-[10.5px] text-faint">没有匹配赛事</div>}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
                <span className="text-[10.5px] text-faint">
                  已选 {permissions.length} 项权限
                  {needsContest ? ` · 赛事 ${contestIds.length} 个` : ''}

                </span>
                <Button variant="primary" onClick={submit} disabled={!canSubmit}>
                  <ShieldCheck className="h-4 w-4" /> 确认授权
                </Button>
              </div>
            </Panel>
          ) : (
            <Panel className="p-4 text-[11.5px] text-muted">普通教师不能修改权限，也不能给其他教师授权。请让超级管理员在权限管理中操作。</Panel>
          )}

          <Panel className="overflow-hidden">
            <div className="border-b border-line px-4 py-3">
              <div className="text-[12.5px] font-semibold text-ink">当前授权</div>
              <div className="mt-0.5 text-[10px] text-faint">按授权批次展示，撤销后立即生效。</div>
            </div>
            <div className="divide-y divide-line">
              {activeGrants.map((g) => (
                <div key={g.id} className="px-4 py-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap gap-1">
                        {g.permissions.map((p) => <Badge key={p} tone="brand">{permissionLabel[p]}</Badge>)}
                      </div>
                      {scopeNames(g).length > 0 && (
                        <div className="mt-1.5 space-y-0.5">
                          {scopeNames(g).map((name) => (
                            <div key={name} className="flex items-center gap-1.5 text-[11px] text-muted">
                              <span className="h-1 w-1 rounded-full bg-brand" /> {name}
                            </div>
                          ))}
                        </div>
                      )}
                      <div className="mt-1 text-[9.5px] text-faint">{g.grantedBy} 于 {fmtDateTime(g.grantedAt)} 授予</div>
                    </div>
                    <Button variant="danger" size="sm" className="h-7" onClick={() => setConfirmRevoke(g)}>
                      <X className="h-3 w-3" /> 撤销
                    </Button>
                  </div>
                </div>
              ))}
              {activeGrants.length === 0 && <div className="px-4 py-8 text-center text-[11px] text-faint">该教师还没有有效授权。</div>}
            </div>
          </Panel>

          <Panel className="overflow-hidden">
            <div className="flex items-center gap-2 border-b border-line px-4 py-3">
              <History className="h-4 w-4 text-faint" />
              <div className="text-[12.5px] font-semibold text-ink">授权记录</div>
            </div>
            <div className="divide-y divide-line">
              {historyGrants.map((g) => (
                <div key={g.id} className="flex items-center gap-3 px-4 py-2.5">
                  <UserRound className="h-3.5 w-3.5 text-faint" />
                  <span className="min-w-0 flex-1 truncate text-[11px] text-muted">{g.permissions.map((p) => permissionLabel[p]).join('、')}</span>
                  <Badge tone="neutral">已撤销</Badge>
                  <span className="text-[9.5px] text-faint">{relTime(g.revokedAt ?? g.grantedAt)}</span>
                </div>
              ))}
              {historyGrants.length === 0 && <div className="px-4 py-6 text-center text-[10.5px] text-faint">暂无撤销记录。</div>}
            </div>
          </Panel>
        </div>
      </div>

      <Modal
        open={Boolean(confirmRevoke)}
        onClose={() => setConfirmRevoke(null)}
        size="sm"
        title="撤销授权？"
        description={selected?.name}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmRevoke(null)}>取消</Button>
            <Button variant="danger" onClick={() => { if (confirmRevoke) revokeGrant(confirmRevoke.id); setConfirmRevoke(null) }}>确认撤销</Button>
          </>
        }
      >
        <div className="rounded-lg border border-line bg-ghost p-3 text-[11px] leading-5 text-muted">
          撤销后该教师立即失去这些功能权限，操作记录会保留。
        </div>
      </Modal>
    </div>
  )
}
