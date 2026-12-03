import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  Download,
  Eye,
  Info,
  ScrollText,
  ShieldAlert,
} from 'lucide-react'
import { useApp } from '../../lib/store'
import type { AdminLog } from '../../lib/types'
import { cn, downloadText, fmtDateTime, relTime } from '../../lib/utils'
import { PageHeader, Panel } from '../../components/ui/Panel'
import { MetricsBand } from '../../components/admin/MetricsBand'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Input, Select } from '../../components/ui/Form'
import { Tabs } from '../../components/ui/Tabs'
import { Drawer } from '../../components/ui/Overlay'

const levelMeta = {
  info: { label: '信息', tone: 'cyan' as const, icon: Info, text: 'text-cyan', border: 'border-cyan/25 bg-cyan/[0.06]' },
  warning: { label: '警告', tone: 'amber' as const, icon: AlertTriangle, text: 'text-amber', border: 'border-amber/25 bg-amber/[0.06]' },
  danger: { label: '风险', tone: 'rose' as const, icon: ShieldAlert, text: 'text-rose', border: 'border-rose/25 bg-rose/[0.06]' },
}

export function AdminLogs() {
  const { logs, toast } = useApp()
  const [filter, setFilter] = useState<'all' | AdminLog['level']>('all')
  const [query, setQuery] = useState('')
  const [actor, setActor] = useState('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const counts = useMemo(
    () => ({
      all: logs.length,
      info: logs.filter((l) => l.level === 'info').length,
      warning: logs.filter((l) => l.level === 'warning').length,
      danger: logs.filter((l) => l.level === 'danger').length,
    }),
    [logs],
  )

  const actors = useMemo(() => ['all', ...Array.from(new Set(logs.map((l) => l.actor)))], [logs])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return logs.filter((l) => {
      if (filter !== 'all' && l.level !== filter) return false
      if (actor !== 'all' && l.actor !== actor) return false
      if (q && !`${l.action} ${l.target} ${l.detail ?? ''} ${l.actor}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [logs, filter, actor, query])

  const selected = logs.find((l) => l.id === selectedId) ?? null

  const exportLogs = () => {
    const header = '时间,级别,操作人,动作,对象,详情\n'
    const rows = filtered.map((l) => [fmtDateTime(l.time), l.level, l.actor, l.action, l.target, l.detail ?? ''].join(',')).join('\n')
    downloadText('nexus-audit-logs.csv', '﻿' + header + rows, 'text/csv;charset=utf-8')
    toast('success', '操作日志已导出', `共 ${filtered.length} 条记录。`)
  }

  const copyLog = async () => {
    if (!selected) return
    const text = `${fmtDateTime(selected.time)} [${selected.level.toUpperCase()}] ${selected.actor} ${selected.action} → ${selected.target}${selected.detail ? ` · ${selected.detail}` : ''}`
    try {
      await navigator.clipboard.writeText(text)
      toast('success', '日志已复制', '已复制到剪贴板。')
    } catch {
      toast('error', '复制失败', '浏览器未授予剪贴板权限。')
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="GOVERNANCE / AUDIT"
        title="操作日志"
        description="平台所有管理动作的不可变审计记录。用于追溯赛事变更、权限操作与系统事件。"
        actions={<Button variant="secondary" size="sm" className="h-9" onClick={exportLogs}><Download className="h-3.5 w-3.5" /> 导出日志</Button>}
      />

      <MetricsBand
        items={[
          { label: '全部记录', value: counts.all, icon: ScrollText, tone: 'text-ink', sub: 'AUDIT ENTRIES' },
          { label: '信息事件', value: counts.info, icon: Info, tone: 'text-cyan', sub: 'INFORMATION' },
          { label: '警告事件', value: counts.warning, icon: AlertTriangle, tone: 'text-amber', sub: 'WARNINGS' },
          { label: '风险事件', value: counts.danger, icon: ShieldAlert, tone: 'text-rose', sub: 'CRITICAL' },
        ]}
      />

      <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <Tabs
          tabs={[
            { key: 'all', label: '全部', count: counts.all },
            { key: 'info', label: '信息', count: counts.info },
            { key: 'warning', label: '警告', count: counts.warning },
            { key: 'danger', label: '风险', count: counts.danger },
          ]}
          value={filter}
          onChange={(v) => setFilter(v as typeof filter)}
        />
        <div className="flex flex-1 items-center gap-2 xl:max-w-[480px]">
          <div className="relative flex-1">
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="搜索动作、对象或详情…" className="h-9 pl-3 text-[11.5px]" />
          </div>
          <Select value={actor} onChange={(e) => setActor(e.target.value)} className="h-9 w-[120px] text-[11.5px]" aria-label="操作人">
            {actors.map((a) => <option key={a} value={a}>{a === 'all' ? '全部操作人' : a}</option>)}
          </Select>
        </div>
      </div>

      <Panel className="overflow-hidden">
        <div className="overflow-x-auto">
          <div className="min-w-[900px]">
            <div className="grid grid-cols-[150px_70px_100px_190px_minmax(0,1fr)_40px] items-center gap-3 border-b border-line bg-white/[0.015] px-4 py-2.5">
              {['时间', '级别', '操作人', '动作', '对象 / 详情', ''].map((h) => <span key={h} className="table-head">{h}</span>)}
            </div>
            <div className="divide-y divide-line">
              {filtered.map((log) => {
                const meta = levelMeta[log.level]
                const Icon = meta.icon
                return (
                  <div key={log.id} className="grid grid-cols-[150px_70px_100px_190px_minmax(0,1fr)_40px] items-center gap-3 px-4 py-2.5 transition hover:bg-ghost-strong">
                    <div>
                      <div className="font-mono text-[9.5px] text-muted">{new Date(log.time).toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' })} {new Date(log.time).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}</div>
                      <div className="font-mono text-[8px] text-faint">{relTime(log.time)}</div>
                    </div>
                    <span className={cn('inline-flex w-fit items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[8px]', meta.border, meta.text)}>
                      <Icon className="h-2.5 w-2.5" /> {meta.label}
                    </span>
                    <span className="truncate text-[10.5px] text-muted">{log.actor}</span>
                    <span className="truncate text-[10.5px] text-ink">{log.action}</span>
                    <div className="min-w-0">
                      <div className="truncate text-[10.5px] text-muted">{log.target}</div>
                      {log.detail && <div className="truncate text-[8.5px] text-faint">{log.detail}</div>}
                    </div>
                    <button onClick={() => setSelectedId(log.id)} className="rounded-md p-1.5 text-faint transition hover:text-ink" aria-label="查看日志详情">
                      <Eye className="h-3 w-3" />
                    </button>
                  </div>
                )
              })}
              {filtered.length === 0 && <div className="px-4 py-14 text-center text-[11px] text-faint">没有匹配的日志记录。</div>}
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between border-t border-line bg-white/[0.015] px-4 py-2.5 font-mono text-[8.5px] text-faint">
          <span>{filtered.length} / {logs.length} 条记录 · 不可修改</span>
          <span className="flex items-center gap-1"><span className="h-1 w-1 rounded-full bg-green" /> 审计服务正常</span>
        </div>
      </Panel>

      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title="审计日志详情"
        description={selected ? selected.id : undefined}
        size="sm"
        footer={
          selected ? (
            <>
              <Button variant="ghost" onClick={() => setSelectedId(null)}>关闭</Button>
              <Button variant="secondary" onClick={copyLog}>复制日志</Button>
            </>
          ) : null
        }
      >
        {selected && (
          <div className="space-y-4 p-4">
            <div className={cn('rounded-xl border p-3.5', levelMeta[selected.level].border)}>
              <div className="flex items-center justify-between">
                <span className="mono-label">LEVEL</span>
                <Badge tone={levelMeta[selected.level].tone}>{levelMeta[selected.level].label}</Badge>
              </div>
              <div className="mt-2 text-[14px] font-semibold text-ink">{selected.action}</div>
              <div className="mt-1 font-mono text-[9px] text-faint">{fmtDateTime(selected.time)}</div>
            </div>
            <div className="space-y-2">
              {[
                { l: '操作人', v: selected.actor },
                { l: '动作', v: selected.action },
                { l: '对象', v: selected.target },
                { l: '详情', v: selected.detail ?? '无附加信息' },
                { l: '来源', v: 'NEXUS 管理控制台 · web/console' },
                { l: '记录 ID', v: selected.id },
              ].map((f) => (
                <div key={f.l} className="flex items-start justify-between gap-4 border-b border-line pb-2">
                  <span className="shrink-0 text-[10px] text-faint">{f.l}</span>
                  <span className="text-right text-[10.5px] text-muted">{f.v}</span>
                </div>
              ))}
            </div>
            <div className="rounded-lg border border-line bg-ghost p-3 text-[9.5px] leading-5 text-faint">
              审计日志由系统自动写入，不可编辑或删除。导出记录用于合规检查与事故复盘。
            </div>
          </div>
        )}
      </Drawer>
    </div>
  )
}