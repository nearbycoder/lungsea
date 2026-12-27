// Smoke tests for the unmodified static distribution. Each test receives
// fresh browser storage. Touch uses the DevTools touch dispatcher, including
// two simultaneous contacts, rather than sending emulated mouse clicks.
import assert from 'node:assert/strict'
import {chromium,firefox,webkit} from 'playwright'
import {serve} from '../scripts/serve.mjs'
import {fields as F} from '../site/play/indices.js'

const mode=process.argv.slice(2)
const needed=id=>mode.length===0||mode.includes(id)
const server=process.env.LUNGSEA_URL?{url:process.env.LUNGSEA_URL,close(){}}:await serve()
const url=new URL('play/',server.url).href
const browser=await chromium.launch()
const scenarios=[]
let failed=false
const test=(name,fn)=>{if(needed(name))scenarios.push([name,fn])}
const logKey='lungsea.dive.v1'
const prefs='lungsea.settings.v1'
const active=p=>p.locator('body').getAttribute('data-screen')
const read=p=>p.evaluate(key=>JSON.parse(localStorage.getItem(key))?.frame,logKey)
const options=p=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),prefs)
const action=(p,name,id)=>p.locator('[data-do="'+name+'"]'+(id!==undefined?'[data-arg="'+id+'"]':'')+':visible').first()
const check=async(p,name)=>p.waitForSelector('body[data-screen="'+name+'"]',{timeout:4500})
const waitForBrass=async p=>p.waitForFunction(()=>document.getElementById('brass').textContent==='4',null,{timeout:5000})
const pauseCheck=async p=>{
  await check(p,'pause')
  const a=await read(p)
  await p.waitForTimeout(370)
  assert.deepEqual(await read(p),a)
  return a
}

async function boot(opts={},host=browser,install) {
  const context=await host.newContext({viewport:{width:1180,height:690},...opts})
  const page=await context.newPage()
  const errors=[]
  page.setDefaultTimeout(8500)
  page.on('pageerror',e=>errors.push(e.stack))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url()+': '+r.status())})
  if(install)await page.addInitScript(install)
  await page.goto(url)
  await page.waitForSelector('body[data-screen=title]',{timeout:20000})
  page.finish=async()=>{
    assert.deepEqual(errors,[])
    await context.close()
  }
  return page
}

test('keys',async()=>{
  const p=await boot()
  const press=key=>p.keyboard.press(key)
  await press('Enter')
  await check(p,'play')
  await press('Space')
  await waitForBrass(p)
  await press('u')
  await check(p,'dock')
  for(let i=0;i<3;i++)await press('Tab')
  await press('Enter')
  assert.equal((await read(p))[F.levels],1)
  await press('Escape')
  await p.keyboard.down('d')
  await p.waitForTimeout(480)
  await p.keyboard.up('d')
  await press('f')
  await p.waitForTimeout(150)
  await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
  const a=await pauseCheck(p)
  assert.ok(a[F.x]>3230)
  assert.ok(a[F.pulse]>0)
  await p.reload()
  await check(p,'title')
  await press('Space')
  await check(p,'play')
  const resumed=await read(p)
  assert.deepEqual(resumed,a)
  await press('m')
  await check(p,'chart')
  await press('m')
  await press('l')
  await check(p,'journal')
  await press('l')
  await press('k')
  assert.equal((await options(p)).mute,true)
  await press('p');await pauseCheck(p)
  await press('p')
  await check(p,'play')
  await p.finish()
})

test('mouse',async()=>{
  const p=await boot()
  const click=(name,id)=>action(p,name,id).click()
  await click('help');await check(p,'help')
  await click('back');await click('start')
  await check(p,'play')
  await p.mouse.click(558,300,{button:'right'})
  await waitForBrass(p)
  await click('dock')
  await click('fit',1)
  assert.equal((await read(p))[F.levels+1],1)
  await click('back')
  await p.mouse.move(333,468);await p.mouse.down()
  await p.waitForTimeout(675);await p.mouse.up()
  await p.locator('[data-act=flash]').click()
  await click('pause')
  let a=await pauseCheck(p)
  assert.ok(a[F.x]<3150)
  assert.ok(a[F.pulse]>0)
  await click('options')
  await click('switch','low')
  await click('assist',1)
  assert.equal((await options(p)).assist,1)
  await click('back');await click('resume')
  await click('pause');await click('recall');await click('retry')
  await check(p,'play')
  a=await read(p)
  assert.equal(a[F.dives],2)
  assert.equal(a[F.valves],1)
  await click('pause');await click('title')
  await click('replace');await click('back')
  assert.equal((await read(p))[F.dives],2)
  await click('replace');await click('reset')
  assert.equal((await read(p))[F.dives],1)
  assert.equal((await read(p))[F.valves],0)
  assert.equal((await options(p)).low,true)
  await p.finish()
})

test('touch',async()=>{
  const p=await boot({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2})
  const tap=(name,id)=>action(p,name,id).tap()
  await tap('start')
  await p.locator('[data-act=winch]').tap()
  await waitForBrass(p)
  await tap('dock');await tap('fit',2)
  assert.equal((await read(p))[F.levels+2],1)
  await tap('back')
  const ctl=await p.context().newCDPSession(p)
  const touch=(type,...touchPoints)=>ctl.send('Input.dispatchTouchEvent',{type,touchPoints})
  const stick=await p.locator('#stick').boundingBox()
  const flash=await p.locator('[data-act=flash]').boundingBox()
  const a={x:stick.x+stick.width/2,y:stick.y+stick.height/2,id:1}
  const steer={...a,x:a.x-28,y:a.y+30}
  const second={x:flash.x+flash.width/2,y:flash.y+flash.height/3,id:2}
  await touch('touchStart',a)
  await touch('touchMove',steer)
  await p.waitForTimeout(440)
  await touch('touchStart',steer,second)
  await p.waitForTimeout(156)
  await touch('touchEnd',second)
  await p.waitForTimeout(426)
  await touch('touchEnd')
  await tap('pause')
  const s=await pauseCheck(p)
  assert.ok(s[F.x]<3150&&s[F.y]>690,'Joystick did not steer')
  assert.ok(s[F.pulse]>0,'Second contact did not fire the lamp')
  await tap('journal');await tap('leaf','letter')
  assert.match(await p.locator('.envelope').textContent(),/Nell/)
  await tap('back');await tap('resume')
  await p.setViewportSize({width:844,height:390})
  await tap('chart');await tap('travel',0)
  await check(p,'play')
  await tap('pause');await tap('recall');await tap('retry')
  assert.equal((await read(p))[F.dives],3)
  assert.equal((await read(p))[F.valves],1)
  await p.finish()
})

test('pad',async()=>{
  const p=await boot({},browser,()=>{
    const pad={connected:true,index:0,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0})),mapping:'standard'}
    Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]})
    window.pressPad=(n,v)=>{pad.buttons[n]={pressed:!!v,value:v}}
    window.movePad=(x,y)=>{pad.axes[0]=x;pad.axes[1]=y}
  })
  const button=async n=>p.evaluate(async key=>{
    const frames=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))
    window.pressPad(key,1);await frames()
    window.pressPad(key,0);await frames()
  },n)
  const focus=()=>p.evaluate(()=>[document.activeElement.dataset.do,document.activeElement.dataset.arg])
  await button(0)
  await check(p,'play')
  await button(0)
  await waitForBrass(p)
  await button(5)
  await check(p,'dock')
  await button(13)
  await button(13)
  assert.deepEqual(await focus(),['fit','0'])
  const id=Number((await focus())[1])
  await button(0)
  assert.equal((await read(p))[F.levels+id],1)
  await button(1);await check(p,'play')
  await p.evaluate(()=>window.movePad(.86,.52))
  await p.waitForTimeout(640)
  await p.evaluate(()=>window.movePad(0,0))
  await button(2)
  await button(9)
  const a=await pauseCheck(p)
  assert.ok(a[F.x]>3240&&a[F.y]>661)
  assert.ok(a[F.pulse]>0)
  await button(0);await check(p,'play')
  await button(8);await check(p,'chart')
  await button(1);await button(4);await check(p,'journal')
  await button(1);await button(9)
  for(let i=0;i<9&&(await focus())[0]!=='recall';i++)await button(13)
  assert.equal((await focus())[0],'recall')
  await button(0);await check(p,'recall')
  await button(0);await check(p,'play')
  assert.equal((await read(p))[F.dives],2)
  await p.finish()
})

test('blocked',async()=>{
  const p=await boot({reducedMotion:'reduce'},browser,()=>{
    Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Blocked','SecurityError')}})
  })
  assert.match(await p.locator('.warning').textContent(),/unavailable/)
  await action(p,'start').click()
  await p.keyboard.press('Space')
  await waitForBrass(p)
  await p.keyboard.press('Escape')
  await action(p,'options').click()
  assert.equal(await action(p,'switch','reduce').getAttribute('aria-checked'),'true')
  await p.keyboard.press('Escape');await p.keyboard.press('Escape')
  await check(p,'play')
  await p.finish()
})

for(const method of ['air','flask'])test(method,async()=>{
  const p=await boot({viewport:{width:660,height:390}})
  await action(p,'options').click()
  await action(p,'assist',2).click()
  await action(p,'switch','low').click()
  await action(p,'back').click()
  await action(p,'start').click()
  await p.keyboard.press('Space')
  await waitForBrass(p)
  await p.keyboard.down('s')
  await p.waitForSelector('body[data-screen=lost]',{timeout:53000})
  await p.keyboard.up('s')
  assert.equal((await read(p))[F.air],0)
  assert.match(await action(p,'flask').textContent(),/4 brass/)
  if(method==='flask'){
    await p.reload()
    await check(p,'title')
    await action(p,'start').click()
    await check(p,'lost')
    await action(p,'flask').click()
  }else await p.keyboard.press('Enter')
  await check(p,'play')
  const a=await read(p)
  assert.equal(a[F.dives],2)
  assert.equal(a[F.valves],1)
  assert.equal(a[F.brass],method==='flask'?0:4)
  assert.equal(a[F.tank],method==='flask'?63:46)
  assert.equal(a[F.air],a[F.tank])
  await p.finish()
})

for(const engine of [firefox,webkit])test(engine.name(),async()=>{
  const host=await engine.launch({executablePath:engine===webkit?process.env.WEBKIT_EXECUTABLE_PATH:undefined})
  try{
    const p=await boot({},host)
    await action(p,'start').click()
    await p.keyboard.press('Space')
    await waitForBrass(p)
    await p.keyboard.press('Escape')
    await pauseCheck(p)
    await p.finish()
  }finally{await host.close()}
})

try{
  assert.ok(scenarios.length,'Choose a named browser test')
  for(const [name,fn] of scenarios){
    try{await fn();console.log('PASS',name)}
    catch(err){
      failed=true
      console.error('FAIL',name,err)
      for(const c of browser.contexts())await c.close()
    }
  }
}finally{
  await browser.close()
  server.close()
  if(failed)process.exitCode=1
}
