import { useState } from 'react'
import type { Contest, Difficulty } from '../../lib/types'
import { cn, fmtDateTime } from '../../lib/utils'
import { Badge, DifficultyBadge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Checkbox, Field, Input, Select, Textarea } from '../../components/ui/Form'
import { Modal } from '../../components/ui/Overlay'
import { useApp } from '../../lib/store'
import { contestFormatLabel, normalizeContest, statusOfProblem } from '../../lib/teacher'

const covers = ['nebula', 'circuit', 'aurora', 'solar', 'pulse', 'eclipse']
const typeLabels = { individual: '个人赛', team: '团队赛' } as const

const toLocalInput = (ts: number) => {
  const d = new Date(ts)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

const atHour = (ts: number, hour: number) => {
  const d = new Date(ts)
  d.setHours(hour, 0, 0, 0)
  return d.getTime()
}

interface WizardForm {
  title: string
  subtitle: string
  description: string
  organizer: string
  difficulty: Difficulty
  registerFrom: string
  registerBy: string
  startAt: string
  durationHours: number
  capacity: number
  allowIndividual: boolean
  allowTeam: boolean
  teamMin: number
  teamMax: number
  format: NonNullable<Contest['format']>
  isPublic: boolean
  problemIds: number[]
  penaltyMinutes: number
  problemPoints: number
  rules: string
}

const emptyForm = (): WizardForm => {
  const start = atHour(Date.now() + 3 * 86_400_000, 19)
  return {
    title: '',
    subtitle: '',
    description: '',
    organizer: '校内竞赛委员会',
    difficulty: 'Medium',
    registerFrom: toLocalInput(atHour(Date.now() - 86_400_000, 0)),
    registerBy: toLocalInput(start - 3_600_000),
    startAt: toLocalInput(start),
    durationHours: 3,
    capacity: 300,
    allowIndividual: true,
    allowTeam: false,
    teamMin: 2,
    teamMax: 3,
    format: 'icpc',
    isPublic: true,
    problemIds: [],
    penaltyMinutes: 20,
    problemPoints: 100,
    rules: '个人参赛，同一账号仅可报名一次。\n比赛期间禁止使用 AI 生成或代码补全服务。',
  }
}

const formOf = (contest: Contest): WizardForm => ({
  title: contest.title,
  subtitle: contest.subtitle,
  description: contest.description,
  organizer: contest.organizer,
  difficulty: contest.difficulty,
  registerFrom: toLocalInput(contest.registerFrom ?? contest.startAt - 7 * 86_400_000),
  registerBy: toLocalInput(contest.registerBy),
  startAt: toLocalInput(contest.startAt),
  durationHours: Math.max(0.5, Math.round(((contest.endAt - contest.startAt) / 3_600_000) * 2) / 2),
  capacity: contest.capacity ?? 0,
  allowIndividual: contest.allowIndividual ?? !(contest.type === 'team'),
  allowTeam: contest.allowTeam ?? contest.type === 'team',
  teamMin: contest.teamMin ?? 2,
  teamMax: contest.teamMax ?? 3,
  format: contest.format ?? 'icpc',
  isPublic: contest.isPublic ?? true,
  problemIds: contest.problemIds,
  penaltyMinutes: contest.scoring?.penaltyMinutes ?? 20,
  problemPoints: contest.scoring?.problemPoints ?? 100,
  rules: contest.rules.join('\n'),
})

export function ContestWizard({
  open,
  contest,
  onClose,
  onSave,
}: {
  open: boolean
  contest: Contest | null
  onClose: () => void
  onSave: (contest: Contest, publish: boolean) => void
}) {
  const { problems, teacher } = useApp()
  const [form, setForm] = useState<WizardForm>(() => (contest ? formOf(contest) : emptyForm()))
  const [step, setStep] = useState(0)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [publish, setPublish] = useState(true)

  const patch = (updates: Partial<WizardForm>) => setForm((prev) => ({ ...prev, ...updates }))

  const selectable = problems.filter((p) => statusOfProblem(p) === 'published')

  const validate = (target: number) => {
    const next: Record<string, string> = {}
    if (target === 0) {
      if (!form.title.trim()) next.title = '请填写赛事名称'
      if (!form.organizer.trim()) next.organizer = '请填写主办组织'
    }
    if (target === 1) {
      if (!form.startAt) next.startAt = '请选择比赛开始时间'
      if (!form.registerFrom || !form.registerBy) next.registration = '请填写报名开始与截止时间'
      if (form.registerBy && form.startAt && new Date(form.registerBy).getTime() > new Date(form.startAt).getTime()) {
        next.registration = '报名截止时间不能晚于比赛开始时间'
      }
      if (form.durationHours <= 0) next.duration = '比赛时长必须大于 0'
      if (!form.allowIndividual && !form.allowTeam) next.registrationType = '必须选择至少一种报名方式'
      if (form.allowTeam && form.teamMin > form.teamMax) next.team = '队伍最少人数不能大于最多人数'
    }
    if (target === 2) {
      if (form.problemIds.length === 0) next.problems = '必须配置至少一道比赛题目'
      if (form.format === 'icpc' && (!Number.isFinite(form.penaltyMinutes) || form.penaltyMinutes < 0)) next.scoring = '错误提交罚时不能为负数'
      if (form.format === 'ioi' && form.problemPoints <= 0) next.scoring = 'IOI 每题总分必须大于 0'
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const goNext = () => {
    if (!validate(step)) return
    setStep((s) => Math.min(3, s + 1))
  }

  const submit = (asDraft: boolean) => {
    if (!asDraft) {
      const ok = [0, 1, 2].every((s) => validate(s))
      if (!ok) {
        setStep(0)
        return
      }
    }
    const startAt = form.startAt ? new Date(form.startAt).getTime() : Date.now() + 86_400_000
    const endAt = startAt + form.durationHours * 3_600_000
    const registerFrom = form.registerFrom ? new Date(form.registerFrom).getTime() : startAt - 7 * 86_400_000
    const registerBy = form.registerBy ? new Date(form.registerBy).getTime() : startAt - 3_600_000
    const type = form.allowTeam ? 'team' : 'individual'
    const normalized = normalizeContest({
      id: contest?.id ?? `contest-${Date.now()}`,
      code: contest?.code ?? `NX-${String(Date.now()).slice(-4)}`,
      title: form.title.trim() || '未命名赛事',
      subtitle: form.subtitle.trim() || '校内竞赛',
      organizer: form.organizer.trim(),
      type,
      difficulty: form.difficulty,
      startAt,
      endAt,
      registerFrom,
      registerBy,
      participantCount: contest?.participantCount ?? 0,
      capacity: form.capacity || undefined,
      teamSize: form.allowTeam ? form.teamMax : undefined,
      teamMin: form.allowTeam ? form.teamMin : undefined,
      teamMax: form.allowTeam ? form.teamMax : undefined,
      cover: contest?.cover ?? covers[Math.floor(Math.random() * covers.length)],
      tags: [typeLabels[type], form.format === 'ioi' ? 'IOI' : form.format === 'unlimited' ? '无限提交' : 'ACM'],
      description: form.description.trim() || '由教师工作台创建的赛事。',
      rules: form.rules.split('\n').map((s) => s.trim()).filter(Boolean),
      schedule: [
        { label: '报名截止', time: fmtDateTime(registerBy), at: registerBy },
        { label: '正式比赛', time: fmtDateTime(startAt), at: startAt },
      ],
      announcements: contest?.announcements ?? [],
      problemIds: form.problemIds,
      format: form.format,
      isPublic: form.isPublic,
      allowIndividual: form.allowIndividual,
      allowTeam: form.allowTeam,
      scoring: { penaltyMinutes: form.penaltyMinutes, problemPoints: form.problemPoints },
      published: contest?.published ?? true,
      createdBy: contest?.createdBy ?? teacher.id,
      paused: contest?.paused,
      pausedAt: contest?.pausedAt,
      pausedRemainingMs: contest?.pausedRemainingMs,
      pauseReason: contest?.pauseReason,
    })
    onSave(normalized, asDraft ? false : publish)
  }

  const steps = ['基本信息', '时间与报名', '比赛配置', '确认发布']

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="xl"
      title={contest ? '编辑赛事' : '创建赛事'}
      description={contest ? `正在编辑「${contest.title}」` : '按四步完成配置。草稿可以随时保存，发布后选手端立即可见。'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>取消</Button>
          <Button variant="secondary" onClick={() => submit(true)}>保存为草稿</Button>
          {step > 0 && step < 3 && <Button variant="secondary" onClick={() => setStep((s) => s - 1)}>上一步</Button>}
          {step < 3 ? (
            <Button variant="primary" onClick={goNext}>下一步</Button>
          ) : (
            <Button variant="primary" onClick={() => submit(false)}>{contest ? '保存并发布' : '发布赛事'}</Button>
          )}
        </>
      }
    >
      <div className="mb-4 flex flex-wrap items-center gap-1.5">
        {steps.map((label, i) => (
          <button
            key={label}
            onClick={() => i < step && setStep(i)}
            disabled={i > step}
            className={cn(
              'flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] transition',
              i === step
                ? 'border-brand/35 bg-brand/[0.09] text-brand'
                : i < step
                  ? 'border-green/25 bg-green/[0.05] text-green'
                  : 'border-line text-faint',
            )}
          >
            <span
              className={cn(
                'flex h-4 w-4 items-center justify-center rounded-full text-[9px]',
                i === step ? 'bg-brand text-white' : i < step ? 'bg-green/15 text-green' : 'bg-ghost text-faint',
              )}
            >
              {i + 1}
            </span>
            {label}
          </button>
        ))}
        <span className="ml-auto text-[10.5px] text-faint">{step + 1} / 4</span>
      </div>

      {step === 0 && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="赛事名称" required error={errors.title}>
              <Input value={form.title} onChange={(e) => patch({ title: e.target.value })} placeholder="例如：计算机学院程序设计竞赛 · 初赛" />
            </Field>
            <Field label="副标题">
              <Input value={form.subtitle} onChange={(e) => patch({ subtitle: e.target.value })} placeholder="例如：面向新生的入门挑战" />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Field label="赛事类型" hint="一期仅开放 OJ，CTF 为预留入口">
              <Select value="oj" onChange={() => undefined}>
                <option value="oj">OJ 程序设计竞赛</option>
                <option value="ctf" disabled>CTF 攻防竞赛（二期开放）</option>
              </Select>
            </Field>
            <Field label="主办组织" required error={errors.organizer}>
              <Input value={form.organizer} onChange={(e) => patch({ organizer: e.target.value })} />
            </Field>
            <Field label="整体难度">
              <Select value={form.difficulty} onChange={(e) => patch({ difficulty: e.target.value as Difficulty })}>
                <option value="Easy">简单</option>
                <option value="Medium">中等</option>
                <option value="Hard">困难</option>
              </Select>
            </Field>
          </div>
          <Field label="赛事简介" hint="会显示在选手端的赛事详情中。">
            <Textarea value={form.description} onChange={(e) => patch({ description: e.target.value })} className="min-h-[96px]" placeholder="赛事定位、面向人群与赛制说明…" />
          </Field>
          <div className="rounded-lg border border-line bg-ghost px-3 py-2.5 text-[10.5px] leading-5 text-muted">
            第一步只收集选手能看到的基本信息。CTF 的赛事类型、数据结构与入口已预留，一期不开放创建与比赛功能。
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Field label="报名开始时间" required>
              <Input type="datetime-local" value={form.registerFrom} onChange={(e) => patch({ registerFrom: e.target.value })} />
            </Field>
            <Field label="报名截止时间" required error={errors.registration}>
              <Input type="datetime-local" value={form.registerBy} onChange={(e) => patch({ registerBy: e.target.value })} />
            </Field>
            <Field label="比赛开始时间" required error={errors.startAt}>
              <Input type="datetime-local" value={form.startAt} onChange={(e) => patch({ startAt: e.target.value })} />
            </Field>
            <Field label="比赛时长（小时）" error={errors.duration}>
              <Input type="number" min={0.5} step={0.5} value={form.durationHours} onChange={(e) => patch({ durationHours: Number(e.target.value) })} />
            </Field>
          </div>
          {errors.registration && <p className="text-[11px] text-rose">{errors.registration}</p>}

          <div className="rounded-xl border border-line p-3.5">
            <div className="mb-2 text-[11px] font-medium text-muted">报名方式</div>
            <div className="flex flex-wrap items-center gap-6">
              <Checkbox checked={form.allowIndividual} onChange={(v) => patch({ allowIndividual: v })} label={<span className="text-[12px] text-ink">允许个人报名</span>} />
              <Checkbox checked={form.allowTeam} onChange={(v) => patch({ allowTeam: v })} label={<span className="text-[12px] text-ink">允许队伍报名</span>} />
              {form.allowTeam && (
                <div className="flex items-center gap-2 text-[11.5px] text-muted">
                  每队
                  <Input type="number" min={1} max={5} value={form.teamMin} onChange={(e) => patch({ teamMin: Number(e.target.value) })} className="h-8 w-16 text-center text-[11px]" />
                  –
                  <Input type="number" min={1} max={5} value={form.teamMax} onChange={(e) => patch({ teamMax: Number(e.target.value) })} className="h-8 w-16 text-center text-[11px]" />
                  人
                </div>
              )}
            </div>
            {errors.registrationType && <p className="mt-1.5 text-[11px] text-rose">{errors.registrationType}</p>}
            {errors.team && <p className="mt-1.5 text-[11px] text-rose">{errors.team}</p>}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="报名人数上限" hint="留空或填 0 表示不限人数">
              <Input type="number" min={0} value={form.capacity} onChange={(e) => patch({ capacity: Number(e.target.value) })} />
            </Field>
            <Field label="赛事公开性" hint={form.isPublic ? '学生可实时查看排行榜与他人提交' : '学生只能查看自己的排名与提交'}>
              <Select value={form.isPublic ? 'public' : 'private'} onChange={(e) => patch({ isPublic: e.target.value === 'public' })}>
                <option value="public">公开赛</option>
                <option value="private">非公开赛</option>
              </Select>
            </Field>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Field label="比赛规则" hint="ACM：通过题数优先，首次通过时间与此前错误提交计入罚时；无限提交：错误不罚时，按通过题数排名。">
              <Select value={form.format} onChange={(e) => patch({ format: e.target.value as WizardForm['format'] })}>
                <option value="icpc">ACM 扣分制</option>
                <option value="unlimited">无限提交制</option>
                {contest?.format === 'ioi' && <option value="ioi">IOI（历史赛事）</option>}
              </Select>
            </Field>
            {form.format === 'icpc' ? (
              <Field label="罚时（分钟 / 次错误提交）" error={errors.scoring}>
                <Input type="number" min={0} value={form.penaltyMinutes} onChange={(e) => patch({ penaltyMinutes: Number(e.target.value) })} />
              </Field>
            ) : form.format === 'ioi' ? (
              <Field label="每题总分" error={errors.scoring}>
                <Input type="number" min={1} value={form.problemPoints} onChange={(e) => patch({ problemPoints: Number(e.target.value) })} />
              </Field>
            ) : <div className="self-end text-[11px] leading-5 text-muted">可反复提交，错误提交不扣分；同题数并列。</div>}
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[11px] font-medium text-muted">比赛题目 <span className="text-rose">*</span></span>
              <span className={cn('text-[10.5px]', errors.problems ? 'text-rose' : 'text-faint')}>
                {errors.problems ?? `已选 ${form.problemIds.length} 题`}
              </span>
            </div>

            {form.problemIds.length > 0 && (
              <div className="mb-2 rounded-xl border border-line p-2">
                <div className="mb-1.5 text-[10px] text-faint">题目顺序</div>
                <div className="space-y-1">
                  {form.problemIds.map((id, index) => {
                    const p = problems.find((x) => x.id === id)
                    return (
                      <div key={id} className="flex items-center gap-2 rounded-lg bg-ghost px-2 py-1.5">
                        <span className="w-4 font-mono text-[10px] text-brand">{String.fromCharCode(65 + index)}</span>
                        <span className="min-w-0 flex-1 truncate text-[11px] text-ink">
                          <span className="font-mono text-[9px] text-faint">#{id}</span> {p?.title}
                        </span>
                        <button
                          onClick={() => {
                            const next = [...form.problemIds]
                            ;[next[index - 1], next[index]] = [next[index], next[index - 1]]
                            patch({ problemIds: next })
                          }}
                          disabled={index === 0}
                          className="rounded border border-line-strong px-1.5 text-[10px] text-muted disabled:opacity-30"
                          aria-label="上移"
                        >
                          ↑
                        </button>
                        <button
                          onClick={() => {
                            const next = [...form.problemIds]
                            ;[next[index + 1], next[index]] = [next[index], next[index + 1]]
                            patch({ problemIds: next })
                          }}
                          disabled={index === form.problemIds.length - 1}
                          className="rounded border border-line-strong px-1.5 text-[10px] text-muted disabled:opacity-30"
                          aria-label="下移"
                        >
                          ↓
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            <div className="max-h-56 overflow-y-auto rounded-xl border border-line bg-ghost p-2">
              <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-2">
                {selectable.map((p) => (
                  <div key={p.id} className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-ghost-strong">
                    <Checkbox
                      checked={form.problemIds.includes(p.id)}
                      onChange={(checked) =>
                        patch({ problemIds: checked ? [...form.problemIds, p.id] : form.problemIds.filter((id) => id !== p.id) })
                      }
                    />
                    <span className="min-w-0 flex-1 truncate text-[11px] text-muted">
                      <span className="font-mono text-[9px] text-faint">#{p.id}</span> {p.title}
                    </span>
                    <DifficultyBadge difficulty={p.difficulty} />
                  </div>
                ))}
                {selectable.length === 0 && <div className="col-span-2 py-6 text-center text-[11px] text-faint">该题库没有已发布题目。</div>}
              </div>
            </div>
          </div>

          <Field label="赛事规则" hint="每行一条，展示在选手端赛事详情">
            <Textarea value={form.rules} onChange={(e) => patch({ rules: e.target.value })} className="min-h-[84px] text-[11.5px]" />
          </Field>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          <div className="rounded-lg border border-brand/15 bg-brand/[0.04] px-3 py-2.5 text-[10.5px] leading-5 text-muted">
            请确认以下信息。发布后赛事会立即出现在选手端竞赛中心。
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {[
              { l: '赛事名称', v: form.title || '未命名' },
              { l: '赛制', v: contestFormatLabel[form.format] },
              { l: '比赛时间', v: form.startAt ? new Date(form.startAt).toLocaleString('zh-CN') : '—' },
              { l: '报名窗口', v: `${form.registerBy ? new Date(form.registerBy).toLocaleString('zh-CN') : '—'} 截止` },
              { l: '报名方式', v: [form.allowIndividual ? '个人' : null, form.allowTeam ? `队伍 ${form.teamMin}–${form.teamMax} 人` : null].filter(Boolean).join(' / ') },
              { l: '公开性', v: form.isPublic ? '公开赛' : '非公开赛' },
              { l: '题目', v: `${form.problemIds.length} 题` },
            ].map((item) => (
              <div key={item.l} className="rounded-lg border border-line bg-ghost px-2.5 py-2">
                <div className="text-[10px] text-faint">{item.l}</div>
                <div className="mt-1 text-[11.5px] text-ink">{item.v}</div>
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-line p-3">
            <div className="mb-2 text-[11px] font-medium text-muted">题目清单</div>
            <div className="flex flex-wrap gap-1.5">
              {form.problemIds.map((id, i) => {
                const p = problems.find((x) => x.id === id)
                return (
                  <span key={id} className="inline-flex items-center gap-1.5 rounded-md border border-line bg-ghost px-2 py-1 text-[10.5px] text-muted">
                    <span className="font-mono text-[9px] text-brand">{String.fromCharCode(65 + i)}</span>
                    {p?.title ?? `题目 ${id}`}
                  </span>
                )
              })}
              {form.problemIds.length === 0 && <span className="text-[10.5px] text-rose">尚未选择题目</span>}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 rounded-lg border border-line bg-ghost px-3 py-2.5">
            <Checkbox checked={publish} onChange={setPublish} label={<span className="text-[11.5px] text-ink">立即发布到选手端</span>} />
            <Badge tone={publish ? 'green' : 'neutral'}>{publish ? '发布' : '仅保存草稿'}</Badge>
          </div>
        </div>
      )}
    </Modal>
  )
}
