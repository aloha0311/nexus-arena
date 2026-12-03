import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BrainCircuit,
  Bug,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  Code2,
  Crown,
  Flame,
  Gauge,
  GraduationCap,
  Mail,
  MapPin,
  Medal,
  Menu,
  Play,
  Radio,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
  X,
  Zap,
} from 'lucide-react'
import { useApp } from '../lib/store'
import { players, schools, teams } from '../lib/data'
import type { Contest } from '../lib/types'
import { cn, contestStatusOf, fmtDate, fmtNum, fmtTime, tierOf } from '../lib/utils'
import { Logo } from '../components/layout/Logo'
import { Avatar } from '../components/ui/Avatar'
import { Badge, ContestStatusBadge, DifficultyBadge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Countdown, CountdownCells } from '../components/ui/Countdown'
import { ContestCover } from '../components/shared/ContestCover'
import { Modal } from '../components/ui/Overlay'
import { ToastHost } from '../components/ui/Toast'
import { AnimatedNumber } from '../components/brand/AnimatedNumber'
import { Reveal, RevealItem, RevealStagger } from '../components/brand/Reveal'
import { ThemeToggle } from '../components/brand/ThemeToggle'
import { ArenaCore } from '../components/brand/ArenaCore'
import { NeuralCore } from '../components/brand/NeuralCore'
import { CampusConstellation } from '../components/brand/CampusConstellation'

type LegalKind = 'about' | 'help' | 'rules' | 'terms' | 'privacy' | null

const NAV = [
  { href: '#arenas', label: '赛事' },
  { href: '#live', label: '实时竞技' },
  { href: '#ai', label: 'AI Copilot' },
  { href: '#campus', label: '高校生态' },
]

function SectionHead({
  index,
  eyebrow,
  title,
  description,
  action,
  dark = false,
}: {
  index: string
  eyebrow: string
  title: string
  description: string
  action?: React.ReactNode
  dark?: boolean
}) {
  return (
    <Reveal className="mb-8 flex flex-col gap-5 border-t border-line pt-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-2xl">
        <div className={cn('flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.22em]', dark ? 'text-white/40' : 'text-faint')}>
          <span className="text-brand-300">{index}</span>
          <span className="h-px w-8 bg-gradient-to-r from-brand to-cyan" />
          {eyebrow}
        </div>
        <h2 className={cn('mt-3 font-display text-[30px] font-semibold leading-[1.08] tracking-[-0.03em] sm:text-[38px]', dark ? 'text-white' : 'text-ink')}>
          {title}
        </h2>
        <p className={cn('mt-2 max-w-xl text-[12.5px] leading-6', dark ? 'text-white/50' : 'text-muted')}>{description}</p>
      </div>
      {action}
    </Reveal>
  )
}

const legalCopy: Record<Exclude<LegalKind, null>, { title: string; body: string[] }> = {
  about: {
    title: '关于 NEXUS',
    body: [
      'NEXUS 是一个面向高校、算法竞赛选手、CTF 爱好者与赛事组织者的 AI Native 竞赛平台。产品以 OJ 为核心，连接赛事、训练、排名与 AI 助教。',
      '当前页面是 NEXUS 2.0 的产品原型：所有用户、赛事、提交、排名与 AI 对话均为可交互的模拟数据，用于展示产品体验与信息架构。',
      '设计与工程目标：专业竞技氛围、编辑式信息布局、统一设计系统、为未来真实判题、认证与 AI 服务保留清晰接口。',
    ],
  },
  help: {
    title: '使用帮助',
    body: [
      '登录：点击右上角「登录」进入双栏登录页，可使用选手或管理员演示账号快速进入。管理员账号可访问运营控制台。',
      '刷题：题库中心支持难度、分类、通过状态筛选；进入工作台后可运行、提交并查看模拟评测。',
      '赛事：竞赛大厅可筛选、报名；开赛后进入竞赛工作台，包含倒计时、题目、编辑器与实时榜单。',
      'AI：在 AI Copilot 或刷题页 AI 抽屉中使用分层提示、代码审查与讲解；演示模式不会调用真实模型。',
    ],
  },
  rules: {
    title: '竞赛规则（示例）',
    body: [
      '个人赛与团队赛均采用 ICPC 赛制，按通过题数与罚时排名。团队赛共用一套提交记录与榜单。',
      '比赛期间禁止任何形式的 AI 代码生成、代码补全、他人代打与跨队交流。',
      '赛后将进行代码相似度检测；违规者取消成绩并冻结账号。',
      '赛事时间、题目与排名以组委会最终公告为准；本原型中的赛事信息仅用于演示。',
    ],
  },
  terms: {
    title: '用户协议（演示）',
    body: [
      '本原型不收集真实身份信息。账号、赛事、提交与 AI 对话均为模拟数据，仅保存在当前浏览器的本地会话。',
      '示例协议用于展示产品交互，不构成真实服务承诺、法律条款或数据处理协议。',
      '接入真实服务时，需补充账号安全、未成年人保护、数据跨境、内容审核与赛事反作弊条款。',
    ],
  },
  privacy: {
    title: '隐私政策（演示）',
    body: [
      '演示环境不会上传你的输入内容、代码或对话到任何服务器；所有数据仅存在于浏览器内存与 localStorage 的登录标记。',
      '清除浏览器 localStorage 或在系统设置中重置演示数据，可移除登录状态与演示偏好。',
      '未来接入真实服务时，应明确数据用途、保存期限、访问权限与用户删除权。',
    ],
  },
}

export function MarketingHome() {
  const { contests, authed, user, role } = useApp()
  const navigate = useNavigate()
  const reduce = useReducedMotion()
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [legal, setLegal] = useState<LegalKind>(null)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const go = (path: string) => {
    if (authed) navigate(path)
    else navigate(`/login?redirect=${encodeURIComponent(path)}`)
  }

  const liveContests = contests.filter((c) => contestStatusOf(c) === 'live')
  const upcoming = contests
    .filter((c) => contestStatusOf(c) === 'upcoming')
    .sort((a, b) => a.startAt - b.startAt)
  const ended = contests.filter((c) => contestStatusOf(c) === 'ended')
  const feature = liveContests[0] ?? upcoming[0] ?? contests[0]
  const liveCount = liveContests.length

  const topPlayers = useMemo(
    () => [...players].sort((a, b) => b.rating - a.rating).slice(0, 10),
    [],
  )
  const movers = useMemo(
    () => [...players].sort((a, b) => b.weeklyGain - a.weeklyGain).slice(0, 4),
    [],
  )
  const topSchools = useMemo(
    () => [...schools].sort((a, b) => b.avgRating - a.avgRating).slice(0, 5),
    [],
  )

  const openLegal = (kind: LegalKind) => setLegal(kind)

  return (
    <div className="min-h-screen overflow-x-clip bg-bg text-ink">
      {/* ---------------- public header ---------------- */}
      <header
        className={cn(
          'dark-visual sticky top-0 z-50 border-b border-white/10 bg-[#060A12]/85 backdrop-blur-xl transition-all duration-300',
          scrolled ? 'shadow-[0_20px_50px_-30px_rgba(0,0,0,.8)]' : 'border-b-white/0 bg-[#060A12]/40',
        )}
      >
        <div className="mx-auto flex h-[72px] max-w-[1440px] items-center gap-6 px-4 sm:px-6 lg:px-10">
          <Link to="/" className="flex shrink-0 items-center gap-2.5">
            <Logo size={30} />
            <span>
              <span className="block font-display text-[17px] font-semibold leading-none tracking-[0.22em] text-white">NEXUS</span>
              <span className="mt-1 block font-mono text-[7.5px] uppercase leading-none tracking-[0.24em] text-white/35">Competition OS · v2.0</span>
            </span>
          </Link>

          <nav className="ml-6 hidden items-center gap-7 lg:flex">
            {NAV.map((item) => (
              <a key={item.href} href={item.href} className="text-[11.5px] text-white/55 transition hover:text-white">
                {item.label}
              </a>
            ))}
            <button onClick={() => openLegal('about')} className="text-[11.5px] text-white/55 transition hover:text-white">关于</button>
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle compact />
            {authed ? (
              <>
                <button onClick={() => go('/dashboard')} className="hidden items-center gap-2 rounded-lg px-2.5 py-1.5 text-[11px] text-white/70 transition hover:bg-white/[0.05] hover:text-white sm:flex">
                  <Avatar name={user.name} hue={user.hue} size="xs" />
                  {user.name}
                </button>
                <Button variant="primary" size="sm" className="h-9" onClick={() => go('/dashboard')}>
                  进入工作台 <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </>
            ) : (
              <>
                <Link to="/login" className="hidden px-2 py-1.5 text-[11.5px] text-white/65 transition hover:text-white sm:block">登录</Link>
                <Link to="/login?mode=register">
                  <Button variant="primary" size="sm" className="h-9">进入平台 <ArrowRight className="h-3.5 w-3.5" /></Button>
                </Link>
              </>
            )}
            <button
              onClick={() => setMenuOpen((v) => !v)}
              className="rounded-lg border border-white/15 p-2 text-white/70 transition hover:text-white lg:hidden"
              aria-label="打开导航"
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="border-t border-white/10 bg-[#060A12]/95 px-5 py-4 lg:hidden">
            <div className="grid gap-1">
              {NAV.map((item) => (
                <a key={item.href} href={item.href} onClick={() => setMenuOpen(false)} className="rounded-lg px-2 py-2.5 text-[12px] text-white/70 transition hover:bg-white/[0.05] hover:text-white">
                  {item.label}
                </a>
              ))}
              <button onClick={() => { setMenuOpen(false); openLegal('about') }} className="rounded-lg px-2 py-2.5 text-left text-[12px] text-white/70">关于 NEXUS</button>
            </div>
            <div className="mt-3 flex gap-2 border-t border-white/10 pt-3">
              {authed ? (
                <Button variant="primary" size="sm" className="flex-1" onClick={() => go('/dashboard')}>进入工作台</Button>
              ) : (
                <>
                  <Link to="/login" className="flex-1"><Button variant="secondary" size="sm" className="w-full">登录</Button></Link>
                  <Link to="/login?mode=register" className="flex-1"><Button variant="primary" size="sm" className="w-full">创建账号</Button></Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* ---------------- hero ---------------- */}
      <section className="dark-visual relative flex min-h-[calc(100dvh-72px)] flex-col overflow-hidden bg-[#060A12]">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute inset-0 bg-[radial-gradient(60%_55%_at_18%_8%,rgba(114,91,255,.25),transparent_60%),radial-gradient(46%_40%_at_88%_20%,rgba(0,217,255,.12),transparent_62%),radial-gradient(45%_38%_at_55%_100%,rgba(114,91,255,.09),transparent_60%)]" />
          <div className="absolute inset-0 opacity-[0.16] [background-image:linear-gradient(rgba(255,255,255,.06)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.06)_1px,transparent_1px)] [background-size:72px_72px] [mask-image:radial-gradient(ellipse_75%_60%_at_50%_20%,#000_20%,transparent_78%)]" />
          <div className="absolute inset-0 opacity-[0.035] [background-image:radial-gradient(#fff_0.7px,transparent_0.7px)] [background-size:5px_5px]" />
          <div className="absolute left-1/2 top-0 h-[520px] w-[1200px] -translate-x-1/2 bg-[radial-gradient(ellipse_at_center,rgba(0,217,255,.06),transparent_65%)]" />
        </div>

        <div className="relative mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 items-center gap-8 px-4 pb-8 pt-10 sm:px-6 lg:grid-cols-12 lg:gap-4 lg:px-10 lg:pt-14">
          <div className="flex flex-col justify-center lg:col-span-7 lg:pb-10">
            <motion.div
              initial={reduce ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="flex flex-wrap items-center gap-3"
            >
              <span className="flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.18em] text-white/55">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute h-full w-full animate-pulse-ring rounded-full bg-green opacity-70" />
                  <span className="relative h-1.5 w-1.5 rounded-full bg-green" />
                </span>
                Season 04 · Live now
              </span>
              <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-white/30">From 128 campuses worldwide</span>
            </motion.div>

            <h1 className="mt-6 font-display text-[clamp(54px,8.6vw,124px)] font-semibold leading-[0.84] tracking-[-0.055em] text-white">
              {[
                { text: 'CODE.', className: '' },
                { text: 'COMPETE.', className: 'hero-compete bg-gradient-to-r from-[#C9C1FF] via-white to-[#7FE9FF] bg-clip-text text-transparent' },
                { text: 'CONQUER.', className: 'text-outline' },
              ].map((line, i) => (
                <motion.span
                  key={line.text}
                  initial={reduce ? false : { opacity: 0, y: 46 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.08 + i * 0.1, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                  className={cn('block', line.className)}
                >
                  {line.text}
                </motion.span>
              ))}
            </h1>

            <motion.div
              initial={reduce ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.7 }}
            >
              <p className="mt-7 max-w-xl text-[17px] font-medium tracking-[-0.01em] text-white/85">
                让每一次算法挑战，都成为能力进阶的起点。
              </p>
              <p className="mt-2 max-w-lg text-[12.5px] leading-6 text-white/45">
                AI Native 竞赛平台：在线评测、专业赛事、实时排名与算法助教，在一个竞技场中完成从练习到登顶的全部过程。
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  onClick={() => go('/dashboard')}
                  className="group inline-flex h-11 items-center gap-2 rounded-xl bg-brand-gradient px-5 text-[12.5px] font-medium text-white shadow-[0_18px_44px_-18px_rgba(114,91,255,.9)] transition hover:brightness-110"
                >
                  <Play className="h-3.5 w-3.5" /> 进入竞技场
                  <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                </button>
                <a
                  href="#live"
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 text-[12px] text-white/75 transition hover:border-white/25 hover:text-white"
                >
                  <Radio className="h-3.5 w-3.5 text-rose" /> 观看实时赛场
                  <ArrowDown className="h-3.5 w-3.5" />
                </a>
                <span className="hidden items-center gap-1.5 font-mono text-[8.5px] uppercase tracking-[0.16em] text-white/25 xl:flex">
                  <ShieldCheck className="h-3 w-3" /> Judge cluster online
                </span>
              </div>

              <div className="mt-10 grid max-w-xl grid-cols-2 gap-x-6 gap-y-4 border-t border-white/10 pt-5 sm:grid-cols-4">
                {[
                  { label: 'Registered players', value: 48216, suffix: '' },
                  { label: 'Campuses', value: 128, suffix: '' },
                  { label: 'Live arenas', value: liveCount, suffix: '' },
                  { label: 'Judge latency', value: 12, suffix: 'ms' },
                ].map((stat) => (
                  <div key={stat.label}>
                    <div className="font-display text-[20px] font-semibold leading-none tabular-nums text-white">
                      <AnimatedNumber value={stat.value} suffix={stat.suffix} />
                    </div>
                    <div className="mt-1.5 font-mono text-[8px] uppercase tracking-[0.14em] text-white/30">{stat.label}</div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>

          <motion.div
            initial={reduce ? false : { opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
            className="relative flex items-center justify-center lg:col-span-5"
          >
            <div className="w-full max-w-[540px] lg:max-w-none">
              <ArenaCore />
            </div>
          </motion.div>
        </div>

        {/* live ticker */}
        <div className="relative mt-2 border-y border-white/10 bg-black/20">
          <div className="flex items-center gap-3 py-2.5">
            <span className="ml-4 shrink-0 rounded border border-rose/30 bg-rose/10 px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-[0.16em] text-rose sm:ml-6 lg:ml-10">
              Live feed
            </span>
            <div className="min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_4%,#000_96%,transparent)]">
              <motion.div
                className="flex min-w-max items-center gap-8 whitespace-nowrap pr-8"
                animate={reduce ? undefined : { x: ['0%', '-50%'] }}
                transition={{ repeat: Infinity, duration: 32, ease: 'linear' }}
              >
              {[0, 1].map((copy) => (
                <div key={copy} className="flex items-center gap-8">
                  {[
                    `${liveContests.length} arenas running`,
                    'NEXUS Open · Round 2 · 01:46:00',
                    '高校联赛 · 华东赛区 · 386 teams',
                    'RATING UPDATE · @aurora +32',
                    'JUDGE CLUSTER · 12ms',
                    '128 CAMPUSES · SEASON 04',
                  ].map((item, i) => (
                    <span key={`${copy}-${i}`} className="flex items-center gap-3 font-mono text-[9px] uppercase tracking-[0.14em] text-white/35">
                      <span className="h-1 w-1 rounded-full bg-cyan/60" />
                      {item}
                    </span>
                  ))}
                </div>
              ))}
            </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- arenas ---------------- */}
      <section id="arenas" className="relative scroll-mt-24 px-4 py-20 sm:px-6 lg:px-10 lg:py-28">
        <div className="mx-auto max-w-[1440px]">
          <SectionHead
            index="01"
            eyebrow="Selected arenas / 2025–26"
            title="本季赛事，视野之内。"
            description="从公开赛到高校联赛，从个人冲刺到团队协作。NEXUS 把赛程、规则、报名与实时战况放在同一个叙事里。"
            action={
              <button onClick={() => go('/contests')} className="group inline-flex items-center gap-2 border-b border-line pb-1 text-[11px] text-muted transition hover:border-brand hover:text-ink">
                查看全部赛程 <ArrowUpRight className="h-3.5 w-3.5 transition group-hover:-translate-y-0.5" />
              </button>
            }
          />

          {feature && (
            <Reveal>
              <div className="group overflow-hidden rounded-2xl border border-line bg-card/40">
                <div className="grid lg:grid-cols-12">
                  <div className="relative lg:col-span-7">
                    <ContestCover cover={feature.cover} code={feature.code} className="min-h-[300px] lg:min-h-[430px]">
                      <div className="absolute left-5 top-5 flex flex-wrap items-center gap-2">
                        <ContestStatusBadge status={contestStatusOf(feature)} />
                        <span className="rounded-md border border-white/10 bg-black/25 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] text-white/60 backdrop-blur">
                          {feature.type === 'team' ? '团队赛' : feature.type === 'university' ? '高校赛' : feature.type === 'ctf' ? 'CTF 攻防' : '个人赛'}
                        </span>
                        <DifficultyBadge difficulty={feature.difficulty} />
                      </div>
                      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-[#080D18] via-[#080D18]/60 to-transparent p-5 pt-16 lg:p-7">
                        <div className="font-mono text-[9px] uppercase tracking-[0.22em] text-white/40">Featured tournament · {feature.organizer}</div>
                        <h3 className="mt-2 max-w-2xl font-display text-[28px] font-semibold leading-tight tracking-[-0.02em] text-white lg:text-[38px]">
                          {feature.title}
                        </h3>
                        <p className="mt-1 text-[12px] text-white/50">{feature.subtitle}</p>
                        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[9px] text-white/45">
                          <span className="flex items-center gap-1.5"><CalendarClock className="h-3 w-3" /> {fmtDate(feature.startAt)} {fmtTime(feature.startAt)} – {fmtTime(feature.endAt)}</span>
                          <span className="flex items-center gap-1.5"><Users className="h-3 w-3" /> {fmtNum(feature.participantCount)} 人已报名</span>
                          <span className="flex items-center gap-1.5"><Code2 className="h-3 w-3" /> {feature.problemIds.length} 题</span>
                        </div>
                      </div>
                    </ContestCover>
                  </div>
                  <div className="flex flex-col justify-between p-6 lg:col-span-5 lg:p-8">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-faint">Time remaining</span>
                        <span className="flex items-center gap-1.5 font-mono text-[9px] text-rose">
                          <span className="h-1 w-1 animate-pulse rounded-full bg-rose" /> LIVE
                        </span>
                      </div>
                      {contestStatusOf(feature) === 'live' ? (
                        <CountdownCells target={feature.endAt} label="距结束" tone="rose" className="mt-4" />
                      ) : (
                        <div className="mt-4 font-display text-[26px] font-semibold text-ink">
                          <Countdown target={feature.startAt} placeholder="已开始" />
                        </div>
                      )}
                      <p className="mt-5 text-[12px] leading-6 text-muted">
                        {feature.description.split('\n')[0]}
                      </p>
                      <div className="mt-5 flex flex-wrap gap-1.5">
                        {feature.tags.map((tag) => (
                          <span key={tag} className="rounded border border-line bg-ghost px-2 py-0.5 text-[9px] text-faint">{tag}</span>
                        ))}
                      </div>

                      <div className="mt-5 border-t border-line pt-4">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[8px] uppercase tracking-[0.16em] text-faint">Live leaders</span>
                          <span className="flex items-center gap-1 font-mono text-[8px] text-rose">
                            <span className="h-1 w-1 animate-pulse rounded-full bg-rose" /> LIVE
                          </span>
                        </div>
                        <div className="mt-2.5 space-y-1.5">
                          {topPlayers.slice(0, 3).map((player, i) => (
                            <div key={player.id} className="flex items-center gap-2">
                              <span className={cn('w-4 font-mono text-[9px]', i === 0 ? 'text-amber' : i === 1 ? 'text-[#CBD5E4]' : 'text-[#D8956B]')}>{i + 1}</span>
                              <Avatar name={player.name} hue={player.hue} size="xs" />
                              <span className="min-w-0 flex-1 truncate text-[10px] text-muted">{player.name} <span className="font-mono text-[8px] text-faint">@{player.handle}</span></span>
                              <span className="font-mono text-[9px] text-green">{fmtNum(player.rating)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="mt-8 flex items-center justify-between gap-3 border-t border-line pt-5">
                      <div className="min-w-[140px] flex-1">
                        <div className="flex items-center justify-between font-mono text-[8px] uppercase tracking-[0.14em] text-faint">
                          <span>Registration</span>
                          <span>{Math.round((feature.participantCount / (feature.capacity ?? feature.participantCount)) * 100)}%</span>
                        </div>
                        <div className="mt-1.5 flex items-baseline gap-1.5">
                          <span className="font-display text-[18px] font-semibold text-ink">
                            <AnimatedNumber value={feature.participantCount} />
                          </span>
                          <span className="text-[9px] text-faint">/ {fmtNum(feature.capacity ?? feature.participantCount)}</span>
                        </div>
                        <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-ghost-strong">
                          <div className="h-full rounded-full bg-gradient-to-r from-brand to-cyan" style={{ width: `${Math.min(100, (feature.participantCount / (feature.capacity ?? feature.participantCount)) * 100)}%` }} />
                        </div>
                      </div>
                      <button
                        onClick={() => go(`/contests/${feature.id}`)}
                        className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand-gradient px-4 text-[11.5px] font-medium text-white transition hover:brightness-110"
                      >
                        {contestStatusOf(feature) === 'live' ? '进入赛场' : '查看赛事'} <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </Reveal>
          )}

          <div className="mt-4 grid gap-4 lg:grid-cols-12">
            <RevealStagger className="grid gap-4 lg:col-span-8 lg:grid-cols-2">
              {upcoming.slice(0, 2).map((contest) => (
                <RevealItem key={contest.id}>
                  <button
                    onClick={() => go(`/contests/${contest.id}`)}
                    className="group flex h-full w-full items-stretch overflow-hidden rounded-2xl border border-line bg-card/40 text-left transition duration-300 hover:border-brand/30 hover:bg-card/60"
                  >
                    <ContestCover cover={contest.cover} code={contest.code} className="w-[38%] min-h-[190px]">
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="font-display text-[52px] font-semibold leading-none text-white/[0.12] transition group-hover:text-white/20">
                          {contest.code.slice(0, 2)}
                        </span>
                      </div>
                    </ContestCover>
                    <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
                      <div>
                        <div className="flex items-center justify-between">
                          <ContestStatusBadge status="upcoming" />
                          <span className="font-mono text-[8px] text-faint">{contest.code}</span>
                        </div>
                        <div className="mt-3 text-[14px] font-semibold leading-snug tracking-[-0.01em] text-ink transition group-hover:text-brand-300">
                          {contest.title}
                        </div>
                        <div className="mt-1 text-[10px] text-faint">{contest.organizer}</div>
                        <div className="mt-3 flex items-center gap-2 font-mono text-[9px] text-muted">
                          <CalendarClock className="h-3 w-3 text-faint" /> {fmtDate(contest.startAt)} {fmtTime(contest.startAt)}
                        </div>
                      </div>
                      <div className="mt-4 flex items-end justify-between border-t border-line pt-3">
                        <div>
                          <div className="font-mono text-[8px] uppercase tracking-[0.12em] text-faint">Starts in</div>
                          <Countdown target={contest.startAt} className="mt-1 block text-[11px] text-cyan" placeholder="进行中" />
                        </div>
                        <ArrowUpRight className="h-4 w-4 text-faint transition group-hover:-translate-y-0.5 group-hover:text-brand-300" />
                      </div>
                    </div>
                  </button>
                </RevealItem>
              ))}
            </RevealStagger>

            <Reveal className="lg:col-span-4" delay={0.1}>
              <div className="flex h-full flex-col rounded-2xl border border-line bg-card/40 p-5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-faint">Archive / recent</span>
                  <span className="font-mono text-[8px] uppercase tracking-[0.14em] text-brand-300">Past arenas</span>
                </div>
                <div className="mt-3 divide-y divide-line">
                  {ended.slice(0, 3).map((contest) => (
                    <button key={contest.id} onClick={() => go(`/contests/${contest.id}`)} className="group flex w-full items-center gap-3 py-3 text-left">
                      <ContestCover cover={contest.cover} className="h-9 w-9 shrink-0 rounded-lg">
                        <div className="absolute inset-0 flex items-center justify-center font-mono text-[8px] text-white/60">{contest.code.slice(0, 2)}</div>
                      </ContestCover>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[11px] text-ink transition group-hover:text-brand-300">{contest.title}</div>
                        <div className="mt-0.5 font-mono text-[8px] text-faint">{fmtDate(contest.endAt)} · {fmtNum(contest.participantCount)} players</div>
                      </div>
                      <ChevronRight className="h-3 w-3 text-faint transition group-hover:text-brand-300" />
                    </button>
                  ))}
                </div>
                <button onClick={() => go('/contests')} className="mt-auto flex items-center justify-between border-t border-line pt-3 text-[10px] text-faint transition hover:text-ink">
                  浏览历史赛事 <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ---------------- live arena ---------------- */}
      <section id="live" className="relative scroll-mt-24 overflow-hidden border-y border-line bg-surface/40 py-20 lg:py-24">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <SectionHead
            index="02"
            eyebrow="Live arena / realtime signal"
            title="此刻，全球赛场正在发生。"
            description="排名不是一张静态表格，而是每一次提交、每一场对局与每一分 Rating 的实时合流。"
            action={
              <button onClick={() => go('/rankings')} className="group inline-flex items-center gap-2 border-b border-line pb-1 text-[11px] text-muted transition hover:border-brand hover:text-ink">
                完整排行榜 <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            }
          />

          <div className="grid gap-5 lg:grid-cols-12">
            <Reveal className="lg:col-span-7">
              <div className="overflow-hidden rounded-2xl border border-line bg-card/40">
                <div className="flex items-center justify-between border-b border-line px-4 py-3 sm:px-5">
                  <div className="flex items-center gap-2">
                    <Trophy className="h-3.5 w-3.5 text-amber" />
                    <span className="text-[12px] font-medium text-ink">全球前十</span>
                    <span className="font-mono text-[8px] uppercase tracking-[0.14em] text-faint">Global top 10</span>
                  </div>
                  <span className="flex items-center gap-1.5 font-mono text-[8px] uppercase tracking-[0.14em] text-green">
                    <span className="h-1 w-1 rounded-full bg-green" /> Updated 2m ago
                  </span>
                </div>
                <div className="divide-y divide-line">
                  {topPlayers.map((player, index) => {
                    const tier = tierOf(player.rating)
                    return (
                      <button key={player.id} onClick={() => go('/rankings')} className="group grid w-full grid-cols-[34px_minmax(0,1fr)_auto] items-center gap-3 px-4 py-2.5 text-left transition hover:bg-ghost sm:grid-cols-[40px_minmax(0,1fr)_140px_90px_84px] sm:px-5">
                        <span className={cn('font-display text-[13px] font-semibold', index === 0 ? 'text-amber' : index === 1 ? 'text-[#CBD5E4]' : index === 2 ? 'text-[#D8956B]' : 'text-faint')}>
                          {index < 3 ? <Medal className="h-3.5 w-3.5" /> : String(index + 1).padStart(2, '0')}
                        </span>
                        <div className="flex min-w-0 items-center gap-2.5">
                          <Avatar name={player.name} hue={player.hue} size="sm" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-[11.5px] font-medium text-ink transition group-hover:text-brand-300">{player.name}</span>
                              <span className="hidden font-mono text-[8.5px] text-faint sm:inline">@{player.handle}</span>
                            </div>
                            <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[8px] text-faint">
                              <span style={{ color: tier.tier.color }}>{tier.tier.cn}</span>
                              <span className="text-white/15">·</span>
                              <span>连续 {player.streak} 天</span>
                            </div>
                          </div>
                        </div>
                        <span className="hidden truncate text-[10px] text-faint sm:block">{player.school}</span>
                        <span className="font-mono text-[11px] tabular-nums text-muted">{fmtNum(player.rating)}</span>
                        <span className={cn('flex items-center justify-end gap-1 font-mono text-[9px]', player.weeklyGain >= 0 ? 'text-green' : 'text-rose')}>
                          {player.weeklyGain >= 0 ? '+' : ''}{player.weeklyGain}
                          <ArrowUpRight className="h-2.5 w-2.5" />
                        </span>
                      </button>
                    )
                  })}
                </div>
                <div className="flex items-center justify-between border-t border-line px-4 py-2.5 font-mono text-[8px] uppercase tracking-[0.14em] text-faint sm:px-5">
                  <span>Season 2025–26 · Rating</span>
                  <span>Live simulation</span>
                </div>
              </div>
            </Reveal>

            <div className="space-y-4 lg:col-span-5">
              <Reveal delay={0.06}>
                <div className="dark-visual relative overflow-hidden rounded-2xl border border-white/10 bg-[#080D18] p-5">
                  <div className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-rose/15 blur-3xl" />
                  <div className="pointer-events-none absolute inset-0 opacity-[0.14] [background-image:linear-gradient(rgba(255,255,255,.07)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.07)_1px,transparent_1px)] [background-size:28px_28px]" />
                  <div className="relative flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2 font-mono text-[8.5px] uppercase tracking-[0.18em] text-white/40">
                        <span className="h-1 w-1 animate-pulse rounded-full bg-rose" /> Live now
                      </div>
                      <div className="mt-2 text-[13px] font-semibold text-white">{liveContests[0]?.title ?? 'Waiting for arena'}</div>
                      <div className="mt-1 font-mono text-[8.5px] text-white/35">{liveContests[0]?.subtitle}</div>
                    </div>
                    <span className="rounded-md border border-rose/25 bg-rose/10 px-1.5 py-0.5 font-mono text-[8px] tracking-[0.1em] text-rose">LIVE</span>
                  </div>
                  {liveContests[0] && (
                    <div className="relative mt-4">
                      <CountdownCells target={liveContests[0].endAt} label="距结束" tone="rose" />
                      <div className="mt-4 grid grid-cols-3 gap-2">
                        {[
                          { l: '参赛', v: fmtNum(liveContests[0].participantCount) },
                          { l: '题目', v: String(liveContests[0].problemIds.length) },
                          { l: '罚时', v: '20m' },
                        ].map((s) => (
                          <div key={s.l} className="rounded-lg border border-white/10 bg-white/[0.025] px-2 py-1.5">
                            <div className="font-mono text-[10.5px] text-white/85">{s.v}</div>
                            <div className="mt-0.5 text-[8px] text-white/30">{s.l}</div>
                          </div>
                        ))}
                      </div>
                      <button onClick={() => go(liveContests[0] ? `/contests/${liveContests[0].id}` : '/contests')} className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/[0.05] py-2 text-[10.5px] text-white/70 transition hover:border-white/30 hover:text-white">
                        进入实时赛场 <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                </div>
              </Reveal>

              <Reveal delay={0.12}>
                <div className="rounded-2xl border border-line bg-card/40 p-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Flame className="h-3.5 w-3.5 text-amber" />
                      <span className="text-[12px] font-medium text-ink">最新 Rating 变化</span>
                    </div>
                    <span className="font-mono text-[8px] uppercase tracking-[0.14em] text-faint">This week</span>
                  </div>
                  <div className="mt-3 space-y-2">
                    {movers.map((player) => (
                      <div key={player.id} className="flex items-center gap-2.5">
                        <Avatar name={player.name} hue={player.hue} size="xs" />
                        <span className="min-w-0 flex-1 truncate text-[10.5px] text-muted">{player.name} <span className="text-faint">@{player.handle}</span></span>
                        <span className="font-mono text-[10px] text-green">+{player.weeklyGain}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </Reveal>

              <Reveal delay={0.18}>
                <div className="rounded-2xl border border-line bg-card/40 p-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <GraduationCap className="h-3.5 w-3.5 text-cyan" />
                      <span className="text-[12px] font-medium text-ink">高校竞技排名</span>
                    </div>
                    <button onClick={() => go('/rankings')} className="font-mono text-[8px] uppercase tracking-[0.14em] text-faint transition hover:text-ink">Full board</button>
                  </div>
                  <div className="mt-3 space-y-2.5">
                    {topSchools.map((school, index) => (
                      <div key={school.id}>
                        <div className="mb-1 flex items-center justify-between text-[9.5px]">
                          <span className="flex items-center gap-2 text-muted"><span className="font-mono text-[8px] text-faint">{String(index + 1).padStart(2, '0')}</span>{school.name}</span>
                          <span className="font-mono text-[9px] text-ink">{fmtNum(school.avgRating)}</span>
                        </div>
                        <div className="h-1 overflow-hidden rounded-full bg-ghost-strong">
                          <motion.div
                            initial={reduce ? false : { width: 0 }}
                            whileInView={{ width: `${(school.avgRating / 2300) * 100}%` }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.9, delay: index * 0.06 }}
                            className="h-full rounded-full bg-gradient-to-r from-cyan to-brand"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </Reveal>
            </div>
          </div>

          <Reveal className="mt-5 grid gap-3 border-t border-line pt-5 sm:grid-cols-3">
            {ended.slice(0, 3).map((contest, index) => {
              const champion = topPlayers[index % topPlayers.length]
              return (
                <button key={contest.id} onClick={() => go(`/contests/${contest.id}`)} className="group flex items-center gap-3 border-l border-line pl-3 text-left">
                  <span className="font-display text-[20px] font-semibold text-faint">{String(index + 1).padStart(2, '0')}</span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[10.5px] text-ink transition group-hover:text-brand-300">{contest.title}</div>
                    <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[8px] text-faint">
                      <Crown className="h-2.5 w-2.5 text-amber" /> {champion.name} · {fmtDate(contest.endAt)}
                    </div>
                  </div>
                  <ArrowUpRight className="h-3 w-3 text-faint transition group-hover:text-brand-300" />
                </button>
              )
            })}
          </Reveal>
        </div>
      </section>

      {/* ---------------- AI ---------------- */}
      <section id="ai" className="dark-visual relative scroll-mt-24 overflow-hidden bg-[#060A12] py-20 lg:py-28">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute inset-0 bg-[radial-gradient(50%_45%_at_78%_20%,rgba(114,91,255,.2),transparent_60%),radial-gradient(40%_35%_at_12%_70%,rgba(0,217,255,.08),transparent_60%)]" />
          <div className="absolute inset-0 opacity-[0.12] [background-image:linear-gradient(rgba(255,255,255,.06)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.06)_1px,transparent_1px)] [background-size:64px_64px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_50%,#000_20%,transparent_75%)]" />
        </div>
        <div className="relative mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <SectionHead
            index="03"
            eyebrow="Intelligence layer / AI native"
            title="不是聊天窗口，是你的算法副驾。"
            description="NEXUS Copilot 读取题目、代码与训练记录，在正确的时机给出分层提示、复杂度诊断与下一步训练建议。"
            dark
            action={<Badge tone="brand">MOCK AI · 本地模拟</Badge>}
          />

          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-6">
            <Reveal className="lg:col-span-6">
              <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
                {[
                  { icon: BrainCircuit, title: '算法导师', desc: '把抽象知识点拆解成可验证的推理步骤。', tag: 'MENTOR' },
                  { icon: Sparkles, title: '分层提示', desc: '三层渐进提示，不直接泄露完整答案。', tag: 'HINTS' },
                  { icon: Gauge, title: '复杂度分析', desc: '读取代码估计时间与空间复杂度。', tag: 'ANALYSIS' },
                  { icon: Bug, title: 'AI Debug', desc: '定位 WA、TLE 与边界条件的最可能原因。', tag: 'DEBUG' },
                ].map((cap, i) => (
                  <motion.div
                    key={cap.title}
                    initial={reduce ? false : { opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-60px' }}
                    transition={{ delay: i * 0.07, duration: 0.6 }}
                    className="group border-t border-white/10 pt-4"
                  >
                    <div className="flex items-center justify-between">
                      <cap.icon className="h-4 w-4 text-brand-300" strokeWidth={1.6} />
                      <span className="font-mono text-[7.5px] uppercase tracking-[0.18em] text-white/25">{cap.tag}</span>
                    </div>
                    <div className="mt-3 text-[13px] font-medium text-white">{cap.title}</div>
                    <p className="mt-1.5 text-[11px] leading-5 text-white/45">{cap.desc}</p>
                  </motion.div>
                ))}
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button onClick={() => go('/copilot')} className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand-gradient px-4 text-[11.5px] font-medium text-white transition hover:brightness-110">
                  <Sparkles className="h-3.5 w-3.5" /> 打开 AI Copilot <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <span className="font-mono text-[8px] uppercase tracking-[0.16em] text-white/25">Demonstration · No real model call</span>
              </div>
            </Reveal>

            <Reveal delay={0.1} className="relative lg:col-span-6">
              <NeuralCore />
              <motion.div
                initial={reduce ? false : { opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.35, duration: 0.7 }}
                className="absolute bottom-[2%] left-[2%] w-[min(340px,80%)] rounded-xl border border-white/15 bg-[#0A1120]/90 p-3.5 shadow-[0_30px_80px_-30px_rgba(0,0,0,.9)] backdrop-blur-xl"
              >
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 font-mono text-[8px] uppercase tracking-[0.16em] text-white/40">
                    <Sparkles className="h-2.5 w-2.5 text-brand-300" /> Copilot review
                  </span>
                  <span className="rounded border border-green/25 bg-green/10 px-1.5 py-0.5 font-mono text-[7.5px] text-green">O(n log n)</span>
                </div>
                <pre className="mt-2 overflow-hidden font-mono text-[9px] leading-4 text-[#AFC0D8]">{`while (!st.empty() &&
  temperatures[i] > temperatures[st.top()]) {
    ans[st.top()] = i - st.top();
    st.pop();
}`}</pre>
                <div className="mt-2 flex items-center gap-1.5 border-t border-white/10 pt-2 text-[9px] text-white/45">
                  <CheckCircle2 className="h-2.5 w-2.5 text-green" /> 单调栈方向正确，检查空栈边界。
                </div>
              </motion.div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ---------------- campus ---------------- */}
      <section id="campus" className="relative scroll-mt-24 px-4 py-20 sm:px-6 lg:px-10 lg:py-28">
        <div className="mx-auto max-w-[1440px]">
          <SectionHead
            index="04"
            eyebrow="Campus ecosystem / 128 universities"
            title="一所学校的荣誉，也是整个赛区的坐标。"
            description="高校榜、团队荣誉、校内训练与赛事组织被连接在同一张竞技网络里，让校园之间的较量持续发生。"
            action={
              <button onClick={() => go('/rankings')} className="group inline-flex items-center gap-2 border-b border-line pb-1 text-[11px] text-muted transition hover:border-brand hover:text-ink">
                高校排行榜 <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            }
          />

          <div className="grid items-center gap-10 lg:grid-cols-12">
            <Reveal className="lg:col-span-5">
              <div className="flex flex-wrap gap-x-10 gap-y-5 border-y border-line py-5">
                {[
                  { l: '入驻高校', v: '128' },
                  { l: '覆盖选手', v: '12,840' },
                  { l: '年度校赛', v: '312' },
                  { l: '团队战队', v: '486' },
                ].map((s) => (
                  <div key={s.l}>
                    <div className="font-display text-[24px] font-semibold leading-none text-ink">{s.v}</div>
                    <div className="mt-1.5 font-mono text-[8px] uppercase tracking-[0.14em] text-faint">{s.l}</div>
                  </div>
                ))}
              </div>

              <div className="mt-6 space-y-3">
                {topSchools.slice(0, 3).map((school, index) => (
                  <div key={school.id} className="flex items-center gap-3">
                    <span className={cn('font-display text-[11px] font-semibold', index === 0 ? 'text-amber' : index === 1 ? 'text-[#64748B]' : 'text-[#C98A5E]')}>{String(index + 1).padStart(2, '0')}</span>
                    <Avatar name={school.short} hue={[42, 200, 28][index]} size="xs" />
                    <span className="min-w-0 flex-1 truncate text-[11px] text-muted">{school.name}</span>
                    <span className="font-mono text-[9px] text-faint">{fmtNum(school.members)} 成员</span>
                    <span className="font-mono text-[10px] text-ink">{fmtNum(school.avgRating)}</span>
                  </div>
                ))}
              </div>

              <div className="mt-6 flex flex-wrap gap-2">
                <button onClick={() => go('/rankings')} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line-strong bg-ghost px-3 text-[10.5px] text-muted transition hover:border-brand/30 hover:text-ink">
                  <Trophy className="h-3 w-3" /> 查看高校榜
                </button>
                <button onClick={() => go('/admin/contests?create=1')} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand-gradient px-3 text-[10.5px] text-white transition hover:brightness-110">
                  <GraduationCap className="h-3 w-3" /> 组织校内赛事
                </button>
              </div>

              <div className="mt-6 flex items-center gap-3 rounded-xl border border-line bg-ghost p-3.5">
                <div className="flex -space-x-2">
                  {teams.slice(0, 3).map((team, i) => (
                    <Avatar key={team.id} name={team.members[0]} hue={[210, 268, 160][i]} size="sm" className="ring-2 ring-bg" />
                  ))}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[10.5px] text-ink">交大夜航 · 团队榜 #3</div>
                  <div className="mt-0.5 font-mono text-[8px] text-faint">年度 12 场赛事 · 团队 Rating 2,698</div>
                </div>
                <Zap className="h-3.5 w-3.5 text-amber" />
              </div>
            </Reveal>

            <Reveal delay={0.08} className="lg:col-span-7">
              <div className="dark-visual overflow-hidden rounded-2xl border border-white/10 bg-[#060A12] p-3 shadow-[0_30px_80px_-40px_rgba(0,0,0,.8)]">
                <div className="flex items-center justify-between px-2 py-1.5">
                  <span className="font-mono text-[8px] uppercase tracking-[0.18em] text-white/35">Campus network / live signal</span>
                  <span className="flex items-center gap-1.5 font-mono text-[8px] uppercase tracking-[0.14em] text-green"><span className="h-1 w-1 rounded-full bg-green" /> Synced</span>
                </div>
                <CampusConstellation />
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ---------------- CTA ---------------- */}
      <section className="relative overflow-hidden border-y border-line">
        <div className="dark-visual relative overflow-hidden bg-[#0A0F20] px-4 py-16 sm:px-6 lg:px-10 lg:py-20">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(55%_70%_at_20%_50%,rgba(114,91,255,.28),transparent_60%),radial-gradient(45%_60%_at_85%_50%,rgba(0,217,255,.12),transparent_60%)]" />
          <div className="pointer-events-none absolute inset-0 opacity-[0.1] [background-image:linear-gradient(rgba(255,255,255,.08)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.08)_1px,transparent_1px)] [background-size:48px_48px] [mask-image:radial-gradient(ellipse_60%_80%_at_50%_50%,#000,transparent_75%)]" />
          <div className="relative mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-white/35">Next session begins now</div>
              <h2 className="mt-3 font-display text-[34px] font-semibold leading-[1.02] tracking-[-0.03em] text-white sm:text-[46px]">
                YOUR NEXT RATING
                <br />
                IS WAITING.
              </h2>
              <p className="mt-3 max-w-md text-[12px] leading-6 text-white/45">创建你的竞技身份，从第一道题开始建立可被验证的能力曲线。</p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <button onClick={() => go('/dashboard')} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-brand-gradient px-5 text-[12px] font-medium text-white transition hover:brightness-110">
                <Play className="h-3.5 w-3.5" /> {authed ? '继续我的赛程' : '登录并进入竞技场'}
              </button>
              <button onClick={() => go('/contests')} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-5 text-[12px] text-white/70 transition hover:border-white/30 hover:text-white">
                浏览赛事 <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- footer ---------------- */}
      <footer className="bg-bg">
        <div className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-10">
          <div className="grid gap-10 border-b border-line pb-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <Link to="/" className="flex items-center gap-2.5">
                <Logo size={32} />
                <span>
                  <span className="block font-display text-[16px] font-semibold tracking-[0.2em]">NEXUS</span>
                  <span className="mt-1 block font-mono text-[7.5px] uppercase tracking-[0.22em] text-faint">Next generation competitive arena</span>
                </span>
              </Link>
              <p className="mt-4 max-w-sm text-[11.5px] leading-6 text-muted">
                AI Native Competitive Programming & Cyber Competition Platform. 以 OJ 为核心，连接赛事、训练、排名与智能助教。
              </p>
              <div className="mt-5 flex items-center gap-2 font-mono text-[8.5px] uppercase tracking-[0.14em] text-faint">
                <span className="flex items-center gap-1.5"><span className="h-1 w-1 rounded-full bg-green" /> All systems operational</span>
                <span className="text-white/15">/</span>
                <span>v2.0 prototype</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 lg:col-span-7">
              <div>
                <div className="font-mono text-[8.5px] uppercase tracking-[0.18em] text-faint">平台</div>
                <div className="mt-3 space-y-2">
                  <button onClick={() => go('/contests')} className="block text-[11px] text-muted transition hover:text-ink">赛事中心</button>
                  <button onClick={() => go('/problems')} className="block text-[11px] text-muted transition hover:text-ink">题库中心</button>
                  <button onClick={() => go('/copilot')} className="block text-[11px] text-muted transition hover:text-ink">AI Copilot</button>
                  <button onClick={() => go('/rankings')} className="block text-[11px] text-muted transition hover:text-ink">排行榜</button>
                </div>
              </div>
              <div>
                <div className="font-mono text-[8.5px] uppercase tracking-[0.18em] text-faint">资源</div>
                <div className="mt-3 space-y-2">
                  <button onClick={() => openLegal('rules')} className="block text-[11px] text-muted transition hover:text-ink">竞赛规则</button>
                  <button onClick={() => openLegal('help')} className="block text-[11px] text-muted transition hover:text-ink">使用帮助</button>
                  <button onClick={() => openLegal('terms')} className="block text-[11px] text-muted transition hover:text-ink">用户协议</button>
                  <button onClick={() => openLegal('privacy')} className="block text-[11px] text-muted transition hover:text-ink">隐私政策</button>
                </div>
              </div>
              <div>
                <div className="font-mono text-[8.5px] uppercase tracking-[0.18em] text-faint">生态</div>
                <div className="mt-3 space-y-2">
                  <button onClick={() => go('/rankings')} className="block text-[11px] text-muted transition hover:text-ink">高校排行榜</button>
                  <button onClick={() => navigate('/admin/contests')} className="block text-[11px] text-muted transition hover:text-ink">赛事组织</button>
                  <button onClick={() => navigate(role === 'admin' ? '/admin/ai-author' : '/copilot')} className="block text-[11px] text-muted transition hover:text-ink">AI 出题助手</button>
                  <button onClick={() => openLegal('about')} className="block text-[11px] text-muted transition hover:text-ink">关于 NEXUS</button>
                </div>
              </div>
              <div>
                <div className="font-mono text-[8.5px] uppercase tracking-[0.18em] text-faint">联系</div>
                <div className="mt-3 space-y-2 text-[11px] text-muted">
                  <a href="mailto:support@nexus.arena" className="flex items-center gap-1.5 transition hover:text-ink"><Mail className="h-3 w-3" /> support@nexus.arena</a>
                  <span className="flex items-center gap-1.5"><MapPin className="h-3 w-3" /> 上海 · 徐汇</span>
                  <span className="flex items-center gap-1.5 text-faint"><ShieldCheck className="h-3 w-3" /> 高校合作 / 赛事共建</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3 pt-6 text-[9px] text-faint sm:flex-row sm:items-center sm:justify-between">
            <span className="font-mono uppercase tracking-[0.14em]">© 2026 NEXUS Competition OS. All rights reserved.</span>
            <div className="flex items-center gap-3">
              <span className="font-mono uppercase tracking-[0.12em]">Prototype · Simulated data · No real authentication</span>
              <ThemeToggle compact />
            </div>
          </div>
        </div>
      </footer>

      <Modal
        open={Boolean(legal)}
        onClose={() => setLegal(null)}
        size="md"
        title={legal ? legalCopy[legal].title : ''}
        description="NEXUS 2.0 原型说明"
        footer={<Button variant="primary" onClick={() => setLegal(null)}>我已了解</Button>}
      >
        <div className="space-y-3 text-[12px] leading-6 text-muted">
          {legal && legalCopy[legal].body.map((p) => <p key={p}>{p}</p>)}
        </div>
      </Modal>

      <ToastHost />
    </div>
  )
}