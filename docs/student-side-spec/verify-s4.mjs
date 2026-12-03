import puppeteer from 'puppeteer-core'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const DIR = path.dirname(fileURLToPath(import.meta.url))
const FILE = path.resolve(DIR, '..', '..', '学生端一期功能清单与改造方案.html')
const OUT = path.join(DIR, 'verify')
const CHROME = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe'

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--font-render-hinting=none', '--allow-file-access-from-files'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1280, height: 1000, deviceScaleFactor: 1.5 })
await page.goto(pathToFileURL(FILE).href, { waitUntil: 'networkidle0' })
await page.addStyleTag({ content: 'html { scroll-behavior: auto !important; }' })
await page.evaluate(() => document.fonts.ready)
const el = await page.$('#s4')
await el.screenshot({ path: path.join(OUT, 's4-after.jpg'), type: 'jpeg', quality: 92 })
await browser.close()
