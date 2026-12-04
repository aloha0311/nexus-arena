import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowLeft,
  ArrowRight,
  AtSign,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  Sparkles,
  UserRound,
} from 'lucide-react'
import { useApp } from '../lib/store'
import { cn } from '../lib/utils'
import { Logo } from '../components/layout/Logo'
import { ArenaCore } from '../components/brand/ArenaCore'
import { ThemeToggle } from '../components/brand/ThemeToggle'
import { Modal } from '../components/ui/Overlay'
import { ToastHost } from '../components/ui/Toast'

type Mode = 'login' | 'register' | 'phone' | 'forgot'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const handlePattern = /^[a-zA-Z0-9_.\-一-龥]{2,20}$/

function FieldShell({
  label,
  icon,
  error,
  children,
}: {
  label: string
  icon: ReactNode
  error?: string
  children: ReactNode
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[11px] font-medium tracking-wide text-muted">{label}</span>
      <span
        className={cn(
          'flex items-center gap-2.5 rounded-xl border bg-surface/70 px-3 transition focus-within:border-brand/60 focus-within:ring-2 focus-within:ring-brand/15',
          error ? 'border-rose/50' : 'border-line-strong',
        )}
      >
        <span className="text-faint">{icon}</span>
        {children}
      </span>
      {error && <span role="alert" className="mt-1.5 block text-[10.5px] text-rose">{error}</span>}
    </label>
  )
}

const bareInput = 'h-11 w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-faint'

export function Login() {
  const { authed, role, login, registerAccount, theme, toast } = useApp()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const action = params.get('action')
  const baseRedirect = params.get('redirect') || '/dashboard'
  const redirect = action === 'register' ? `${baseRedirect}${baseRedirect.includes('?') ? '&' : '?'}register=1` : baseRedirect
  const [mode, setMode] = useState<Mode>(params.get('mode') === 'register' ? 'register' : 'login')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [legal, setLegal] = useState<'terms' | 'privacy' | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // password login
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  // phone login
  const [phone, setPhone] = useState('')
  const [code, setCode] = useState('')
  const [codeSent, setCodeSent] = useState(false)
  const [countdown, setCountdown] = useState(0)

  // register
  const [regName, setRegName] = useState('')
  const [regHandle, setRegHandle] = useState('')
  const [regEmail, setRegEmail] = useState('')
  const [regPassword, setRegPassword] = useState('')
  const [regConfirm, setRegConfirm] = useState('')
  const [agree, setAgree] = useState(false)

  // reset
  const [forgotEmail, setForgotEmail] = useState('')

  useEffect(() => {
    if (countdown <= 0) return
    const t = window.setTimeout(() => setCountdown((v) => v - 1), 1000)
    return () => window.clearTimeout(t)
  }, [countdown])

  // 管理员/教师已登录时直接进入管理控制台，避免先闪现选手工作台
  if (authed) return <Navigate to={params.get('redirect') || (role === 'admin' ? '/admin' : redirect)} replace />

  const finish = (delay = 520, target?: string) => {
    setSubmitting(true)
    window.setTimeout(() => {
      setSubmitting(false)
      navigate(target ?? redirect, { replace: true })
    }, delay)
  }

  const switchMode = (next: Mode) => {
    setMode(next)
    setErrors({})
  }

  const doDemoLogin = (role: 'player' | 'admin', teacherId?: string) => {
    login({ role, method: role === 'admin' ? 'demo-admin' : 'demo', teacherId })
    // 教师演示直接进入管理工作台；选手演示进入学生工作台
    finish(420, role === 'admin' ? '/admin' : '/dashboard')
  }

  const submitLogin = (event: FormEvent) => {
    event.preventDefault()
    const next: Record<string, string> = {}
    if (!emailPattern.test(email)) next.email = '请输入有效的邮箱地址'
    if (password.length < 6) next.password = '密码至少需要 6 位'
    setErrors(next)
    if (Object.keys(next).length) return
    login({
      role: email.toLowerCase().includes('admin') ? 'admin' : 'player',
      method: 'password',
    })
    finish()
  }

  const submitPhone = (event: FormEvent) => {
    event.preventDefault()
    const next: Record<string, string> = {}
    if (!/^1\d{10}$/.test(phone)) next.phone = '请输入 11 位手机号'
    if (!codeSent) next.code = '请先获取验证码'
    else if (code !== '246810') next.code = '验证码不正确（演示码 246810）'
    setErrors(next)
    if (Object.keys(next).length) return
    login({ role: 'player', method: 'phone' })
    finish()
  }

  const submitRegister = (event: FormEvent) => {
    event.preventDefault()
    const next: Record<string, string> = {}
    if (regName.trim().length < 2) next.name = '昵称至少 2 个字符'
    if (!handlePattern.test(regHandle.replace(/^@/, ''))) next.handle = '2–20 位字母、数字、下划线或中文'
    if (!emailPattern.test(regEmail)) next.email = '请输入有效的邮箱地址'
    if (regPassword.length < 8) next.password = '密码至少需要 8 位'
    if (regPassword !== regConfirm) next.confirm = '两次输入的密码不一致'
    if (!agree) next.agree = '请先阅读并同意用户协议与隐私政策'
    setErrors(next)
    if (Object.keys(next).length) return
    registerAccount({ name: regName, handle: regHandle })
    finish()
  }

  const submitForgot = (event: FormEvent) => {
    event.preventDefault()
    const next: Record<string, string> = {}
    if (!emailPattern.test(forgotEmail)) next.email = '请输入有效的邮箱地址'
    setErrors(next)
    if (Object.keys(next).length) return
    setSubmitting(true)
    window.setTimeout(() => {
      setSubmitting(false)
      setMode('login')
      setEmail(forgotEmail)
      toast('success', '重置链接已发送（演示）', '真实接入时将通过邮件服务发送一次性重置链接。')
    }, 700)
  }

  const sendCode = () => {
    const next: Record<string, string> = {}
    if (!/^1\d{10}$/.test(phone)) next.phone = '请输入 11 位手机号'
    setErrors(next)
    if (Object.keys(next).length) return
    setCodeSent(true)
    setCountdown(60)
  }

  const titles: Record<Mode, { eyebrow: string; title: string; desc: string }> = {
    login: { eyebrow: 'MEMBER ACCESS', title: '进入 竞赛', desc: '登录后继续你的赛程、训练与 Rating 记录。' },
    register: { eyebrow: 'CREATE IDENTITY', title: '创建竞技身份', desc: '一个账号，接入题库、赛事与 AI 训练工作区。' },
    phone: { eyebrow: 'FAST PASS', title: '手机验证码登录', desc: '演示环境使用固定验证码，不发送真实短信。' },
    forgot: { eyebrow: 'RECOVERY', title: '找回密码', desc: '输入注册邮箱，我们会发送重置链接（演示）。' },
  }

  return (
    <div className="relative min-h-screen bg-bg text-ink lg:grid lg:grid-cols-[1.08fr_0.92fr]">
      {/* brand stage */}
      <aside className="dark-visual relative hidden overflow-hidden bg-[#060A12] lg:flex lg:flex-col">
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-[radial-gradient(60%_50%_at_20%_10%,rgba(114,91,255,.24),transparent_60%),radial-gradient(45%_40%_at_90%_80%,rgba(0,217,255,.12),transparent_60%)]" />
          <div className="absolute inset-0 opacity-[0.18] [background-image:linear-gradient(rgba(255,255,255,.07)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.07)_1px,transparent_1px)] [background-size:64px_64px]" />
          <div className="absolute inset-0 opacity-[0.035] [background-image:radial-gradient(#fff_0.7px,transparent_0.7px)] [background-size:5px_5px]" />
        </div>
        <div className="relative flex h-full flex-col p-8 xl:p-10">
          <div className="flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2.5">
              <Logo size={32} />
              <span>
                <span className="block font-display text-[17px] font-semibold leading-none tracking-[0.2em] text-white">竞赛</span>
                <span className="mt-1 block font-mono text-[8px] uppercase tracking-[0.24em] text-white/35">Next Generation Arena</span>
              </span>
            </Link>
            <span className="rounded-md border border-white/10 bg-black/20 px-2 py-1 font-mono text-[8px] uppercase tracking-[0.18em] text-white/45">
              Season 04 · 2025–26
            </span>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            className="mt-10 max-w-lg xl:mt-14"
          >
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.24em] text-white/40">
              <span className="h-1 w-1 rounded-full bg-green shadow-[0_0_8px_rgba(0,220,166,.8)]" />
              Identity verified · Mock session
            </div>
            <h1 className="mt-4 font-display text-[52px] font-semibold leading-[0.98] tracking-[-0.04em] text-white xl:text-[66px]">
              ENTER THE
              <br />
              <span className="bg-gradient-to-r from-[#C9C1FF] via-white to-[#7FE9FF] bg-clip-text text-transparent">ARENA.</span>
            </h1>
            <p className="mt-4 max-w-md text-[13px] leading-7 text-white/55">
              登录不是终点，而是进入更高段位的入口。你的每一道题、每一场比赛，都会被转化为可见的能力信号。
            </p>
          </motion.div>

          <div className="relative mx-auto mt-2 w-full max-w-[480px] flex-1 xl:mt-0">
            <ArenaCore hud={false} />
          </div>

          <div className="relative grid grid-cols-3 gap-3 border-t border-white/10 pt-5">
            {[
              { l: 'Active arenas', v: '03' },
              { l: 'Global players', v: '48,216' },
              { l: 'Judge latency', v: '12 ms' },
            ].map((s) => (
              <div key={s.l}>
                <div className="font-display text-[18px] font-semibold text-white">{s.v}</div>
                <div className="mt-1 font-mono text-[8px] uppercase tracking-[0.16em] text-white/35">{s.l}</div>
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-center justify-between font-mono text-[8px] uppercase tracking-[0.18em] text-white/25">
            <span>竞赛 校园竞赛平台</span>
            <span>No real authentication</span>
          </div>
        </div>
      </aside>

      {/* form panel */}
      <main className="relative flex min-h-screen flex-col px-5 pb-8 pt-5 sm:px-10 lg:px-12 xl:px-16">
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 text-[11px] text-faint transition hover:text-ink">
            <ArrowLeft className="h-3.5 w-3.5" /> 返回平台首页
          </Link>
          <ThemeToggle compact />
        </div>

        <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-10">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <Logo size={30} />
            <div>
              <div className="font-display text-[15px] font-semibold tracking-[0.2em]">竞赛</div>
              <div className="font-mono text-[7.5px] uppercase tracking-[0.22em] text-faint">Next generation arena</div>
            </div>
          </div>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={mode}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
            >
              <div className="flex items-center gap-2">
                <span className="h-px w-6 bg-gradient-to-r from-brand to-cyan" />
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-brand-300">{titles[mode].eyebrow}</span>
              </div>
              <h2 className="mt-3 text-[28px] font-semibold tracking-[-0.03em]">{titles[mode].title}</h2>
              <p className="mt-1.5 text-[12px] leading-6 text-muted">{titles[mode].desc}</p>

              {mode !== 'forgot' && (
                <div className="mt-6 flex items-center gap-5 border-b border-line">
                  {([
                    ['login', '账号登录'],
                    ['register', '注册'],
                    ['phone', '验证码'],
                  ] as const).map(([key, label]) => (
                    <button
                      key={key}
                      onClick={() => switchMode(key)}
                      className={cn(
                        'relative pb-2.5 text-[12px] transition',
                        mode === key ? 'text-ink' : 'text-faint hover:text-muted',
                      )}
                    >
                      {label}
                      {mode === key && <motion.span layoutId="auth-tab" className="absolute inset-x-0 -bottom-px h-[2px] rounded-full bg-gradient-to-r from-brand to-cyan" />}
                    </button>
                  ))}
                </div>
              )}

              <div className={cn(mode === 'forgot' && 'mt-7')}>
                {mode === 'login' && (
                  <form onSubmit={submitLogin} className="mt-6 space-y-4" noValidate>
                    <FieldShell label="邮箱地址" icon={<Mail className="h-3.5 w-3.5" />} error={errors.email}>
                      <input
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        type="email"
                        autoComplete="email"
                        placeholder="you@university.edu"
                        className={bareInput}
                      />
                    </FieldShell>
                    <FieldShell label="密码" icon={<Lock className="h-3.5 w-3.5" />} error={errors.password}>
                      <input
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        placeholder="至少 6 位（演示）"
                        className={bareInput}
                      />
                      <button type="button" onClick={() => setShowPassword((v) => !v)} className="p-1 text-faint transition hover:text-ink" aria-label={showPassword ? '隐藏密码' : '显示密码'}>
                        {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      </button>
                    </FieldShell>
                    <div className="flex items-center justify-between text-[10.5px]">
                      <span className="text-faint">Mock Auth · 任意有效邮箱即可登录</span>
                      <button type="button" onClick={() => switchMode('forgot')} className="text-brand-300 transition hover:text-ink">
                        忘记密码？
                      </button>
                    </div>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand-gradient text-[13px] font-medium text-white shadow-[0_14px_36px_-16px_rgba(114,91,255,.9)] transition hover:brightness-110 disabled:opacity-60"
                    >
                      {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
                      {submitting ? '正在建立会话…' : '登录并进入工作台'}
                    </button>
                    <p className="text-center font-mono text-[8.5px] uppercase tracking-[0.14em] text-faint">
                      含 “admin” 的邮箱将获得管理员演示权限
                    </p>
                  </form>
                )}

                {mode === 'register' && (
                  <form onSubmit={submitRegister} className="mt-6 space-y-3.5" noValidate>
                    <div className="grid grid-cols-2 gap-3">
                      <FieldShell label="昵称" icon={<UserRound className="h-3.5 w-3.5" />} error={errors.name}>
                        <input value={regName} onChange={(e) => setRegName(e.target.value)} placeholder="林知远" className={bareInput} autoComplete="nickname" />
                      </FieldShell>
                      <FieldShell label="Handle" icon={<AtSign className="h-3.5 w-3.5" />} error={errors.handle}>
                        <input value={regHandle} onChange={(e) => setRegHandle(e.target.value)} placeholder="nova" className={bareInput} autoComplete="username" />
                      </FieldShell>
                    </div>
                    <FieldShell label="邮箱" icon={<Mail className="h-3.5 w-3.5" />} error={errors.email}>
                      <input value={regEmail} onChange={(e) => setRegEmail(e.target.value)} type="email" placeholder="you@university.edu" className={bareInput} autoComplete="email" />
                    </FieldShell>
                    <FieldShell label="密码" icon={<KeyRound className="h-3.5 w-3.5" />} error={errors.password}>
                      <input value={regPassword} onChange={(e) => setRegPassword(e.target.value)} type="password" placeholder="至少 8 位" className={bareInput} autoComplete="new-password" />
                    </FieldShell>
                    <FieldShell label="确认密码" icon={<KeyRound className="h-3.5 w-3.5" />} error={errors.confirm}>
                      <input value={regConfirm} onChange={(e) => setRegConfirm(e.target.value)} type="password" placeholder="再次输入密码" className={bareInput} autoComplete="new-password" />
                    </FieldShell>
                    <div>
                      <label className="flex cursor-pointer items-start gap-2 text-[10.5px] leading-5 text-faint">
                        <span className={cn('mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border', agree ? 'border-brand bg-brand text-white' : 'border-line-strong bg-ghost')}>
                          {agree && <Check className="h-2.5 w-2.5" />}
                        </span>
                        <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="sr-only" />
                        <span>
                          我已阅读并同意
                          <button type="button" onClick={() => setLegal('terms')} className="mx-1 text-brand-300 hover:text-ink">用户协议</button>
                          与
                          <button type="button" onClick={() => setLegal('privacy')} className="mx-1 text-brand-300 hover:text-ink">隐私政策</button>
                        </span>
                      </label>
                      {errors.agree && <div role="alert" className="mt-1 text-[10.5px] text-rose">{errors.agree}</div>}
                    </div>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand-gradient text-[13px] font-medium text-white shadow-[0_14px_36px_-16px_rgba(114,91,255,.9)] transition hover:brightness-110 disabled:opacity-60"
                    >
                      {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                      {submitting ? '正在创建身份…' : '创建账号并开始'}
                    </button>
                  </form>
                )}

                {mode === 'phone' && (
                  <form onSubmit={submitPhone} className="mt-6 space-y-4" noValidate>
                    <FieldShell label="手机号" icon={<Phone className="h-3.5 w-3.5" />} error={errors.phone}>
                      <input value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 11))} inputMode="tel" placeholder="138 0000 0000" className={bareInput} autoComplete="tel" />
                    </FieldShell>
                    <FieldShell label="验证码" icon={<KeyRound className="h-3.5 w-3.5" />} error={errors.code}>
                      <input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" placeholder="6 位验证码" className={bareInput} />
                      <button
                        type="button"
                        onClick={sendCode}
                        disabled={countdown > 0}
                        className="shrink-0 font-mono text-[10px] text-brand-300 transition hover:text-ink disabled:text-faint"
                      >
                        {countdown > 0 ? `${countdown}s 后重发` : '获取验证码'}
                      </button>
                    </FieldShell>
                    {codeSent && (
                      <div className="rounded-lg border border-cyan/20 bg-cyan/[0.06] px-3 py-2 text-[10.5px] text-cyan">
                        演示验证码：<span className="font-mono tracking-[0.2em]">246810</span>（不会发送真实短信）
                      </div>
                    )}
                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand-gradient text-[13px] font-medium text-white shadow-[0_14px_36px_-16px_rgba(114,91,255,.9)] transition hover:brightness-110 disabled:opacity-60"
                    >
                      {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
                      验证并登录
                    </button>
                  </form>
                )}

                {mode === 'forgot' && (
                  <form onSubmit={submitForgot} className="mt-6 space-y-4" noValidate>
                    <FieldShell label="注册邮箱" icon={<Mail className="h-3.5 w-3.5" />} error={errors.email}>
                      <input value={forgotEmail} onChange={(e) => setForgotEmail(e.target.value)} type="email" placeholder="you@university.edu" className={bareInput} autoComplete="email" />
                    </FieldShell>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand-gradient text-[13px] font-medium text-white transition hover:brightness-110 disabled:opacity-60"
                    >
                      {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
                      发送重置链接（演示）
                    </button>
                    <button type="button" onClick={() => switchMode('login')} className="w-full text-center text-[11px] text-faint transition hover:text-ink">
                      返回账号登录
                    </button>
                  </form>
                )}
              </div>

              {mode !== 'forgot' && (
                <>
                  <div className="my-6 flex items-center gap-3">
                    <span className="h-px flex-1 bg-line" />
                    <span className="font-mono text-[8.5px] uppercase tracking-[0.18em] text-faint">或快速进入演示</span>
                    <span className="h-px flex-1 bg-line" />
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <button
                      onClick={() => doDemoLogin('player')}
                      disabled={submitting}
                      className="group flex items-center justify-center gap-2 rounded-xl border border-line-strong bg-ghost px-3 py-2.5 text-[11px] text-muted transition hover:border-brand/40 hover:bg-brand/[0.08] hover:text-ink"
                    >
                      <UserRound className="h-3.5 w-3.5 text-brand-300" /> 选手演示账号
                    </button>
                    <button
                      onClick={() => doDemoLogin('admin', 't1')}
                      disabled={submitting}
                      className="group flex items-center justify-center gap-2 rounded-xl border border-line-strong bg-ghost px-3 py-2.5 text-[11px] text-muted transition hover:border-amber/40 hover:bg-amber/[0.08] hover:text-ink"
                    >
                      <ShieldCheck className="h-3.5 w-3.5 text-amber" /> 管理员演示
                    </button>
                    <button
                      onClick={() => doDemoLogin('admin', 't2')}
                      disabled={submitting}
                      className="group flex items-center justify-center gap-2 rounded-xl border border-line-strong bg-ghost px-3 py-2.5 text-[11px] text-muted transition hover:border-brand/40 hover:bg-brand/[0.08] hover:text-ink"
                    >
                      <ShieldCheck className="h-3.5 w-3.5 text-brand" /> 普通教师演示
                    </button>
                  </div>
                  <p className="mt-4 text-center text-[9.5px] leading-5 text-faint">
                    {theme === 'dark' ? '暗色' : '亮色'}主题已启用 · 演示账号共享同一份模拟选手数据
                  </p>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <footer className="flex flex-col items-center gap-2 border-t border-line pt-4 text-[9px] text-faint sm:flex-row sm:justify-between">
          <span className="font-mono uppercase tracking-[0.14em]">Mock Auth · No real credentials</span>
          <div className="flex items-center gap-3">
            <button onClick={() => setLegal('terms')} className="transition hover:text-ink">用户协议</button>
            <button onClick={() => setLegal('privacy')} className="transition hover:text-ink">隐私政策</button>
            <span className="text-faint">© 2026 竞赛</span>
          </div>
        </footer>
      </main>

      <ToastHost />

      <Modal
        open={Boolean(legal)}
        onClose={() => setLegal(null)}
        size="md"
        title={legal === 'terms' ? '用户协议（演示）' : '隐私政策（演示）'}
        description="这是原型内的示例文本，不构成真实法律条款。"
        footer={<button onClick={() => setLegal(null)} className="rounded-lg bg-brand-gradient px-4 py-2 text-[12px] font-medium text-white">我已了解</button>}
      >
        <div className="space-y-3 text-[12px] leading-6 text-muted">
          <p>1. 竞赛 演示环境不收集真实身份信息，所有账号、赛事、提交与 AI 对话均为模拟数据，仅保存在浏览器当前会话。</p>
          <p>2. 平台示例协议用于展示产品交互，不构成真实服务承诺、数据处理协议或隐私声明。</p>
          <p>3. 接入真实服务时，应补充账号安全、未成年人保护、数据跨境、内容审核与赛事反作弊条款。</p>
          <p>4. 如需清理演示状态，可在管理控制台的系统设置中执行「重置演示数据」，或清除浏览器 localStorage。</p>
        </div>
      </Modal>
    </div>
  )
}