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
await page.setViewport({ width: 1280, height: 1000, deviceScaleFactor: 1 })
await page.goto(pathToFileURL(FILE).href, { waitUntil: 'networkidle0' })
await page.evaluate(() => document.fonts.ready)
await page.evaluate(async () => {
  const step = 900
  for (let y = 0; y < document.body.scrollHeight; y += step) {
    window.scrollTo(0, y)
    await new Promise((r) => setTimeout(r, 40))
  }
  window.scrollTo(0, 0)
})
await page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0), { timeout: 15000 })

const info = await page.evaluate(() => {
  const imgs = [...document.images]
  return {
    title: document.title,
    height: document.documentElement.scrollHeight,
    images: imgs.length,
    broken: imgs.filter((i) => !i.complete || !i.naturalWidth).length,
    sections: ['s1', 's2', 's3', 's4', 's5', 's6'].map((id) => {
      const el = document.getElementById(id)
      return { id, height: el ? Math.round(el.getBoundingClientRect().height) : null }
    }),
    tocMissing: [...document.querySelectorAll('.toc a[href^="#"]')]
      .map((a) => a.getAttribute('href').slice(1))
      .filter((id) => !document.getElementById(id)),
    duplicates: [...document.querySelectorAll('[id]')]
      .map((el) => el.id)
      .filter((id, i, all) => all.indexOf(id) !== i),
    footer: document.querySelector('.footer')?.innerText.replace(/\s+/g, ' ').trim(),
  }
})
console.log(JSON.stringify(info, null, 2))

await page.screenshot({ path: path.join(OUT, 'cover.jpg'), type: 'jpeg', quality: 90 })
for (const id of ['s5', 's6']) {
  const el = await page.$(`#${id}`)
  await el.screenshot({ path: path.join(OUT, `${id}.jpg`), type: 'jpeg', quality: 90 })
}
await browser.close()
