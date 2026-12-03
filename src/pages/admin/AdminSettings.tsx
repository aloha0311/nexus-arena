import { useState } from 'react'
import {
  AlertTriangle,
  Clock3,
  Cpu,
  Database,
  Save,
  Server,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { useApp } from '../../lib/store'
import { cn } from '../../lib/utils'
import { PageHeader, Panel, SectionTitle } from '../../components/ui/Panel'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Field, Input, Select, Switch } from '../../components/ui/Form'
import { Modal } from '../../components/ui/Overlay'

interface SettingsState {
  platformName: string
  supportEmail: string
  timezone: string
  language: string
  concurrency: number
  defaultTime: string
  defaultMemory: string
  autoScale: boolean
  retries: number
  aiRateLimit: number
  disableAiInContest: boolean
  antiCheat: boolean
  require2FA: boolean
  maintenance: boolean
}

const initial: SettingsState = {
  platformName: 'NEXUS Arena',
  supportEmail: 'ops@nexus.arena',
  timezone: 'Asia/Shanghai',
  language: 'zh-CN',
  concurrency: 32,
  defaultTime: '1 s',
  defaultMemory: '256 MB',
  autoScale: true,
  retries: 2,
  aiRateLimit: 60,
  disableAiInContest: true,
  antiCheat: true,
  require2FA: false,
  maintenance: false,
}

export function AdminSettings() {
  const { toast, addLog } = useApp()
  const [settings, setSettings] = useState<SettingsState>(initial)
  const [resetOpen, setResetOpen] = useState(false)

  const patch = <K extends keyof SettingsState>(key: K, value: SettingsState[K]) =>
    setSettings((prev) => ({ ...prev, [key]: value }))

  const save = () => {
    if (!settings.platformName.trim()) {
      toast('error', '平台名称不能为空', '请填写一个用于展示的平台名称。')
      return
    }
    toast('success', '设置已保存', '平台配置已更新到当前演示环境。')
    addLog({ actor: '林知远', action: '更新系统设置', target: settings.platformName, detail: '平台信息 / 判题 / 安全配置', level: settings.maintenance ? 'warning' : 'info' })
  }

  return (
    <div>
      <PageHeader
        eyebrow="GOVERNANCE / SETTINGS"
        title="系统设置"
        description="配置平台基础信息、判题引擎与安全策略。演示环境中的改动仅作用于当前会话。"
        actions={
          <>
            <Button variant="secondary" size="sm" className="h-9" onClick={() => setResetOpen(true)}><AlertTriangle className="h-3.5 w-3.5" /> 重置演示</Button>
            <Button variant="primary" size="sm" className="h-9" onClick={save}><Save className="h-3.5 w-3.5" /> 保存设置</Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-8">
          <Panel className="p-4 sm:p-5">
            <SectionTitle eyebrow="PLATFORM / IDENTITY" title="平台信息" />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="平台名称">
                <Input value={settings.platformName} onChange={(e) => patch('platformName', e.target.value)} />
              </Field>
              <Field label="支持邮箱">
                <Input type="email" value={settings.supportEmail} onChange={(e) => patch('supportEmail', e.target.value)} />
              </Field>
              <Field label="默认时区">
                <Select value={settings.timezone} onChange={(e) => patch('timezone', e.target.value)}>
                  <option value="Asia/Shanghai">UTC+8 · Asia/Shanghai</option>
                  <option value="UTC">UTC</option>
                  <option value="America/New_York">UTC−5 · America/New_York</option>
                  <option value="Europe/London">UTC+0 · Europe/London</option>
                </Select>
              </Field>
              <Field label="默认语言">
                <Select value={settings.language} onChange={(e) => patch('language', e.target.value)}>
                  <option value="zh-CN">简体中文</option>
                  <option value="en-US">English</option>
                </Select>
              </Field>
            </div>
          </Panel>

          <Panel className="p-4 sm:p-5">
            <SectionTitle eyebrow="RUNTIME / JUDGE" title="判题引擎" action={<Badge tone="green" dot>服务正常</Badge>} />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Field label="并发评测数">
                <Input type="number" min={1} max={128} value={settings.concurrency} onChange={(e) => patch('concurrency', Number(e.target.value))} />
              </Field>
              <Field label="默认时间限制">
                <Input value={settings.defaultTime} onChange={(e) => patch('defaultTime', e.target.value)} />
              </Field>
              <Field label="默认内存限制">
                <Input value={settings.defaultMemory} onChange={(e) => patch('defaultMemory', e.target.value)} />
              </Field>
            </div>
            <div className="mt-4 space-y-3 border-t border-line pt-4">
              <Switch
                checked={settings.autoScale}
                onChange={(v) => patch('autoScale', v)}
                label="判题节点自动扩容"
                description="赛事高峰时自动增加评测工作进程，队列长度超过阈值 200 时触发。"
              />
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-[12px] text-ink">失败任务自动重测</div>
                  <div className="mt-0.5 text-[10px] text-faint">评测机异常时自动重新排队，最多重试次数</div>
                </div>
                <Input type="number" min={0} max={5} value={settings.retries} onChange={(e) => patch('retries', Number(e.target.value))} className="h-8 w-16 text-center text-[11px]" />
              </div>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {[
                { l: '评测节点', v: '4 / 4 在线', tone: 'text-green' },
                { l: '平均延迟', v: '124 ms', tone: 'text-cyan' },
                { l: '今日吞吐', v: '18,642', tone: 'text-ink' },
              ].map((s) => (
                <div key={s.l} className="rounded-lg border border-line bg-ghost px-2.5 py-2">
                  <div className={cn('font-mono text-[11px]', s.tone)}>{s.v}</div>
                  <div className="mt-0.5 text-[8.5px] text-faint">{s.l}</div>
                </div>
              ))}
            </div>
          </Panel>

          <Panel className="p-4 sm:p-5">
            <SectionTitle eyebrow="INTELLIGENCE / AI" title="AI 服务" action={<Badge tone="brand">DEMO</Badge>} />
            <div className="space-y-3">
              <Switch
                checked
                onChange={() => {}}
                disabled
                label="启用 AI Copilot"
                description="演示版本固定开启，使用预置回复模拟，不会调用真实模型。"
              />
              <Switch
                checked={settings.disableAiInContest}
                onChange={(v) => patch('disableAiInContest', v)}
                label="比赛期间禁用 AI 生成"
                description="开启后，竞赛工作台将隐藏 AI 入口，与赛事规则保持一致。"
              />
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-[12px] text-ink">单用户每日请求上限</div>
                  <div className="mt-0.5 text-[10px] text-faint">超出后仅保留题目讲解与提示能力</div>
                </div>
                <Input type="number" min={0} max={500} value={settings.aiRateLimit} onChange={(e) => patch('aiRateLimit', Number(e.target.value))} className="h-8 w-20 text-center text-[11px]" />
              </div>
            </div>
            <div className="mt-3 flex items-start gap-2 rounded-lg border border-brand/15 bg-brand/[0.04] px-3 py-2.5 text-[10px] leading-5 text-muted">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-300" />
              接入真实模型时，需要配置推理网关、内容安全过滤与用量计费；当前原型不包含这些能力。
            </div>
          </Panel>

          <Panel className="p-4 sm:p-5">
            <SectionTitle eyebrow="SECURITY / COMPLIANCE" title="安全与合规" />
            <div className="space-y-3">
              <Switch
                checked={settings.antiCheat}
                onChange={(v) => patch('antiCheat', v)}
                label="赛时代码相似度检测"
                description="赛后自动比对提交代码，标记跨账号的高相似度片段。"
              />
              <Switch
                checked={settings.require2FA}
                onChange={(v) => patch('require2FA', v)}
                label="管理员双因素认证"
                description="运营与管理员账号登录时要求二次验证。演示环境未实现真实认证。"
              />
              <Switch
                checked={settings.maintenance}
                onChange={(v) => patch('maintenance', v)}
                label="维护模式"
                description="开启后选手端显示维护公告，管理员仍可进入控制台。"
              />
            </div>
          </Panel>

          <Panel className="border-rose/15 p-4 sm:p-5">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-rose" />
              <h2 className="text-[13px] font-semibold text-rose">危险操作</h2>
            </div>
            <p className="mt-1.5 text-[10.5px] leading-5 text-muted">重置会清除当前会话中创建的所有赛事、题目、报名与提交记录，并恢复预置演示数据。</p>
            <Button variant="danger" size="sm" className="mt-3" onClick={() => setResetOpen(true)}>重置演示数据</Button>
          </Panel>
        </div>

        <div className="space-y-4 xl:col-span-4">
          <Panel className="p-4">
            <SectionTitle eyebrow="SYSTEM / INFO" title="系统信息" />
            <div className="space-y-2 text-[10.5px]">
              {[
                { l: '版本', v: 'v0.1.0 · prototype' },
                { l: '构建', v: '2026.12.01-demo' },
                { l: '环境', v: 'Staging · 演示' },
                { l: '前端', v: 'React + Vite' },
                { l: '数据层', v: 'Mock / Session' },
                { l: '判题', v: 'Simulated Engine' },
              ].map((s) => (
                <div key={s.l} className="flex items-center justify-between border-b border-line pb-1.5">
                  <span className="text-faint">{s.l}</span>
                  <span className="font-mono text-[9.5px] text-muted">{s.v}</span>
                </div>
              ))}
            </div>
          </Panel>

          <Panel className="p-4">
            <SectionTitle eyebrow="HEALTH / SERVICES" title="服务状态" />
            <div className="space-y-2">
              {[
                { l: 'Web 应用', v: '正常', icon: Server, tone: 'text-green' },
                { l: '判题队列', v: '正常', icon: Cpu, tone: 'text-green' },
                { l: '数据存储', v: '会话内存', icon: Database, tone: 'text-cyan' },
                { l: 'AI 网关', v: '演示', icon: Sparkles, tone: 'text-amber' },
                { l: '定时任务', v: '正常', icon: Clock3, tone: 'text-green' },
              ].map((s) => (
                <div key={s.l} className="flex items-center gap-2.5 rounded-lg border border-line bg-ghost px-2.5 py-2">
                  <s.icon className={cn('h-3.5 w-3.5', s.tone)} />
                  <span className="flex-1 text-[10.5px] text-muted">{s.l}</span>
                  <span className={cn('font-mono text-[9px]', s.tone)}>{s.v}</span>
                </div>
              ))}
            </div>
          </Panel>

          <Panel className="p-4">
            <SectionTitle eyebrow="CHANGELOG" title="最近变更" />
            <div className="space-y-2.5">
              {[
                { v: 'v0.1.0', d: '今日', t: '初始化 NEXUS 原型，开放赛事、题库、AI 与后台。' },
                { v: 'v0.0.9', d: '昨天', t: '判题队列支持模拟自动刷新与重测。' },
                { v: 'v0.0.8', d: '3 天前', t: '新增 AI 出题助手与题库健康度。' },
              ].map((c) => (
                <div key={c.v} className="flex gap-2.5">
                  <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-brand" />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[9px] text-ink">{c.v}</span>
                      <span className="font-mono text-[8px] text-faint">{c.d}</span>
                    </div>
                    <p className="mt-0.5 text-[9.5px] leading-4 text-faint">{c.t}</p>
                  </div>
                </div>
              ))}
            </div>
          </Panel>

          <Panel className="flex items-start gap-2 border-amber/15 bg-amber/[0.03] p-3.5">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber" />
            <p className="text-[9.5px] leading-5 text-muted">
              当前为产品原型。登录、权限、支付与真实判题均未接入，所有设置只保存在当前页面会话。
            </p>
          </Panel>
        </div>
      </div>

      <Modal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        size="sm"
        title="重置演示数据？"
        description="此操作会刷新页面并恢复到初始演示状态。"
        footer={
          <>
            <Button variant="ghost" onClick={() => setResetOpen(false)}>取消</Button>
            <Button variant="danger" onClick={() => window.location.reload()}>确认重置</Button>
          </>
        }
      >
        <div className="rounded-lg border border-rose/15 bg-rose/[0.04] p-3 text-[11px] leading-6 text-muted">
          当前会话中创建的赛事、题目、报名、提交记录与设置修改都会丢失。预置的演示数据会重新加载。
        </div>
      </Modal>
    </div>
  )
}