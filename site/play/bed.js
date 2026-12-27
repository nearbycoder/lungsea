import {clamp, random, surface, stroke, gradient, line, glow, dot, plant, ring} from './ink.js'

const step = 8, cols = 873, rows = 1190, ox = -288, oy = -2400
const tile = 384
const sin = Math.sin, cos = Math.cos
const index = (x,y) => Math.round((y-oy)/step) * cols + Math.round((x-ox)/step)
const mix = (a,b,t) => a + (b-a)*t

// Smooth union of hand-placed ribs. Negative distance is tissue. All static
// surfaces, fronds and their normals are sampled from this one field.
function relief(walls) {
  const g = new Float32Array(cols*rows).fill(224)
  for (const [x,y,u,v,r,key] of walls) {
    if (key) continue
    const dx = u-x, dy = v-y, l = dx*dx+dy*dy
    const minX = Math.max(1,Math.floor((Math.min(x,u)-r-112-ox)/step))
    const maxX = Math.min(cols-2,Math.ceil((Math.max(x,u)+r+112-ox)/step))
    const minY = Math.max(1,Math.floor((Math.min(y,v)-r-112-oy)/step))
    const maxY = Math.min(rows-2,Math.ceil((Math.max(y,v)+r+112-oy)/step))
    for (let j=minY;j<=maxY;j++) for(let i=minX;i<=maxX;i++) {
      const a=i*step+ox-x, b=j*step+oy-y, k=j*cols+i
      const t = clamp((a*dx+b*dy)/l)
      const d = Math.sqrt((a-dx*t)**2 + (b-dy*t)**2)-r
      const h = Math.max(0, 1-Math.abs(g[k]-d)/44)
      g[k]=Math.min(d,g[k])-11*h*h
    }
  }
  const rng = random(8712)
  const flora = []
  for(let i=1;i<rows-1;i++) for(let j=1;j<cols-1;j++) {
    const n=i*cols+j
    if(g[n] > 84) continue
    const x=j*step+ox, y=i*step+oy
    g[n]+=5.4*sin((x*0.037+y*0.043)+sin(y*.016)*2)+3.1*cos(x*.068-y*.05)+1.54*sin(x*.161+y*.117)
  }
  for(let j=1;j<rows-1;j++) for(let i=1;i<cols-1;i++) {
    const n=j*cols+i
    if (g[n]>1 || g[n]<-7 || rng()>.134) continue
    const x=i*step+ox, y=j*step+oy
    const nx=g[n+1]-g[n-1], ny=g[n+cols]-g[n-cols]
    const angle=Math.atan2(nx,-ny)
    let family= Math.floor(rng()*6)
    if (y<1390) family = [0,1,2,0,5,2][family]
    else if (y<3360) family = (x<3250?[2,2,2,5,1,0]:[3,3,0,4,1,3])[family]
    else if (y>4850) family=[5,5,3,5,2,1][family]
    const size = 32 + (rng()**2)*88
    const alongX=sin(angle),alongY=-cos(angle)
    const free = g[index(x+alongX*size, y+alongY*size)] ?? 0
    if (free < 25) continue
    flora.push({x,y,angle,size,family,flip:rng()<0.5?1:-1,phase:rng()*16,soft:rng()<.64})
  }
  return {g,flora}
}

function texel(n,len) {
  const p=((n%len)+len)%len
  return p<len/2 ? p : len-p-1
}

export class Bed {
  constructor(world,art) {
    this.art=art
    this.grain=art.membrane
    this.world=world
    this.gates=world.walls.filter(w=>w[5])
    this.tiles=new Map()
    this.skins=[]
    Object.assign(this,relief(world.walls))
    const tex=surface(768,768,true)
    tex.drawImage(art.membrane,0,0,768,768)
    this.texture=tex.getImageData(0,0,768,768).data
  }

  // Shade the signed distance field in small cached patches. Soft internal
  // shadows, a transmitted jade edge and a thin moving caustic layer above it.
  makeTile(left,top) {
    const c=surface(tile,tile)
    const pixels=c.createImageData(tile,tile)
    const data=pixels.data, mat=this.texture, g=this.g
    let drawn=false
    for(let j=0;j<tile;j+=step) for(let i=0;i<tile;i+=step) {
      const x=left+i, y=top+j, k=index(x,y)
      if(k<=0 || k+cols+1>=g.length || x<ox || x>6600)continue
      const a=g[k], b=g[k+1], d=g[k+cols], e=g[k+1+cols]
      if(Math.min(a,b,d,e)>58)continue
      drawn=true
      const highlight = clamp(.4+(a+b-d-e)*.044+(a+d-b-e)*.014,.08,1)
      for(let m=0;m<step;m++){
        const py=y+m
        const start=mix(a,d,m/step), end=mix(b,e,m/step)
        const row=texel(py,1536)*768
        for(let n=0;n<step;n++){
          const dist=mix(start,end,n/step)
          const offset=((j+m)*tile+i+n)*4
          if(dist > 0) {
            const v=clamp(1-dist/58)
            data[offset]=2
            data[offset+1]=12
            data[offset+2]=33
            data[offset+3]=v*v*122
            continue
          }
          const p=(row+texel(x+n,1536))*4
          const h=clamp(1+dist/80), rim=clamp(1+dist/10), ink=clamp(1+dist/2.7)
          const striae=(.5+.5*cos((dist+mat[p]*.06)*.69)) * h * h
          const bright=.47+.66*highlight*h+.15*striae+.09*h
          const sub=(7+26*h+19*striae+rim*87+ink*75)*highlight
          const warm = (x>3450 && y>1590 && y<3350) || (y>5880 && x>2000 && x<4450)
          const dusk = y>4880 && !warm
          data[offset]=mat[p]*bright+sub*(warm?1.7:.57)
          data[offset+1]=mat[p+1]*bright*(dusk?.78:.98)+sub*(warm?.9:1.22)
          data[offset+2]=mat[p+2]*bright + sub*(warm?.37:1.06) + (dusk?18:6)
          data[offset+3]=255
        }
      }
    }
    if (!drawn) return null
    c.putImageData(pixels,0,0)
    return c.canvas
  }

  // A thin translucent cuticle with branching capillaries. The colour plate
  // is cached, the physical radius comes from the current simulation tick.
  skin(i) {
    const c=surface(384,384)
    const rnd=random(14+i)
    c.translate(192,192)
    const warm=i===3||i===7
    const hue=warm?'#ff9373':'#60ffcf'
    const g=c.createRadialGradient(-23,-41,0,0,0,183)
    for(const [at,col] of [[0,'#104b6385'],[.56,'#196074a6'],[.8,hue+'65'],[.91,'#08243cdb'],[.97,hue+'b2'],[1,'#ecffddda']])g.addColorStop(at,col)
    dot(c,0,0,183,g)
    c.save()
    c.beginPath()
    c.arc(0,0,182,0,Math.PI*2)
    c.clip()
    c.globalCompositeOperation='screen'
    c.globalAlpha=.5
    c.drawImage(this.grain,-219,-226,438,438)
    c.restore()
    c.lineCap='round'
    for(let n=0;n<23;n++){
      c.rotate(.273)
      const x=57+rnd()*63,y=rnd()*29-16
      c.beginPath();c.moveTo(x,y)
      c.bezierCurveTo(x+42,y+13,127,-44,177,2)
      stroke(c,gradient(c,x,0,182,0,'#74feff00',hue+'50','#defac5ab'),1+rnd()*3.3)
      line(c,148,-12,164,-32,hue+'86',1.7)
      line(c,153,-19,153,-29,hue+'73',1.2)
      dot(c,171,-5,2.5,'#e2fff8b8')
      const w=7+15*rnd()
      ring(c,x-26,y,w,hue+'44',1.8)
      dot(c,x-28-w*.5,y-w*.36,2.4,hue+'60')
    }
    ring(c,0,0,165,'#bffff782',2.3,3.45,1.04)
    ring(c,0,0,162,'#fffddd9e',5.2,3.62,.52)
    ring(c,0,0,150,'#ffd68d9c',2.7,1.1,.34)
    return c.canvas
  }

  alveoli(c,s,box,t) {
    for(let i=0;i<s.world.alveoli.length;i++) {
      const [x,y]=s.world.alveoli[i]
      const r=s.swell[i]
      if(!r||x+r<box.l||x-r>box.r||y+r<box.t||y-r>box.b)continue
      const face=this.skins[i]??=this.skin(i)
      const radius=r*1.049
      c.drawImage(face,x-radius,y-radius,radius*2,radius*2)
      for(let n=0;n<7;n++){
        const phase=t*.38+n
        const u=x+sin(phase+n)*r*.7
        const v=y+cos(phase*.7)*r*.5
        glow(c,u,v,r*.13,'#b3ffd7',.47)
        dot(c,u,v,1.7+sin(phase),'#eaffda')
      }
    }
  }

  stone(c,box) {
    const x0=Math.floor(box.l/tile), y0=Math.floor(box.t/tile)
    for(let j=y0;j<=Math.floor(box.b/tile);j++) for(let i=x0;i<=Math.floor(box.r/tile);i++){
      const key=i+1000*j
      let patch=this.tiles.get(key)
      if (patch===undefined) patch=this.makeTile(i*tile,j*tile)
      else this.tiles.delete(key)
      this.tiles.set(key,patch)
      if(patch) c.drawImage(patch,i*tile,j*tile,tile+.45,tile+.45)
    }
    while(this.tiles.size>48) this.tiles.delete(this.tiles.keys().next().value)
  }

  growth(c,view,t,tide,lightweight) {
    for(const f of this.flora) {
      if(f.x<view.l-140||f.y<view.t-140||f.x>view.r+140||f.y>view.b+140)continue
      const phase=f.phase
      c.save()
      c.translate(f.x,f.y)
      c.rotate(f.angle)
      // Subtle motion at the root and free-swinging cilia at the tip.
      const breath = sin(t*1.1+phase)*.04+tide*.08
      c.rotate(breath)
      plant(c,this.art,f.family,0,12,f.size,f.flip)
      if (f.soft && !lightweight) {
        const pink = f.family===0 || f.family===1
        const colors=pink?['#7b315b','#ee6282','#ffdba6']:['#083e62','#21adac','#baefb0']
        const length = f.size*.59
        c.lineCap='round'
        for(let j=-3;j<=3;j++) {
          const lean = sin(t*1.75+phase+j*.46)*13+tide*19
          const x = j*8+lean
          const h = length*(1.12+.42*sin(j*4+phase))
          c.beginPath()
          c.moveTo(j*4,7)
          c.bezierCurveTo(j*4+11*sin(j+t),-h*.39,j*8+lean*.64,-h*.98,x,-h)
          stroke(c,gradient(c,0,0,0,-h,...colors),1.6)
          dot(c,x,-h,1.6+sin(j+phase+t)*.6,colors[2])
        }
      }
      c.restore()
    }
  }

  folds(c,s,box,t,openAges) {
    for (const [x,y,u,v,r,key] of this.gates) {
      const elapsed=openAges.get(key)
      if (s.gates[key] && elapsed===undefined) continue
      if (Math.min(x,u)>box.r+120||Math.max(x,u)<box.l-120||Math.min(y,v)>box.b+120||Math.max(y,v)<box.t-120)continue
      const span = Math.hypot(u-x,v-y)
      const closure = elapsed===undefined?1:clamp(1-elapsed/1.3)
      const warm=key>=11
      const pink=warm?'#cd9b61':'#ef7595'
      c.save()
      c.translate(x,y)
      c.rotate(Math.atan2(v-y,u-x))
      c.globalAlpha*=Math.sqrt(closure)
      for(let side=0;side<2;side++) {
        c.save()
        if(side) {c.translate(span,0);c.scale(-1,1)}
        const len=span*.508*closure
        const sway=14*sin(t*.785+key)
        const a=r+7+6*s.tide
        const g=gradient(c,0,-a,0,a,pink,warm?'#966249':'#9a4367','#432348',warm?'#965a4a':'#9e395b',pink)
        c.beginPath()
        c.moveTo(9,-a)
        c.bezierCurveTo(len*.25,-a+sway,len*.8,-a*.82+sway,len,-17)
        c.quadraticCurveTo(len+16,0,len,17)
        c.bezierCurveTo(len*.8,a*.82+sway,len*.25,a+sway,9,a)
        c.bezierCurveTo(-a*.71,a,-a*.79,-a,9,-a)
        c.closePath()
        c.fillStyle=g;c.fill()
        stroke(c,pink,1.7)
        c.save()
        c.clip()
        c.globalAlpha*=.74
        c.globalCompositeOperation='overlay'
        c.drawImage(this.grain,-a*2,-144,600,360)
        c.restore()
        for(let i=6;i<len;i+=11) {
          const h=i/len
          const off=3*h*(1-h)*sway
          const amp=a*(1-.66*h*h)
          c.beginPath();c.moveTo(i,off-amp)
          c.quadraticCurveTo(i-12,off,i,off+amp)
          stroke(c,'#ffbf9559',1.5)
          if(i<len-24) {
            c.beginPath(); c.moveTo(i-8,off)
            c.quadraticCurveTo(i+11,off+sin(i)*12,i+18,off)
            stroke(c,pink,1.2)
          }
          if((i-6)%33===0)dot(c,i-5,off,2.3,'#ffeea9')
        }
        if(key>=11 && closure>.15){
          plant(c,this.art,warm?3:0,0,22,a*1.65,side?-1:1)
          plant(c,this.art,0,-4,28,a*.98)
          glow(c,0,-6,a*1.15,pink,.38)
        }
        c.restore()
      }
      glow(c,span*.5,0,55,pink,.52)
      c.translate(span*.5,0)
      c.rotate(-Math.atan2(v-y,u-x))
      dot(c,0,0,22,'#341f28')
      dot(c,0,0,20,gradient(c,0,-20,0,20,'#785455','#401930'))
      c.beginPath()
      c.arc(0,0,19,0,Math.PI*2)
      stroke(c,'#ffc790',1.65)
      c.beginPath();c.arc(0,-3,6,Math.PI,2*Math.PI)
      stroke(c,'#fff0cf',3)
      c.fillStyle='#fff0cf'
      c.fillRect(-8,-3,16,12)
      line(c,0,1,0,5,'#44234c',2)
      c.restore()
    }
  }
}
