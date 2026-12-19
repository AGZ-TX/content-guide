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
 await page.goto(origin)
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
