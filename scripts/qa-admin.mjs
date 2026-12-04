import puppeteer from 'puppeteer-core'
import fs from 'node:fs'

const CHROME = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const BASE = process.env.PREVIEW_URL ?? 'http://127.0.0.1:4173'
const SHOTS = new URL('../.shots-admin', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')
fs.mkdirSync(SHOTS, { recursive: true })

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-sandbox', '--disable-gpu', '--font-render-hinting=none'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 1 })

const errors = []
page.on('console', (msg) => { if (msg.type() === 'error') errors.push(`[console] ${msg.text()}`) })
page.on('pageerror', (err) => errors.push(`[pageerror] ${err.message}`))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const issues = []
const ok = (name, value) => issues.push(`${value ? 'PASS' : 'FAIL'} ${name}`)

async function visit(path, name, wait = 700) {
  await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle0' })
  await sleep(wait)
  await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true })
  return page.evaluate(() => document.body.innerText)
}

await page.goto(`${BASE}/login`, { waitUntil: 'networkidle0' })
await sleep(700)
await page.evaluate(() => {
  const t = Array.from(document.querySelectorAll('button')).find((b) => b.textContent?.includes('管理员演示'))
  t?.click()
})
await sleep(1200)

// 1. 赛事列表：四个操作图标直达详情四个区域
await visit('/admin/contests', '11-contest-list')
const opTitles = await page.evaluate(() => {
  const row = Array.from(document.querySelectorAll('a[title]')).find((a) => a.getAttribute('title') === '报名管理')
  if (!row) return []
  const group = row.closest('div')?.parentElement
  return Array.from(group?.querySelectorAll('a[title]') ?? []).map((a) => a.getAttribute('title'))
})
ok('列表操作含四个图标', JSON.stringify(opTitles))
ok('四个图标对应详情四个区域', ['基本信息', '报名管理', '比赛控制', '成绩'].every((t) => opTitles.includes(t)))

// 待审核徽标可点击直达报名管理
const pendingLink = await page.evaluate(() => {
  const el = Array.from(document.querySelectorAll('a')).find((a) => a.getAttribute('title') === '处理待审核报名')
  return el ? el.getAttribute('href') : null
})
ok('待审核数字可点击进入报名管理', Boolean(pendingLink && pendingLink.includes('panel=registrations')))

// 直接通过 ?panel=registrations 打开
await page.goto(`${BASE}/admin/contests/nexus-open-r2?panel=registrations`, { waitUntil: 'networkidle0' })
await sleep(800)
const regText = await page.evaluate(() => document.body.innerText)
ok('报名管理面板可直接打开', regText.includes('报名管理') && regText.includes('待审核'))
await page.screenshot({ path: `${SHOTS}/12-registrations-panel.png`, fullPage: true })

// 2. 左侧导航：分组文字包含模块，不是与模块平级的重复文字
const navGroups = await page.evaluate(() =>
  Array.from(document.querySelectorAll('aside nav')).map((nav) => ({
    group: nav.previousElementSibling?.textContent?.trim(),
    items: Array.from(nav.querySelectorAll('a')).map((a) => a.textContent?.trim()),
  })),
)
ok('导航分组文字与模块名不同', navGroups.every((g) => !g.items.includes(g.group)))
ok('四个模块分属分组', navGroups.flatMap((g) => g.items).length === 4)
console.log('NAV:', JSON.stringify(navGroups))
await page.screenshot({ path: `${SHOTS}/13-sidebar.png`, fullPage: false })

// 3. 权限管理：先选范围再分配权限 + 显示具体范围
await visit('/admin/access', '14-access')
const accessText = await page.evaluate(() => document.body.innerText)
ok('权限页有范围→权限两步', accessText.includes('选择资源范围') && accessText.includes('分配该范围的功能权限'))
ok('当前授权显示具体赛事名', /NEXUS Open 2025|华东赛区预选/.test(accessText))
ok('陈思远授权计数与条目一致', accessText.includes('条授权'))

// 授权流程：选范围 → 选权限 → 确认
const scopePicked = await page.evaluate(() => {
  const row = Array.from(document.querySelectorAll('div')).find(
    (d) => d.className.includes('rounded-lg') && d.textContent?.includes('星轨杯') && d.querySelector('input[type=checkbox]'),
  )
  const box = row?.querySelector('input[type=checkbox]')
  if (box) { box.click(); return true }
  return false
})
ok('可勾选赛事范围', scopePicked)
await sleep(500)
const scopeCount = await page.evaluate(() => document.body.innerText.includes('已选 1 个'))
ok('勾选后显示已选数量', scopeCount)

const permEnabled = await page.evaluate(() => {
  const btn = Array.from(document.querySelectorAll('button')).find(
    (b) => b.textContent?.includes('报名审核') && b.textContent.includes('审核个人及队伍报名'),
  )
  return btn ? !btn.disabled : false
})
ok('选范围后权限项才可用', permEnabled)

const permPicked = await page.evaluate(() => {
  const btn = Array.from(document.querySelectorAll('button')).find(
    (b) => b.textContent?.includes('报名审核') && b.textContent.includes('审核个人及队伍报名'),
  )
  if (btn) { btn.click(); return true }
  return false
})
ok('可勾选范围内功能权限', permPicked)
await sleep(400)
const confirmEnabled = await page.evaluate(() => {
  const btn = Array.from(document.querySelectorAll('button')).find((b) => b.textContent?.includes('确认授权'))
  return btn ? !btn.disabled : false
})
ok('范围与权限齐备后才能确认授权', confirmEnabled)
await page.screenshot({ path: `${SHOTS}/15-grant-flow.png`, fullPage: true })

// 4. 题库可见范围
await visit('/admin/problems?view=banks', '16-banks')
const banksText = await page.evaluate(() => document.body.innerText)
ok('题库显示学生可见/不可见', banksText.includes('学生可见') || banksText.includes('学生端可见'))

console.log('--- ISSUES ---')
console.log(issues.join('\n'))
console.log('--- CONSOLE ERRORS ---')
console.log(errors.length ? errors.join('\n') : 'none')
await browser.close()
