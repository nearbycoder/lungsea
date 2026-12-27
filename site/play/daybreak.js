import {clamp, random, line, glow, dot, gradient, TAU} from './ink.js'

// The final updraft carries Lantern through the waterline. A damped hull,
// ballistic spray, small wind waves and reflected sun all have their own motion.
export class Daybreak {
  constructor(ocean) {
    this.ocean=ocean
    this.elapsed=0
    const rnd=random(752)
    this.drops=Array.from({length:145},(_,i)=>({
      v:(.5+rnd()*.91),speed:(rnd()*.8+.18)*(i%2?1:-1),
      size:rnd()*1.9+.3,delay:rnd()*.39
    }))
    this.crest=Array.from({length:115},()=>({
      x:rnd()-.5,y:rnd(),length:rnd()*19+1,offset:rnd()*TAU
    }))
  }

  draw(dt){
    const {canvas,c,art,opts}=this.ocean
    const w=canvas.width,h=canvas.height
    if(!(w&&h))return
    if(!opts.reduce)this.elapsed+=dt
    const still=opts.reduce
    const t=still?11:this.elapsed
    const scale=Math.max(w/art.daylight.width,h/art.daylight.height)
    const iw=art.daylight.width*scale,ih=art.daylight.height*scale
    const portrait=w<h
    const off=(w-iw)*(portrait?.35:.5)
    const top=(h-ih)*.5
    const horizon=top+ih*.536
    const light=off+iw*.85
    c.setTransform(1,0,0,1,0,0)
    c.globalAlpha=1
    c.drawImage(art.daylight,off,top,iw,ih)
    const ratio=Math.max(.4,Math.min(h/688,w/706))
    c.save()
    c.lineCap='round'
    c.globalCompositeOperation='lighter'
    for(const p of this.crest){
      const r=ratio*p.length
      const y=horizon+p.y*.37*h+8*Math.cos(t*1.4+p.offset)
      const x=light+p.x*(p.y+.1)*.59*w+7*Math.sin(t+p.offset)
      c.globalAlpha=clamp(.24+.41*Math.sin(t*3+p.offset*4+p.y*50))*(1-.72*p.y)
      line(c,x-r,y,x+r,y,'#ffdb92',ratio*(1+p.y*2))
      if(r<5)glow(c,x,y,16*ratio,'#ffd68e',.55)
    }
    c.restore()
    c.save()
    c.strokeStyle='#284966'
    c.lineWidth=Math.max(1,ratio*1.45)
    for(let i=0;i<5;i++){
      const x=w*.24+(t*21+i*28)*ratio
      const y=horizon-h*.212+ratio*22*Math.cos(i*2+t*.32)
      const a=Math.sin(t*5+i)*3.8*ratio
      const len=ratio*(4+(i%3)*1.67)
      c.globalAlpha=.78-i*.083
      c.beginPath();c.moveTo(x-len,y+a)
      c.quadraticCurveTo(x-len*.4,y-2*ratio,x,y+ratio)
      c.quadraticCurveTo(x+len*.4,y-2*ratio,x+len,y+a)
      c.stroke()
    }
    c.restore()

    const x=w*(portrait?.63:.756)+Math.sin(t*.81)*7*ratio
    const base=horizon+Math.min(72*ratio,h*.095)
    const rise=t-.25
    const leap=rise<0?-rise*450:-Math.sin(rise*5.2)*136*Math.exp(-2.27*rise)
    const angle=Math.cos(t*2.25)*.06 + Math.sin(t*4.6)*.016
    const swell=z=>Math.sin(z*.033+t*2.25)*5+Math.sin(z*.097-t*3.4)*1.6
    c.save()
    c.translate(x,base)
    c.scale(ratio,ratio)
    c.beginPath()
    c.moveTo(-260,-410)
    for(let z=-260;z<=260;z+=2)c.lineTo(z,8+swell(z))
    c.lineTo(260,-410)
    c.closePath()
    c.clip()
    c.translate(0,leap+swell(0)-2)
    c.rotate(angle+clamp(.24*Math.sin(rise*5)*Math.exp(-2*rise),-.3,.3))
    c.drawImage(art.sub,-71,-80,147,139.5)
    glow(c,12,-72,11,'#ffe179',.83)
    c.restore()
    c.save();c.translate(x,base);c.scale(ratio,ratio)
    for(let j=0;j<17;j++){
      const y0=j*3
      const m=Math.sin(t*3.4+j)*14
      const r=(1-j/20)*84
      const shine=gradient(c,-r,0,r,0,'#fdfacd00','#fcba65','#ffe499','#bae2ce00')
      c.globalAlpha=.4*(1-j/17)*(1+Math.sin(t*4+j*1.6)*.5)
      line(c,-r+m,y0+9+swell(m),r+m,y0+9+swell(m),shine,2.8)
    }
    c.globalAlpha=.85
    c.strokeStyle='#fffce5';c.lineWidth=1.6
    c.beginPath()
    for(let z=-84;z<85;z+=2)c.lineTo(z,8+swell(z)+2*Math.sin(t*6+z))
    c.stroke()
    if(!still && rise<2.3){
      for(const p of this.drops){
        const age=rise-p.delay
        if(age<0)continue
        const x=33*Math.sign(p.speed)+p.speed*218*age
        const y=8-age*p.v*320+age*age*355
        if(y>9)continue
        c.globalAlpha=clamp(1-age*.69)
        dot(c,x,y,p.size,p.speed>0?'#fff4cd':'#defaff')
      }
    }
    c.restore()
    if(!still&&t<.66){
      c.globalAlpha=clamp(.83-t*1.4)
      c.fillStyle='#fff4cb';c.fillRect(0,0,w,h);c.globalAlpha=1
    }
  }
}
