import {lines} from './sound.js'
import {regions,reefNames,species} from './messages.js'

export const story={
  awakening:['i0','i1','i2','r0','r1'],
  ending:['i3','r4'],
  visitor:['i4','r5','i5','r6','i6']
}

export class Radio {
  queue=[]
  age=0
  current=null
  constructor(app){this.app=app}

  // Replays and story scenes use the same labelled, edited performances.
  queueOnce(id) {
    if(this.app.book.heard.has(id)||this.queue.includes(id))return
    this.queue.push(id)
    this.app.audio.buffered(id)
  }

  start(id) {
    const app=this.app
    this.age=0
    app.book.heard.add(id)
    this.current=lines[id]
    app.audio.say(id)
  }

  stop() {
    this.app.audio.silenceVoice()
    this.current=null
    this.age=0
  }

  clear() {
    this.queue.length=0
    this.stop()
  }

  resume() {
    if(this.current)this.app.audio.say(this.current.id,this.age)
  }

  next() {
    const {book}=this.app
    this.stop()
    if(++book.page >=story[book.story].length) {
      this.dismiss()
      return
    }
    this.scene()
  }

  scene() {
    const app=this.app
    const {story:key,page}=app.book
    this.clear()
    this.start(story[key][page])
    for(const id of story[key])app.audio.buffered(id)
    app.show(key)
    app.save()
  }

  dismiss() {
    const app=this.app
    const {book}=app
    this.clear()
    for(const id of story[book.story])book.heard.add(id)
    book.page=0
    if(book.story==='ending'){
      book.story='home'
      app.show('home')
    }else{
      book.story=''
      app.play()
    }
    app.save()
  }

  update(dt) {
    const {s,mode}=this.app
    if(mode==='play'){
      if(s.time<6&&!s.reeled)this.queueOnce('n0')
      if(s.time>6.3&&!s.reeled)this.queueOnce('n1')
      if(s.reeled&&this.queue[0]==='n1')this.queue.shift()
      if(s.reefs&&this.queue[0]==='n2')this.queue.shift()
      if(!this.current&&this.queue.length)this.start(this.queue.shift())
    }
    if(!this.current)return
    this.age+=dt
    if(this.age<this.current.length+.14)return
    if(story[mode])this.next()
    else this.stop()
  }

  event(id,n) {
    const app=this.app
    const {s,hud,book,input}=app
    switch(id) {
      case 3:
        hud.note(regions[n],'compass',2.45)
        if(n===1||n===2||n===3)this.queueOnce('m'+n)
        if(n===5){
          this.queueOnce('m4')
          for(const id of story.awakening)app.audio.buffered(id)
        }
        break
      case 5:
        hud.note(species[n][0]+' · Field note +3 brass','book',3)
        break
      case 6:
        if(app.opts.assist!==1)hud.note(['','Sting net · Flash to stun','Hot jet · Watch for sparks','Comb · Flash to retract','Hunter · Brake or flash'][n],'current',1.8)
        break
      case 7:
        if(n===1)hud.note('Your first reef delivery · +1 brass','gear',3)
        break
      case 8:
        hud.note((n?reefNames[n-1]:'Highwater')+' · Air refilling','anchor',1.75,0)
        break
      case 9:
        app.show('lost')
        break
      case 11:
        hud.note('Line slipped · Brake to hold steady','hook',2)
        break
      case 12:
        if(n===1){
          this.queueOnce('n2')
          const hint=input.type==='key'?'U to outfit':input.type==='pad'?'RB to outfit':'Tap ↑ to outfit'
          hud.note(s.reeled===1?'Valve +4 brass · '+hint:'Valve · +4 brass','valve',s.reeled===1?4.7:2.2)
        } else hud.note(n===2?'Salvage · +7 brass':'Air pearl · +65% air',n===2?'gear':'tank',2)
        break
      case 13:
        if(s.reefs===1){
          this.queueOnce('n3')
          this.queueOnce('m0')
          hud.note('Reef alive · Surge ready','surge',3.4,2)
        }else {
          this.queueOnce('n4')
          hud.note(reefNames[n]+' · Passage open','reef',2.9,2)
        }
        break
      case 14:
        if(n===1||n===7){
          book.story=n===1?'awakening':'ending'
          if(n===7)book.timeAtLight=s.time
          book.page=0
          this.scene()
        }else if(n<5){
          hud.note('Towline rigged · '+(n-1)+' of 3','anchor',2.8,2)
          if(n===4)app.audio.buffered('r2')
        }else{
          this.queueOnce(n===5?'r2':'r3')
          if(n===5)app.audio.buffered('r3')
          if(n===6)for(const name of story.ending)app.audio.buffered(name)
        }
        break
      case 15:
        hud.note(n===6?'Light a native animal first':n===7?'Wait for the heat to fade':n===8?'Flash the hollow first':'Swim closer to a target',n===0?'hook':'lamp',1.8)
        break
      case 17:
        if(n<9)hud.note('Hoop '+(n+1)+' · Surge refilled','surge',1)
        break
      case 18:
        hud.note('Circuit · '+n.toFixed(2)+' s · +20 brass','compass',5,2)
        break
      case 19:
        hud.note(n===3?'Last stay free!':'Stay '+n+' released','anchor',1.45,2)
        break
      case 21:
        hud.note('Fry in tow · Bring it home','heart',2.5,2)
        break
      case 22:
        hud.note('Fry safe · +25 brass · Rank III open','heart',4,2)
        break
      case 23:
        hud.note('Co-op delivery · +1 valve','valve',2.35,1)
        break
      case 24:
        book.story='visitor'
        book.page=0
        this.scene()
        break
      case 25:
        hud.note('Pip found scrap · +7 brass','heart',2.7,2)
        break
    }
  }
}
