import {dot,line,ring,star,glow,gradient,random} from './ink.js'
import {specimen} from './fauna.js'

const brass='#ffda7a', paper='#fff7df', pink='#ffa19d', mint='#8bffdc'
const water=['#154267','#17545b','#5e3445','#29386b','#171f48','#572d4e','#267f99']
const names=[
  [3200,875,'Bellmouth'], [1370,2360,'Lattice'], [5110,2330,'Kilns'],
  [3220,4450,'Narrows'], [3250,5780,'Nightwell'], [3250,6480,'Heart'], [3200,-1050,'Flue']
]

export function drawChart(app) {
  const canvas=document.getElementById('cross-section')
  if(!canvas)return
  const {s,ocean}=app, {world}=s
  const c=canvas.getContext('2d')
  const sky=s.phase>=6
  const cw=7300,ch=sky?9660:7730
  const y0=sky?2430:420
  const d=canvas.width/cw
  canvas.height=Math.round(ch*d)
  const size=canvas.width/(canvas.clientWidth||400)/d
  const marker=Math.min(25,Math.max(15,size))
  c.scale(d,d);c.translate(450,y0)
  c.fillStyle=gradient(c,0,-y0,0,6900,'#0a374b','#0b243c','#080f25')
  c.fillRect(-450,-y0,cw,ch)
  c.save()
  c.beginPath()
  c.roundRect(0,0,6400,6850,250)
  if(sky)c.rect(2690,-2100,1040,2280)
  c.clip()
  c.fillStyle=water[0]
  c.fillRect(0,0,6400,6850)
  if(sky){
    c.fillStyle=water[6]
    c.fillRect(2630,-2100,1230,2180)
  }
  for(const [x,y,w,h,index] of [[0,1370,2830,2200,1],[3600,1290,2850,2160,2],[0,3280,6450,1700,3],[0,4950,6450,2000,4],[2230,5880,1940,970,5]]){
    c.fillStyle=water[index];c.fillRect(x,y,w,h)
  }
  for(let x=0;x<=6400;x+=400)line(c,x,-2100,x,6900,'#c1f8ff16',9)
  for(let y=-2000;y<=6800;y+=400)line(c,0,y,6400,y,'#c1f8ff16',9)
  for(let i=0;i<world.jets.length;i++){
    const [x,y,,dx,dy]=world.jets[i]
    const d=Math.hypot(dx,dy)
    if(!d)continue
    c.save()
    c.translate(x,y)
    c.rotate(Math.atan2(dy,dx))
    for(let q=-1;q<2;q++)line(c,-140+q*32,q*61,80,q*61,'#9eeaff56',22)
    line(c,200,0,77,-90,'#9eeaff56',21)
    line(c,200,0,77,90,'#9eeaff56',21)
    c.restore()
  }
  c.lineCap='round'
  for(const width of [58,0])for(const [a,b,x,y,r,id] of world.walls){
    if(id)continue
    line(c,a,b,x,y,width?'#77b4b9a6':'#06192b',2*r+width)
  }
  for(const [x,y,r,a] of world.alveoli){
    dot(c,x,y,r+a,'#056266')
    ring(c,x,y,r+a,'#9ef3de8f',17)
  }
  const rand=random(7664)
  for(let i=0;i<1800;i++){
    const x=rand()*6500,y=rand()*9600-2210
    line(c,x,y,x-19,y+28,'#92ecff16',14)
  }
  c.restore()
  c.lineCap='round'
  for(const [a,b,x,y,,id] of world.walls)if(id&&!s.gates[id]){
    line(c,a,b,x,y,'#162139',116)
    c.setLineDash([40,56])
    line(c,a,b,x,y,'#f78b8ba6',65)
    c.setLineDash([])
  }
  const glyph=(name,x,y,color=paper,font=10)=>{
    c.font='600 '+(marker*font)+'px "DM Sans", sans-serif'
    c.textAlign='center'
    c.lineJoin='round'
    c.lineWidth=3*marker;c.strokeStyle='#041a30d9';c.strokeText(name,x,y)
    c.fillStyle=color;c.fillText(name,x,y)
  }
  for(let i=0;i<names.length;i++){
    if(i===6&&!sky)continue
    const [x,y,name]=names[i]
    const known=s.discovered&(1<<i)
    glyph(i===5&&!known?'?':name,x,y,known?'#d1edef':'#9eb5c8',10.9)
  }
  for(let i=0;i<world.caches.length;i++){
    const [x,y,kind]=world.caches[i]
    if(s.picked[i]>0||kind===2)continue
    if(kind===1)dot(c,x,y,marker*2.35,'#ffcf68e0')
    else ring(c,x,y,marker*2.6,'#76eaffbd',marker*1.4)
  }
  if(s.phase===7&&!s.buoy){
    for(let i=0;i<world.fry.length;i++){
      if(s.rescued[i]||s.escort===i+1)continue
      const [x,y]=world.fry[i]
      star(c,x,y,5*marker,pink)
    }
  }

  for(let i=0;i<world.sockets.length;i++){
    const [x,y]=world.sockets[i],live=s.graft[i]>0
    const r=5.5*marker
    if(live)glow(c,x,y,r*2.6,mint,.49)
    dot(c,x,y,r+1.6*marker,'#071829')
    ring(c,x,y,r,live?mint:pink,marker*1.9)
    if(live)dot(c,x,y,r*.52,mint)
  }
  const gx=s.goalX,gy=s.goalY
  if(s.task!==10){
    c.setLineDash([42,85])
    c.beginPath()
    c.moveTo(s.x,s.y)
    for(const [x,y] of ocean.navigate())c.lineTo(x,y)
    c.strokeStyle=paper;c.lineWidth=1.78*marker;c.stroke()
    c.setLineDash([])
    ring(c,gx,gy,9*marker,paper,1.8*marker)
  }
  if(s.phase>=1&&s.phase<=5){
    let head=[3200,6330]
    for(const pin of [s.deepPin,s.midPin,s.topPin]){
      if(!pin)break
      const goal=world.sockets[pin-1]
      line(c,...head,...goal.slice(0,2),brass,1.8*marker)
      head=goal.slice(0,2)
    }
    line(c,...head,s.x,s.y,brass,1.8*marker)
  }
  glyph('Highwater',s.town,380,'#ffe9a5',10)
  glow(c,s.x,s.y,15*marker,brass,.65)
  ring(c,s.x,s.y,6.7*marker,'#161b34',3*marker)
  dot(c,s.x,s.y,6.1*marker,brass)
  dot(c,s.x+2.2*marker*s.face,s.y,2.4*marker,'#0f4454')
  if(sky)glyph('Daylight',3200,-1850,brass)
}

export function stamps(app,t=0) {
  for (const el of app.panel.querySelectorAll('[data-plate]')) {
    const i=Number(el.dataset.plate)
    const c=el.getContext('2d')
    c.clearRect(0,0,el.width,el.height)
    c.save()
    c.lineCap='round'
    c.lineJoin='round'
    const family=app.s.world.fauna[i][3]
    specimen(c,i,family,112,96,family===3?1.35:1.95,t,1,true)
    c.restore()
  }
}
