import {TAU, clamp, lerp, ring, glow, dot, line, gradient, radial, star, surface} from './ink.js'
import {Water} from './water.js'
import {Bed} from './bed.js'
import {Lantern} from './lantern.js'
import {marineLife} from './fauna.js'
import {landmarks,pickups} from './places.js'
import {Course} from './course.js'

const sin = Math.sin, cos = Math.cos
const palette = ['#89fff1','#ffe489','#ff8084']

export class Ocean {
  constructor(canvas,art,game,opts) {
    this.canvas=canvas
    this.c=canvas.getContext('2d',{alpha:false})
    this.opts=opts
    this.s=game
    this.art=art
    this.cam={x:game.x,y:game.y-73}
    this.water=new Water(art)
    this.bed=new Bed(game.world,art)
    this.boat=new Lantern(art)
    this.chart=new Course(game.world)
    this.age=game.time
    this.openAges=new Map()
    this.particles=[]
    this.traces=[]
    this.shake=0
    this.lastLatch=game.gates.slice()
    this.edge=this.vignette('#051024a6')
    this.alert=this.vignette('#a8224dc7')
    this.recenter()
  }

  vignette(shade) {
    const c=surface(384,384)
    c.fillStyle=radial(c,192,192,265,'#010a1a00','#010a1a00','#01152a28',shade)
    c.fillRect(0,0,384,384)
    c.fillStyle=gradient(c,0,0,0,73,'#0419329f','#01182d00')
    c.fillRect(0,0,384,76)
    return c.canvas
  }

  resize() {
    const el=this.canvas
    const rw=el.clientWidth, rh=el.clientHeight
    if(!rw||!rh)return
    const resolution = Math.min(devicePixelRatio,Math.sqrt((this.opts.low?960000:2600000)/(rw*rh)),2)
    el.width=Math.round(rw*resolution)
    el.height=Math.round(rh*resolution)
    const ratio=rw/rh
    // A portrait player sees farther vertically. Zoom out on short landscape
    // panels so neither touch controls nor the dashboard fill the water.
    this.h=clamp(1190/ratio,702,1050)
    this.w=ratio*this.h
    if(this.w<540){this.w=540;this.h=this.w/ratio}
    this.viewScale=rw/this.w
    this.narrow=rw<=690
    this.short=rh<=520
    this.trailAt=-1
  }

  recenter() {
    const s=this.s
    this.cam.x=s.x
    this.cam.y=s.y-73
    this.boat.wash.length=0
    this.boat.cable.reset(s.x,s.y+21)
    this.openAges.clear()
    this.lastLatch=s.gates.slice()
    this.particles.length=0
    this.traces.length=0
    this.trailAt=-1
    this.shake=0
    this.resize()
  }

  event(id,n) {
    const s=this.s
    if(id===1 || id===6 || id===19) this.shake=id===6?9:id===19?5:3
    if([1,5,6,12,13,14,17,19,22].includes(id)){
      let x=s.x,y=s.y
      const count=id===13?80:id===1?8:23
      if(id===13)[x,y]=s.world.sockets[n]
      if(id===5){x=s.fish[3*n];y=s.fish[3*n+1]}
      if(id===19){x=s.town;y=455}
      for(let i=0;i<count;i++) {
        const a=Math.random()*TAU, v=Math.random()*181+36
        const color=palette[id===6?2:(id===12||id===19)?1:0]
        this.particles.push({x,y,vx:cos(a)*v,vy:sin(a)*v,r:Math.random()*4+1,color,life:.72+Math.random()*.86})
      }
      for(let j=0;j<s.gates.length;j++) {
        if(s.gates[j]&&!this.lastLatch[j]) this.openAges.set(j,0)
      }
      this.lastLatch=s.gates.slice()
    }
    if (id===4) this.traces.push({x:s.flashX,y:s.flashY,age:0,r:s.lampRange})
    if (id===13) {
      const [x,y]=s.world.sockets[n]
      this.traces.push({x,y,age:0,r:228})
    }
  }

  pointer(x,y) {
    return [x/this.viewScale-this.w/2+this.cam.x,y/this.viewScale-this.h/2+this.cam.y]
  }

  navigate() {
    const s=this.s
    const id=[s.task, s.goalId, s.reefs, s.phase].join('-')
    if(this.routeID!==id || this.trailAt<0 || this.age-this.trailAt>.185) {
      this.course=s.task===6?[[s.goalX,s.goalY]]:this.chart.path(s)
      this.trailAt=this.age
      this.routeID=id
    }
    return this.course
  }

  compass(c,cam,w,h,t) {
    const s=this.s
    if (!this.opts.guide) return
    if (s.pearl && s.target!==s.pearl && s.air<s.tank*.36 && !s.hook) {
      const [x,y]=s.world.caches[s.pearl-1]
      const angle=Math.atan2(y-s.y,x-s.x)
      const radius=Math.min(104,h*.16,w*.18)
      c.save()
      c.translate(s.x+cos(angle)*radius,s.y+sin(angle)*radius)
      const size=Math.max(.96,.72/this.viewScale)
      c.scale(size,size)
      c.rotate(angle)
      c.beginPath();c.moveTo(9,-10);c.lineTo(24,0);c.lineTo(9,10)
      c.fillStyle='#86fcf3';c.fill()
      dot(c,0,0,15,'#052e4b')
      ring(c,0,0,15,'#86fcf3',1.6)
      c.rotate(-angle)
      c.font='bold 14px "DM Sans", sans-serif'
      c.textAlign='center';c.fillStyle='#d4fff5';c.fillText('O₂',0,5)
      c.restore()
    }
    if (s.task===10) return
    const pts=this.navigate()
    let a=s.x,b=s.y
    const gx=s.goalX,gy=s.goalY
    const short=this.short
    const safeX=w*.42, safeY=h*(short?.21:.31)
    const dx=gx-cam.x, dy=gy-cam.y
    const far=Math.abs(dx)>safeX || Math.abs(dy)>safeY
    const dist=Math.hypot(gx-s.x,gy-s.y)
    if (!far && pts.length<2 && dist<=s.reach+42) return
    let heading=pts.find(p=>Math.hypot(p[0]-s.x,p[1]-s.y)>112)??[gx,gy]
    const angle=Math.atan2(heading[1]-s.y,heading[0]-s.x)
    const col=s.task===4||s.task===5||s.task===6?'#ffd394':
      s.task===9||s.task===11?'#9efff2':'#fff1b6'
    c.save()
    if (pts.length>0) {
      // A dotted current of light rounds the next turn, even off screen.
      let remain=110+((t*24)%32)
      let travelled=0
      for (const [x,y] of pts) {
        const length=Math.hypot(x-a,y-b)
        if (!length)continue
        while(remain<length&&travelled+remain<510){
          const l=travelled+remain
          const px=lerp(a,x,remain/length),py=lerp(b,y,remain/length)
          c.globalAlpha=clamp(.96-l/590)
          dot(c,px,py,2.6,col)
          remain+=32
        }
        remain-=length
        travelled+=length
        if(travelled>=510)break
        a=x;b=y
      }
    }
    c.globalAlpha=1
    const d=Math.min(173,safeX*.68,safeY*.87)
    c.translate(s.x+cos(angle)*d,s.y+sin(angle)*d)
    c.rotate(angle)
    const pulse=sin(t*3)
    c.translate(3*pulse,0)
    c.scale(Math.max(1, .76/this.viewScale),Math.max(1,.76/this.viewScale))
    c.beginPath();c.moveTo(-7,-9);c.lineTo(5,0);c.lineTo(-7,9)
    c.strokeStyle='#062337ad';c.lineWidth=6;c.stroke()
    c.strokeStyle=col;c.lineWidth=3;c.stroke()
    c.restore()
  }

  effects(c,dt) {
    this.particles=this.particles.filter(p=>{
      p.life-=dt
      if (p.life<0) return false
      p.x+=p.vx*dt;p.y+=p.vy*dt
      p.vy-=84*dt
      p.vx*=Math.max(.24,1-2*dt)
      c.globalAlpha=clamp(p.life*1.4)
      if(p.r>4)star(c,p.x,p.y,p.r*1.7,p.color,p.life)
      else ring(c,p.x,p.y,p.r,p.color,1.35)
      return true
    })
    this.traces=this.traces.filter(p=>{
      p.age+=dt*1.2
      if (p.age>1) return false
      c.globalAlpha=clamp(1-p.age)
      const d=25+(1-(1-p.age)**2)*p.r
      ring(c,p.x,p.y,d,'#abfff1',3)
      ring(c,p.x,p.y,d*.94,'#79e5fe',1.3)
      glow(c,p.x,p.y,d,'#7cf7ff',.27)
      return true
    })
    c.globalAlpha=1
  }

  draw(dt,still=false) {
    const {c,s,opts,cam,w,h,canvas}=this
    if(!w||!h)return
    const anim=opts.reduce?.45:1
    this.age+=dt
    const t=this.age*anim
    const k=opts.reduce?1:1-Math.exp(-dt*6.25)
    const leadX=opts.reduce?0:clamp(s.vx*.38,-w*.12,w*.12)
    const leadY=opts.reduce?0:clamp(s.vy*.35,-h*.11,h*.11)
    cam.x=lerp(cam.x,s.x+leadX,k)
    cam.y=lerp(cam.y,s.y+leadY-(7+66*clamp((s.y-300)/300)*clamp((980-s.y)/240)),k)
    const ox=opts.reduce?0:this.shake*sin(136*t)
    const oy=opts.reduce?0:this.shake*cos(153*t)
    this.shake=Math.max(0,this.shake-dt*35)
    const view={l:cam.x-w/2+ox,t:cam.y-h/2+oy,r:cam.x+w/2+ox,b:cam.y+h/2+oy}
    const inView=(x,y,r=0)=>x+r>view.l && x-r<view.r && y+r>view.t && y-r<view.b
    for(const [key,age] of this.openAges){
      if(age>1.3||opts.reduce)this.openAges.delete(key)
      else this.openAges.set(key,age+dt)
    }
    c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
    c.lineCap='round';c.lineJoin='round'
    this.water.background(c,s,w,h,cam,t,still?1:dt,opts)
    c.save()
    c.translate(-view.l,-view.t)
    this.water.jets(c,s,view,t,opts.low)
    landmarks(c,s,t,this.art,view,inView,opts)
    this.bed.folds(c,s,view,t,this.openAges)
    this.bed.alveoli(c,s,view,t)
    this.bed.stone(c,view)
    this.bed.growth(c,view,t,s.tide,opts.low)
    this.water.caustics(c,s,view,t,opts)
    this.boat.update(s,dt,t,opts)
    marineLife(c,s,t,inView)
    const dim=clamp((s.y-4810)/465)*clamp((6280-s.y)/660)
    if(dim>0){
      const radius=201+s.levels[2]*28+clamp(s.pulse-s.lampCd+1.7)*155
      c.globalAlpha=dim*.87
      c.fillStyle=radial(c,s.x,s.y,radius*1.8,'#01072000','#0307202b','#02061cc8','#02041efa')
      c.fillRect(view.l,view.t,w,h)
      c.globalAlpha=1
    }
    this.boat.beam(c,s,t,opts)
    pickups(c,s,t,this.art,inView)
    this.effects(c,dt)
    this.boat.draw(c,s,t)
    if(!this.cinematic)this.compass(c,cam,w,h,t)
    c.restore()
    this.water.dust(c,s,cam,w,h,t,opts)
    c.drawImage(s.hurt>1.22&&!opts.reduce?this.alert:this.edge,0,0,w,h)
  }
}
