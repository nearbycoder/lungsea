// A real-time expedition on each of the other three control paths.
// Read-only instrumentation is identical to the keyboard voyage. Only
// normal pointer, touch or gamepad input can advance the game.
import assert from 'node:assert/strict'
import {readFile,mkdir} from 'node:fs/promises'
import {chromium} from 'playwright'
import {serve} from '../scripts/serve.mjs'
import {startEngine} from '../site/play/engine.js'
import {Pilot} from './pilot.mjs'

const server=process.env.LUNGSEA_URL?{url:process.env.LUNGSEA_URL,close(){}}:await serve()
const browser=await chromium.launch()
const bytes=await readFile('site/play/game.wasm')
const devices=process.argv.slice(2)
if(!devices.length)devices.push('pad','touch','mouse')
const position=r=>({x:r.x+r.width/2,y:r.y+r.height/2})
const bind=(page,name,arg)=>page.locator('[data-do="'+name+'"]'+
    (arg===undefined?'':'[data-arg="'+arg+'"]')+':visible').first()
const acts=['winch','flash','surge']
const centre=async(p,a)=>position(await p.locator('[data-act="'+a+'"]').boundingBox())
const bit=(mask,i)=>Boolean(mask&(1<<i))
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))

async function controller(p) {
  await p.addInitScript(()=>{
    const state={connected:true,index:0,mapping:'standard',axes:[0,0,0,0],
      buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
    Object.defineProperty(navigator,'getGamepads',{value:()=>[state]})
    window.hand=([x,y,down])=>{
      state.axes[0]=x
      state.axes[1]=y
      state.buttons.forEach((b,n)=>{b.pressed=down.includes(n);b.value=Number(b.pressed)})
    }
  })
  const hand=(x,y,down)=>p.evaluate(data=>window.hand(data),[x,y,down])
  const neutral=()=>hand(0,0,[])
  const frames=()=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  const tap=async n=>{await hand(0,0,[n]);await frames();await neutral();await frames()}
  return {
    start:()=>tap(0),neutral,
    async resume(fit){
      if(fit){
        await tap(13)
        assert.equal(await p.evaluate(()=>document.activeElement.dataset.do),'flask')
      }
      await tap(0)
    },
    ready:async()=>{},
    async upgrade(){
      await tap(5)
      await tap(13);await tap(13)
      assert.deepEqual(await p.evaluate(()=>[document.activeElement.dataset.do,
        document.activeElement.dataset.arg]),['fit','0'])
      await tap(0);await tap(1)
    },
    async frame(x,y,actions){
      const pressed=[0,2,1,3].filter((_,i)=>bit(actions,i))
      await hand(x,y,pressed)
      if(actions&7){await frames();await hand(x,y,actions&8?[3]:[])}
    }
  }
}

async function touchscreen(p) {
  const cdp=await p.context().newCDPSession(p)
  const dispatch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  const tap=(name,n)=>bind(p,name,n).tap()
  let stick,origin,radius,points
  async function neutral(){
    if(stick)await dispatch('touchEnd')
    stick=null
  }
  return {
    start:()=>tap('start'),resume:fit=>tap(fit?'flask':'retry'),neutral,
    async ready(){
      const box=await p.locator('#stick').boundingBox()
      origin=position(box)
      radius=box.width*.41
      points=await Promise.all([...acts,'brake'].map(a=>centre(p,a)))
    },
    async upgrade(){
      await neutral()
      await tap('dock');await tap('fit',0);await tap('back')
    },
    async frame(x,y,actions){
      if(!stick)await dispatch('touchStart',{...origin,id:1})
      stick={id:1,x:origin.x+radius*x,y:origin.y+radius*y}
      await dispatch('touchMove',stick)
      for(let i=0;i<4;i++)if(bit(actions,i)){
        await dispatch('touchStart',stick,{...points[i],id:2})
        if(i===3)await pause(55)
        // CDP takes the contacts to release here. Keep thumb 1 on the helm.
        await dispatch('touchEnd',{...points[i],id:2})
      }
    }
  }
}

async function mouse(p) {
  const click=(name,n)=>bind(p,name,n).click()
  let held=false,points
  const neutral=async()=>{if(held)await p.mouse.up();held=false}
  return {
    start:()=>click('start'),resume:fit=>click(fit?'flask':'retry'),neutral,
    async ready(){points=await Promise.all(acts.map(a=>centre(p,a)))},
    async upgrade(){await neutral();await click('dock');await click('fit',0);await click('back')},
    async frame(x,y,actions){
      const {width:w,height:h}=p.viewportSize()
      if(actions||(!x&&!y))await neutral()
      if(x||y){
        const norm=Math.max(1,Math.hypot(x,y))
        // Keep thrust comfortably outside the moving hull's dead zone.
        await p.mouse.move(w/2+x/norm*.35*h,h*.52+y/norm*.32*h)
        if(!held){await p.mouse.down();held=true}
      }
      if(actions&7)await neutral()
      for(let i=0;i<3;i++)if(bit(actions,i)){
        const {x,y}=points[i]
        await p.mouse.click(x,y)
      }
    }
  }
}

async function voyage(device){
  const s=await startEngine(bytes)
  const pilot=new Pilot(s)
  const touch=device==='touch'
  const p=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1100,height:648},
    hasTouch:touch,isMobile:touch,deviceScaleFactor:touch?2:1})
  const out='.work/helm/'+device
  await mkdir(out,{recursive:true})
  const input=await ({pad:controller,touch:touchscreen,mouse})[device](p)
  const shot=label=>p.screenshot({path:out+'/'+label+'.jpg',quality:91})
  const issues=[]
  p.on('pageerror',e=>issues.push(e.message))
  p.on('response',r=>{if(r.status()>=400)issues.push(r.status()+' '+r.url())})
  await p.route('**/engine.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('return new Dive(instance.exports)',
      'const dive = new Dive(instance.exports); window.readDive = () => dive.save(); return dive')
    await route.fulfill({response,body})
  })
  const mode=async name=>p.waitForSelector('body[data-screen="'+name+'"]',{timeout:22000})
  let previous='',last=0,operator=false
  try{
    await p.goto(server.url+'play/')
    await mode('title')
    assert.equal(await p.evaluate(()=>localStorage.getItem('lungsea.dive.v1')),null)
    await input.start()
    await mode('play')
    await input.ready()
    const start=Date.now()
    while(Date.now()-start<620000){
      if(issues.length)throw Error(issues.join('; '))
      const [screen,frame]=await p.evaluate(()=>[document.body.dataset.screen,window.readDive()])
      assert.ok(s.restore(frame))
      if(screen==='home')break
      if(screen==='lost'){
        await input.neutral();await pause(900)
        // Try the ordinary retry once, then use the offered flask if needed.
        const upgrade=s.dives>1&&s.cost[0]>0&&s.cost[0]<=s.brass
        await input.resume(upgrade)
        await mode('play')
        await input.ready()
        continue
      }
      if(['awakening','ending'].includes(screen)){
        await input.neutral();await pause(580);continue
      }
      assert.equal(screen,'play')
      const checkpoint=[s.reefs,s.phase,s.dives].join('-')
      if(previous!==checkpoint||s.time-last>21){
        console.log(device,Math.round(s.time),checkpoint,s.x|0,s.y|0,'task',s.task,'air',s.air|0,'brass',s.brass)
        if(checkpoint!==previous)await shot(checkpoint)
        previous=checkpoint;last=s.time
      }
      if(s.brass>=4&&!operator&&!s.hook){
        await input.neutral()
        await input.upgrade()
        await mode('play')
        await input.ready()
        operator=true
        continue
      }
      pilot.ticks=0
      let [x,y,a]=pilot.input(s)
      if(!s.reefs)a&=~4
      if(s.phase===5)y=Math.max(-1,Math.min(1,y))
      await input.frame(x,y,a)
      await pause(91)
    }
    assert.equal(await p.locator('body').getAttribute('data-screen'),'home')
    await shot('daylight')
    assert.deepEqual([s.phase,s.stays,s.town,s.reefs],[7,3,4490,5])
    assert.ok(operator&&s.levels[0]>0)
    assert.deepEqual(issues,[])
    console.log('PASS',device,Math.round((Date.now()-start)/1000),'wall seconds',s.time.toFixed(2),
      'sea seconds',s.dives,'launches',Array.from(s.levels))
  }catch(e){await shot('problem').catch(()=>{});throw e}
  finally{await p.close()}
}

try{
  for(const device of devices){
    try{await voyage(device)}
    catch(error){console.error('FAIL',device,error);process.exitCode=1}
  }
}finally{await browser.close();server.close()}
