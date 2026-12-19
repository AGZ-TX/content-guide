// Run after installing Chromium for playwright-core or setting CHROMIUM_PATH.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {fileURLToPath} from 'node:url'

test('Touch, keyboard, motion and checklist state',async t=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
 t.after(()=>browser.close())
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'})
 const errors=[]
 page.on('pageerror',err=>errors.push(err.message))
 page.setDefaultTimeout(5000)
 const origin='https://guide.test/'
 await page.route('**/*',route=>{
  const url=new URL(route.request().url())
  if(url.origin+'/'!==origin)return route.abort()
  const file=url.pathname==='/'?'index.html':url.pathname.slice(1)
  return route.fulfill({path:fileURLToPath(new URL('../'+file,import.meta.url))})
 })
 await page.goto(origin+'#shots')
 const f=page.frameLocator('#guide')
 const el=id=>f.locator('#'+id)
 const tap=id=>el(id).tap()
 await el('roll button').first().waitFor()
 for(const width of [320,390,820,1440]){
  await page.setViewportSize({width,height:844})
  for(const mode of ['refMode','ideas','montage']){
   await tap(mode)
   assert.ok(await el("scenes").evaluate(bar=>[...bar.children].every(b=>b.scrollWidth<=b.clientWidth+1)))
   const positions=await el('roll').evaluate(roll=>[...roll.children].map(b=>{
    b.click()
    return roll.offsetTop
   }))
   assert.equal(new Set(positions).size,1)
   assert.ok(await el('roll').evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  }
 }
 await page.setViewportSize({width:390,height:844})
 await tap('refMode')
 await tap('got')
 assert.equal(await el('roll .captured').count(),1)
 await tap('check')
 await el('shootList').evaluate(d=>d.scrollTop=d.scrollHeight)
 assert.ok(await el('close').evaluate(b=>b.getBoundingClientRect().top>0))
 await tap('close')
 await tap('check')
 await page.keyboard.press('Escape')
 assert.equal(await el('shootList').evaluate(d=>d.open),false)
 await el('photo').focus()
 const before=await el('cue').textContent()
 await page.keyboard.press('ArrowRight')
 assert.notEqual(await el('cue').textContent(),before)
 await page.keyboard.press('ArrowLeft')
 assert.equal(await el('cue').textContent(),before)
 await tap('play')
 await tap('play')
 assert.equal(await el('progress').evaluate(n=>n.getAnimations().length),0)
 await page.emulateMedia({reducedMotion:'reduce'})
 await tap('montage')
 await tap('play')
 assert.equal(await el('progress').evaluate(n=>n.getAnimations().length),0)
 await tap('ideas')
 assert.equal(await el('modes').evaluate(n=>n.getAnimations({subtree:true}).length),0)
 await el('comparisons summary').tap()
 for(let i=0;i<12;i++){
  await el('lessons').selectOption(String(i))
  assert.equal(await el('pair figure').count(),2)
 }
 assert.deepEqual(errors,[])
})

test('Map missions share progress with the guide, keep ratings and resume after reload',async t=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader']})
 t.after(()=>browser.close())
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce'})
 const errors=[]
 page.on('pageerror',err=>errors.push(err.message))
 page.setDefaultTimeout(10000)
 await page.route('**/*',route=>{
  const url=new URL(route.request().url())
  if(url.origin!=='https://guide.test')return route.abort()
  return route.fulfill({path:fileURLToPath(new URL('../'+(url.pathname.slice(1)||'index.html'),import.meta.url))})
 })
 await page.goto('https://guide.test/')
 const tile=page.locator('.placeTile').first()
 await tile.waitFor()
 assert.equal(await page.locator('.placeTile .traffic + .scenic').count(),60)
 assert.equal(await tile.locator('.hearts').textContent(),'♥♥♥♥♥')
 await page.locator('#filterButton').tap()
 await page.locator('#missionSummary').tap()
 await page.locator('.missionResult').first().waitFor()
 assert.equal(await page.locator('.missionResult').count(),168)
 await page.locator('#topViews').check()
 assert.equal(await page.locator('.missionResult').filter({hasText:'Brave Books'}).count(),0)
 assert.equal(await page.locator('.missionResult').filter({hasText:'Multnomah Falls'}).count(),1)
 await page.locator('#topViews').uncheck()
 await page.locator('#missionSearch').fill('Brave Books')
 await page.locator('.missionResult').tap()
 assert.equal(await tile.locator('b').textContent(),'Brave Books')
 await tile.locator('.taskPreview').tap()
 await page.locator('#captureRef').tap()
 await page.locator('#seeGuide').tap()
 const guide=page.frameLocator('#guide')
 await guide.locator('#locationCue').filter({hasText:'Brave Books'}).waitFor()
 assert.equal(await guide.locator('#count').textContent(),'1/4')
 assert.equal(await guide.locator('#scenic').textContent(),'Scenery ♥♡♡♡♡')
 await guide.locator('#onMap').tap()
 for(let i=0;i<3;i++)await tile.locator('.capture').tap()
 await page.reload()
 assert.equal(await tile.locator('b').textContent(),'Brave Books')
 assert.equal(await tile.locator('.taskPreview').textContent(),'Mission complete')
 await tile.locator('.capture').tap()
 assert.notEqual(await tile.locator('b').textContent(),'Brave Books')
 for(const [key,area] of [[300,'Vancouver WA'],[400,'Santa Teresa NM']]){
  await page.locator('#filterButton').tap()
  await page.locator('[data-city="'+key+'"]').tap()
  assert.equal(await page.locator('.placeTile').count(),24)
  assert.equal(await tile.locator('small').innerText(),area)
 }
 assert.deepEqual(errors,[])
})
