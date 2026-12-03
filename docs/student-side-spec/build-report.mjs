import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const DIR = path.dirname(fileURLToPath(import.meta.url))
const OUT = path.resolve(DIR, '..', '..', '学生端一期功能清单与改造方案.html')
const html = fs.readFileSync(path.join(DIR, 'report.template.html'), 'utf8')

const left = html.match(/\{\{IMG_[A-Z]+\}\}/g)
if (left) throw new Error(`未替换的图片占位符: ${left.join(', ')}`)

fs.writeFileSync(OUT, html)
console.log(`written: ${OUT}`)
console.log(`size: ${(Buffer.byteLength(html) / 1024 / 1024).toFixed(2)} MB`)
