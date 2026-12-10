import fs from 'node:fs'
import puppeteer from 'puppeteer-core'

const base = process.argv[2] ?? process.env.BASE_URL ?? 'http://127.0.0.1:5173'
fs.mkdirSync('.shots', { recursive: true })
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--no-sandbox'],
})
const page = await browser.newPage()
const errors = []
page.on('pageerror', (error) => errors.push(error.message))
await page.setViewport({ width: 1440, height: 900 })
await page.evaluateOnNewDocument(() => {
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: {
      writeText: async (value) => { window.__copiedText = value },
      readText: async () => window.__copiedText ?? '',
    },
  })
})

function assert(value, message) {
  if (!value) throw new Error(message)
}

async function clickText(text, selector = 'button') {
  for (const handle of await page.$$(selector)) {
    const value = await handle.evaluate((node) => node.textContent?.replace(/\s+/g, ' ').trim() ?? '')
    if (value === text || value.startsWith(text)) {
      await handle.click()
      return
    }
  }
  throw new Error(`找不到按钮：${text}`)
}

async function navigate(path) {
  await page.evaluate((nextPath) => {
    history.pushState({}, '', nextPath)
    window.dispatchEvent(new PopStateEvent('popstate'))
  }, path)
  await page.waitForFunction((expected) => location.pathname === expected, {}, path.split('?')[0])
  await page.waitForSelector('main#main-content')
  await new Promise((resolve) => setTimeout(resolve, 800))
}

async function forumTab(label) {
  await clickText(label, '[role="tablist"][aria-label="论坛内容"] button')
  await page.waitForFunction((expected) => {
    const action = expected === '题解' ? '发布题解' : '发起讨论'
    return [...document.querySelectorAll('button')].some((button) => button.textContent?.includes(action))
  }, {}, label)
}

async function post(title, body) {
  await page.type('form input', title)
  await page.type('form textarea', body)
  await clickText('发布', 'form button')
  await page.waitForFunction((expected) => document.body.innerText.includes(expected), {}, title)
}

try {
  await page.goto(`${base}/login`, { waitUntil: 'networkidle0' })
  await clickText('选手演示账号')
  await page.waitForFunction(() => location.pathname === '/dashboard')
  await new Promise((resolve) => setTimeout(resolve, 800))

  await navigate('/problems')
  await page.waitForSelector('select[aria-label="选择练习方向"]')
  await page.select('select[aria-label="选择练习方向"]', '图论')
  assert(await page.evaluate(() => localStorage.getItem('nexus.preferred-direction.v1') === '图论'), '练习方向未保存')
  assert((await page.$eval('main', (node) => node.textContent)).includes('方向推荐'), '题库缺少方向推荐')
  assert((await page.$eval('main', (node) => node.textContent)).includes('最新题目'), '题库缺少最新题目')
  console.log('PASS 方向推荐与最新题目入口')

  await navigate('/problems/1003?forum=1')
  await forumTab('题解')
  assert(await page.$eval('button', () => {
    const button = [...document.querySelectorAll('button')].find((item) => item.textContent?.includes('发布题解'))
    return Boolean(button?.disabled)
  }), '未通过题仍可发布题解')
  await forumTab('讨论')
  await clickText('发起讨论')
  await post('接雨水边界问题', '我尝试用双指针处理边界，希望讨论左右指针相遇时的判断。')
  await navigate('/problems/1009?forum=1')
  assert(!(await page.$eval('body', (node) => node.textContent)).includes('接雨水边界问题'), '论坛帖子串到另一道题')
  await navigate('/problems/1003?forum=1')
  assert((await page.$eval('body', (node) => node.textContent)).includes('接雨水边界问题'), '返回原题后帖子丢失')
  console.log('PASS 未通过限制、讨论发布与单题隔离')

  await navigate('/problems/1001?forum=1')
  await forumTab('题解')
  await clickText('发布题解')
  await post('两数之和哈希思路', '遍历数组时用哈希表记录此前位置，每一步查询目标差值，时间复杂度为线性。')
  console.log('PASS 已通过题发布题解')

  await navigate('/problems/1001')
  await clickText('题目描述', '[role="tablist"] button')
  await page.waitForSelector('button[aria-label="复制完整题目"]')
  await page.click('button[aria-label="复制完整题目"]')
  const copiedProblem = await page.evaluate(() => window.__copiedText ?? '')
  assert(copiedProblem.includes('#1001 两数之和'), '题目复制缺少标题')
  assert(copiedProblem.includes('## 输入格式') && copiedProblem.includes('## 样例 1') && copiedProblem.includes('## 约束条件'), '题目复制缺少题面结构')
  assert(!copiedProblem.includes('提交评测'), '题目复制混入页面按钮文案')
  console.log('PASS 完整题目一键复制')

  await page.click('button[aria-label="复制当前代码"]')
  assert((await page.evaluate(() => window.__copiedText ?? '')).length > 0, '当前代码未复制')
  await clickText('提交评测')
  await page.waitForFunction(() => {
    const rows = JSON.parse(localStorage.getItem('nexus.submissions.v1') ?? '[]')
    return rows.some((row) => row.problemId === 1001 && row.code)
  }, { timeout: 5000 })
  await clickText('提交记录')
  await clickText('复制记录')
  const copiedRecord = await page.evaluate(() => window.__copiedText ?? '')
  assert(copiedRecord.includes('评测结果：') && copiedRecord.includes('提交代码：'), '提交记录未包含结果和代码')
  await clickText('复制代码')
  const copiedCode = await page.evaluate(() => window.__copiedText ?? '')
  assert(copiedCode.length > 0 && !copiedCode.includes('评测结果：'), '单独复制代码失败')
  console.log('PASS 当前代码、提交快照和评测记录复制')

  const scoring = await page.evaluate(async () => {
    const { scoreContestSubmissions } = await import('/src/lib/score.ts')
    const startAt = 1_000_000
    const contest = { id: 'feature-check', problemIds: [1], format: 'icpc', startAt, scoring: { penaltyMinutes: 20 } }
    const submissions = [
      { id: 'wrong', contestId: contest.id, problemId: 1, status: 'Wrong Answer', timestamp: startAt + 60_000 },
      { id: 'accepted', contestId: contest.id, problemId: 1, status: 'Accepted', timestamp: startAt + 300_000 },
      { id: 'later', contestId: contest.id, problemId: 1, status: 'Wrong Answer', timestamp: startAt + 360_000 },
    ]
    return {
      acm: scoreContestSubmissions(contest, submissions),
      unlimited: scoreContestSubmissions({ ...contest, format: 'unlimited' }, submissions),
    }
  })
  assert(scoring.acm.solved === 1 && scoring.acm.penalty === 25, 'ACM 罚时不正确')
  assert(scoring.unlimited.solved === 1 && scoring.unlimited.penalty === 0, '无限提交不应罚时')
  console.log('PASS ACM 与无限提交计分')

  await navigate('/problems/1001?forum=1')
  await page.reload({ waitUntil: 'networkidle0' })
  await page.waitForSelector('[role="tablist"][aria-label="论坛内容"]')
  await clickText('题解', '[role="tablist"][aria-label="论坛内容"] button')
  await page.waitForFunction(() => document.body.innerText.includes('两数之和哈希思路'))
  assert((await page.$eval('body', (node) => node.textContent)).includes('两数之和哈希思路'), '题解刷新后丢失')
  await page.setViewport({ width: 390, height: 844 })
  await page.screenshot({ path: '.shots/new-features-forum-mobile.png' })
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), '移动端论坛横向溢出')
  console.log('PASS 题解刷新保留与移动端宽度')

  await page.addScriptTag({ path: 'docs/vendor/mermaid-11.4.1.min.js' })
  const document = fs.readFileSync('docs/学生端整体说明与功能闭环.md', 'utf8')
  const diagrams = [...document.matchAll(/```mermaid\r?\n([\s\S]*?)\r?\n```/g)].map((match) => match[1])
  const results = await page.evaluate(async (sources) => {
    window.mermaid.initialize({ startOnLoad: false })
    const failures = []
    for (let index = 0; index < sources.length; index += 1) {
      try { await window.mermaid.parse(sources[index]) }
      catch (error) { failures.push(`${index + 1}: ${error.message}`) }
    }
    return failures
  }, diagrams)
  assert(results.length === 0, `流程图解析失败：${results.join('; ')}`)
  assert(errors.length === 0, `页面运行错误：${errors.join('; ')}`)
  console.log(`PASS ${diagrams.length} 张业务流程图`)
} finally {
  await browser.close()
}
