// Capture real frames from the shipped game using a 30 fps offline clock.
// The game still receives two unmodified Blood simulation steps per frame.
// The clean feed omits the HTML instruments, captions and route hints.
import {chromium} from 'playwright'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdir, readFile, writeFile} from 'node:fs/promises'
import {serve} from './serve.mjs'

const start=Number(process.env.FROM||0), stop=Number(process.env.TO||250)
const side=Number(process.env.SIDE||31)
const label=process.env.TAKE||'voyage'
if(!/^[a-z0-9-]+$/i.test(label))throw Error('Choose a take name made of letters, numbers or dashes.')
const output='.work/film/'+label
await mkdir('.work/film',{recursive:true})
const server=await serve()
const browser=await chromium.launch()
const page=await browser.newPage({viewport:{width:1600,height:900}})
const trace=[]
page.on('pageerror',e=>console.error(e.message))
await page.route('**/play/camera.html',route=>route.fulfill({contentType:'text/html',body:
  '<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="../type.css">'+
  '<style>body{margin:0}canvas{display:block;width:100vw;height:100vh}</style><canvas></canvas>'}))
for (const [local,publicName] of [['scripts/camera.mjs','camera'],['tests/pilot.mjs','pilot']]){
  await page.route('**/play/'+publicName+'.mjs',async route=>route.fulfill({contentType:'text/javascript',
    body:(await readFile(local,'utf8')).replace('../tests/pilot.mjs','./pilot.mjs').replace('../site/play/course.js','./course.js')}))
}
await page.goto(server.url+'play/camera.html')
const ffmpeg=spawn('ffmpeg',['-loglevel','error','-y','-framerate','30','-f','image2pipe','-codec:v','mjpeg','-i','pipe:0',
  '-an','-vf','scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p',
  '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
  '-threads','3','-c:v','libx264','-preset','veryfast','-crf','12','-g','30',output+'.mp4'],{stdio:['pipe','inherit','inherit']})
const closed=once(ffmpeg,'close')
try {
  await page.evaluate(async({side,start})=>{
    const {startEngine}=await import('./engine.js')
    const {loadArt}=await import('./ink.js')
    const {Ocean}=await import('./ocean.js')
    const {Daybreak}=await import('./daybreak.js')
    const {CameraPilot}=await import('./camera.mjs')
    const [s,art]=await Promise.all([startEngine(),loadArt(),document.fonts.load('600 16px "DM Sans"')])
    const camera=new CameraPilot(s,side,3.8)
    const canvas=document.querySelector('canvas')
    const ocean=new Ocean(canvas,art,s,{low:false,guide:false,reduce:false})
    const light=new Daybreak(ocean)
    let watch=0,day=0,painted=false
    window.frame=number=>{
      const events=[]
      if(watch>0)watch--
      else {
        for(let k=0;k<2&&s.phase!==7;k++){
          const keys=camera.next(s)
          for(const event of s.step(...keys)){
            events.push(event)
            if(painted)ocean.event(...event)
            if(event[0]===14&&event[1]===1)watch=240
          }
        }
      }
      if(number>=start-90) {
        if(!painted){ocean.recenter();ocean.age=s.time}
        if(s.phase===7){light.draw(1/30);day++}
        else ocean.draw(1/30,!painted)
        painted=true
      }
      return {jpeg:number>=start?canvas.toDataURL('image/jpeg',.968).slice(23):null,
        events,phase:s.phase,region:s.region,clock:s.time,x:s.x,y:s.y,done:day>180}
    }
  },{side,start:Math.floor(start*30)})
  for(let n=0;n<Math.floor(stop*30);n++) {
    const {jpeg,events,phase,region,clock,x,y,done}=await page.evaluate(n=>window.frame(n),n)
    if(n%300===0)console.log('Camera',n/30,'s ·',region,phase)
    if(events.length||n%15===0)trace.push({n,clock,x,y,phase,region,events})
    if(jpeg&&!ffmpeg.stdin.write(Buffer.from(jpeg,'base64')))await once(ffmpeg.stdin,'drain')
    if(done)break
  }
}finally{
  ffmpeg.stdin.end()
  await writeFile(output+'.json',JSON.stringify(trace))
  await browser.close()
  server.close()
  const [status]=await closed
  if(status!==0)throw Error('Video encoding failed')
}
