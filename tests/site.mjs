// Check the public pages, relative files, keyboard and touch dialogs, trailer
// playback, live captions and field recordings on a project subpath.
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {chromium,firefox,webkit} from 'playwright'
import {serve} from '../scripts/serve.mjs'

const server=process.env.LUNGSEA_URL?{url:process.env.LUNGSEA_URL,close(){}}:await serve()
const subset=process.argv.slice(2)
const url=server.url
let failed=false

async function visit(host,width,height,{touch=false,block=false,compact=false}={}){
  const page=await host.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,
    reducedMotion:compact?'no-preference':'reduce'})
  const errors=[]
  const $=selector=>page.locator(selector).first()
  const hit=selector=>touch?$(selector).tap():$(selector).click()
  const pressed=selector=>$(selector).getAttribute('aria-pressed')
  const capture=async part=>{
    if(!process.env.CAPTURE)return
    await mkdir('.work/screens',{recursive:true})
    await page.screenshot({path:'.work/screens/'+host.browserType().name()+'-'+width+'-'+part+'.jpg',quality:90})
  }
  if(block)await page.addInitScript(()=>{
    Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Blocked','SecurityError')}})
  })
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{
    if(r.status()>=400)errors.push(r.status()+' '+r.url())
    if(!r.url().startsWith(url)&&!r.url().startsWith('https://app.bloodhog.com/')&&!r.url().startsWith('blob:'+new URL(url).origin+'/'))errors.push('external request '+r.url())
  })
  page.setDefaultTimeout(16000)
  await page.goto(url)
  await page.waitForSelector('.station svg')
  await page.evaluate(()=>document.fonts.ready)
  assert.equal(await $('.launch').evaluate(a=>a.href),url+'play/')
  assert.equal(await $('.coffee').getAttribute('href'),'https://buymeacoffee.com/nearbycoder')
  assert.equal(await $('video').evaluate(v=>v.paused),true)
  assert.equal(await pressed('#ocean'),'false')
  const rect=await $('#watch').boundingBox()
  assert.ok(rect.y+rect.height-2<=height,'Watch should appear above the fold at '+width)
  await capture('welcome')
  if(await $('#hamburger').isVisible()){
    await hit('#hamburger')
    await page.waitForSelector('#menu.open')
    await page.keyboard.press('Escape')
    assert.equal(await $('#menu').isVisible(),false)
  }
  await hit('#ocean')
  await page.waitForSelector('#ocean[aria-pressed=true]')
  if(touch)await hit('#watch')
  else{
    await $('#watch').focus()
    await page.keyboard.press('Enter')
  }
  await page.waitForSelector('#cinema[open]')
  await page.waitForFunction(()=>{
    const v=document.querySelector('video')
    return v.currentTime>.3&&v.textTracks[0].mode==='showing'&&v.textTracks[0].cues?.length
  })
  const movie=await $('video').evaluate(v=>[v.videoWidth,v.videoHeight,v.duration,v.textTracks[0].cues.length])
  assert.deepEqual(movie,[1280,720,60,20])
  await $('video').evaluate(v=>{v.pause();v.currentTime=34.95})
  await page.waitForFunction(()=>document.querySelector('video').textTracks[0].activeCues?.[0]?.text.includes('windows'))
  await capture('film')
  await hit('#cc')
  assert.equal(await $('video').evaluate(v=>v.textTracks[0].mode),'disabled')
  await hit('#cc')
  await hit('#cinema summary')
  assert.ok(await $('.files a').isVisible())
  if(touch)await hit('#cinema [data-close]')
  else{
    await page.keyboard.press('Escape')
    await page.waitForSelector('#cinema',{state:'hidden'})
    assert.equal(await page.evaluate(()=>document.activeElement.id),'watch')
  }
  assert.ok(await $('video').evaluate(v=>v.paused))
  assert.equal(await pressed('#ocean'),'true')
  await hit('#ocean')
  if(!compact){
    const names=['bellmouth','lattice','kilns','nightwell']
    for(const [i,name] of names.entries()){
      await hit('[data-entry="'+i+'"]')
      const src=await $('#photo').evaluate(async img=>{await img.decode();return [img.src,img.naturalWidth]})
      assert.deepEqual(src,[url+'media/'+name+'.webp',1600])
    }
    await hit('#zoom')
    await page.keyboard.press('ArrowRight')
    assert.equal(await $('#view-label').textContent(),'Bellmouth')
    await hit('#viewer [data-shift="-1"]')
    assert.equal(await $('#view-label').textContent(),'Nightwell')
    await hit('#viewer [data-close]')
    await page.waitForSelector('#viewer',{state:'hidden'})
    assert.equal(await $('[data-fish="3"]').isVisible(),false)
    for(const id of [1,2,0,3]){
      const fish='[data-fish="'+id+'"]'
      await hit(fish)
      await page.waitForSelector(fish+'[aria-pressed=true]')
      if(id!==3)await page.waitForSelector(fish+' .wave .past')
      assert.match(await $('#transcript').textContent(),/Ruth/)
    }
    assert.match(await $('#transcript').textContent(),/heartbeat/i)
    await hit('[data-fish="3"]')
    await capture('calls')
    for(let i=0;i<4;i++){
      await hit('[data-part="'+i+'"]')
      assert.ok((await $('#designation').textContent()).startsWith(i+1+'.'))
    }
    for(const [key,label] of [['pad','D-pad'],['key','WASD'],['mouse','right-click'],['touch','Drag']]){
      await hit('[data-scheme="'+key+'"]')
      assert.ok((await $('#bindings').textContent()).includes(label))
    }
    await capture('helm')
    assert.equal(await page.evaluate(()=>document.body.scrollWidth>innerWidth+1),false)
    await page.reload()
    await page.waitForSelector('.station svg')
    assert.equal(await $('[data-fish="3"]').isVisible(),!block)
    await hit('.last-call .launch')
    await page.waitForSelector('body[data-screen="title"]',{timeout:30000})
    assert.equal(page.url(),url+'play/')
  }
  assert.deepEqual(errors,[])
  await page.close()
  console.log('PASS',host.browserType().name(),width,height,block?'blocked storage':'')
}

try{
  for(const engine of [chromium,firefox,webkit]){
    if(subset.length&&!subset.includes(engine.name()))continue
    const browser=await engine.launch({executablePath:engine===webkit?process.env.WEBKIT_EXECUTABLE_PATH:undefined})
    try{
      await visit(browser,1366,768)
      if(engine===chromium){
        await visit(browser,390,844,{touch:true})
        await visit(browser,320,568,{touch:true,block:true})
        await visit(browser,812,375,{touch:true,compact:true})
        await visit(browser,768,1024,{touch:true,compact:true})
      }
    } catch(e){console.error('FAIL',engine.name(),e);failed=true}
    finally{await browser.close()}
  }
}finally{server.close()}
if(failed)process.exitCode=1
