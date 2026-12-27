import { TAU, clamp, lerp, glow, path, dot, ring, line, oval, stroke, gradient, kit, surface } from './ink.js'

const cos=Math.cos, sin=Math.sin
const links=16

function claw(c,x,y,angle,pinch) {
  c.save()
  c.translate(x,y)
  c.rotate(angle)
  for (let side of [-1,1]) {
    c.save()
    c.scale(side,1)
    c.rotate(.38*pinch)
    path(c,'M0 1 L7 2 L11 10 L5 17 L6 12 L6 8 L1 7 Z',
      gradient(c,2,0,9,0,'#fff2c7','#7c8790','#cededb'),'#0a1b30',1.5)
    dot(c,5,5,1.7,'#ffd571')
    c.restore()
  }
  dot(c,0,0,5.6,'#172438')
  dot(c,0,0,4,'#d8973b')
  dot(c,-1,-1,2,'#fff2b2')
  c.restore()
}

// A damped Verlet chain. The free claw has more ballast than the links.
// Only the end is constrained on a catch. Distance relaxation then transmits
// motion back up the chain on either side of a turn or collision.
class Tether {
  points=[]
  reset(x,y) {
    this.points=Array.from({length:links+1},(_,i)=>({x,y:y+4*i,px:x,py:y+4*i}))
  }

  solve(s,x,y,dt,t) {
    let p=this.points
    if(!p.length || Math.hypot(x-p[0].x,y-p[0].y)>210) {
      this.reset(x,y)
      p=this.points
    }
    const casting=s.hook!==0
    const picking=casting && (s.action===1 || s.action===10)
    const amount=casting?clamp(s.spool/.31)*(picking?1-clamp((s.spool-.51)/.52)**1.4:1):0
    const reach=clamp(amount*1.1)
    const xt=lerp(x,s.reelX,reach)
    const yt=lerp(y+46*(1-reach),s.reelY,reach)
    const length=(casting?Math.hypot(xt-x,yt-y)+6:74)/links
    const step=Math.min(1.6,dt*60)
    p[0].x=x;p[0].y=y
    for(let i=1;i<=links;i++) {
      const b=p[i]
      const vx=(b.x-b.px)*.895, vy=(b.y-b.py)*.901
      b.px=b.x;b.py=b.y
      b.x+=vx+(.16*sin(1.9*t+i*.15)+s.flowX*.0024)*step
      b.y+=vy+(.17+s.flowY*.0017+(i===links?.38:0))*step
    }
    for(let iter=0;iter<10;iter++) {
      if(casting){p[links].x=xt;p[links].y=yt}
      for(let i=1;i<=links;i++){
        const a=p[i-1],b=p[i]
        const dx=b.x-a.x,dy=b.y-a.y
        const distance=Math.hypot(dx,dy)||1
        const pull=clamp((distance-length)/distance,-.12,.999)
        const end=casting&&i===links
        const f=i===1?1:end?0:.5
        if(i!==1){a.x+=dx*pull*(1-f);a.y+=dy*pull*(1-f)}
        if(!end){b.x-=dx*pull*f;b.y-=dy*pull*f}
      }
    }
  }

  draw(c,art,s) {
    const p=this.points
    if (!p.length) return
    c.save()
    c.lineJoin='round'
    c.beginPath()
    for(const n of p)c.lineTo(n.x,n.y)
    stroke(c,'#041323',4.6)
    stroke(c,'#a38760',2.6)
    c.setLineDash([3,6])
    stroke(c,'#e4e9bc',1.55)
    c.setLineDash([])
    const e=p[links], b=p[links-1]
    if (s.hook&&s.spool>.4&&s.action===1) {
      const n=s.world.caches[s.hook-1][2]
      const w=44*(1-clamp((s.spool-.9)*9))
      if(n<3)kit(c,art,n-1,e.x,e.y,w)
      else dot(c,e.x,e.y,w*.3,'#aafff1')
    }
    claw(c,e.x,e.y,Math.atan2(e.y-b.y,e.x-b.x)-Math.PI/2,s.hook&&s.spool>.32?1:.06)
    c.restore()
  }
}

export function hawser(c,x,y,u,v,t,tension=0,gold=false) {
  const d=Math.hypot(u-x,v-y)
  if (d<5) return
  c.save()
  const slack=clamp(1-tension)
  c.beginPath()
  c.moveTo(x,y)
  c.quadraticCurveTo((x+u)*.5+sin(t)*9,(y+v)*.5+slack*Math.min(d*.5,188)+7*sin(t*1.7),u,v)
  stroke(c,'#041425bc',7)
  stroke(c,gold?'#edb058':'#69c0ba',4)
  c.setLineDash([6,9])
  c.lineDashOffset=-t*20
  stroke(c,gold?'#fff1b4':'#dafef5',2.5)
  c.restore()
}

function lens() {
  const c=surface(480,440)
  const pixels=c.createImageData(480,440)
  for(let i=0;i<480;i++){
    const progress=i/480
    const w=7+i*.4
    for(let j=0;j<440;j++){
      const a=(j-220)/w
      const light=Math.pow(clamp(1-a*a),1.32)*((1-progress)**1.49)
      const caustic=1+.063*sin(32*a)+.04*cos(17*a+progress*3)+Math.random()*.05
      const k=4*(j*480+i)
      pixels.data[k]=255
      pixels.data[k+1]=236
      pixels.data[k+2]=172
      pixels.data[k+3]=light*caustic*145
    }
  }
  c.putImageData(pixels,0,0)
  return c.canvas
}

export class Lantern {
  constructor(art) {
    this.art=art
    this.lens=lens()
    this.cable=new Tether()
    this.turn=1
    this.roll=0
    this.aim=.46
    this.wash=[]
    this.clock=0
  }

  update(s,dt,t,opts) {
    this.turn=lerp(this.turn,s.face,clamp(dt*15))
    const dive=clamp(s.vy*.0019,-.39,.51)
    this.roll=lerp(this.roll,dive+(opts.reduce?0:sin(t*1.8)*.024),clamp(dt*7))
    const face=this.turn>0?1:-1
    let aim=.53+clamp(s.driveY,-1,1)*.73
    if(s.target&&s.dist>28 && (s.reelX-s.x)*face>0) aim=Math.atan2(s.reelY-s.y,(s.reelX-s.x)*face)
    this.aim=lerp(this.aim,aim,clamp(dt*9))
    const p=this.point(0,21)
    if(dt>0 || !this.cable.points.length)this.cable.solve(s,s.x+p[0],s.y+p[1],dt,t)
    const effort=Math.min(1,Math.hypot(s.driveX,s.driveY))
    const boost=s.boost>0
    this.clock+=dt*(boost?150:effort*41+4)*(opts.low?.4:1)
    while(this.clock>=1){
      this.clock--
      const z=this.point(-37,Math.random()<.5?-10:10)
      const dy=-s.driveY*86
      this.wash.push({
        x:s.x+z[0], y:s.y+z[1]+(Math.random()-.5)*11,
        vx:-face*(35+Math.random()*76+effort*44+(boost?235:0)),
        vy:dy-18+(Math.random()-.5)*70,
        size:Math.random()*(boost?5:3.5)+.75, d:.3+Math.random()*.77, age:0, boost
      })
    }
    this.wash=this.wash.filter(b=>{
      b.x+=b.vx*dt
      b.y+=b.vy*dt
      b.vx*=1-dt*2.2
      b.vy-=49*dt
      b.age+=dt
      return b.age<b.d
    })
  }

  point(x,y) {
    const dir=this.turn>0?1:-1
    return [dir*(x*cos(this.roll)-y*sin(this.roll)), x*sin(this.roll)+y*cos(this.roll)]
  }

  beam(c,s,t,opts) {
    const pos=this.point(22,22), x=s.x+pos[0],y=s.y+pos[1]
    c.save()
    c.translate(x,y)
    c.scale(this.turn>0?1:-1,1)
    c.rotate(this.aim)
    const length=s.lampRange*1.26
    c.globalCompositeOperation='lighter'
    c.globalAlpha=.74+(opts.reduce?0:sin(t*3.7)*.02)
    c.drawImage(this.lens,-5,-.45*length,length,.9*length)
    c.globalAlpha=1
    glow(c,0,0,52,'#ffd377',.56)
    c.restore()
  }

  draw(c,s,t) {
    c.save()
    for(const b of this.wash) {
      const f=1-b.age/b.d
      c.globalAlpha=.74*f
      const w=b.size*(1.25-.3*f)
      if(b.boost)glow(c,b.x,b.y,w*4,'#8cfff5',f*.47)
      ring(c,b.x,b.y,w,'#96e2f5',.9)
      dot(c,b.x-w*.3,b.y-w*.42,w*.42,'#e0fcff')
    }
    c.globalAlpha=1
    this.cable.draw(c,this.art,s)
    const dir=this.turn>0 ? 1:-1
    c.translate(s.x,s.y)
    c.scale(dir,1)
    c.rotate(this.roll)
    c.scale(.74+.26*Math.abs(this.turn),1)
    const powering=s.boost>0 || Math.abs(s.driveX)+Math.abs(s.driveY)>.03
    for(const side of [-1,1]) {
      c.save()
      c.translate(-33,side*10)
      c.rotate(s.driveY*.48)
      const l=(s.boost>0?83:powering?31:9)*(1+.19*sin(t*26+side))
      c.beginPath();c.moveTo(6,6);c.lineTo(-l,15);c.lineTo(-l,-15);c.lineTo(6,-6)
      c.fillStyle=gradient(c,0,0,-l,0,'#c1fffdba','#54d9ff00')
      c.fill()
      glow(c,-6,0,16,'#5ed7fe',powering?.8:.33)
      c.restore()
    }
    if(s.hurt>1.24)glow(c,0,0,102,'#ff6863',.66)
    if(s.boost>0)glow(c,-12,0,87,'#64eaf9',.72)
    // The full transparent plate includes the antenna and both thrusters.
    c.drawImage(this.art.sub,-43,-52,94,89.2)
    glow(c,24,-2,18,'#46fff2',.22)
    oval(c,27,-7,4,1.8,'#ffffffb0',.8)
    dot(c,10.4,-46.4,2.1,'#ffffca')
    glow(c,10.4,-46.4,12,s.air/s.tank<.25?'#ff6564':'#ffdf73',.48+.25*sin(t*4))
    glow(c,23,22,15,'#ffcc74',.86)
    dot(c,23,22,4,'#ffffe6')
    if(s.levels[0]){
      for(let i=0;i<s.levels[0];i++) {
        line(c,-21+i*4,16,-18+i*4,20,'#095570',2.8)
        line(c,-21+i*4,15,-19+i*4,18,'#87ffda',1.8)
      }
    }
    if(s.levels[1]){
      for(const v of [-1,1]){
        line(c,-34,v*10-5,-34,v*10+5,'#edbe60',2)
        line(c,-36,v*10-4,-36,v*10+4,'#78fff1',1.7)
      }
    }
    if(s.levels[2])ring(c,23,-2,14,'#fff8b786',1.3,-2.9,1.8)
    if(s.levels[3])dot(c,-8,-8,2.4,'#fff698')
    c.restore()
  }
}
