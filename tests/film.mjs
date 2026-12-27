// Play the entire film at 1x. Confirm actual WebVTT activation, rather than
// only parsing the track or seeking to a single well-formed cue.
import assert from 'node:assert/strict'
import {readFile,readdir} from 'node:fs/promises'
import {chromium} from 'playwright'
import {serve} from '../scripts/serve.mjs'
import {lines} from '../site/play/sound.js'

const host=process.env.LUNGSEA_URL?{url:process.env.LUNGSEA_URL,close(){}}:await serve()
const browser=await chromium.launch()
try{
  const p=await browser.newPage({viewport:{width:1366,height:768}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
  const track=await readFile('site/media/trailer.vtt','utf8')
  const expected=track.trim().split(/\n\n+/).slice(1).map(c=>c.slice(c.indexOf('\n')+1))
  await p.goto(host.url)
  await p.evaluate(()=>{
    const film=document.querySelector('video'),cc=film.textTracks[0]
    const seen=window.seen=[]
    cc.addEventListener('cuechange',()=>{
      for(const cue of cc.activeCues||[])seen.push(cue.text)
    })
  })
  await p.locator('#watch').click()
  await p.waitForFunction(()=>document.querySelector('video').currentTime>.2)
  const files=await readdir('site/sound')
  const data=await p.evaluate(async names=>{
    const ctx=new OfflineAudioContext(1,1,48000)
    const checks={}
    for(const name of names){
      const resp=await fetch('sound/'+name)
      const audio=await ctx.decodeAudioData(await resp.arrayBuffer())
      const samples=audio.getChannelData(0)
      let peak=0
      for(const sample of samples)peak=Math.max(peak,Math.abs(sample))
      checks[name]={duration:audio.duration,peak}
    }
    return checks
  },files)
  for(const [file,{duration,peak}] of Object.entries(data)){
    assert.ok(peak>.01&&duration>.15,file+' did not decode into audible samples')
    const line=lines[file.split('.')[0]]
    if(line)assert.ok(Math.abs(line.length-duration)<.12,file+' caption and clip durations differ')
  }
  console.log('PASS decoded',files.length,'clips, including',Object.keys(lines).length,'timed lines')
  await p.waitForFunction(()=>document.querySelector('video').ended,null,{timeout:97000})
  const result=await p.evaluate(()=>{
    const v=document.querySelector('video')
    const {droppedVideoFrames,totalVideoFrames}=v.getVideoPlaybackQuality()
    return {seen:window.seen,droppedVideoFrames,totalVideoFrames,time:v.currentTime,muted:v.muted}
  })
  assert.deepEqual(result.seen,expected)
  assert.ok(result.totalVideoFrames>1700&&result.time===60&&!result.muted)
  assert.deepEqual(errors,[])
  console.log('PASS 60 s continuous playback,',result.seen.length,'captions,',result.droppedVideoFrames,
    'of',result.totalVideoFrames,'frames dropped')
}finally{await browser.close();host.close()}
