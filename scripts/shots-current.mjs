import puppeteer from 'puppeteer-core'
import fs from 'node:fs'

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const BASE = 'http://127.0.0.1:5173'
const OUT = 'D:/竞赛平台/.shots/current'
fs.mkdirSync(OUT, { recursive: true })

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--disable-gpu'] })
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 960 })
const errors = []
page.on('console', (m) => { if (m.type() === 'error') errors.push(`[console] ${m.text()}`) })
page.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`))

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
async function shot(name) { await page.screenshot({ path: `${OUT}/${name}.png` }) }

async function setTheme(theme) {
  await page.evaluate((t) => { localStorage.setItem('nexus.theme', t); document.documentElement.dataset.theme = t }, theme)
  await sleep(400)
}

await page.goto(BASE + '/login', { waitUntil: 'networkidle0' })
await page.evaluate(() => {
  localStorage.clear()
  localStorage.setItem('nexus.auth', '1')
  localStorage.setItem('nexus.role', 'player')
  localStorage.setItem('nexus.theme', 'dark')
  localStorage.setItem('nexus.name', '林知远')
  localStorage.setItem('nexus.handle', 'nova')
})
await sleep(300)

const pages = [
  ['contests', '/contests'],
  ['rankings', '/rankings'],
  ['profile', '/profile'],
  ['copilot', '/copilot'],
]

for (const theme of ['dark', 'light']) {
  await setTheme(theme)
  for (const [name, path] of pages) {
    await page.goto(BASE + path, { waitUntil: 'networkidle0' })
    await sleep(500)
    await shot(`${name}-${theme}`)
  }
}

// open assistant drawer (dark + light)
for (const theme of ['dark', 'light']) {
  await setTheme(theme)
  await page.goto(BASE + '/contests', { waitUntil: 'networkidle0' })
  await sleep(500)
  // click the assistant launcher
  const clicked = await page.evaluate(() => {
    const btn = document.querySelector('.assistant-launch, .pilot-mobile, button[aria-label="打开 NEXUS 助手"]')
    if (btn) { btn.click(); return true }
    return false
  })
  await sleep(700)
  await shot(`assistant-${theme}-${clicked ? 'open' : 'missing'}`)
}

console.log('errors:', JSON.stringify(errors, null, 2))
await browser.close()
console.log('DONE')
