import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Award,
  Building2,
  Download,
  Eye,
  MapPin,
  Plus,
  Search,
  Users,
} from 'lucide-react'
import { useApp } from '../../lib/store'
import { players, schools as seedSchools } from '../../lib/data'
import type { School } from '../../lib/types'
import { cn, downloadText, fmtNum } from '../../lib/utils'
import { PageHeader, Panel } from '../../components/ui/Panel'
import { MetricsBand } from '../../components/admin/MetricsBand'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Input, Select, Field } from '../../components/ui/Form'
import { Drawer, Modal } from '../../components/ui/Overlay'
import { Avatar } from '../../components/ui/Avatar'

const regions = ['全部地区', '北京', '上海', '浙江', '江苏', '安徽', '湖北', '四川', '黑龙江', '山东', '福建', '广东', '陕西', '重庆']

export function AdminOrgs() {
  const { toast, addLog } = useApp()
  const [schools, setSchools] = useState<School[]>(seedSchools)
  const [query, setQuery] = useState('')
  const [region, setRegion] = useState('全部地区')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [form, setForm] = useState({ name: '', short: '', region: '上海' })
  const [error, setError] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return [...schools]
      .sort((a, b) => b.avgRating - a.avgRating)
      .filter((s) => {
        if (region !== '全部地区' && s.region !== region) return false
        if (q && !`${s.name} ${s.short} ${s.region}`.toLowerCase().includes(q)) return false
        return true
      })
  }, [schools, query, region])

  const selected = schools.find((s) => s.id === selectedId) ?? null
  const selectedMembers = selected ? players.filter((p) => p.school === selected.name).slice(0, 5) : []

  const createOrg = () => {
    if (!form.name.trim()) {
      setError('请填写学校或组织名称')
      return
    }
    const org: School = {
      id: `org-${Date.now()}`,
      name: form.name.trim(),
      short: (form.short.trim() || form.name.slice(0, 4)).toUpperCase(),
      region: form.region,
      members: 0,
      avgRating: 0,
      solved: 0,
      contests: 0,
      trend: 0,
    }
    setSchools((prev) => [org, ...prev])
    setCreateOpen(false)
    setForm({ name: '', short: '', region: '上海' })
    setError('')
    toast('success', '组织已创建', `${org.name} 已加入学校与组织列表。`)
    addLog({ actor: '林知远', action: '新增组织', target: org.name, level: 'info' })
  }

  const exportOrgs = () => {
    const header = '学校,简称,地区,成员数,平均 Rating,解题总量,赛事数\n'
    const rows = filtered.map((s) => [s.name, s.short, s.region, s.members, s.avgRating, s.solved, s.contests].join(',')).join('\n')
    downloadText('nexus-organizations.csv', '﻿' + header + rows, 'text/csv;charset=utf-8')
    toast('success', '组织列表已导出', `共 ${filtered.length} 个组织。`)
  }

  return (
    <div>
      <PageHeader
        eyebrow="GOVERNANCE / ORGANIZATIONS"
        title="学校与组织管理"
        description="管理高校、社团与赛事主办方。查看成员规模、平均实力与赛事参与度，支持新增校内组织。"
        actions={
          <>
            <Button variant="secondary" size="sm" className="h-9" onClick={exportOrgs}><Download className="h-3.5 w-3.5" /> 导出</Button>
            <Button variant="primary" size="sm" className="h-9" onClick={() => setCreateOpen(true)}><Plus className="h-3.5 w-3.5" /> 新增组织</Button>
          </>
        }
      />

      <MetricsBand
        items={[
          { label: '入驻组织', value: schools.length, icon: Building2, tone: 'text-ink', sub: 'ORGANIZATIONS' },
          { label: '覆盖成员', value: 12840, icon: Users, tone: 'text-cyan', sub: 'MEMBERS' },
          { label: '本月新增', value: 2, icon: Plus, tone: 'text-green', sub: 'THIS MONTH' },
          { label: '平均 Rating', value: 1904, icon: Award, tone: 'text-amber', sub: 'AVERAGE' },
        ]}
      />

      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 items-center gap-2 sm:max-w-[520px]">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="搜索学校、简称或地区…" className="h-9 pl-8 text-[11.5px]" />
          </div>
          <Select value={region} onChange={(e) => setRegion(e.target.value)} className="h-9 w-[130px] text-[11.5px]" aria-label="地区">
            {regions.map((r) => <option key={r} value={r}>{r}</option>)}
          </Select>
        </div>
        <span className="font-mono text-[9px] text-faint">按平均 Rating 排序 · {filtered.length} 个组织</span>
      </div>

      <Panel className="overflow-hidden">
        <div className="overflow-x-auto">
          <div className="min-w-[900px]">
            <div className="grid grid-cols-[40px_minmax(0,1fr)_80px_90px_100px_100px_80px_70px_70px] items-center gap-3 border-b border-line bg-white/[0.015] px-4 py-2.5">
              {['#', '组织', '地区', '成员', '平均 Rating', '解题总量', '赛事', '趋势', '操作'].map((h) => <span key={h} className="table-head">{h}</span>)}
            </div>
            <div className="divide-y divide-line">
              {filtered.map((s, index) => (
                <div key={s.id} className="grid grid-cols-[40px_minmax(0,1fr)_80px_90px_100px_100px_80px_70px_70px] items-center gap-3 px-4 py-3 transition hover:bg-ghost-strong">
                  <span className={cn('font-display text-[11px] font-semibold', index === 0 ? 'text-amber' : index === 1 ? 'text-[#CBD5E4]' : index === 2 ? 'text-[#D8956B]' : 'text-faint')}>{String(index + 1).padStart(2, '0')}</span>
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Avatar name={s.short} hue={(index * 47 + 160) % 360} size="sm" />
                    <div className="min-w-0">
                      <div className="truncate text-[11.5px] text-ink">{s.name}</div>
                      <div className="font-mono text-[8px] text-faint">{s.short}</div>
                    </div>
                  </div>
                  <span className="flex items-center gap-1 text-[9.5px] text-faint"><MapPin className="h-2.5 w-2.5" /> {s.region}</span>
                  <span className="font-mono text-[10px] text-muted">{fmtNum(s.members)}</span>
                  <span className="font-mono text-[10.5px] text-ink">{fmtNum(s.avgRating)}</span>
                  <span className="font-mono text-[10px] text-faint">{fmtNum(s.solved)}</span>
                  <span className="font-mono text-[10px] text-faint">{s.contests}</span>
                  <span className={cn('font-mono text-[9px]', s.trend >= 0 ? 'text-green' : 'text-rose')}>{s.trend >= 0 ? '+' : ''}{s.trend}</span>
                  <button onClick={() => setSelectedId(s.id)} className="flex items-center gap-1 text-[9.5px] text-brand-300 transition hover:text-ink">
                    <Eye className="h-3 w-3" /> 查看
                  </button>
                </div>
              ))}
              {filtered.length === 0 && <div className="px-4 py-14 text-center text-[11px] text-faint">没有匹配的组织。</div>}
            </div>
          </div>
        </div>
        <div className="border-t border-line bg-white/[0.015] px-4 py-2.5 font-mono text-[8.5px] text-faint">
          {filtered.length} / {schools.length} 个组织 · 新增组织仅保存在当前演示会话
        </div>
      </Panel>

      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected ? selected.name : '组织详情'}
        description={selected ? `${selected.short} · ${selected.region}` : undefined}
        size="md"
        footer={<Button variant="ghost" onClick={() => setSelectedId(null)}>关闭</Button>}
      >
        {selected && (
          <div className="space-y-4 p-4">
            <div className="flex items-center gap-3 rounded-xl border border-line bg-ghost p-3.5">
              <Avatar name={selected.short} hue={196} size="lg" />
              <div className="min-w-0 flex-1">
                <div className="text-[14px] font-semibold text-ink">{selected.name}</div>
                <div className="mt-0.5 font-mono text-[9px] text-faint">{selected.short} · {selected.region} · 已认证组织</div>
                <Badge tone="cyan" className="mt-1.5">高校赛区</Badge>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[
                { l: '成员规模', v: fmtNum(selected.members) },
                { l: '平均 Rating', v: fmtNum(selected.avgRating) },
                { l: '解题总量', v: fmtNum(selected.solved) },
                { l: '办赛场次', v: selected.contests },
              ].map((s) => (
                <div key={s.l} className="rounded-lg border border-line bg-ghost p-2.5">
                  <div className="font-mono text-[13px] text-ink">{s.v}</div>
                  <div className="mt-0.5 text-[8.5px] text-faint">{s.l}</div>
                </div>
              ))}
            </div>
            <div>
              <div className="mono-label mb-2">TOP MEMBERS</div>
              {selectedMembers.length ? (
                <div className="space-y-1.5">
                  {selectedMembers.map((p) => (
                    <div key={p.id} className="flex items-center gap-2.5 rounded-lg border border-line px-2.5 py-2">
                      <Avatar name={p.name} hue={p.hue} size="xs" />
                      <div className="flex-1">
                        <div className="text-[11px] text-ink">{p.name} <span className="font-mono text-[8px] text-faint">@{p.handle}</span></div>
                        <div className="text-[8.5px] text-faint">AC {p.solved} · 连续 {p.streak} 天</div>
                      </div>
                      <span className="font-mono text-[10px] text-muted">{fmtNum(p.rating)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-line-strong py-6 text-center text-[10px] text-faint">暂无成员数据</div>
              )}
            </div>
            <Link to="/rankings" className="block">
              <Button variant="secondary" className="w-full"><Award className="h-4 w-4" /> 查看高校排行榜</Button>
            </Link>
          </div>
        )}
      </Drawer>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="新增学校或组织"
        description="新增组织可用于校内赛、班级训练与高校榜统计。"
        footer={
          <>
            <Button variant="ghost" onClick={() => setCreateOpen(false)}>取消</Button>
            <Button variant="primary" onClick={createOrg}>创建组织</Button>
          </>
        }
      >
        <div className="space-y-3">
          <Field label="组织名称" required error={error}>
            <Input value={form.name} onChange={(e) => { setForm((f) => ({ ...f, name: e.target.value })); setError('') }} placeholder="例如：上海交通大学 ACM 集训队" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="简称">
              <Input value={form.short} onChange={(e) => setForm((f) => ({ ...f, short: e.target.value }))} placeholder="SJTU" />
            </Field>
            <Field label="地区">
              <Select value={form.region} onChange={(e) => setForm((f) => ({ ...f, region: e.target.value }))}>
                {regions.slice(1).map((r) => <option key={r} value={r}>{r}</option>)}
              </Select>
            </Field>
          </div>
          <div className="rounded-lg border border-line bg-ghost p-3 text-[10px] leading-5 text-faint">
            创建后该组织会立即出现在学校与组织列表中，可用于赛事报名范围与高校榜。演示数据不会持久化。
          </div>
        </div>
      </Modal>
    </div>
  )
}