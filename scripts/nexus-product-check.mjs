import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createServer } from 'vite'
const server = await createServer({server:{host:'127.0.0.1',port:0,strictPort:true}})
await server.listen()
import puppeteer from 'puppeteer-core'
const browser=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true})
try {
const page=await browser.newPage()
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
fs.mkdirSync('.shots/product',{recursive:true})
await page.setViewport({width:1440,height:960})
const home='http://127.0.0.1:'+server.httpServer.address().port
const click=async(label)=>{await page.waitForFunction(label=>[...(document.querySelector('[role=dialog]') ?? document).querySelectorAll('button,a')].some(e=>e.offsetWidth&&e.textContent.trim()===label&&!e.disabled),{timeout:5000},label);await page.evaluate(label=>[...(document.querySelector('[role=dialog]') ?? document).querySelectorAll('button,a')].find(e=>e.offsetWidth&&e.textContent.trim()===label&&!e.disabled).click(),label)}
const has=(label)=>page.waitForFunction(label=>document.body.innerText.includes(label),{timeout:5000},label)
await page.goto(home)
await click('新生入门赛 →')
await has('面向 2025')
await click('立即报名')
await click('选手演示账号')
await click('确认报名')
await has('查看我的赛程')
console.log('PASS visitor login return')
await page.goto(home+'/contests/univ-east-2025')
await click('去组队')
await has('已有 1/3 人，还差 2 人')
await page.type('input[placeholder="例如：交大夜航"]','测试队')
for(let i=0;i<2;i++){await click('发送邀请');await click('模拟队员接受')}
await click('确认报名')
await has('查看我的赛程')
await click('榜单')
await has('测试队')
await page.locator('summary').filter(el=>el.textContent.includes('测试队')).click()
await has('队员 2 · 队员 3')
console.log('PASS team registration and board')
await click('解释报名规则')
await has('当前引用 · 高校联赛')
await page.click('[aria-label="关闭"]')
await page.click('[aria-label="打开 NEXUS 助手"]')
await has('解释报名规则')
console.log('PASS assistant context and history')
await page.click('[aria-label="关闭"]')
await click('查看我的赛程')
await has('测试队 · 3/3 人')
console.log('PASS team count in my schedule')
await click('高校联赛 · 华东赛区预选')
await page.click('[aria-label="打开 NEXUS 助手"]')
await page.type('[aria-label="提问"]','下次如何计分')
await page.click('[aria-label="关闭"]')
await page.click('[aria-label="打开 NEXUS 助手"]')
assert.equal(await page.$eval('[aria-label="提问"]',e=>e.value),'下次如何计分')
await click('在 Copilot 工作区继续')
await has('解释报名规则')
await page.waitForFunction(()=>[...document.querySelectorAll('textarea')].some(el=>el.value==='下次如何计分'))
console.log('PASS workspace transcript and draft')
await page.goto(home+'/contests/nexus-open-r2')
await has('星轨杯')
assert.equal(await page.$('[aria-label="打开 NEXUS 助手"]'),null)
await click('赛中报名')
await click('确认赛中报名')
await click('进入竞赛工作台')
assert.equal(await page.$('[aria-label="打开 NEXUS 助手"]'),null)
console.log('PASS per-contest disabled in detail and arena')
await page.evaluate(() => localStorage.setItem('nexus.role','admin'))
await page.goto(home+'/admin/settings')
await page.click('[role="switch"][aria-label="启用 AI Copilot"]')
await page.waitForFunction(()=>localStorage.getItem('nexus.aiEnabled')==='0',{timeout:5000})
await page.goto(home+'/contests/univ-east-2025')
if (await page.$('[aria-label="打开 NEXUS 助手"]')) throw new Error('assistant still visible')
if (await page.evaluate(()=>document.body.innerText.includes('解释报名规则'))) throw new Error('context action still visible')
await page.goto(home+'/copilot')
await has('AI 服务已关闭')
await page.evaluate(() => localStorage.setItem('nexus.aiEnabled','1'))
console.log('PASS global disable and direct route')
await page.evaluate(() => sessionStorage.removeItem('nexus.contests.filters'))
for(const width of [1440,390]){
 await page.setViewport({width,height:900})
 await page.goto(home+'/contests')
 await page.waitForSelector('.choice-featured')
 for(const theme of ['light','dark']){
  if(await page.evaluate(()=>document.documentElement.dataset.theme)!==theme){
   await page.click(`button[aria-label="切换到${theme==='light'?'亮':'暗'}色主题"]`)
  }
  await page.waitForFunction(theme=>document.documentElement.dataset.theme===theme,{},theme)
  await page.$eval('.choice-grid',el=>el.scrollIntoView({block:'center'}))
  const metrics=await page.evaluate(()=>{
   const grid=document.querySelector('.choice-grid')
   const cards=[...grid.querySelectorAll('article')]
   const cover=cards[0].querySelector('.contest-art').getBoundingClientRect()
   const button=cards[0].querySelector('button').getBoundingClientRect()
   const helper=document.querySelector('[aria-label="打开 NEXUS 助手"]').getBoundingClientRect()
   return {columns:getComputedStyle(grid).gridTemplateColumns.split(' ').length,
    first:cards[0].offsetWidth,second:cards[1].offsetWidth,ratio:cover.width/cover.height,
    overlap:button.left<helper.right&&button.right>helper.left&&button.top<helper.bottom&&button.bottom>helper.top,
    overflow:document.documentElement.scrollWidth>innerWidth}
  })
  assert.equal(metrics.columns,width===1440?3:1)
  assert.ok(width===390||metrics.first>metrics.second)
  assert.ok(Math.abs(metrics.ratio-2.4)<.04)
  assert.equal(metrics.overflow,false)
  assert.equal(metrics.overlap,false)
  await page.screenshot({path:`.shots/product/${width}-${theme}.png`})
  console.log('PASS',width,theme,metrics)
 }
}
await page.goto(home+'/problems/1003')
await click('代码')
await page.waitForSelector('.pilot-mobile')
await page.click('.pilot-mobile')
await has('当前引用 · 接雨水')
await click('下一层提示')
await has('「接雨水」下一层提示')
await page.screenshot({path:'.shots/product/assistant-mobile.png'})
assert.equal(await page.$eval('.assistant-panel',el=>Math.round(el.getBoundingClientRect().bottom)),900)
await page.click('[aria-label="关闭"]')
await click('提交评测')
console.log('PASS mobile training assistant and submit')
assert.deepEqual(errors,[])
} finally {await browser.close(); await server.close()}




