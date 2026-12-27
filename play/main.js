import {decorate} from '../icons.js'
import {startEngine} from './engine.js'
import {Logbook} from './logbook.js'
import {loadArt} from './ink.js'
import {Ocean} from './ocean.js'
import {Daybreak} from './daybreak.js'
import {Mixer,lines} from './sound.js'
import {Input,choices} from './input.js'
import {screens} from './screens.js'
import {Hud} from './hud.js'
import {Radio,story} from './radio.js'
import {drawChart,stamps} from './chart.js'

const inScene=mode=>Object.hasOwn(story,mode)
const el=id=>document.getElementById(id)
const stepLength=1/60

class Expedition {
  mode='loading'
  shop='ship'
  leaf='notes'
  history=[]
  sinceSave=0
  debt=0
  lastTime=0
  lastDraw=0
  lastStamp=0
  replay=''
  constructor(s,art) {
    this.canvas=el('water')
    this.panel=el('panel')
    this.s=s
    this.book=new Logbook()
    this.book.load(s)
    this.opts=this.book.opts
    this.audio=new Mixer(this.opts)
    this.ocean=new Ocean(this.canvas,art,s,this.opts)
    this.daybreak=new Daybreak(this.ocean)
    this.hud=new Hud(this)
    this.radio=new Radio(this)
    this.input=new Input(this)
    this.controls()
    this.show('title')
    requestAnimationFrame(t=>this.tick(t))
  }

  controls() {
    document.addEventListener('click',e=>{
      const button=e.target.closest('[data-do]')
      if(button&&!button.disabled)this.select(button.dataset.do,button.dataset.arg)
    })
    this.panel.addEventListener('input',e=>{
      const key=e.target.dataset.level
      if(!['master','voice','music','effects'].includes(key))return
      this.opts[key]=e.target.valueAsNumber
      e.target.nextElementSibling.textContent=this.opts[key]+'%'
      this.audio.levels()
      this.book.settings()
    })
    window.addEventListener('resize',()=>{
      this.ocean.resize()
      if(this.book.story==='home'||this.book.story==='ending')this.daybreak.draw(0)
      else if(this.book.started&&this.mode!=='title')this.ocean.draw(0,true)
      if(this.mode==='chart')drawChart(this)
    })
    window.addEventListener('focus',()=>this.audio.background(false))
    document.addEventListener('visibilitychange',()=>{
      if(!document.hidden&&document.hasFocus())this.audio.background(false)
    })
  }

  save() {
    this.book.save(this.s)
    this.sinceSave=0
  }

  toggleMute() {
    this.opts.mute=!this.opts.mute
    this.audio.levels()
    this.book.settings()
    if(!this.opts.mute){
      this.audio.unlock()
      if(this.mode==='play'||inScene(this.mode))this.radio.resume()
    }
    if(this.mode==='play')this.hud.note(this.opts.mute?'Sound muted':'Sound on',this.opts.mute?'mute':'sound',1.4)
    else if(!inScene(this.mode))this.refresh()
  }

  pauseOnBlur() {
    this.audio.background(true)
    this.input.clear()
    if(this.mode==='play'||inScene(this.mode))this.menu('pause')
    this.save()
  }

  menu(name) {
    if(!screens[name])return
    if(name==='pause'){
      this.history.length=0
    }else {
      this.history.push(this.location())
    }
    if(name==='help')this.guideType=this.input.type
    if(name==='dock')this.shop='ship'
    if(name==='journal')this.leaf=this.s.phase===7?'jobs':'notes'
    this.show(name)
    this.save()
  }

  location() {
    const element=document.activeElement
    return {name:this.mode,offset:this.panel.querySelector('.pages')?.scrollTop||0,
      action:element?.dataset.do,arg:element?.dataset.arg,index:choices(this.panel).indexOf(element)}
  }

  refresh() {
    this.show(this.mode,this.location())
  }

  show(name,prior) {
    if(this.mode==='play' && (name==='lost'||inScene(name)))this.input.brakeForMenu()
    if(!inScene(name))this.audio.silenceVoice()
    this.replay=''
    this.mode=name
    this.ocean.cinematic=inScene(name)
    this.debt=0
    this.input.clear()
    const panel=this.panel
    document.body.dataset.screen=name
    document.body.classList.toggle('still',this.opts.reduce)
    const title=name==='title'||this.history.some(h=>h.name==='title')
    const sun=name==='ending'||name==='home'||['ending','home'].includes(this.book.story)&&!title
    panel.className=(title?'cover':sun?'sunrise':'')+(name==='title'||inScene(name)||name==='home'?' full':' menu')
    this.hud.root.hidden=true
    panel.hidden=false
    panel.innerHTML=screens[name](this)
    panel.scrollTop=0
    if(name==='dock'&&this.shop==='ship'){
      const art=this.ocean.art.study
      art.alt='Lantern, with its side plate off to show two air flasks and a coiled winch line.'
      panel.querySelector('[data-drawing]').replaceWith(art)
    }
    if(name==='chart')drawChart(this)
    if(name==='home')this.daybreak.elapsed=Math.max(this.daybreak.elapsed,8)
    if(sun)this.daybreak.draw(0)
    if(name==='journal'&&this.leaf==='notes')stamps(this)
    const nodes=choices(panel)
    const matching=prior?.action&&nodes.find(n=>n.dataset.do===prior.action&&n.dataset.arg===prior.arg)
    const primary=panel.querySelector('[data-primary]')
    const focus=matching||prior&&nodes[prior.index]||primary||nodes[0]||panel
    if(prior){
      const scroller=panel.querySelector('.pages')
      if(scroller)scroller.scrollTop=prior.offset
    }
    focus.focus({preventScroll:true})
    if((this.input.type==='pad'||this.input.type==='key')&&prior)focus.scrollIntoView({block:'nearest'})
  }

  play() {
    this.history.length=0
    this.audio.silenceVoice()
    this.input.clear()
    this.mode='play'
    this.ocean.cinematic=false
    this.debt=0
    this.panel.hidden=true
    this.panel.replaceChildren()
    this.hud.root.hidden=false
    document.body.dataset.screen='play'
    this.canvas.focus({preventScroll:true})
    this.radio.resume()
    this.hud.update(0)
    this.ocean.draw(0,true)
    this.lastTime=performance.now()
    this.save()
  }

  resume() {
    const {s,book}=this
    this.history.length=0
    if(s.lost){
      this.ocean.draw(0,true)
      this.show('lost')
    } else if(book.story){
      if(book.story==='home')this.show('home')
      else {
        this.ocean.draw(0,true)
        this.radio.scene()
      }
    } else this.play()
  }

  start(reset=false) {
    if(reset||!this.book.started){
      this.book.reset()
      this.book.started=true
      this.s.reset()
      this.daybreak.elapsed=0
      this.radio.clear()
      this.hud.clear()
      this.audio.lastHit=-5
      this.audio.lastBeat=this.audio.lastTide=-1
    }
    this.ocean.recenter()
    this.resume()
  }

  back() {
    if(this.mode==='title')return
    if(this.mode==='home')return this.select('epilogue')
    if(this.mode==='lost')return this.select('retry')
    if(inScene(this.mode))return this.menu('pause')
    const prev=this.history.pop()
    if(!prev||prev.name==='play')this.resume()
    else this.show(prev.name,prev)
  }

  command(id,arg=0) {
    if(!this.s.command(id,arg))return false
    for(const e of this.s.collect())this.audio.event(e,this.s)
    if(id===2||id===3||id===4){
      this.ocean.recenter()
      this.radio.clear()
      this.hud.clear()
    }
    this.save()
    return true
  }

  select(action,arg) {
    const n=Number(arg)
    switch(action) {
      case 'title':
        this.history.length=0
        this.save();this.show('title')
        break
      case 'start':this.start();break
      case 'reset':this.start(true);break
      case 'back':this.back();break
      case 'resume':this.resume();break
      case 'mute':this.toggleMute();break
      case 'audition':
        this.audio.say('n4')
        this.replay='n4'
        this.replayLeft=lines.n4.length
        break
      case 'assist':
        this.opts.assist=n
        this.book.settings();this.refresh()
        break
      case 'switch':
        if(arg==='mute'){this.toggleMute();break}
        this.opts[arg]=!this.opts[arg]
        if(arg==='low'){
          this.ocean.resize()
          if(this.book.started)this.ocean.draw(0,true)
        }
        this.book.settings();this.refresh()
        break
      case 'scheme':this.guideType=arg;this.refresh();break
      case 'shop':this.shop=arg;this.refresh();break
      case 'leaf':this.leaf=arg;this.refresh();break
      case 'fit':
      case 'special':
        if(this.command(action==='fit'?1:6,n))this.refresh()
        break
      case 'travel':
        if(this.command(3,n))this.play()
        break
      case 'job':
        if(this.command(n===2?4:5,n))this.play()
        break
      case 'replay':
        if(this.replay===arg){
          this.audio.silenceVoice()
          this.replay=''
        }else{
          this.audio.say(arg)
          this.replay=arg
          this.replayLeft=lines[arg].length
        }
        this.replayStyle()
        break
      case 'calm':
        this.opts.assist=1
        this.book.settings()
        this.select('retry')
        break
      case 'retry':
        if(this.command(2))this.play()
        break
      case 'flask':
        if(this.s.lost&&this.s.cost[0]>0&&this.s.brass>=this.s.cost[0]&&this.command(2)){
          this.command(1,0)
          this.play()
          this.hud.note('New flask · +17 seconds of air','tank',3.2)
        }
        break
      case 'skip':this.radio.dismiss();break
      case 'next':this.radio.next();break
      case 'epilogue':
        this.book.story=''
        this.command(3,0)
        this.play()
        this.menu('journal')
        break
      default:this.menu(action)
    }
  }

  replayStyle() {
    for(const node of this.panel.querySelectorAll('.record')){
      node.setAttribute('aria-pressed',node.dataset.arg===this.replay?'true':'false')
    }
  }

  dive(dt) {
    this.debt+=dt
    let checkpoint=false
    while(this.debt>=stepLength&&this.mode==='play') {
      this.debt-=stepLength
      const [x,y,b]=this.input.frame()
      if((b&4)&&(!this.s.reefs||this.s.escort)){
        this.hud.note(this.s.escort?'Surge rests while towing a fry':'Surge unlocks at your first reef','surge',2)
      }
      for(const event of this.s.step(x,y,b,this.opts.assist)){
        const [id,n]=event
        this.ocean.event(id,n)
        this.audio.event(event,this.s)
        this.radio.event(id,n)
        if(id===5||id>=7)checkpoint=true
      }
    }
    if(checkpoint)this.save()
    if(this.mode==='play')this.hud.update(dt)
  }

  tick(t) {
    const dt=Math.max(0,Math.min(.16,(t-(this.lastTime||t))/1000))
    this.lastTime=t
    this.input.poll(t)
    const active=this.mode==='play'||inScene(this.mode)
    if(active){
      this.book.elapsed+=dt
      this.sinceSave+=dt
      this.radio.update(dt)
      if(this.mode==='play')this.dive(dt)
      if(this.sinceSave>1.35)this.save()
      const interval=this.opts.low?32:0
      if(this.mode!=='ending'&&this.mode!=='home'&&t-this.lastDraw>=interval){
        this.ocean.draw(Math.min(.125,(t-this.lastDraw)/1000))
        this.lastDraw=t
      }
    }else if(this.mode==='journal'&&!this.opts.reduce&&this.leaf==='notes'&&t-this.lastStamp>66){
      stamps(this,t/1000)
      this.lastStamp=t
    }
    if((this.mode==='ending'||this.mode==='home')&&!this.opts.reduce&&t-this.lastDraw>30){
      this.daybreak.draw(Math.min(.12,(t-this.lastDraw)/1000))
      this.lastDraw=t
    }
    if(this.replay){
      this.replayLeft-=dt
      if(this.replayLeft<=0){
        this.replay=''
        this.audio.silenceVoice()
        this.replayStyle()
      }
    }
    this.audio.sync(this.s,this.mode)
    requestAnimationFrame(t=>this.tick(t))
  }
}

async function launch(){
  decorate()
  const [game,art]=await Promise.all([
    startEngine(),
    loadArt(fraction=>{el('loading-text').textContent='Lowering Lantern · '+Math.round(fraction*100)+'%'})
  ])
  new Expedition(game,art)
}
launch().catch(error=>{
  console.error(error)
  el('panel').innerHTML=`<div class="loading"><h1 id="screenHeading">Line interrupted</h1>
    <p>We couldn’t load the dive. Check your connection and try again.</p><button class="button gold">Reconnect</button></div>`
  el('panel').querySelector('button').onclick=()=>location.reload()
})
