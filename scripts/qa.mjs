import puppeteer from 'puppeteer-core'
import fs from 'node:fs'

const CHROME = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const BASE = process.env.PREVIEW_URL ?? 'http://127.0.0.1:4173'
const SHOTS = new URL('../.shots', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')
fs.mkdirSync(SHOTS, { recursive: true })

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-sandbox', '--disable-gpu', '--font-render-hinting=none'],
})

const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 1 })

const consoleErrors = []
page.on('console', (msg) => {
  if (msg.type() === 'error') consoleErrors.push(`[console] ${msg.text()}`)
})
page.on('pageerror', (err) => consoleErrors.push(`[pageerror] ${err.message}`))

const issues = []
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function clickText(text, { exact = false, selector = 'button, a' } = {}) {
  for (const handle of await page.$$(selector)) {
    const value = await handle.evaluate((el) => el.textContent?.replace(/\s+/g, ' ').trim() ?? '')
    if (exact ? value === text : value.includes(text)) {
      await handle.click()
      return true
    }
  }
  return false
}

async function check(name, fn) {
  try {
    await fn()
    console.log(`PASS ${name}`)
  } catch (error) {
    issues.push(`${name}: ${error.message}`)
    console.log(`FAIL ${name} — ${error.message}`)
  }
}

async function shot(name) {
  await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: false })
}

async function loginDemo(role = 'admin') {
  await page.goto(BASE + '/login', { waitUntil: 'networkidle0' })
  await sleep(600)
  const label = role === 'admin' ? '管理员演示' : '选手演示账号'
  const ok = await clickText(label)
  if (!ok) throw new Error(`demo login button missing: ${label}`)
  await sleep(1200)
  if (!page.url().includes('/dashboard')) throw new Error(`login did not reach dashboard: ${page.url()}`)
}

async function logout() {
  const menu = await page.$('button[aria-label="账户菜单"]')
  if (!menu) throw new Error('account menu missing')
  await menu.click()
  await sleep(300)
  const ok = await clickText('退出登录', { exact: true })
  if (!ok) throw new Error('logout item missing')
  await sleep(700)
}

async function setTheme(theme) {
  const label = theme === 'light' ? '切换到亮色主题' : '切换到暗色主题'
  const btn = await page.$(`button[aria-label="${label}"]`)
  if (!btn) throw new Error(`theme toggle missing for ${theme}`)
  await btn.click()
  await sleep(600)
  const current = await page.evaluate(() => document.documentElement.dataset.theme)
  if (current !== theme) throw new Error(`theme is ${current}, expected ${theme}`)
}

// ---------------------------------------------------------------- marketing + auth
await check('brand homepage loads with editorial hero', async () => {
  await page.goto(BASE + '/', { waitUntil: 'networkidle0' })
  await sleep(2200)
  const text = await page.evaluate(() => document.body.innerText)
  if (!text.includes('CODE.') || !text.includes('COMPETE.') || !text.includes('CONQUER.')) throw new Error('hero headline missing')
  if (!text.includes('本季赛事，视野之内')) throw new Error('arena section missing')
  if (!text.includes('不是聊天窗口')) throw new Error('AI section missing')
  if (!text.includes('一所学校的荣誉')) throw new Error('campus section missing')
  await shot('v2-qa-marketing')
})

await check('unauthenticated app redirects to login', async () => {
  await page.goto(BASE + '/dashboard', { waitUntil: 'networkidle0' })
  await sleep(700)
  if (!page.url().includes('/login?redirect=')) throw new Error(`expected login redirect, got ${page.url()}`)
  const text = await page.evaluate(() => document.body.innerText)
  if (!text.includes('进入 NEXUS') || !text.includes('Mock Auth')) throw new Error('login page content missing')
  await shot('v2-qa-login')
})

await check('login form validation and demo admin login', async () => {
  const submit = await clickText('登录并进入工作台')
  if (!submit) throw new Error('login submit missing')
  await sleep(400)
  const text = await page.evaluate(() => document.body.innerText)
  if (!text.includes('请输入有效的邮箱地址')) throw new Error('inline validation missing')
  const demo = await clickText('管理员演示')
  if (!demo) throw new Error('admin demo missing')
  await sleep(1200)
  if (!page.url().includes('/dashboard')) throw new Error('admin demo did not log in')
  if (!(await page.evaluate(() => document.body.innerText)).includes('首页 Dashboard')) throw new Error('dashboard content missing')
})

await check('dark/light theme switch works', async () => {
  await setTheme('light')
  await shot('v2-qa-dashboard-light')
  await setTheme('dark')
})

await check('admin workspace opens for admin role', async () => {
  await page.goto(BASE + '/admin', { waitUntil: 'networkidle0' })
  await sleep(900)
  const text = await page.evaluate(() => document.body.innerText)
  if (!text.includes('数据总览') || !text.includes('PLATFORM PULSE')) throw new Error('admin overview missing')
  await shot('v2-qa-admin')
})

// ---------------------------------------------------------------- contest + arena
await check('contest hall has featured arena and archive table', async () => {
  await page.goto(BASE + '/contests', { waitUntil: 'networkidle0' })
  await sleep(1200)
  const text = await page.evaluate(() => document.body.innerText)
  if (!text.includes('FEATURED ARENA')) throw new Error('featured banner missing')
  if (!text.includes('历史赛事')) throw new Error('archive table missing')
  await shot('v2-qa-contests')
})

await check('registration then arena entry', async () => {
  await page.goto(BASE + '/contests/nexus-open-r2?register=1', { waitUntil: 'networkidle0' })
  await sleep(800)
  if (!(await page.evaluate(() => document.body.innerText)).includes('确认报名')) throw new Error('register modal missing')
  if (!(await clickText('确认报名', { exact: true }))) throw new Error('confirm registration missing')
  await sleep(900)
  if (!(await clickText('进入竞赛工作台'))) throw new Error('arena CTA missing')
  await sleep(1000)
  const text = await page.evaluate(() => document.body.innerText)
  if (!text.includes('赛事题目') || !text.includes('剩余')) throw new Error('arena missing')
  if (!text.includes('AI 已禁用')) throw new Error('contest AI restriction missing')
  await shot('v2-qa-arena')
})

// ---------------------------------------------------------------- workspace
await check('workspace runs and submits with simulated judge', async () => {
  await page.goto(BASE + '/problems/1013', { waitUntil: 'networkidle0' })
  await sleep(700)
  if (!(await clickText('运行', { exact: true }))) throw new Error('run button missing')
  await sleep(1000)
  if (!(await page.evaluate(() => document.body.innerText)).includes('PROCESS EXITED 0')) throw new Error('run result missing')
  if (!(await clickText('提交', { exact: true }))) throw new Error('submit button missing')
  await sleep(2800)
  const text = await page.evaluate(() => document.body.innerText)
  if (!/通过|答案错误|超出时间限制|运行错误|编译错误/.test(text)) throw new Error('judge result missing')
  await shot('v2-qa-workspace')
})

// ---------------------------------------------------------------- AI
await check('AI copilot history, thinking and reply', async () => {
  await page.goto(BASE + '/copilot', { waitUntil: 'networkidle0' })
  await sleep(800)
  if (!(await clickText('单调栈 · 每日温度'))) throw new Error('history thread missing')
  await sleep(700)
  if (!(await page.evaluate(() => document.body.innerText)).includes('O(n)')) throw new Error('history reply missing')
  const input = await page.$('textarea[placeholder*="向"]')
  if (!input) throw new Error('composer textarea missing')
  await input.type('再具体一点，但不要给代码')
  await page.keyboard.press('Enter')
  await sleep(300)
  if (!(await page.evaluate(() => document.body.innerText)).includes('正在分析题目上下文')) throw new Error('thinking animation missing')
  await sleep(4000)
  const text = await page.evaluate(() => document.body.innerText)
  if (!text.includes('第 1 层提示') && !text.includes('提示')) throw new Error('AI reply missing')
  await shot('v2-qa-copilot')
})

await check('AI drawer works inside workspace', async () => {
  await page.goto(BASE + '/problems/1003', { waitUntil: 'networkidle0' })
  await sleep(700)
  if (!(await clickText('AI 助手'))) throw new Error('AI drawer trigger missing')
  await sleep(500)
  if (!(await clickText('分层提示'))) throw new Error('hint action missing')
  await sleep(280)
  if (!(await page.evaluate(() => document.body.innerText)).includes('正在读取题目上下文')) throw new Error('drawer thinking missing')
  await sleep(2800)
  if (!(await page.evaluate(() => document.body.innerText)).includes('第 1 层提示')) throw new Error('drawer reply missing')
  await shot('v2-qa-ai-drawer')
})

// ---------------------------------------------------------------- admin flows
await check('admin creates a contest and sees it in contest hall', async () => {
  await page.goto(BASE + '/admin/contests', { waitUntil: 'networkidle0' })
  await sleep(700)
  if (!(await clickText('创建赛事'))) throw new Error('create contest missing')
  await sleep(600)
  await page.type('input[placeholder="例如：NEXUS 秋季公开赛 · Round 1"]', 'QA 自动化测试赛', { delay: 30 })
  await sleep(200)
  await page.evaluate(() => document.querySelector('[role="dialog"] input[type=checkbox]')?.click())
  await sleep(300)
  if (!(await clickText('发布赛事', { exact: true }))) throw new Error('publish missing')
  await sleep(1000)
  if (!(await page.evaluate(() => document.body.innerText)).includes('赛事已创建')) throw new Error('create toast missing')
  if (!(await clickText('选手端', { exact: true }))) throw new Error('back to player missing')
  await sleep(800)
  if (!(await clickText('竞赛中心', { selector: 'a' }))) throw new Error('contest nav missing')
  await sleep(900)
  if (!(await page.evaluate(() => document.body.innerText)).includes('自动化测试赛')) throw new Error('new contest not in hall')
  await shot('v2-qa-contest-created')
})

await check('admin edits a contest', async () => {
  await page.goto(BASE + '/admin/contests', { waitUntil: 'networkidle0' })
  await sleep(700)
  const edit = await page.$('button[title="编辑赛事"]')
  if (!edit) throw new Error('edit button missing')
  await edit.click()
  await sleep(700)
  if (!(await page.evaluate(() => document.body.innerText)).includes('编辑赛事')) throw new Error('edit modal missing')
  if (!(await clickText('保存修改', { exact: true }))) throw new Error('save edit missing')
  await sleep(800)
  if (!(await page.evaluate(() => document.body.innerText)).includes('赛事已更新')) throw new Error('edit toast missing')
})

await check('judge monitor is live', async () => {
  await page.goto(BASE + '/admin/judge', { waitUntil: 'networkidle0' })
  await sleep(2600)
  const text = await page.evaluate(() => document.body.innerText)
  if (!text.includes('判题任务监控') || !text.includes('nexus-judge-01')) throw new Error('judge monitor missing')
  await shot('v2-qa-judge')
})

await check('AI author generates and saves a draft', async () => {
  await page.goto(BASE + '/admin/ai-author', { waitUntil: 'networkidle0' })
  await sleep(700)
  if (!(await clickText('生成题目草稿'))) throw new Error('generate missing')
  await sleep(6000)
  const text = await page.evaluate(() => document.body.innerText)
  if (!text.includes('出题草稿') || !text.includes('最小瓶颈路径')) throw new Error('generated draft missing')
  if (!(await clickText('保存为题目草稿', { exact: true }))) throw new Error('save draft missing')
  await sleep(1000)
  if (!page.url().includes('/admin/problems')) throw new Error('did not navigate to problem admin')
})

await check('settings save feedback', async () => {
  await page.goto(BASE + '/admin/settings', { waitUntil: 'networkidle0' })
  await sleep(600)
  if (!(await clickText('保存设置', { exact: true }))) throw new Error('save settings missing')
  await sleep(700)
  if (!(await page.evaluate(() => document.body.innerText)).includes('设置已保存')) throw new Error('settings toast missing')
})

// ---------------------------------------------------------------- palette + permissions
await check('command palette keyboard navigation', async () => {
  await page.goto(BASE + '/dashboard', { waitUntil: 'networkidle0' })
  await sleep(500)
  await page.keyboard.down('Control')
  await page.keyboard.press('KeyK')
  await page.keyboard.up('Control')
  await sleep(400)
  const placeholder = await page.evaluate(() => document.querySelector('input[placeholder*="搜索赛事"]')?.getAttribute('placeholder') ?? '')
  if (!placeholder.includes('搜索赛事')) throw new Error('palette did not open')
  await page.keyboard.type('接雨水')
  await sleep(500)
  await page.keyboard.press('Enter')
  await sleep(800)
  if (!page.url().includes('/problems/1003')) throw new Error(`palette navigation failed: ${page.url()}`)
  await shot('v2-qa-palette')
})

await check('player role is blocked from admin workspace', async () => {
  await page.evaluate(() => localStorage.setItem('nexus.role', 'player'))
  await page.goto(BASE + '/admin', { waitUntil: 'networkidle0' })
  await sleep(800)
  const text = await page.evaluate(() => document.body.innerText)
  if (!text.includes('需要管理员权限')) throw new Error('admin permission gate missing')
  await shot('v2-qa-admin-gate')
  if (!(await clickText('切换管理员演示'))) throw new Error('admin switch missing')
  await sleep(1000)
  if (!page.url().includes('/admin')) throw new Error('did not return to admin')
})

// ---------------------------------------------------------------- mobile
await check('mobile layouts have no horizontal overflow', async () => {
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 })
  for (const [path, name] of [['/dashboard', 'v2-qa-mobile-dashboard'], ['/contests', 'v2-qa-mobile-contests'], ['/problems/1013', 'v2-qa-mobile-workspace'], ['/admin', 'v2-qa-mobile-admin']]) {
    await page.goto(BASE + path, { waitUntil: 'networkidle0' })
    await sleep(900)
    const dims = await page.evaluate(() => ({ w: document.documentElement.scrollWidth, v: window.innerWidth }))
    if (dims.w > dims.v + 1) throw new Error(`${path} overflow ${dims.w} > ${dims.v}`)
    await shot(name)
  }
  await page.goto(BASE + '/', { waitUntil: 'networkidle0' })
  await sleep(1500)
  const dims = await page.evaluate(() => ({ w: document.documentElement.scrollWidth, v: window.innerWidth }))
  if (dims.w > dims.v + 1) throw new Error(`marketing overflow ${dims.w} > ${dims.v}`)
  await shot('v2-qa-mobile-marketing')
})

// ---------------------------------------------------------------- routes smoke
await check('all routes render without crashes', async () => {
  await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 1 })
  const routes = [
    '/', '/login', '/dashboard', '/contests', '/contests/nexus-open-r2', '/contests/nexus-open-r2/arena',
    '/problems', '/problems/1003', '/training', '/copilot', '/rankings', '/profile',
    '/admin', '/admin/contests', '/admin/problems', '/admin/bank', '/admin/registrations',
    '/admin/judge', '/admin/users', '/admin/orgs', '/admin/ai-author', '/admin/logs',
    '/admin/settings', '/not-a-real-route',
  ]
  const failures = []
  for (const route of routes) {
    await page.goto(BASE + route, { waitUntil: 'domcontentloaded' })
    await sleep(550)
    const length = await page.evaluate(() => document.body.innerText.trim().length)
    if (length < 50) failures.push(`${route} (text ${length})`)
  }
  if (failures.length) throw new Error(`blank routes: ${failures.join(', ')}`)
})

await check('logout, route guard, and light login theme', async () => {
  await page.goto(BASE + '/dashboard', { waitUntil: 'networkidle0' })
  await sleep(700)
  await logout()
  if (page.url() !== BASE + '/') throw new Error(`logout did not return to marketing: ${page.url()}`)
  await page.goto(BASE + '/dashboard', { waitUntil: 'networkidle0' })
  await sleep(600)
  if (!page.url().includes('/login?redirect=')) throw new Error('guard not restored after logout')
  await setTheme('light')
  await shot('v2-qa-login-light')
  const text = await page.evaluate(() => document.body.innerText)
  if (!text.includes('进入 NEXUS')) throw new Error('light login content missing')
  await setTheme('dark')
})

await browser.close()

console.log('\n--- console errors ---')
if (consoleErrors.length === 0) console.log('none')
else consoleErrors.slice(0, 30).forEach((e) => console.log(e))

console.log('\n--- issues ---')
if (issues.length === 0) console.log('none')
else issues.forEach((e) => console.log(e))

fs.writeFileSync(`${SHOTS}/v2-qa-report.json`, JSON.stringify({ issues, consoleErrors }, null, 2))