import { useMemo, useState } from 'react'
import {
  Download,
  Eye,
  Search,
  ShieldCheck,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react'
import { useApp } from '../../lib/store'
import { adminUsers as seedUsers } from '../../lib/data'
import type { AdminUser } from '../../lib/types'
import { cn, downloadText, fmtNum, tierOf } from '../../lib/utils'
import { PageHeader, Panel } from '../../components/ui/Panel'
import { MetricsBand } from '../../components/admin/MetricsBand'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Input, Select } from '../../components/ui/Form'
import { Tabs } from '../../components/ui/Tabs'
import { Drawer } from '../../components/ui/Overlay'
import { Avatar } from '../../components/ui/Avatar'
import { RankSigil } from '../../components/ui/RankSigil'

const statusTone: Record<AdminUser['status'], 'green' | 'amber' | 'rose'> = {
  正常: 'green',
  禁言: 'amber',
  封禁: 'rose',
}

export function AdminUsers() {
  const { toast, addLog } = useApp()
  const [users, setUsers] = useState<AdminUser[]>(seedUsers)
  const [query, setQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState<'all' | AdminUser['role']>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | AdminUser['status']>('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const counts = useMemo(
    () => ({
      all: users.length,
      normal: users.filter((u) => u.status === '正常').length,
      restricted: users.filter((u) => u.status !== '正常').length,
      staff: users.filter((u) => u.role !== '选手').length,
    }),
    [users],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false
      if (statusFilter !== 'all' && u.status !== statusFilter) return false
      if (q && !`${u.name} ${u.handle} ${u.school} ${u.id}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [users, query, roleFilter, statusFilter])

  const selected = users.find((u) => u.id === selectedId) ?? null

  const updateUser = (user: AdminUser, patch: Partial<AdminUser>, message: string) => {
    setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, ...patch } : u)))
    toast('success', message, `${user.name} @${user.handle}`)
    addLog({ actor: '林知远', action: message, target: `用户 @${user.handle}`, level: patch.status === '封禁' ? 'danger' : 'info' })
  }

  const toggleStatus = (user: AdminUser) => {
    if (user.status === '正常') updateUser(user, { status: '封禁' }, '已封禁账号')
    else updateUser(user, { status: '正常' }, '已解封账号')
  }

  const exportUsers = () => {
    const header = '姓名,handle,学校,角色,状态,Rating,注册时间\n'
    const rows = filtered.map((u) => [u.name, u.handle, u.school, u.role, u.status, u.rating, u.joined].join(',')).join('\n')
    downloadText('nexus-users.csv', '﻿' + header + rows, 'text/csv;charset=utf-8')
    toast('success', '用户列表已导出', `共 ${filtered.length} 位用户。`)
  }

  return (
    <div>
      <PageHeader
        eyebrow="GOVERNANCE / USERS"
        title="用户管理"
        description="管理选手、出题人、主办方与管理员账号。调整角色权限、处理违规与查看账号状态。"
        actions={<Button variant="secondary" size="sm" className="h-9" onClick={exportUsers}><Download className="h-3.5 w-3.5" /> 导出用户</Button>}
      />

      <MetricsBand
        items={[
          { label: '用户总数', value: users.length, sub: '本页样本', icon: Users, tone: 'text-ink' },
          { label: '正常账号', value: counts.normal, sub: 'ACTIVE', icon: UserCheck, tone: 'text-green' },
          { label: '受限账号', value: counts.restricted, sub: 'RESTRICTED', icon: UserX, tone: 'text-rose' },
          { label: '运营团队', value: counts.staff, sub: 'STAFF', icon: ShieldCheck, tone: 'text-cyan' },
        ]}
      />

      <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <Tabs
          tabs={[
            { key: 'all', label: '全部', count: counts.all },
            { key: '正常', label: '正常', count: counts.normal },
            { key: '禁言', label: '禁言', count: users.filter((u) => u.status === '禁言').length },
            { key: '封禁', label: '封禁', count: users.filter((u) => u.status === '封禁').length },
          ]}
          value={statusFilter}
          onChange={(v) => setStatusFilter(v as typeof statusFilter)}
        />
        <div className="flex flex-1 items-center gap-2 xl:max-w-[460px]">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="搜索姓名、handle 或学校…" className="h-9 pl-8 text-[11.5px]" />
          </div>
          <Select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value as typeof roleFilter)} className="h-9 w-[110px] text-[11.5px]" aria-label="角色">
            <option value="all">全部角色</option>
            <option value="选手">选手</option>
            <option value="出题人">出题人</option>
            <option value="主办方">主办方</option>
            <option value="管理员">管理员</option>
          </Select>
        </div>
      </div>

      <Panel className="overflow-hidden">
        <div className="overflow-x-auto">
          <div className="min-w-[920px]">
            <div className="grid grid-cols-[minmax(0,1fr)_150px_110px_80px_90px_100px_100px] items-center gap-3 border-b border-line bg-white/[0.015] px-4 py-2.5">
              {['用户', '学校', '角色', 'Rating', '状态', '注册时间', '操作'].map((h) => <span key={h} className="table-head">{h}</span>)}
            </div>
            <div className="divide-y divide-line">
              {filtered.map((user) => (
                <div key={user.id} className="grid grid-cols-[minmax(0,1fr)_150px_110px_80px_90px_100px_100px] items-center gap-3 px-4 py-2.5 transition hover:bg-ghost-strong">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Avatar name={user.name} hue={user.hue} size="sm" />
                    <div className="min-w-0">
                      <div className="truncate text-[12px] font-medium text-ink">{user.name}</div>
                      <div className="truncate font-mono text-[8.5px] text-faint">@{user.handle}</div>
                    </div>
                  </div>
                  <span className="truncate text-[10px] text-faint">{user.school}</span>
                  <Select
                    value={user.role}
                    onChange={(e) => updateUser(user, { role: e.target.value as AdminUser['role'] }, '角色已更新')}
                    className="h-7 w-[92px] rounded-md py-0 text-[10px]"
                    aria-label={`${user.name} 的角色`}
                  >
                    <option value="选手">选手</option>
                    <option value="出题人">出题人</option>
                    <option value="主办方">主办方</option>
                    <option value="管理员">管理员</option>
                  </Select>
                  <span className="font-mono text-[10px] text-muted">{fmtNum(user.rating)}</span>
                  <Badge tone={statusTone[user.status]} dot>{user.status}</Badge>
                  <span className="font-mono text-[9px] text-faint">{user.joined}</span>
                  <div className="flex items-center gap-1">
                    <button onClick={() => setSelectedId(user.id)} className="rounded-md border border-line-strong p-1.5 text-muted transition hover:text-ink" title="查看详情">
                      <Eye className="h-3 w-3" />
                    </button>
                    <button
                      onClick={() => toggleStatus(user)}
                      className={cn('rounded-md border p-1.5 transition', user.status === '正常' ? 'border-line-strong text-faint hover:border-rose/30 hover:text-rose' : 'border-green/20 bg-green/[0.06] text-green hover:bg-green/[0.12]')}
                      title={user.status === '正常' ? '封禁账号' : '解除限制'}
                    >
                      {user.status === '正常' ? <UserX className="h-3 w-3" /> : <UserCheck className="h-3 w-3" />}
                    </button>
                  </div>
                </div>
              ))}
              {filtered.length === 0 && <div className="px-4 py-14 text-center text-[11px] text-faint">没有匹配的用户。</div>}
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between border-t border-line bg-white/[0.015] px-4 py-2.5 font-mono text-[8.5px] text-faint">
          <span>{filtered.length} / {users.length} 位用户</span>
          <span>演示账号池 · 角色变更即时生效</span>
        </div>
      </Panel>

      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected ? `${selected.name} · 用户详情` : '用户详情'}
        description={selected ? `@${selected.handle} · ${selected.school}` : undefined}
        size="md"
        footer={
          selected ? (
            <>
              <Button variant="ghost" onClick={() => setSelectedId(null)}>关闭</Button>
              <Button
                variant={selected.status === '正常' ? 'danger' : 'success'}
                onClick={() => { toggleStatus(selected); }}
              >
                {selected.status === '正常' ? '封禁账号' : '解除限制'}
              </Button>
            </>
          ) : null
        }
      >
        {selected && (
          <div className="space-y-4 p-4">
            <div className="flex items-center gap-4">
              <Avatar name={selected.name} hue={selected.hue} size="xl" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-[15px] font-semibold text-ink">{selected.name}</span>
                  <Badge tone={selected.role === '管理员' ? 'rose' : selected.role === '主办方' ? 'amber' : selected.role === '出题人' ? 'cyan' : 'brand'}>{selected.role}</Badge>
                </div>
                <div className="mt-0.5 font-mono text-[10px] text-faint">@{selected.handle} · {selected.id}</div>
                <div className="mt-1 text-[11px] text-muted">{selected.school}</div>
              </div>
              <RankSigil rating={selected.rating} size={56} showTier={false} glow={false} />
            </div>

            <div className="grid grid-cols-2 gap-2">
              {[
                { l: 'Rating', v: fmtNum(selected.rating) },
                { l: '段位', v: tierOf(selected.rating).tier.cn },
                { l: '账号状态', v: selected.status },
                { l: '注册时间', v: selected.joined },
              ].map((f) => (
                <div key={f.l} className="rounded-lg border border-line bg-ghost p-2.5">
                  <div className="text-[8.5px] text-faint">{f.l}</div>
                  <div className="mt-0.5 text-[11px] text-ink">{f.v}</div>
                </div>
              ))}
            </div>

            <div>
              <div className="mono-label mb-2">PERMISSIONS</div>
              <div className="space-y-1.5">
                {[
                  { l: '参加赛事与提交代码', v: true },
                  { l: '创建与编辑题目', v: selected.role === '出题人' || selected.role === '管理员' },
                  { l: '创建与管理赛事', v: selected.role === '主办方' || selected.role === '管理员' },
                  { l: '用户与系统设置', v: selected.role === '管理员' },
                ].map((p) => (
                  <div key={p.l} className="flex items-center justify-between rounded-lg border border-line px-2.5 py-2 text-[10.5px]">
                    <span className="text-muted">{p.l}</span>
                    <span className={p.v ? 'text-green' : 'text-faint'}>{p.v ? '允许' : '禁止'}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-line bg-ghost p-3 text-[10px] leading-5 text-faint">
              该账号最近 30 天提交 84 次，参与 3 场赛事。违规记录：{selected.status === '正常' ? '无' : '1 条（比赛期间代码共享）'}。
            </div>
          </div>
        )}
      </Drawer>
    </div>
  )
}