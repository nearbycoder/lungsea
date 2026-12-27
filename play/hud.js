import {icon} from '../icons.js'
import {actionName,chapters,depthAt,journalHeading,objective,regions} from './messages.js'

const el=name=>document.getElementById(name)
const label=(node,text)=>{
  const str=String(text)
  if(node.textContent!==str)node.textContent=str
}
const button=name=>document.querySelector('[data-act="'+name+'"]')

export class Hud {
  constructor(app){
    this.app=app
    this.root=el('hud')
    this.elements={}
    for (const node of this.root.querySelectorAll('[id]')) this.elements[node.id]=node
    this.buttons=Object.fromEntries(['flash','winch','surge','brake'].map(name=>[name,button(name)]))
    this.air=el('airbar').firstElementChild
    this.winch=this.buttons.winch.querySelector('span')
    this.seconds=0
    this.lastTide=-2
    this.lastId=''
    this.affordable=false
  }
  note(text,sign='shell',duration=2.8,priority=1) {
    if(this.seconds>0&&priority<this.priority)return
    this.priority=priority
    this.seconds=duration
    const node=this.elements.notice
    node.innerHTML=icon(sign,19)+'<span>'+text+'</span>'
    node.hidden=false
    node.className=priority>1?'major':''
  }
  caption(line) {
    const node=this.elements.caption
    const show=!!line && this.app.opts.captions
    if(show&&line.id!==this.lastId){
      node.innerHTML='<b>'+line.speaker+'</b> '+line.text
    }
    this.lastId=show?line.id:''
    node.hidden=!show
  }
  clear(){
    this.seconds=0
    this.elements.notice.hidden=true
    this.elements.tool.hidden=true
    this.caption(null)
  }
  gauge(name,portion,active,locked=false) {
    const b=this.buttons[name]
    const fill=Math.round(Math.min(1,Math.max(0,portion))*72)*5
    if(b.fill!==fill){
      b.fill=fill
      b.style.setProperty('--fill',fill+'deg')
    }
    b.classList.toggle('locked',locked)
    b.classList.toggle('ready',!!active&&!locked)
    if(locked!==b.locked){
      b.locked=locked
      b.setAttribute('aria-disabled',locked?'true':'false')
    }
  }
  update(dt) {
    const {app,buttons:b,elements:e}=this
    const {s,input,opts}=app
    const pct=opts.assist===1?100:Math.min(100,Math.ceil(100*s.air/s.tank))
    if(pct!==this.percent){
      this.percent=pct
      e.airbar.setAttribute('aria-valuenow',pct)
      this.air.style.transform='scaleX('+pct/100+')'
      e.meters.classList.toggle('danger',pct<24)
    }
    label(e.oxygen,opts.assist===1?'∞':pct+'%')
    label(e.depth,depthAt(s.y)+' m')
    label(e.location,regions[s.region])
    label(e.valves,s.valves)
    label(e.brass,s.brass)
    const affordable=s.cost.some(k=>k&&k<=s.brass)||s.price.some((k,i)=>s.graft[i]&&k>0&&k<=s.brass)
    e.fit.classList.toggle('available',!!affordable)
    const t=Math.round(Math.abs(s.tide)*32)
    if(t!==this.lastTide) {
      e.breath.lastElementChild.style.setProperty('--power',.15+.85*t/32)
      this.lastTide=t
    }
    label(e.tide,s.tide>0?'Exhale':'Inhale')
    e.breath.classList.toggle('pushing',s.tide>.36)
    const [title,hint]=objective(s,input.type)
    const postgame=s.buoy?'Pilot circuit':s.task===14?'A visitor':s.task===10?'After the rain':
      journalHeading[s.task===9?1:s.task===12||s.task===13?3:0]
    label(e.mission,s.phase===7?postgame:chapters[s.phase]+
      (s.phase===0?'  ·  '+[0,2,4,6,8].filter(i=>s.graft[i]||s.graft[i+1]).length+'/5':''))
    label(e.objective,title)
    label(e.hint,hint)
    const action=actionName[s.action]||'Winch'
    if(this.current!==action){
      this.current=action
      label(this.winch,action)
    }
    const flash=s.action===6||s.action===8||s.task===11||s.task===9
    this.gauge('winch',s.hook?s.spool:1,s.action&&!flash&&s.action!==7||s.action===1||s.action===2)
    this.gauge('flash',1-s.pulse/s.lampCd,flash&&s.pulse===0)
    this.gauge('surge',1-s.surge/s.jetCd,s.surge===0&&s.tide>.72,s.reefs===0||s.escort!==0)
    b.brake.classList.toggle('ready',input.brake||input.held.size>0||input.keys.has('KeyC'))
    if(s.phase===5) {
      e.tool.hidden=false
      e.tool.style.setProperty('--strain',Math.round(s.tension*100)+'%')
      e.tool.classList.toggle('taut',s.action===9)
      label(e.tool,s.action===9?'Release now':s.strain?'Pull east':'Tension '+Math.round(s.tension*100)+'%')
    } else e.tool.hidden=true
    if(this.seconds>0){
      this.seconds-=dt
      if(this.seconds<=0)e.notice.hidden=true
    }
    this.caption(app.radio.current)
  }
}
