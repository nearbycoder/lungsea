const clips = {
  n0: ['Easy, Lantern. Let the tide do half the work.', 4.37],
  n1: ['That glint there. Cast your line and reel it in.', 4.85],
  n2: ['Fit that valve to a hollow. Either one will do.', 4.72],
  n3: ['Look at that. It’s making air.', 3.86],
  n4: ['Our little reef is breathing.', 3.24],
  m0: ['A second wind. Try your new thrusters.', 4.68],
  m1: ['Flash the lamp. Even the stingers close their eyes.', 5.31],
  m2: ['See the sparks? Wait till the vent goes dark.', 5.28],
  m3: ['Listen. That pulse is getting stronger.', 4.36],
  m4: ['Hold still, Lantern. There’s something on the line.', 5.38],
  r0: ['Oh, Lantern. We’ve built our town in its throat.', 5.48],
  r1: ['The reefs can take the strain. Run a line back to the harbour.', 6.31],
  r2: ['All hands, cast off! We’re moving house.', 5],
  r3: ['We’re clear! Ride that breath all the way up.', 5.74],
  r4: ['There you are. I left a light on, just in case.', 6.18],
  i0: ['Little light. Are those your windows?', 4.86],
  i1: ['I have held my breath to keep them dry.', 5.25],
  i2: ['Please. Move them off my tongue.', 4.76],
  i3: ['Ah. I can taste the rain again.', 5.4],
  i4: ['All my little ones are home.', 4.48],
  r5: ['Is that Pip? Oh, she’s followed you.', 3.93],
  i5: ['She likes your light.', 2.32],
  i6: ['Bring her home for supper.', 2.92],
  r6: ['Watch what she does when she spots a bit of brass.', 3]
}
export const lines=Object.fromEntries(Object.entries(clips).map(([id,[text,length]])=>[
  id,{id,text,length,speaker:id[0]==='i'?'The island':'Ruth'}
]))

const music=['tide','umbra','return']
const foley=['water','motor','impact','flash','jet','winch','pulse','pip','glass','drum','exhale','bloom']

export class Mixer {
  constructor(opts) {
    this.opts=opts
    this.buffers=new Map()
    this.active=new Map()
    this.low=false
    this.started=false
    this.moving=false
    this.vocal=false
    this.lastBeat=-1
    this.lastTide=-1
    this.voiceToken=0
    this.lastHit=-5
    this.onBlocked=()=>{}
  }

  async buffered(name) {
    if(!this.context) return null
    if (!this.buffers.has(name)) {
      this.buffers.set(name,fetch('../sound/'+name+'.mp3')
        .then(r=>{if(!r.ok) throw Error(name); return r.arrayBuffer()})
        .then(bytes=>this.context.decodeAudioData(bytes))
        .catch(()=>null))
    }
    return this.buffers.get(name)
  }

  unlock() {
    if(!window.AudioContext) return
    if(!this.context) {
      const ctx=this.context=new AudioContext({latencyHint:'interactive'})
      this.main=ctx.createGain()
      const limiter=ctx.createDynamicsCompressor()
      limiter.threshold.value=-6
      limiter.ratio.value=12
      limiter.knee.value=5
      this.main.connect(limiter).connect(ctx.destination)
      this.buses={}
      for(const name of ['music','effects','voice']){
        this.buses[name]=ctx.createGain()
        this.buses[name].connect(this.main)
      }
      this.levels()
    }
    if(this.context.state==='suspended') {
      this.context.resume().catch(()=>this.onBlocked())
    }
    if(this.started || this.opts.mute)return
    this.started=true
    for(const name of ['n0','n1','n2','n3','n4','m0',...foley]) this.buffered(name)
    this.loop('water')
    this.loop('motor')
  }

  background(hidden) {
    this.hidden=hidden
    this.levels()
  }

  levels() {
    if(!this.context)return
    const t=this.context.currentTime
    const opt=this.opts
    this.main.gain.setTargetAtTime(opt.mute || this.hidden ? 0 : opt.master/100,t,.04)
    for(const name in this.buses){
      const dim=this.vocal && name!=='voice' ? .49:1
      this.buses[name].gain.setTargetAtTime(dim*opt[name]/100,t,.085)
    }
  }

  input(name,buffer,bus,level,rate=1,loop=false,at=0,offset=0) {
    const ctx=this.context
    const source=ctx.createBufferSource()
    const gain=ctx.createGain()
    source.buffer=buffer
    source.playbackRate.value=rate
    source.loop=loop
    gain.gain.value=level
    source.connect(gain)
    // Small band shaping preserves consonants over the propellers.
    if(bus==='voice') {
      const filter=ctx.createBiquadFilter()
      filter.type='lowpass'
      filter.frequency.value=name[0]==='i'?4800:7800
      gain.connect(filter).connect(this.buses[bus])
      const delay=ctx.createDelay()
      const echo=ctx.createGain()
      delay.delayTime.value=name[0]==='i'?.23:.074
      echo.gain.value=name[0]==='i'?.168:.056
      filter.connect(delay).connect(echo).connect(this.buses[bus])
    }else gain.connect(this.buses[bus])
    source.start(at,offset)
    return {name,source,gain:gain.gain}
  }

  async loop(name) {
    const buffer=await this.buffered(name)
    if(!buffer)return
    const song=music.includes(name)
    if(song && this.song!==name)return
    this.active.set(name,this.input(name,buffer,song?'music':'effects',0,1,true))
  }

  async fx(name,volume=.7,rate=1,delay=0) {
    if(!this.context||this.opts.mute||!this.opts.effects||this.context.state!=='running')return
    const buffer=await this.buffered(name)
    if(buffer)this.input(name,buffer,'effects',volume,rate,false,this.context.currentTime+delay)
  }

  silenceVoice() {
    this.voiceToken++
    if(this.voice){
      const t=this.context.currentTime
      this.voice.gain.setTargetAtTime(0,t,.018)
      this.voice.source.stop(t+.11)
    }
    this.voice=null
    this.vocal=false
    this.levels()
  }

  async say(id,offset=0) {
    this.silenceVoice()
    this.vocal=true
    this.levels()
    const token=this.voiceToken
    const requested=performance.now()
    if(!this.context||this.opts.mute||!this.opts.voice)return
    const b=await this.buffered(id)
    if(!b||token!==this.voiceToken||this.context.state!=='running') return
    const skip=offset+(performance.now()-requested)/1000
    if(skip<b.duration){
      this.voice=this.input(id,b,'voice',1,1,false,0,skip)
    }
  }

  setSong(name) {
    if(this.song===name || !this.started || this.opts.mute)return
    this.song=name
    for (const key of music) {
      const prior=this.active.get(key)
      if(key!==name && prior) {
        const t=this.context.currentTime
        prior.gain.setTargetAtTime(0,t,.5)
        prior.source.stop(t+2)
        this.active.delete(key)
        this.buffers.delete(key)
      }
    }
    if(name)this.loop(name)
  }

  // One master envelope per layer. Frame updates follow actual speed and
  // respiratory state, keeping audio independent of monitor refresh rate.
  sync(s,mode) {
    if(!this.started||this.opts.mute)return
    const running=mode==='play'
    const ending=mode==='ending'
    const story=mode==='awakening'||mode==='visitor'
    const t=this.context.currentTime
    const musicName=s.phase>=2 && s.phase<7 || ending?'return':(s.region===3||s.region===4||s.region===5)?'umbra':'tide'
    if(mode!=='title')this.setSong(musicName)
    const duty=Math.min(1,Math.hypot(s.driveX,s.driveY))
    for(const [key,track] of this.active){
      if(key==='motor'){
        track.gain.setTargetAtTime(running?.035+duty*.42:0,t,.099)
        track.source.playbackRate.setTargetAtTime(.82+duty*.29+(s.boost>0?.35:0),t,.087)
      }else if(key==='water'){
        track.gain.setTargetAtTime(running?.46:ending?.19:.21,t,.5)
      }else {
        // Hide the file boundary on musical loops.
        if(!track.t0)track.t0=t
        const span=track.source.buffer.duration
        const f=(t-track.t0)%span
        const envelope=Math.min(f/.88,1,(span-f)/1.35)
        track.gain.setTargetAtTime(envelope*(running?.72:ending?.78:story?.34:.14),t,.22)
      }
    }
    if(!running)return
    const breath=Math.floor((s.time-1)/8)
    if(breath!==this.lastTide && breath>=0){
      this.fx('exhale',s.phase===6?.67:.31,.96)
      this.lastTide=breath
    }
    const beat=Math.floor(s.time/2.05)
    if((s.region===5||s.air/s.tank<.25)&&beat!==this.lastBeat) {
      this.lastBeat=beat
      this.fx('pulse',s.region===5?.82:.69,s.region===5?1:1.24)
    }
  }

  event([type,n],s) {
    switch(type){
      case 1:
        if(s.time-this.lastHit>.27){this.fx('impact',.29,1.09);this.lastHit=s.time}
        break
      case 2: this.fx('jet',.65,1+n*.18);break
      case 4: this.fx('flash',.57,.9);break
      case 5: this.fx(['pip','drum','glass','pip'][s.world.fauna[n][3]],.9,1,.24);break
      case 6: this.fx('impact',1,.88);this.fx('motor',.41,1.36);break
      case 8: this.fx('flash',.33,1.43);break
      case 9: this.fx('exhale',.63,.81);break
      case 10: this.fx('winch',.57,1.39);break
      case 11: this.fx('impact',.44,1.7);break
      case 12: this.fx('impact',.56,1.26);this.fx('flash',.41,1.56,.05);break
      case 13: this.fx('bloom',.92);break
      case 14: this.fx(n===1||n===7?'pulse':n===6?'exhale':'bloom',.74);break
      case 15: this.fx('impact',.28,1.85);break
      case 16: case 20: this.fx('winch',.55,1.85);break
      case 17: this.fx('flash',.48,1+n*.058);break
      case 18: case 22: this.fx('bloom',.84);break
      case 19: this.fx('impact',.93,.67);this.fx('jet',.7,.74);break
      case 21: this.fx('pip',.88);break
      case 23: this.fx('drum',.52,1.41);break
      case 24: this.fx('pulse',.61);break
      case 25: this.fx('pip',.59,1.11);break
    }
  }
}
