import {TAU, clamp, lerp, dot, glow, kit, plant, stroke, line, ring, star, oval, gradient, radial} from './ink.js'
import {hawser} from './lantern.js'
import {fry} from './fauna.js'

const sin=Math.sin, cos=Math.cos
function bubble(c,x,y,r,opacity) {
  c.save()
  c.globalAlpha*=opacity
  dot(c,x,y,r,'#afe7ff22')
  ring(c,x,y,r,'#bcfaff97',.94)
  ring(c,x,y,r*.76,'#f2fffe',1.3,-2.7,1.1)
  c.restore()
}

function focus(c,x,y,r,t,ready=false,glint=false,color='#ffe492') {
  for(let i=0;i<4;i++){
    const angle=t*.27+Math.PI*.5*i
    ring(c,x,y,r,color,ready?2.5:1.7,angle,ready?.95:.48)
  }
  if(glint) star(c,x+r*.53,y-r*.42,6+4*sin(t*3.9),'#fffadc',.16)
}

function town(c,s,t,art,opts) {
  const x=s.town,y=465+(opts.reduce?0:sin(t*1.1)*2.6)
  c.save();c.translate(x,y)
  if (s.phase < 6) {
    for(let i=s.stays;i<3;i++) {
      const target=-270+i*235
      const lead=target-80+(3200-x)*.12
      const bend=s.phase===5&&i===s.stays&&s.strain?3:47+sin(t+i)*7
      c.beginPath()
      c.moveTo(target*.66,-56)
      c.quadraticCurveTo(lead-18-bend,-150,lead,-318)
      stroke(c,'#04192f',6)
      c.setLineDash([4,4])
      stroke(c,i===s.stays&&s.strain?'#ffd473':'#839592',3.5)
      c.setLineDash([])
    }
  }
  glow(c,0,-129,195,'#62dcd6',.27)
  c.beginPath()
  c.ellipse(0,-66,214,182,0,Math.PI,TAU)
  c.fillStyle=gradient(c,0,-250,0,-62,'#d8ffef64','#113c668a','#132439ca')
  c.fill();stroke(c,'#beffefba',2.3)
  for(const a of [92,156]){
    c.beginPath()
    c.ellipse(0,-66,a,182,0,Math.PI,TAU)
    stroke(c,'#e8ffef6c',1.2)
  }
  c.drawImage(art.port,-231,-226,462,231)
  c.globalCompositeOperation='lighter'
  for(const dir of [-1,1]){
    c.save();c.translate(8,-195);c.scale(dir,1)
    const span=310+100*sin(t*.83)*dir
    c.rotate(.04+sin(t*.5)*.037)
    c.fillStyle=gradient(c,0,0,span,0,'#ffdb966e','#ffdb9600')
    c.beginPath();c.moveTo(0,-4);c.lineTo(span,-60);c.lineTo(span,54);c.lineTo(0,6);c.fill()
    c.restore()
  }
  glow(c,6,-194,53,'#ffbb56',.72)
  for(let i=0;i<14;i++){
    glow(c,150*cos(i*1.85),-79-(i%3)*13,18,'#ffbd69',.2+.11*sin(t*1.5+i))
  }
  c.globalCompositeOperation='source-over'
  for(let i=0;i<13;i++) {
    const u=(i*.618+t*.29)%1
    const a=sin(i*36)*66+(i%2?1:-1)*144
    bubble(c,a+10*sin(t+i),-39-u*232,2+i%4,.64*sin(Math.PI*u))
  }
  if(s.phase===4)focus(c,2,-9,37,t,s.action===5,true)
  c.restore()
}

function skiff(c,t,x,y,angle,n) {
  c.save()
  c.translate(x,y);c.rotate(angle)
  for(const k of [-1,1]){
    c.save()
    c.scale(1,k)
    c.rotate(sin(t*14+n)*.3)
    oval(c,-7,10,16,4,'#a7fff4bd',.64)
    c.restore()
  }
  oval(c,0,0,15,9,'#07253b')
  oval(c,0,-1,13,8,gradient(c,0,-11,0,6,'#ffedb3','#cf763a'))
  ring(c,5,-2,3.5,'#173a4c',3)
  dot(c,5,-2,2.6,'#9efff5')
  line(c,-12,0,-21,-5,'#fce9a9',2)
  glow(c,-20,-5,14,'#3adacc',.8)
  c.restore()
}

function reef(c,s,t,i,art,opts) {
  const age=s.graft[i],p=s.world.sockets[i]
  c.save()
  c.translate(...p)
  if(!age) {
    const hot=i>>1===2 && s.tide>.25
    const closed=i>=8&&!s.glow[i-8]
    const marked=s.task===2&&s.goalId===i
    const wanted=s.target===101+i
    const a=sin(t*2.4+i)
    glow(c,0,0,100,hot?'#ff8a35':'#ff7493',.41+.1*a)
    // The root is always visible, including in an unlit Nightwell.
    plant(c,art,3,0,44,82)
    for(let j=0;j<14;j++) {
      const angle=TAU*j/14
      const r=46+sin(t*2+j)*7
      const dx=r*cos(angle),dy=r*sin(angle)
      c.beginPath();c.moveTo(.46*dx,.46*dy)
      c.quadraticCurveTo(.76*dx+sin(t*1.4+j)*10,.83*dy+cos(t*1.5+j)*8,dx,dy)
      stroke(c,hot?'#fa7e38':'#f17f9b',3.4)
      dot(c,dx,dy,2.4,closed?'#b8b9ff':'#ffdaa0')
    }
    kit(c,art,2,0,0,80+4*a)
    ring(c,0,-4,17,closed?'#b6c0fb':'#ffdda6',1.6)
    if(closed||hot||(!s.valves && !s.hook)) dot(c,0,-4,14,hot?'#ef6731':closed?'#213b72':'#492445')
    if(wanted||marked)focus(c,0,-3,61+3*a,t,wanted,false,closed?'#8dfff3':'#ffe6ba')
    if(wanted && s.spool>.22)kit(c,art,0,0,-3,32*clamp((s.spool-.22)*4))
  } else {
    // The animal reclaims the mechanism in layers. New shoots continue
    // to unfurl as couriers begin to bring brass back to the town.
    const growth=opts.reduce?1:clamp(age/2.25)
    const rank=s.special[i]
    const spread=155+82*Math.max(rank,0)
    const pulse=sin(t*2.1+i)*.5+.5
    const hue=rank<0?'#ffe37e':'#51ffd3'
    const radius=spread*(.96+.04*pulse)
    glow(c,0,0,spread*1.36,hue,(.13+.07*pulse)*growth)
    ring(c,0,0,radius,hue+'52',1.3)
    for(let j=0;j<5;j++)ring(c,0,0,radius-3,hue+'9a',2,j*TAU/5+t*.46,.33)
    c.save()
    c.scale(.47+growth*.53,.44+growth*.56)
    for(let j=-2;j<=2;j++){
      const k=Math.abs(j)
      c.save()
      c.translate(j*22,32)
      c.rotate(.39*j+.06*sin(t+j))
      plant(c,art,k===2?0:rank>0?2:5,0,0,(61+pulse*6)*(1+growth*.35),j<0?-1:1)
      c.restore()
    }
    kit(c,art,3,0,-26,104+growth*31)
    kit(c,art,0,1,14,36)
    glow(c,0,-32,70,hue,.32)
    for(let j=0;j<Math.abs(rank);j++) {
      const a=(j+1)*Math.PI/(1+Math.abs(rank))
      const x=cos(a)*104, y=-sin(a)*101
      glow(c,x,y,36,hue,.8)
      if(rank<0)kit(c,art,1,x,y,34)
      else dot(c,x,y,10,'#e4ffbc')
    }
    c.restore()
    for(let j=0;j<(opts.low?8:23);j++){
      const k=(t*.26+.578*j)%1
      const x=sin(3*t*.36+j)*15+cos(j)*54, y=-k*185
      bubble(c,x,y,3+j%7,1-k*k)
    }
    const a=t*.64+3*i
    skiff(c,t,cos(a)*107,54+sin(a)*31,sin(a)*.26,i)
    if(s.rescued[i>>1])fry(c,-62+sin(t)*40,-82+sin(t*1.3)*12,t,Math.sign(cos(t))||1)
    if(s.phase>=1 && s.phase<=3 && ((i>>1)===[4,3,0][s.phase-1]))focus(c,0,4,58,t,s.action===4,true)
  }
  c.restore()
}

function heart(c,s,t) {
  c.save();c.translate(3200,6330)
  const phase=(t/2.05)%1
  const beat=Math.exp(-phase*10)+.53*Math.exp(-Math.abs(phase-.22)*23)
  const size=1+beat*.087
  c.scale(size,size)
  glow(c,0,0,339,'#ff6684',.35+beat*.18)
  for(let j=0;j<3;j++){
    const span=[166,116,74][j]
    for(let n=0;n<13;n++){
      const a=n*TAU/13+j*.29
      c.save();c.rotate(a+sin(t*.87+j)*.13)
      const h=span*(1+.16*cos(n*2.4+t*.72))
      const thick=h*.29
      c.beginPath();c.moveTo(0,0)
      c.bezierCurveTo(-thick,-h*.45,-thick*1.5,-h*.8,0,-h)
      c.bezierCurveTo(thick*.52,-h*.7,thick*1.3,-h*.39,0,0)
      c.fillStyle=gradient(c,0,-h,0,0,j===2?'#fff2ba':'#ffbeb5','#eb4569db','#381d4c')
      c.fill();stroke(c,'#ffdbb4c1',1.5)
      line(c,0,-h*.36,0,-h*.89,'#f8bb9693',1.3)
      dot(c,0,-h,2.7,'#fff1ca')
      c.restore()
    }
  }
  dot(c,0,0,44,radial(c,-10,-9,54,'#fffee1','#ffcc78','#c04160'))
  glow(c,0,0,85,'#ffe49a',.67)
  if(s.phase===0||s.task===14)focus(c,0,0,64,t,s.action===3,true)
  for(let i=0;i<30;i++){
    const a=i*2.41+.17*t,r=161+51*sin(2.3*i+t)
    dot(c,cos(a)*r,sin(a)*r,1+sin(t+i)**2*1.8,'#fff9ca')
  }
  c.restore()
}

// Vents are soft chimneys rooted behind the stone. The sheath is recessed
// in the background. Only the rising column is dangerous.
function siphons(c,s,t,visible) {
  const anchors={4600:[4540,2130],5210:[5190,2470],5750:[5820,1940],4680:[4620,3400],
    5510:[5540,3230],4010:[4520,2210],1280:[1380,4900],3990:[4070,4910]}
  for(let i=0;i<s.world.shoals.length;i++){
    const [x,y,kind]=s.world.shoals[i]
    if(kind!==2||!visible(x,y,745))continue
    const [a,b]=anchors[x]
    const stir=sin(t*1.23+i)*15
    const flow=s.hazard[4*i+2]
    for(let q=-3;q<4;q++){
      c.beginPath()
      c.moveTo(x+q*8,y+10)
      c.bezierCurveTo(x+q*5+stir,y+148+q*8,a-78+q*24,b-120+q*19,a+q*32,b)
      if(q===0){
        stroke(c,'#311d3b',52);stroke(c,'#773957',41);stroke(c,'#4a294d',27)
        stroke(c,'#1a1b3a',16);stroke(c,'#a5676866',4)
      } else{
        stroke(c,q<0?'#241e3d':'#3e2343',8)
        stroke(c,q%2?'#8b5264':'#ba676f85',2.5)
      }
    }
    glow(c,x,y+21,82,'#ff7242',.26*flow)
  }
}

export function landmarks(c,s,t,art,view,inView,opts) {
  siphons(c,s,t,inView)
  // Freight arcs are drawn behind the walls. Once the island speaks, the
  // same lines thicken into a rig between the selected living pulleys.
  if(s.phase>0 && s.phase<7) {
    let x=3200,y=6330
    for (const pin of [s.deepPin,s.midPin,s.topPin]) {
      if(!pin)break
      const [a,b]=s.world.sockets[pin-1]
      hawser(c,x,y,a,b,t,s.phase===5?s.tension:.35,true)
      x=a;y=b
    }
    if(s.phase<5)hawser(c,x,y,s.x,s.y,t,.48,true)
    else if(s.phase===5)hawser(c,x,y,s.town,457,t,s.tension,true)
  }
  if(!opts.low&&s.reefs){
    s.world.sockets.forEach(([x,y],i)=>{
      if(!s.graft[i])return
      const u=(s.graft[i]/(17+i*.7))%1
      const a=lerp(x,s.town,u)+sin(u*Math.PI)*136
      const b=lerp(y,458,u)
      if(!inView(a,b,100))return
      c.save()
      c.globalAlpha=.74
      skiff(c,t,a,b,Math.atan2(458-y,s.town-x),i)
      c.restore()
    })
  }
  if(inView(s.town,395,570)) town(c,s,t,art,opts)
  for(let i=0;i<s.world.sockets.length;i++) {
    if(inView(...s.world.sockets[i],430))reef(c,s,t,i,art,opts)
  }
  if(inView(3200,6330,390))heart(c,s,t)
}

export function pickups(c,s,t,art,inView) {
  if(s.pip){
    const x=s.pipX,y=s.pipY+4*sin(t*3.2)
    const aim=s.pipGoal>0?s.world.caches[s.pipGoal-1][0]:s.x
    const face=aim>x?1:-1
    // A gold tail and a jade searchlight distinguish Pip from the fry
    // in the nursery. The scrap rides underneath her chin on the way back.
    glow(c,x,y,90,'#74ffe5',.34)
    fry(c,x,y,t,face,.93)
    line(c,x+6*face,y-14,x+17*face,y-22,'#ffdb86',1.7)
    dot(c,x+17*face,y-22,4,'#c4fff6')
    glow(c,x+17*face,y-22,18,'#6affe0',.9)
    if(s.pipGoal<0)kit(c,art,1,x+15*face,y+17,26)
  }
  for(let i=0;i<s.world.caches.length;i++) {
    const [x,y,kind]=s.world.caches[i]
    if(s.picked[i]>0||!inView(x,y,105)||(s.hook===i+1&&s.spool>.4))continue
    const wanted=s.target===i+1
    const a=sin(t*2.4+i*7)
    c.save()
    c.translate(x,y+a*5)
    glow(c,0,0,kind===1?69:51,kind===3?'#62ffdb':'#ffc24b',.36+.13*a)
    if(kind===3) {
      bubble(c,0,0,21,1)
      bubble(c,8,-22,8,1)
      bubble(c,-10,-31,5,1)
      c.font='bold 13px "DM Sans",sans-serif'
      c.fillStyle='#f4fffd';c.textAlign='center';c.fillText('O₂',0,5)
    } else {
      c.rotate(sin(i*2+t*.88)*.16)
      kit(c,art,kind-1,0,0,kind===1?53:49)
    }
    if(s.pearl===i+1)focus(c,0,0,41+a*3,t,wanted,true,'#86fcf3')
    else if(wanted || (s.task===1&&s.goalId===i))focus(c,0,0,37+a*3,t,wanted,true)
    else if(kind!==3)star(c,13,-14,5+3*a,'#fff5ca',.14)
    c.restore()
  }
  if (s.phase===7) {
    s.world.fry.forEach(([x,y],i)=>{
      if(s.rescued[i]||s.escort===i+1||!inView(x,y,120))return
      fry(c,x,y+sin(t*3)*6,t,1,.92)
      focus(c,x,y,44,t,s.target===401+i,true,'#ffb884')
    })
    if(s.escort) fry(c,s.fryX,s.fryY,t,s.face,.9)
    if(s.buoy>0){
      const [x,y]=s.world.buoys[s.buoy-1]
      glow(c,x,y,128,'#71fff4',.4)
      ring(c,x,y,99,'#6eeadb',5)
      focus(c,x,y,108,t,true,true)
      c.save();c.font='600 40px Fraunces,serif';c.fillStyle='#fff1cb';c.textAlign='center'
      c.fillText(String(s.buoy),x,y+12)
      c.restore()
    }
  }
  if (s.phase===5) hawser(c,s.town,454,s.x,s.y+20,t,s.tension,true)
}
