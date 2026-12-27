import {story} from './radio.js'
import {lines} from './sound.js'

// Store the entire simulation frame, including objects currently on the line.
// The settings live separately, so a new expedition keeps comfort choices.
const bookKey='lungsea.dive.v1'
const optionsKey='lungsea.settings.v1'

export class Logbook {
  durable=true
  invalid=false
  constructor(){
    const prefs=this.read(optionsKey)
    this.opts={
      master:85, music:80, voice:100, effects:80,
      mute:false, assist:0, captions:true, guide:true,
      low:false, reduce:window.matchMedia('(prefers-reduced-motion: reduce)').matches
    }
    if(prefs) for(const name in this.opts){
      const v=prefs[name]
      if(typeof v==='boolean' && typeof this.opts[name]==='boolean')this.opts[name]=v
      else if(typeof this.opts[name]==='number' && Number.isInteger(v) && v>=0 && v<=(name==='assist'?2:100))this.opts[name]=v
    }
    this.reset()
    // Make read-only storage visible before the first descent.
    this.settings()
  }
  reset() {
    this.heard=new Set()
    this.story=''
    this.page=0
    this.timeAtLight=0
    this.visited=0
    this.elapsed=0
    this.started=false
    this.invalid=false
  }
  read(key) {
    try {
      const str=localStorage.getItem(key)
      if(str)return JSON.parse(str)
    }catch(e){
      if(e instanceof SyntaxError)this.invalid=key===bookKey
      else this.durable=false
    }
  }
  load(game) {
    const data=this.read(bookKey)
    if(!data)return
    if(data.version!==1 || !game.restore(data.frame)){
      this.invalid=true
      return
    }
    this.started=true
    for(const id of Array.isArray(data.heard)?data.heard:[])if(typeof id==='string'&&Object.hasOwn(lines,id))this.heard.add(id)
    if(game.phase===1&&data.story==='awakening'||game.phase===7&&['ending','home'].includes(data.story)||
       game.pip&&data.story==='visitor'){
      this.story=data.story
      this.page=Number.isInteger(data.page)&&data.page>=0&&data.page<story[this.story]?.length?data.page:0
    }
    for(const n of ['timeAtLight','visited','elapsed'])this[n]=Number.isFinite(data[n])&&data[n]>0?data[n]:0
  }
  write(key,value) {
    try {
      localStorage.setItem(key,JSON.stringify(value))
    } catch {this.durable=false}
  }
  settings(){this.write(optionsKey,this.opts)}
  save(game) {
    if(!this.started)return
    const {heard,story,page,timeAtLight,visited,elapsed}=this
    this.write(bookKey,{version:1,frame:game.save(),heard:[...heard],story,page,timeAtLight,visited,elapsed})
  }
}
