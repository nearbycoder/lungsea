import {TAU, clamp, random, surface, glow, stroke, line, gradient, dot, oval, plant} from './ink.js'

const sin=Math.sin, cos=Math.cos
const names=['shallows','garden','kiln','narrows','night','hearth','shallows']

// Trace a regular net of light rays through a periodic height field. Rays
// meeting in folds concentrate their energy. The loops use integer periods.
function refract(frame) {
  const n=176, size=n*n
  const c=surface(n,n)
  const light=new Float32Array(size)
  const t=frame/48*TAU
  const traces=2*n
  const image=c.createImageData(n,n)
  for(let j=0;j<traces;j++) {
    const v=j/traces*TAU
    for(let i=0;i<traces;i++) {
      const u=i/traces*TAU
      const a=cos(u*3+v*2+t)*3.4
      const b=sin(v*4-u+t*2)*2.4
      const d=cos(u*6-v*3-t*2)*1.2
      const e=sin(v*7+u*5+t*3)*.8
      const x=n+i*.5+(3*a-b+3*d+e)*.77
      const y=n+j*.5+(2*a+4*b-d+3*e)*.84
      const ix=x|0, iy=y|0, p=x-ix,q=y-iy
      const l=ix%n,r=(ix+1)%n,top=(iy%n)*n,bot=((iy+1)%n)*n
      light[top+l]+=(1-p)*(1-q)
      light[top+r]+=p*(1-q)
      light[bot+l]+=(1-p)*q
      light[bot+r]+=p*q
    }
  }
  for(let i=0;i<size;i++) {
    image.data[i*4]=117
    image.data[i*4+1]=228
    image.data[i*4+2]=230
    image.data[i*4+3]=Math.max(0,light[i]-2.8)*8
  }
  c.putImageData(image,0,0)
  return c.canvas
}

function shafts() {
  const c=surface(1024,1024)
  const rnd=random(4959)
  for(let i=0;i<140;i++) {
    const x=rnd()*1280-160
    const w=rnd()**2*36+1
    const g=gradient(c,x-w,0,x+w,0,'#a3fff400','#bbfff424','#acffed00')
    c.save()
    c.transform(1,0,-.33+(x-400)*.0001,1,0,0)
    c.fillStyle=g;c.fillRect(x-w,0,w*2,1024)
    c.restore()
  }
  c.globalCompositeOperation='destination-in'
  c.fillStyle=gradient(c,0,0,0,1024,'#ffffff','#ffffff56','#ffffff12','#ffffff00')
  c.fillRect(0,0,1024,1024)
  return c.canvas
}

// A very close stand of cilia acts as a soft foreground layer. Root and
// branches drift on different planes but never cross the centre of the view.
function curtain(art,right) {
  const c=surface(540,500)
  const rnd=random(right?9:3)
  const pink=right?'#eb6794':'#25b1b0'
  for(let i=0;i<6;i++){
    c.save()
    c.translate(30+i*76,260+rnd()*60+i*38)
    c.rotate(.46+rnd()*.7)
    plant(c,art, right?[2,5,0,1,0,3][i]:[2,2,1,5,0,2][i],0,0,130+rnd()*185)
    c.restore()
  }
  for(let j=0;j<62;j++){
    const x=15+rnd()*350
    const y=264+x*.65
    const h=75+rnd()*120
    const q=x+h*(.15+rnd())
    const tip=y-h+45*sin(x*.02)
    c.lineCap='round'
    c.beginPath();c.moveTo(x,y)
    c.bezierCurveTo(x+16,y-h*.58,q-74,tip+19,q,tip)
    stroke(c,gradient(c,x,y,q,tip,'#04142c','#113049',j%2?pink:'#057b86'),2+rnd()*9)
    if(j%3===0)dot(c,q,tip,3+rnd()*4,'#8de5d3')
  }
  c.globalCompositeOperation='source-atop'
  c.fillStyle=gradient(c,0,10,0,493,'#01183644','#021733a8','#020d22e6')
  c.fillRect(0,0,540,500)
  const softened=surface(540,500)
  softened.filter='blur(2px)'
  softened.drawImage(c.canvas,0,0)
  return softened.canvas
}

export class Water {
  constructor(art) {
    this.art=art
    this.weights=names.map((_,i)=>i===0?1:0)
    this.beams=shafts()
    this.curtains=[curtain(art,false),curtain(art,true)]
    this.frames=[]
    this.plates=new Map()
    const rnd=random(78575)
    this.snow=Array.from({length:600},()=>({
      x:rnd()*1900, y:rnd()*1520, rate:rnd(), z:rnd()*.94+.18,
      s:rnd()**2*1.64+.4, seed:rnd()*12
    }))
    this.fry=Array.from({length:50},()=>({
      x:rnd()*430, y:rnd()*96, k:rnd()*3, seed:rnd()*12, size: .7+rnd()*.65
    }))
  }

  plate(index,low) {
    // At most two scenic layers are resident. Bake the depth wash and the
    // broadest, stationary shafts once per region. The glints move above them.
    const id=names[index]+'-'+low
    let tex=this.plates.get(id)
    if(tex){
      this.plates.delete(id)
      this.plates.set(id,tex)
      return tex
    }
    const w=low?1232:1712,h=w*9/16
    const c=surface(w,h)
    c.drawImage(this.art[names[index]],0,0,w,h)
    c.fillStyle=gradient(c,0,0,0,h,'#0522401c','#03193775','#031130bf')
    c.fillRect(0,0,w,h)
    if(!low&&index!==4){
      c.globalCompositeOperation='lighter'
      c.globalAlpha=.45
      c.drawImage(this.beams,0,0,w,h)
    }
    tex=c.canvas
    this.plates.set(id,tex)
    while(this.plates.size>2)this.plates.delete(this.plates.keys().next().value)
    return tex
  }

  background(c,s,w,h,cam,t,dt,opts) {
    const zone=s.region
    const dark=zone===4
    const px=cam.x/6400, py=clamp((cam.y+500)/7350)
    const scale=Math.max(w/1.77778,h)*1.19
    const width=scale*1.77778
    const x=-(width-w)*(.17+px*.66)
    const y=-(scale-h)*(.23+py*.55)
    const k=opts.reduce||dt===1?1:1-Math.exp(-dt*2.2)
    let covered=0
    // Weighted opacity keeps depth transitions from flashing or darkening.
    for(let i=0;i<names.length;i++){
      this.weights[i]+=((i===zone?1:0)-this.weights[i])*k
      if (this.weights[i]<.002) continue
      covered+=this.weights[i]
      c.globalAlpha=this.weights[i]/covered
      c.drawImage(this.plate(i,opts.low),x,y,width,scale)
    }
    c.globalAlpha=1
    if(!opts.low && !dark){
      c.globalCompositeOperation='lighter'
      const scaleX=Math.max(w,h)
      c.globalAlpha=.28
      c.drawImage(this.beams, (w-scaleX)*.5+cos(t*.21)*94,-90,scaleX*1.12,h)
      c.globalAlpha=1
      c.globalCompositeOperation='source-over'
    }
    const dir = zone%2===0 ? 1:-1
    const cx = (((1350+t*24+dir*(cam.x-3200)*.45)%(w+1020)+w+1020)%(w+1020)-510)
    const cy = h*.56 - Math.sin(t*.12+py*24)*h*.25
    c.save()
    c.translate(w/2-dir*(cx-w/2),cy)
    c.scale(dir,1)
    for(let i=0;i<(opts.low?18:this.fry.length);i++){
      const f=this.fry[i]
      const a=f.x-215+sin(t*.83+f.seed)*9
      const b=(f.y-58)*(.7+f.x*.001)+sin(a*.01+t*.78)*30+sin(t*1.6+f.seed)*4
      const r=(f.k+3.5)*f.size
      const col=i%4===0?'#85ebed62':'#06243e75'
      oval(c,a,b,r,r*.28,col,.06*sin(f.seed+t))
      const tail=sin(t*7.9+f.seed)*r*.35
      c.fillStyle=col;c.beginPath();c.moveTo(a+r*.75,b)
      c.lineTo(a+r*1.52,b+tail-r*.46);c.lineTo(a+r*1.52,b+tail+r*.46);c.fill()
    }
    c.restore()
    const day=clamp((-cam.y-1220)/780)
    if(day>0){
      c.fillStyle=gradient(c,0,0,0,h,'#ffefc7','#78dde1','#288cc0')
      c.globalAlpha=day*.88;c.fillRect(0,0,w,h);c.globalAlpha=1
    }
  }

  jets(c,s,view,t,low) {
    for(const [x,y,r,dx,dy] of s.world.jets) {
      if(x+r<view.l||x-r>view.r||y+r<view.t||y-r>view.b)continue
      c.save()
      c.translate(x,y)
      c.rotate(Math.atan2(dy,dx))
      const amp=s.tide
      const n=low?11:24
      const u=t*.097 - .14*cos(t*.785-1.08)
      for(let j=0;j<n;j++){
        const k=(j*.618033+u+100)%1
        const xx=r*(k-.5)*1.75
        const off=sin(j*17.83)*r*.42
        const f=off+sin(t*1.5+j)*11+sin(j+xx*.018)*9
        c.globalAlpha=(.22+.78*Math.abs(amp))*sin(k*Math.PI)*(.76-.5*Math.abs(off)/r)
        const len=(amp*68+12)*(1+j%3*.23)
        c.beginPath();c.moveTo(xx-len,f+5);c.quadraticCurveTo(xx-len*.45,f-6,xx,f)
        stroke(c,gradient(c,xx-len,f,xx+.001,f,'#9dfbfd00','#b8fff290'),1.7)
        if(j%3===0)dot(c,xx,f,2.2,'#e4fff8aa')
        if(j%7===0) {
          const a=amp<0?-1:1
          line(c,xx-a*7,f-5,xx,f,'#dcfff4ba',1.7)
          line(c,xx-a*7,f+4,xx,f,'#dcfff4ba',1.7)
        }
      }
      c.restore()
    }
  }

  caustics(c,s,view,t,opts) {
    if(opts.low)return
    // Refract once per light frame. A small overscan absorbs camera motion
    // between projections. Screen-sized rotated patterns are expensive in a
    // software canvas, while a single translated texture stays cheap.
    const n=opts.reduce?0:Math.floor(t*11)%48
    const q=this.frames[n] ??= refract(n)
    const w=view.r-view.l,h=view.b-view.t
    const density=.49
    const pw=Math.round((w+300)*density),ph=Math.round((h+300)*density)
    if(!this.light || this.light.canvas.width!==pw || this.light.canvas.height!==ph){
      this.light=surface(pw,ph)
      this.frame=-1
    }
    const {light}=this
    if(n!==this.frame || Math.abs(this.lx-view.l+150)>124 || Math.abs(this.ly-view.t+150)>124){
      this.frame=n
      this.lx=view.l-150
      this.ly=view.t-150
      light.clearRect(0,0,pw,ph)
      const pat=light.createPattern(q,'repeat')
      const mat=new DOMMatrix().scale(density).translate(-this.lx+(opts.reduce?0:t*5),-this.ly+(opts.reduce?0:t*4)).rotate(5).scale(3.23,1.43)
      pat.setTransform(mat)
      light.globalAlpha=.7
      light.fillStyle=pat
      light.fillRect(0,0,pw,ph)
      light.globalAlpha=.43
      pat.setTransform(mat.rotate(-26).scale(.68,1.18))
      light.globalCompositeOperation='lighter'
      light.fillRect(0,0,pw,ph)
      light.globalCompositeOperation='source-over'
    }
    c.save()
    c.globalCompositeOperation='lighter'
    c.globalAlpha=(s.region===4?.06:.121)*(.89+s.tide*.11)
    c.drawImage(light.canvas,this.lx,this.ly,pw/density,ph/density)
    c.restore()
  }

  dust(c,s,cam,w,h,t,opts) {
    if(!opts.low && s.y>0) {
      const k=clamp(Math.min(w/1120,h/670),.51,1.15)
      const mod=opts.reduce?0:1
      for(let j=0;j<2;j++){
        c.save()
        c.translate(j?w:0,h)
        c.scale(j?-k:k,k)
        const f=(j?-1:1)
        const x=-252 + mod*36*sin(cam.x*.0031*f+t*.075)
        const y=-264 + mod*(26*sin(cam.y*.006+t*.1+j)+10*sin(t*.86))
        c.globalAlpha=.84
        c.drawImage(this.curtains[j],x,y)
        c.restore()
      }
    }
    const n=opts.low?150:Math.min(600,Math.floor(w*h/1500)+120)
    c.save()
    c.globalCompositeOperation='lighter'
    for(let i=0;i<n;i++){
      const p=this.snow[i], rate=5+p.rate*16
      let x=p.x-cam.x*p.z+sin(t*.58+p.seed)*17
      let y=p.y-cam.y*p.z-t*rate+cos(t*.785)*18
      x=((x%(w+40))+w+40)%(w+40)-20
      y=((y%(h+40))+h+40)%(h+40)-20
      const a=.2+.18*sin(p.seed+t*1.6)+.19*p.z
      c.globalAlpha=a
      if (i%15===0) glow(c,x,y,p.s*4,'#99ffdf',.65)
      else {
        c.fillStyle=i%5===0?'#fff2af':'#b6faff'
        c.fillRect(x,y,p.s,p.s*1.15)
      }
    }
    c.restore()
  }
}
