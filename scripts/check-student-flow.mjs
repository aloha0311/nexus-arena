import puppeteer from 'puppeteer-core'

const base = process.env.BASE_URL ?? 'http://127.0.0.1:5173'
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--no-sandbox'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 900 })
const errors = []
page.on('pageerror', (error) => errors.push(error.message))

async function clickText(text, selector = 'button') {
  const handles = await page.$$(selector)
  for (const handle of handles) {
    if ((await handle.evaluate((node) => node.textContent ?? '')).includes(text)) {
      await handle.click()
      return
    }
  }
  throw new Error(`找不到按钮：${text}`)
}

function assert(value, message) {
  if (!value) throw new Error(message)
}

try {
  await page.goto(`${base}/login`, { waitUntil: 'networkidle0' })
  await clickText('选手演示账号')
  await page.waitForFunction(() => location.pathname === '/dashboard')
  await page.click('button[aria-label="账户菜单"]')
  await clickText('显示设置')
  await clickText('放大', '[role="dialog"] button')
  assert(await page.evaluate(() => localStorage.getItem('nexus.student-scale.v1') === '1.1'), '界面大小未保存')
  await page.click('[role="dialog"] input[type="checkbox"]')
  assert(await page.evaluate(() => localStorage.getItem('nexus.student-reduced-motion.v1') === 'true'), '减少动画未保存')
  await page.click('[role="dialog"] button[aria-label="关闭"]')

  await page.click('button[aria-label="账户菜单"]')
  await clickText('重置演示数据')
  await page.click('aside a[href="/training"]')
  await page.waitForFunction(() => location.pathname === '/training')
  assert((await page.$eval('main', (node) => node.textContent)).includes('选择你的第一条学习计划'), '重置后未出现新用户选计划界面')
  await clickText('开始这条路线')
  await page.waitForSelector('#training-plan-top')
  assert((await page.$eval('#training-plan-top', (node) => node.textContent)).includes('算法入门 · 第 1 周'), '入门路线未开始')

  await page.click('aside a[href="/contests"]')
  await page.waitForSelector('a[href="/contests/campus-team-open"]')
  await page.click('a[href="/contests/campus-team-open"]')
  await page.waitForFunction(() => location.pathname === '/contests/campus-team-open')
  await clickText('去组队')
  await page.waitForFunction(() => location.pathname === '/my-teams')
  assert(page.url().includes('contest=campus-team-open'), '组队页没有继承赛事上下文')
  assert((await page.$eval('main', (node) => node.textContent)).includes('算法研习社'), '组队广场缺少可加入的公开队伍')
  await clickText('创建队伍')
  await page.type('[role="dialog"] input[placeholder="例如：交大夜航"]', '初学者小队')
  await page.select('[role="dialog"] select:nth-of-type(2)', 'private').catch(async () => {
    const selects = await page.$$('[role="dialog"] select')
    await selects[1].select('private')
  })
  await page.type('[role="dialog"] input[placeholder="例如：王老师"]', '王老师')
  await clickText('创建队伍', '[role="dialog"] button')
  await page.waitForFunction(() => location.search.includes('view=mine'))
  const teamText = await page.$eval('main', (node) => node.textContent)
  assert(teamText.includes('初学者小队') && teamText.includes('私有') && teamText.includes('王老师'), '私有队伍或指导老师未保存')
  await clickText('组队广场')
  const squareText = await page.$eval('main', (node) => node.textContent)
  assert(!squareText.includes('初学者小队'), '私有队伍错误地公开展示')

  await page.click('aside a[href="/rankings"]')
  await page.waitForFunction(() => location.pathname === '/rankings')
  const rankingText = await page.$eval('main', (node) => node.textContent)
  assert(rankingText.includes('网安大学') && rankingText.includes('华中科技大学'), '榜首示例学校未更新')
  assert(errors.length === 0, `页面错误：${errors.join('; ')}`)
  console.log('PASS 学生端显示设置、新用户学习计划、团队赛组队、公私有队伍、排行榜')
} finally {
  await browser.close()
}
