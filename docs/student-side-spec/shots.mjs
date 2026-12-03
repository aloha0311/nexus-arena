import puppeteer from 'puppeteer-core'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const DIR = path.dirname(fileURLToPath(import.meta.url))
const OUT = path.join(DIR, 'assets')
fs.mkdirSync(OUT, { recursive: true })

const CHROME = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const pages = ['guest', 'dashboard', 'contests', 'detail', 'arena', 'problems', 'training', 'profile']

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-sandbox', '--disable-gpu', '--font-render-hinting=none', '--allow-file-access-from-files'],
})

for (const name of pages) {
  const page = await browser.newPage()
  await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 2 })
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()) })
  const url = pathToFileURL(path.join(DIR, 'mockups', `${name}.html`)).href
  await page.goto(url, { waitUntil: 'networkidle0' })
  await page.evaluate(() => document.fonts.ready)
  await new Promise((r) => setTimeout(r, 350))
  const height = await page.evaluate(() => {
    const bottoms = [...document.body.children].map((el) => el.getBoundingClientRect().bottom + window.scrollY)
    return Math.ceil(Math.max(...bottoms))
  })
  await page.setViewport({ width: 1440, height, deviceScaleFactor: 2 })
  await new Promise((r) => setTimeout(r, 120))
  await page.screenshot({ path: path.join(OUT, `${name}.jpg`), type: 'jpeg', quality: 92, fullPage: true })
  const size = (fs.statSync(path.join(OUT, `${name}.jpg`)).size / 1024).toFixed(0)
  console.log(`${name}: ${height}px, ${size} KB${errors.length ? ' — errors: ' + errors.join(' | ') : ''}`)
  await page.close()
}

await browser.close()
