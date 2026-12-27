const bindings = {
  winch: [1,'Space','A'], flash:[2,'F','X'], surge:[4,'Shift','B'], brake:[8,'C','Y'],
  chart:[0,'M','View'], dock:[0,'U','RB'], pause:[0,'Esc','Menu'], journal:[0,'L','LB']
}
const moves = {KeyW: [0,-1], ArrowUp:[0,-1], KeyA:[-1,0], ArrowLeft:[-1,0],
               KeyS:[0,1], ArrowDown:[0,1], KeyD:[1,0], ArrowRight:[1,0]}
const keys={Space:'winch',KeyE:'winch', KeyF:'flash',ShiftLeft:'surge',ShiftRight:'surge',
            KeyC:'brake',KeyM:'chart',KeyU:'dock',KeyP:'pause',Escape:'pause',KeyL:'journal'}
const dead = v => Math.abs(v) < .16 ? 0 : Math.sign(v)*(Math.abs(v)-.16)/.84
const limit = x => Math.min(1,Math.max(-1,x))

export function choices(root) {
  return [...root.querySelectorAll('button:not(:disabled),a[href],input')].filter(b=>b.getClientRects().length)
}

export class Input {
  keys=new Set()
  axes=[0,0]
  buttons=0
  last=[]
  hold=0
  joy=null
  mouse=null
  padIndex=-1
  brake=false
  held=new Set()
  blocked=new Set()
  blockUntil=0
  constructor(app) {
    this.app=app
    this.field=app.canvas
    this.stick=document.getElementById('stick')
    this.type=window.matchMedia('(pointer:coarse)').matches?'touch':'key'
    this.announce(this.type)
    window.addEventListener('keydown',e=>this.key(e))
    window.addEventListener('keyup',e=>{this.keys.delete(e.code);this.blocked.delete(e.code)})
    window.addEventListener('pointerdown',e=>{
      if(e.isPrimary)this.announce(e.pointerType==='touch'?'touch':'mouse')
      app.audio.unlock()
    },true)
    this.field.addEventListener('pointerdown',e=>this.begin(e))
    this.field.addEventListener('pointermove',e=>this.move(e))
    this.field.addEventListener('contextmenu',e=>e.preventDefault())
    this.stick.addEventListener('pointerdown',e=>this.begin(e))
    this.stick.addEventListener('pointermove',e=>this.move(e))
    for(const e of ['pointerup','pointercancel','lostpointercapture']) window.addEventListener(e,event=>this.end(event))
    window.addEventListener('gamepaddisconnected',e=>{
      if(e.gamepad.index===this.padIndex) { this.clear();this.padIndex=-1;this.announce('key');this.app.pauseOnBlur() }
    })
    window.addEventListener('blur',()=>app.pauseOnBlur())
    document.addEventListener('visibilitychange',()=>{if(document.hidden)app.pauseOnBlur()})
    window.addEventListener('pagehide',()=>app.save())
    for(const el of document.querySelectorAll('[data-act]')) {
      el.addEventListener('pointerdown',e=>{
        if(app.mode!=='play'||e.button!==0)return
        if(el.dataset.act==='brake') {
          this.held.add(e.pointerId)
          el.setPointerCapture(e.pointerId)
        }else this.action(el.dataset.act)
      })
      // Secondary contacts do not produce synthetic click events. Handle
      // those above and reserve click for non-pointer activation.
      el.addEventListener('click',e=>{
        if(!e.detail && el.dataset.act!=='brake')this.action(el.dataset.act)
      })
    }
  }

  announce(type) {
    if (document.body.dataset.input===type)return
    this.type=type
    document.body.dataset.input=type
    for(const el of document.querySelectorAll('[data-binding]')) {
      const b=bindings[el.dataset.binding]
      el.textContent=b?.[type==='pad'?2:1]||''
    }
  }

  action(name) {
    if(this.app.mode!=='play')return
    const bit=bindings[name]?.[0]
    if(bit)this.buttons|=bit
    else this.app.menu(name)
  }

  key(e) {
    if(e.metaKey||e.ctrlKey||e.altKey)return
    this.announce('key')
    this.app.audio.unlock()
    if(e.code==='KeyK'){e.preventDefault();if(!e.repeat)this.app.toggleMute();return}
    if(this.app.mode!=='play'){
      if(performance.now()<this.blockUntil && (moves[e.code]||e.code==='Space'||e.code==='KeyE')){
        e.preventDefault()
        return
      }
      if(e.repeat&&moves[e.code]&&this.blocked.has(e.code)){e.preventDefault();return}
      const f=document.activeElement
      const inside=this.app.panel.contains(f) && f.closest('a,button,input')
      if(e.code==='Escape'||e.code==='KeyP') {
        e.preventDefault()
        if(!e.repeat)this.app.back()
      } else if(e.code==='Space'||e.code==='Enter') {
        e.preventDefault()
        if(!e.repeat)this.press()
      } else if(moves[e.code]) {
        if(inside&&f.tagName==='INPUT'&&['ArrowLeft','ArrowRight'].includes(e.code))return
        e.preventDefault()
        this.navigate(...moves[e.code])
      } else if(e.code==='Tab'){
        const list=choices(this.app.panel)
        if(!list.length)return
        if(!inside||(!e.shiftKey&&f===list.at(-1))||(e.shiftKey&&f===list[0])){
          e.preventDefault()
          this.focus(e.shiftKey?list.at(-1):list[0])
        }
      }else if(keys[e.code]===this.app.mode&&!e.repeat)this.app.back()
      return
    }
    if(e.code==='Tab'||e.code==='Slash'){
      e.preventDefault()
      this.app.menu(e.code==='Tab'?'pause':'help')
      return
    }
    if(moves[e.code]||keys[e.code]){
      e.preventDefault()
      if(e.repeat)return
      this.keys.add(e.code)
      if(keys[e.code])this.action(keys[e.code])
    }
  }

  focus(el) {
    if(!el)return
    el.focus({preventScroll:true})
    el.scrollIntoView({block:'nearest',inline:'nearest'})
  }

  press() {
    const panel=this.app.panel, current=document.activeElement
    if(panel.contains(current) && current.matches('a,button,input')) {current.click();return}
    const el=panel.querySelector('[data-primary]') || choices(panel)[0]
    if(el&&!el.disabled)el.click()
  }

  scroll(amount) {
    const pane=this.app.panel.querySelector('.pages')
    if(!pane)return false
    const prior=pane.scrollTop
    pane.scrollTop+=Math.max(pane.clientHeight*.7,110)*amount
    return prior!==pane.scrollTop
  }

  navigate(dx,dy) {
    const els=choices(this.app.panel)
    if(!els.length)return
    const f=document.activeElement
    if(!els.includes(f))return this.focus(this.app.panel.querySelector('[data-primary]')||els[0])
    if(f.tagName==='INPUT' && dx){
      if(dx>0)f.stepUp(1)
      else f.stepDown(1)
      f.dispatchEvent(new Event('input',{bubbles:true}))
      return
    }
    // Cross the cutaway illustration in reading order. A distance-only
    // search would skip the first modules on wide screens.
    if(f.dataset.do==='shop' && dy>0){
      const first=els.find(el=>['fit','special'].includes(el.dataset.do))
      if(first)return this.focus(first)
    }
    const base=f.getBoundingClientRect()
    let best=null, score=Infinity
    for(const el of els){
      if(el===f)continue
      const r=el.getBoundingClientRect()
      const x=r.x+r.width/2-base.x-base.width/2,y=r.y+r.height/2-base.y-base.height/2
      const along=x*dx+y*dy, off=Math.abs(x*dy-y*dx)
      if(along<4)continue
      const cost=along+off*1.65+off*off/(along+140)
      if(cost<score){score=cost;best=el}
    }
    if(!best&&dy&&this.scroll(dy))return
    this.focus(best||els[(els.indexOf(f)+(dx+dy)+els.length)%els.length])
  }

  begin(e) {
    if(this.app.mode!=='play')return
    e.preventDefault()
    const id=e.pointerId, x=e.clientX, y=e.clientY
    if(e.pointerType==='touch') {
      if(this.joy)return
      const small=this.stick.getBoundingClientRect()
      const near=Math.hypot(x-small.x-small.width/2,y-small.y-small.height/2)<=small.width*.6
      this.joy={id,x:near?small.x+small.width/2:x,y:near?small.y+small.height/2:y,dx:0,dy:0}
      this.stick.style.left=this.joy.x+'px'
      this.stick.style.top=this.joy.y+'px'
      this.stick.classList.add('dragging')
    }else{
      if(e.button===2){this.action('winch');return}
      if(e.button!==0)return
      const s=this.app.s
      const [px,py]=this.app.ocean.pointer(x,y)
      if(s.action&&Math.hypot(px-s.reelX,py-s.reelY)<60){
        this.action(s.action===6||s.action===8?'flash':'winch')
        return
      }
      this.mouse={id,x,y}
    }
    e.currentTarget.setPointerCapture(id)
    this.move(e)
  }

  move(e){
    if(e.pointerId===this.joy?.id) {
      const stick=this.joy
      const x=e.clientX-stick.x,y=e.clientY-stick.y
      const r=this.stick.clientWidth*.365
      const len=Math.max(r,Math.hypot(x,y))
      stick.dx=x/len;stick.dy=y/len
      this.stick.firstElementChild.style.transform='translate('+stick.dx*r+'px,'+stick.dy*r+'px)'
    } else if(e.pointerId===this.mouse?.id){
      this.mouse.x=e.clientX;this.mouse.y=e.clientY
    }
  }

  end(e) {
    const id=e.pointerId
    if(this.joy?.id===id) {
      this.joy=null
      this.stick.classList.remove('dragging')
      this.stick.style.removeProperty('top')
      this.stick.style.removeProperty('left')
      this.stick.firstElementChild.style.transform='none'
    }
    if(this.mouse?.id===id)this.mouse=null
    this.held.delete(id)
  }

  // When the tank runs dry or the island speaks, require a fresh menu
  // movement. A thumb holding the helm must not also pick a menu item.
  brakeForMenu() {
    this.blockUntil=performance.now()+310
    for(const code of this.keys)this.blocked.add(code)
    this.waitForCentre=this.type==='pad'
  }

  clear() {
    if(this.joy)this.end({pointerId:this.joy.id})
    this.held.clear()
    this.axes=[0,0]
    this.keys.clear()
    this.buttons=0
    this.mouse=null
    this.brake=false
  }

  poll(now) {
    if(!navigator.getGamepads||document.hidden||!document.hasFocus())return
    const pad=Array.from(navigator.getGamepads()).find(p=>p?.connected && p.mapping==='standard')
    if(!pad)return
    if(this.padIndex!==pad.index){this.padIndex=pad.index;this.last=[]}
    const pressed=pad.buttons.map(b=>b.pressed||b.value>.57)
    const x=dead(pad.axes[0]||0)+(pressed[15]?1:0)-(pressed[14]?1:0)
    const y=dead(pad.axes[1]||0)+(pressed[13]?1:0)-(pressed[12]?1:0)
    const tap=i=>pressed[i]&&!this.last[i]
    const active=pressed.some((v,i)=>v&&!this.last[i]) || Math.hypot(x,y)>.12
    if(active) {
      this.announce('pad')
      this.app.audio.unlock()
    }
    this.axes=[x,y]
    this.brake=pressed[3]||pressed[6]
    if(this.waitForCentre && Math.max(Math.abs(x),Math.abs(y))<.24)this.waitForCentre=false
    if(this.app.mode!=='play'&&Math.abs(pad.axes[3]||0)>.21) {
      const delta=Math.min(54,now-(this.lastPoll||now))
      this.scroll(pad.axes[3]*delta*.0023)
    }
    this.lastPoll=now
    if(this.app.mode==='play') {
      const name=['winch','surge','flash',null,'journal','dock',null,'surge','chart','pause']
      for(let i=0;i<name.length;i++)if(name[i]&&tap(i))this.action(name[i])
    }else if(tap(1)||tap(9))this.app.back()
    else if(now<this.blockUntil||this.waitForCentre)this.hold=0
    else if(tap(0))this.press()
    else if(Math.max(Math.abs(x),Math.abs(y))>.42){
      if(!this.hold||now>this.hold){
        this.navigate(...(Math.abs(x)>Math.abs(y)?[Math.sign(x),0]:[0,Math.sign(y)]))
        this.hold=now+(this.hold?165:355)
      }
    }else this.hold=0
    this.last=pressed
  }

  frame(){
    let [x,y]=this.axes
    for(const key of this.keys){
      const d=moves[key]
      if(d){x+=d[0];y+=d[1]}
    }
    if(this.joy){x=dead(this.joy.dx);y=dead(this.joy.dy)}
    if(this.mouse){
      const [px,py]=this.app.ocean.pointer(this.mouse.x,this.mouse.y)
      const dx=px-this.app.s.x,dy=py-this.app.s.y
      const d=Math.max(70,Math.hypot(dx,dy))
      x=dx/d;y=dy/d
    }
    let b=this.buttons
    if(this.brake||this.held.size||this.keys.has('KeyC'))b|=8
    this.buttons=0
    return [limit(x),limit(y),b]
  }
}
