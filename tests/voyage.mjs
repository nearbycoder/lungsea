// Full-speed browser voyage. Sample the same frame as the save writer.
// Steering, brake, lamp, winch, pause, upgrades and retries are ordinary key
// events. No state is written to the page by the test or by a test API.
import {chromium} from 'playwright'
import {writeFile,readFile,mkdir} from 'node:fs/promises'
import {startEngine} from '../site/play/engine.js'
import {Pilot} from './pilot.mjs'
import {serve} from '../scripts/serve.mjs'
import assert from 'node:assert/strict'

const all=process.argv.includes('--all')
const interruptions=process.argv.includes('--interruptions')
const output=interruptions?'.work/interruptions':all?'.work/complete':'.work/voyage'
await mkdir(output,{recursive:true})
const server=process.env.LUNGSEA_URL?{url:process.env.LUNGSEA_URL,close(){}}:await serve()
const b=await chromium.launch()
const p=await b.newPage({viewport:{width:1280,height:720}})
const issues=[]
const record=[]
let held=new Set()
const view=()=>p.locator('body').getAttribute('data-screen')
const wait=ms=>p.waitForTimeout(ms)
const tap=key=>p.keyboard.press(key)
const screen=async key=>p.screenshot({path:output+'/'+key+'.png',timeout:5000})
const log=(...a)=>{console.log(...a);record.push(a)}
const fresh=await startEngine(await readFile('site/play/game.wasm'))
const pilot=new Pilot(fresh)
const input=async keys=>{
  for(const k of held)if(!keys.includes(k))await p.keyboard.up(k)
  for(const k of keys)if(!held.has(k))await p.keyboard.down(k)
  held=new Set(keys)
}
const keyFocus=async (label,arg)=>{
  for(let i=0;i<40;i++){
    const [name,value]=await p.evaluate(()=>[document.activeElement?.dataset.do,document.activeElement?.dataset.arg])
    if(name===label && (arg===undefined||String(arg)===value))return
    await tap('Tab')
  }
  throw Error('Cannot find '+label+' '+arg+' via Tab')
}
const logFrame=async()=>{
  const frame=await p.evaluate(()=>window.readDive())
  assert(fresh.restore(frame),'The browser frame is not a valid save')
  return fresh
}
async function run(){
  const s=fresh
  p.on('pageerror',e=>issues.push(e.message))
  p.on('response',r=>{if(!r.ok()&&r.status()!==304)issues.push('HTTP '+r.status()+' '+r.url())})
  await p.route('**/engine.js',async route=>{
    const rsp=await route.fetch()
    const body=(await rsp.text()).replace('return new Dive(instance.exports)',
      'const dive = new Dive(instance.exports); window.readDive = () => dive.save(); return dive')
    await route.fulfill({response:rsp,body})
  })
  await p.goto(server.url+'play/')
  await p.waitForSelector('body[data-screen=title]')
  assert.equal(await p.evaluate(()=>localStorage.getItem('lungsea.dive.v1')),null)
  await screen('title')
  const start=Date.now()
  const elapsed=()=>Math.floor((Date.now()-start)*.001)
  await tap('Enter')
  assert.equal(await view(),'play')
  let lastPhase=-1, lastRegion=-1, lastReefs=0, count=0, retries=0
  let lastSnap=-1, lastFit=-99, lastStep=-99, timer=-99
  let board=false, firstMap=false, reload=false, cut=''
  const began=[]
  const restored=new Set()
  async function reopen(label,mode){
    if(!interruptions||restored.has(label))return
    restored.add(label)
    await input([])
    if(mode!=='home')await tap('Escape')
    const readLog=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('lungsea.dive.v1')))
    const before=await readLog()
    await p.reload()
    await p.waitForSelector('body[data-screen=title]')
    await logFrame()
    assert.deepEqual(s.save(),before.frame,'Restore '+label)
    await tap('Enter')
    await p.waitForSelector('body[data-screen="'+mode+'"]')
    if(before.story){
      const after=await readLog()
      assert.equal(after.story,before.story)
      assert.equal(after.page,before.page)
    }
    log('Reopened',label,'on',mode,'at',elapsed())
  }
  async function steer(){
    pilot.ticks=0
    let [x,y,act]=pilot.input(s)
    if(s.phase===5)y=Math.round(y)
    const keys=[]
    if(x>0)keys.push('d')
    if(x<0)keys.push('a')
    if(y>0)keys.push('s')
    if(y<0)keys.push('w')
    if(act&8)keys.push('c')
    await input(keys)
    if((act&1)&&s.time-lastSnap>.5){
      lastSnap=s.time
      await tap('Space')
    }
    if((act&2)&&s.time-timer>.5){
      timer=s.time
      await tap('f')
    }
    if(act&4 && s.reefs && (s.buoy||s.tide>.1||s.phase===5))await tap('Shift')
    await wait(120)
  }
  while(elapsed()<600) {
    if(issues.length)throw Error(issues.join(', '))
    const mode=await view()
    if(mode==='ending'||mode==='awakening'){
      await input([])
      if(mode!==cut){
        cut=mode
        log('Watching',cut,'at',elapsed(),'s')
        await screen(cut)
        await reopen(cut,mode)
      }
      const line=await p.locator('.words p').first().textContent({timeout:2000}).catch(()=>null)
      if(line&&!began.includes(line)){began.push(line);log('Transmission',line)}
      await wait(340)
      continue
    }
    if(mode==='home')break
    if(mode==='lost'){
      await input([]);await screen('retry-'+retries)
      log('Retry',++retries)
      await wait(2000)
      await keyFocus('retry')
      await tap('Enter')
      continue
    }
    if(mode!=='play')throw Error('Unexpected screen '+mode)
    await logFrame()
    const time=Math.floor(s.time)
    const info=[s.x|0,s.y|0,'task',s.task,'air',s.air|0,'brass',s.brass]
    if(s.phase!==lastPhase||s.region!==lastRegion||s.reefs!==lastReefs||s.time-lastStep>15){
      log('elapsed',elapsed(),'at',time,'phase',s.phase,'zone',s.region,'reefs',s.reefs,...info)
      if(lastPhase!==s.phase||lastRegion!==s.region||s.reefs!==lastReefs){
        await screen('sea-'+String(count++).padStart(2,'0')+'-zone-'+s.region+'-stage-'+s.phase)
      }
      lastPhase=s.phase;lastRegion=s.region;lastReefs=s.reefs;lastStep=s.time
    }
    if(!firstMap&&s.reefs===1){
      await input([])
      firstMap=true
      await tap('m')
      await wait(4000)
      await screen('chart')
      await tap('Escape')
      continue
    }
    if(!reload&&s.reefs===2&&!s.hook){
      reload=true
      await input([])
      await tap('Escape')
      await logFrame()
      const before=s.save()
      await p.reload()
      await p.waitForSelector('body[data-screen=title]')
      await logFrame()
      assert.deepEqual(s.save(),before,'Exact reload')
      log('Reloaded',s.reefs,'reefs saved')
      await wait(1200);await tap('Enter')
      continue
    }
    if(s.time>lastFit+8 && !s.hook && s.phase<4){
      const choice=[0,1,2,3,0,1,2,1,0,3,2,3].findIndex((v,i,a)=>
        a.slice(0,i).filter(k=>k===v).length===s.levels[v] && s.cost[v]<=s.brass)
      if(choice>=0){
        const index=[0,1,2,3,0,1,2,1,0,3,2,3][choice]
        await input([])
        await tap('u')
        await keyFocus('fit',index)
        await wait(board?1350:4900)
        if(!board)await screen('first-fit')
        await tap('Enter')
        await wait(600)
        const old=s.levels[index]
        await logFrame()
        assert.equal(s.levels[index],old+1)
        log('Fitted',index,'at',s.time.toFixed(1),'s',...s.levels)
        await tap('Escape')
        lastFit=s.time
        board=true
        continue
      }
    }
    if(s.phase===5 && s.stays===1)await reopen('tow','play')
    if(s.time<1.9){await wait(150);continue}
    // Match the route refresh cadence of the on-screen compass.
    await steer()
  }
  await logFrame()
  log('Arrival',elapsed(),'wall seconds',s.time.toFixed(2),'sea seconds',s.dives,'launches',s.freight,'auto income',s.stamps,'stamps',s.reeled,'pieces',...s.levels)
  await screen('daylight')
  assert.equal(await view(),'home')
  assert.equal(s.phase,7)
  assert.equal(s.stays,3)
  assert.equal(s.town,4490)
  assert.equal(s.reefs,5)
  assert.equal(began.length,7)
  await reopen('sunlight','home')
  await tap('Enter')
  assert.equal(await view(),'journal')
  await screen('epilogue')
  await keyFocus('job',3);await tap('Enter');await wait(1200)
  await logFrame()
  assert.equal(s.task,12)
  assert.equal(await view(),'play')
  if(all){
    let acted=false,phase=0,detail='',visitor=false
    const journal=async job=>{
      await input([])
      await tap('l')
      await keyFocus('job',job)
      await wait(1200)
      await tap('Enter')
      await logFrame()
      log('Chose dive',job,'at',elapsed())
    }
    const refit=async()=>{
      await input([])
      await tap('u')
      await keyFocus('shop','reefs')
      await tap('Enter')
      await wait(1050)
      let purchases=0
      for(let rank=1;rank<=3;rank++)for(const side of [1,0]){
        const i=side?s.graft.findIndex(n=>n>0):s.graft.findLastIndex(n=>n>0)
        if(s.price[i]>s.brass||s.price[i]<=0)continue
        await keyFocus('special',i+10*side)
        await tap('Enter')
        await wait(300)
        await logFrame()
        purchases++
      }
      log('Specialties',purchases,...s.special)
      await screen('co-op')
      assert.ok(s.foundry&&s.moss)
      await tap('Escape')
    }
    while(elapsed()<1200){
      if(issues.length)throw Error(issues.join(', '))
      const mode=await view()
      if(mode==='visitor'){
        await input([])
        const line=await p.locator('.words p').textContent({timeout:2000}).catch(()=>null)
        if(line&&!began.includes(line)){
          began.push(line); log('Extra transmission',line)
          if(!visitor){await screen('visitor');await reopen('visitor',mode)}
          visitor=true
        }
        await wait(360)
        continue
      }
      if(mode==='lost'){
        await input([])
        await wait(950)
        await keyFocus('retry')
        await tap('Enter')
        if(phase===3)await journal(2)
        continue
      }
      assert.equal(mode,'play')
      await logFrame()
      if(s.pip&&visitor)break
      if(s.escort)await reopen('escort','play')
      if(s.buoy===4)await reopen('circuit','play')
      const status=[s.reefs,s.saved,s.stamps,s.wins,s.buoy,s.escort].join('/')
      if(detail!==status||s.time-lastStep>25){
        detail=status
        log('After the rain',elapsed(),status,'current task',s.task,'at',s.x|0,s.y|0,'air',s.air|0,'brass',s.brass)
        lastStep=s.time
      }
      if(!acted && s.saved && !s.escort){
        acted=true
        await refit()
        continue
      }
      if(phase===0&&s.saved===5){
        phase++
        await journal(0)
        continue
      }
      if(phase===1&&s.reefs===10){
        phase++
        if(s.stamps<10)await journal(1)
        continue
      }
      if(phase===2&&s.stamps===10){
        phase++
        await refit()
        await journal(2)
        continue
      }
      await steer()
    }
    assert.deepEqual([s.reefs,s.stamps,s.saved,s.wins,s.pip],[10,10,5,1,1])
    assert.equal(began.length,12)
    await input([])
    await screen('pip')
    await reopen('companion','play')
    await tap('l')
    await screen('complete')
    log('Full survey',elapsed(),'wall seconds',s.time.toFixed(2),'sea seconds',s.dives,'launches',s.freight,'auto income',s.best,'circuit')
  }
  if(interruptions)assert.equal(restored.size,all?8:4)
  assert.deepEqual(issues,[])
}
try{await run()}
catch(err){
  await screen('failure').catch(()=>{})
  log('Error',err.stack,...issues)
  process.exitCode=1
}finally{
  await writeFile(output+'/log.json',JSON.stringify(record,null,2))
  await b.close();server.close()
}
