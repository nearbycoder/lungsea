// Automated checks supplement keyboard, focus, touch and controller exercises.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {serve} from '../scripts/serve.mjs'

const server=process.env.LUNGSEA_URL?{url:process.env.LUNGSEA_URL,close(){}}:await serve()
const browser=await chromium.launch()
const failures=new Set()
try {
  for(const [width,height] of [[1366,768],[390,844]]) {
    const mobile=width<700
    const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce'})
    const audit=async label=>{
      const issues=await page.evaluate(async()=> {
        await document.fonts.ready
        const report=await window.axe.run()
        return report.violations.map(v=>[v.id,v.nodes.map(n=>n.target.join(' ')),v.nodes[0].failureSummary])
      })
      console.log(width,label,issues.length,'rule failures')
      for(const [id,selectors,why] of issues){
        const key=id+' '+selectors.join(', ')
        if(!failures.has(key))console.error(key,why)
        failures.add(key)
      }
    }
    await page.goto(server.url)
    await page.addScriptTag({path:'node_modules/axe-core/axe.min.js'})
    await audit('station')
    await page.locator('#watch').click()
    await page.waitForFunction(()=>document.querySelector('video').currentTime>0)
    await page.locator('#cinema summary').click()
    await audit('cinema')
    await page.keyboard.press('Escape')
    for(const i of [1,0,2])await page.locator('[data-fish="'+i+'"]').click()
    await audit('calls')
    await page.locator('#zoom').click()
    await audit('viewer')
    await page.keyboard.press('Escape')
    await page.goto(server.url+'play/')
    await page.waitForSelector('body[data-screen=title]')
    await page.addScriptTag({path:'node_modules/axe-core/axe.min.js'})
    const click=async id=>page.locator('[data-do="'+id+'"]:visible').first().click()
    await audit('title')
    for(const id of ['options','help']){
      await click(id)
      await audit(id)
      await click('back')
    }
    const act=async locator=>mobile?locator.tap():locator.click()
    await act(page.locator('[data-do=start]'))
    await act(page.locator('[data-act=winch]'))
    await page.waitForFunction(()=>document.getElementById('brass').textContent==='4')
    await audit(mobile?'play-touch':'play-mouse')
    if(!mobile){
      await page.keyboard.press('c')
      await page.waitForSelector('body[data-input=key] [data-act=winch] kbd')
      assert.equal(await page.getByRole('button',{name:'Brake C'}).count(),1)
      await audit('play-keyboard')
      await page.evaluate(()=>{
        const pad={connected:true,index:0,mapping:'standard',axes:[0,0,0,0],
          buttons:Array.from({length:17},(_,n)=>({pressed:n===3,value:n===3?1:0}))}
        Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]})
      })
      await page.waitForSelector('body[data-input=pad] [data-act=winch] kbd')
      assert.equal(await page.getByRole('button',{name:'Brake Y'}).count(),1)
      await audit('play-gamepad')
    }
    await click('pause')
    await audit('pause')
    for(const id of ['journal','dock','chart']){
      await click(id)
      await audit(id)
      await click('back')
    }
    await page.close()
  }
}finally{await browser.close();server.close()}
if(failures.size)process.exitCode=1
