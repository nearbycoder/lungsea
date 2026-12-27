// Explore each arrow-key path on the real responsive layouts. The standard
// controller uses the same directional navigation. Tab alone can hide gaps.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {serve} from '../scripts/serve.mjs'

const server=process.env.LUNGSEA_URL?{url:process.env.LUNGSEA_URL,close(){}}:await serve()
const browser=await chromium.launch()

async function visit(width,height){
  const p=await browser.newPage({viewport:{width,height}})
  const open=name=>p.locator('[data-do="'+name+'"]:visible').first().click()
  let screens=0
  const check=async name=>{
    const missed=await p.evaluate(async()=>{
      const {choices}=await import('./input.js')
      const els=choices(document.querySelector('#panel')), start=document.activeElement
      const queue=[start]
      for(const el of queue){
        for(const direction of ['Down','Up','Left','Right']){
          el.focus()
          el.scrollIntoView({block:'nearest'})
          // These two keys adjust the range. Leave its value intact.
          if((direction==='Left'||direction==='Right')&&el.tagName==='INPUT')continue
          for(let k=0;k<3;k++){
            const init={key:'Arrow'+direction,code:'Arrow'+direction,bubbles:true,cancelable:true}
            window.dispatchEvent(new KeyboardEvent('keydown',init))
            window.dispatchEvent(new KeyboardEvent('keyup',init))
            if(el!==document.activeElement)break
          }
          const next=document.activeElement
          if(!queue.includes(next))queue.push(next)
        }
      }
      start.focus()
      return els.filter(e=>!queue.includes(e)).map(e=>e.dataset.level||e.getAttribute('aria-label')||e.innerText)
    })
    assert.deepEqual(missed,[],width+' '+name+' unreachable items '+missed.join(', '))
    screens++
  }
  await p.goto(server.url+'play/')
  await p.waitForSelector('[data-screen=title]')
  await p.evaluate(()=>document.fonts.ready)
  await check('title')
  for(const id of ['help','options']){await open(id);await check(id);await open('back')}
  await open('start')
  await p.keyboard.press('Space')
  await p.waitForFunction(()=>document.getElementById('brass').textContent==='4')
  await open('pause')
  await check('pause')
  for(const id of ['dock','chart','journal','recall']){await open(id);await check(id);await open('back')}
  await open('title')
  await check('continue')
  await open('replace')
  await check('reset')
  console.log('PASS',width,height,screens,'menus reachable by arrows')
  await p.close()
}

try{
  for(const [w,h] of [[1180,700],[390,844],[660,345],[320,520],[1366,768]])await visit(w,h)
}finally{await browser.close();server.close()}
