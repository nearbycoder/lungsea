import {TAU, clamp, path, oval, glow, dot, line, ring, stroke, gradient, radial} from './ink.js'

const sin=Math.sin, cos=Math.cos
const colors=[
  ['#18d9d0','#95fcde','#ffc381'], ['#ff927e','#fcd1a4','#ffbc53'],
  ['#ffc080','#ffeeba','#e36ca0'], ['#61cfd0','#ccfff3','#ff8f79'],
  ['#ff9253','#ffe99c','#ef444c'], ['#faa5b1','#fff4c2','#ffbc80'],
  ['#da8ddb','#efe7ff','#6ce6da'], ['#27cdee','#c4f9fe','#ffdb85'],
  ['#6c8dec','#82ffff','#8e7aff'], ['#55fcd0','#fffdd2','#68e7ff']
]
const eye=(c,x,y,r)=>{
  dot(c,x,y,r+1.4,'#19132a')
  dot(c,x,y,r,'#fcebc0')
  dot(c,x+1,y-.35,r*.77,'#061833')
  dot(c,x+2.5,y-r*.38,r*.25,'#ffffff')
}

function puffer(c,t,[hue,pale,fin]) {
  c.save()
  const fan=sin(t*7)*.28
  c.rotate(fan*.22)
  c.translate(-23,-3)
  c.scale(1+fan,.99)
  path(c,'M0 0 Q-13 -18 -28 -14 Q-20 0 -29 15 Q-12 19 0 0',gradient(c,-22,0,0,0,fin,'#9b3469'),'#153345',1.5)
  for(let i=-2;i<3;i++)line(c,-1,0,-23,i*5,fin,1)
  c.restore()
  path(c,'M-19 -12 Q-33 -36 -11 -28 Q7 -34 14 -10',fin,'#352044',1)
  for(let i=0;i<5;i++)line(c,-14+i*5,-10,-23+i*5,-26,'#26325373',1)
  c.save()
  c.rotate(sin(t*2)*.05)
  oval(c,0,0,28.5,22.4,'#0e2740')
  oval(c,0,0,27,21,gradient(c,0,-20,1,17,'#0e5471',hue,pale))
  for(let j=0;j<9;j++){
    const x=-18+32*((j*3)%10)/10,y=-12+sin(j*34)*7
    dot(c,x,y,1.6,pale)
  }
  c.save()
  c.translate(-3,3)
  c.rotate(sin(t*7)*.29)
  path(c,'M2 2 Q-16 -8 -22 3 Q-24 10 -9 11 Z',fin,'#253a57')
  line(c,-2,3,-17,7,pale,.75)
  c.restore()
  eye(c,14,-4,7)
  dot(c,26,3,2.6,'#34223e')
  c.beginPath();c.moveTo(18,10);c.quadraticCurveTo(24,30,17+sin(t*3)*5,31);stroke(c,'#d8aa6b',1.5)
  const x=17+sin(t*3)*5
  glow(c,x,32,16,'#ffb256',.72)
  dot(c,x,32,4,'#fffac9')
  c.restore()
}

function shell(c,t,[hue,pale,fin]) {
  for(let i=0;i<7;i++) {
    const x=4+i*3
    c.beginPath();c.moveTo(x,5)
    c.bezierCurveTo(x-3,23,x+sin(t*3+i)*24,29+i,x+cos(t*3+i)*13,30+i*1.4)
    stroke(c,i%2?hue:pale,2.2)
  }
  dot(c,-6,-6,25,'#202141')
  dot(c,-6,-6,23.8,radial(c,-13,-19,35,pale,hue,'#833577'))
  c.beginPath()
  for(let i=0;i<118;i++){
    const a=i*.11, r=i*.19
    c.lineTo(-6+cos(a)*r,-6+sin(a)*r)
  }
  stroke(c,'#351b4caa',1.7)
  for(let i=0;i<21;i++){
    const a=i*TAU/21
    line(c,-6+cos(a)*22,-6+sin(a)*22,-6+cos(a+.28)*15,-6+sin(a+.28)*15,'#fff6d880',1.3)
  }
  oval(c,15,2,16,12,gradient(c,0,-11,0,12,pale,fin))
  eye(c,22,1,5.3)
  eye(c,10,3,6)
}

function skate(c,t,[hue,pale,fin]) {
  c.beginPath()
  c.moveTo(-12,0)
  c.bezierCurveTo(-62,sin(t*6)*28,-76,6,-114,cos(t*5.4)*12)
  stroke(c,hue,2)
  for(const sign of [-1,1]){
    c.save();c.scale(1,sign*(.82+.16*cos(t*4.3+sign*.3)))
    c.beginPath()
    c.moveTo(-29,1)
    c.quadraticCurveTo(-5,22,-38,50)
    c.bezierCurveTo(10,40,26,12,32,-1)
    c.closePath()
    c.fillStyle=gradient(c,0,0,-10,44,'#225993',hue,pale)
    c.fill();stroke(c,pale,1.2)
    for(let i=0;i<8;i++)line(c,4-i,1,19-i*6,15+i*4,'#f9fff760',.8)
    c.restore()
  }
  oval(c,6,0,30,9,gradient(c,26,0,-30,0,pale,hue,'#254578'))
  for(let i=0;i<7;i++)dot(c,14-i*5,0,1.7,fin)
  dot(c,25,-4,2.4,'#032239');dot(c,25,4,2.4,'#032239')
}

function jelly(c,t,[hue,pale,fin],danger=false) {
  const n=danger?5:9
  const a=sin(t*3.1), size=29+a*4
  c.lineCap='round'
  for(let i=0;i<n;i++){
    const x=(i/(n-1)-.5)*size*1.6
    const length=(danger?58:44)+cos(i*18)*12
    c.beginPath();c.moveTo(x,3)
    for(let j=1;j<9;j++){
      c.lineTo(x*(1-.04*j)+sin(t*2.5-.64*j+.5*i)*(1.5+j*1.28),j*length/8)
    }
    stroke(c,gradient(c,0,4,0,length,pale,hue,fin+'70'),i%2?1.7:2.8)
  }
  c.save();c.scale(size/30,1-.08*a)
  if(!danger){
    for(let dir of [-1,1]) {
      c.save();c.scale(dir,1)
      path(c,'M7 -18 Q22 -39 22 -23 L20 -8',hue,pale)
      c.restore()
    }
  }
  const cap='M-30 5 C-31 -36 28 -38 30 5 Q21 14 13 6 Q6 17 0 8 Q-7 15 -15 6 Q-24 13 -30 5'
  path(c,cap,gradient(c,0,-24,0,9,pale,hue+'dd',fin+'99'),pale,1.7)
  for(let j=-3;j<=3;j++) {
    c.beginPath();c.moveTo(0,-24);c.quadraticCurveTo(j*8,-19,j*8,4)
    stroke(c,'#fff7ff66',1)
    dot(c,j*8,4,1.6,pale)
  }
  glow(c,0,-3,23,hue,.66)
  if(danger){
    path(c,'M0 -12 L8 -2 L0 6 L-8 -2Z','#661443','#ffd9c7',1.5)
    line(c,0,-7,0,0,pale,1.6)
  }
  c.restore()
}

const painters=[puffer,shell,jelly,skate]
export function specimen(c, id, family, x, y, scale, t, face=1, lit=false) {
  const palette=colors[id%colors.length]
  c.save()
  c.translate(x,y)
  c.scale(face*scale,scale)
  c.rotate(.08*sin(t*2.4+id))
  glow(c,0,0,lit?110:65,palette[0],lit?.56:.24)
  painters[family](c,t+id,palette)
  c.restore()
}

// The nursery companion is too small for a crew seat, so it follows astern.
export function fry(c,x,y,t,face=1,size=.7) {
  c.save()
  c.translate(x,y)
  c.scale(size*face,size)
  glow(c,0,0,80,'#ffcb72',.52)
  const a=sin(t*6)*11
  c.beginPath();c.moveTo(-9,3)
  c.bezierCurveTo(-20,10,-33,a,-53,a*.75)
  stroke(c,'#ffe199',7)
  oval(c,0,-2,22,16,gradient(c,0,-20,0,10,'#fff9c2','#ffab57','#fd7392'))
  path(c,'M-4 1 Q-23 -8 -18 8 Q-9 13 -4 1','#ff9471','#ffe8bb',1)
  line(c,9,6,15,6,'#a93561')
  eye(c,10,-4,7.3)
  c.restore()
}

export function marineLife(c,s,t,inView) {
  for(let i=0;i<s.world.fauna.length;i++){
    const j=i*3
    const x=s.fish[j],y=s.fish[j+1]
    if(!inView(x,y,155)) continue
    const curious=s.fish[j+2]>0
    const face=curious ? Math.sign(s.x-x)||1 : Math.sign(cos(s.time*.69+i*3.1))||1
    specimen(c,i,s.world.fauna[i][3],x,y,1.1,t,face,curious)
    if(!s.seen[i]) {
      const pulse=sin(t*3)
      ring(c,x,y,63+pulse*2,'#acf7f2c2',2,t,.5)
      ring(c,x,y,63+pulse*2,'#acf7f2c2',2,t+Math.PI,.5)
    }
  }
  for(let i=0;i<s.world.shoals.length;i++){
    const j=4*i, h=s.world.shoals[i]
    const x=s.hazard[j],y=s.hazard[j+1],power=s.hazard[j+2]
    if(!inView(x,y,h[3]+80))continue
    const stunned=s.hazard[j+3]>0, hot=h[2]===2
    const alert=stunned?'#64e9eb':hot?'#ff8641':'#ff376e'
    c.save()
    c.translate(x,y)
    if(!hot) glow(c,0,0,95,alert,stunned?.12:.34)
    if(h[2]===1) {
      c.scale(1.24,1.24)
      jelly(c,t+i,stunned?['#44afde','#bbfff8','#555bb8']:['#ff376e','#ffe4b2','#c92578'],true)
    }else if(hot){
      const h0=h[3], strength=clamp((power-.64)*5)
      const plume=gradient(c,0,0,0,-h0,'#ffffaa','#ff8c3b9d','#ff735200')
      glow(c,0,-66,135,alert,power*.66)
      c.save()
      c.globalAlpha*=.16+.84*strength
      for(let a=-2;a<3;a++){
        c.beginPath()
        c.moveTo(12*a,0)
        c.bezierCurveTo(50*sin(t*8+a),-h0*.28,29*a,-.74*h0,24*a+sin(t*4+a)*41,-h0)
        stroke(c,plume,8+3*sin(t*7+a))
      }
      c.restore()
      for(let n=0;n<32;n++) {
        const d=(n*.789+t*.94)%1
        const off=sin(n*32+t*3)*(12+48*d)
        const yy=d*(strength*h0+.17*h0)
        if (n%3===0)ring(c,off,-yy,2+4*(1-d),'#ffc473cc',1.5)
        else dot(c,off,-yy,n%4+1,n%2?'#ff7e37':'#fff5ab')
      }
      for(let n=-3;n<=3;n++){
        const x0=n*10, x1=x0*1.5+sin(t+n)*7
        c.beginPath();c.moveTo(x0,11)
        c.quadraticCurveTo(x1,25,x1,35+sin(t*2.2+n)*12)
        stroke(c,n%2?'#ea6859':'#a14657',4)
        dot(c,x1,35+sin(t*2.2+n)*12,2.5,'#e7a060')
      }
      const skin=gradient(c,-43,8,43,8,'#45193a','#ee7750','#96344e','#311e43','#e56d46')
      path(c,'M-42 11 Q-24 2 -32 -14 Q-6 -24 30 -14 Q22 0 44 11 Q25 26 1 28 Q-25 26 -42 11',skin,'#fc8c65',1.5)
      for(let n=-2;n<=2;n++){
        c.beginPath();c.moveTo(n*11,-11)
        c.quadraticCurveTo(n*9,1,n*16,16)
        stroke(c,n%2?'#f99760a8':'#552545',2.5)
      }
      oval(c,0,-13,35,14,gradient(c,-33,-14,33,-14,'#cf4e52','#ffd27c','#ea6857'))
      oval(c,-1,-15,28,10,power>.76?'#fffda9':'#5b2748')
      oval(c,0,-16,23,7,power>.64?'#ffb351':'#27142e')
      for(let n=0;n<7;n++){
        const a=.48*n
        dot(c,32*cos(a),-13+12*sin(a),1.7+power*1.5,power>.64?'#fff949':'#ffb95e')
      }
      if(power>.58)ring(c,0,-16,40+power*8,'#ffb972',2,3.4,2.52)
    }else if(h[2]===3) {
      const r=h[3]*power
      for(let n=0;n<24;n++){
        const a=n*TAU/24
        const w=r*(.89+sin(n*7+t)*.11)
        c.beginPath();c.moveTo(0,0)
        c.quadraticCurveTo(cos(a+.21)*w*.61,sin(a+.21)*w*.61,cos(a)*w,sin(a)*w)
        stroke(c,n%2?'#ff6d9d':'#da356d',4)
        dot(c,cos(a)*w,sin(a)*w,2.8,'#ffdfb9')
      }
      for(let n=0;n<11;n++){
        const a=n*TAU/11+t*.13
        oval(c,cos(a)*17,sin(a)*17,8+(stunned?0:5*power),5,stunned?'#126895':'#8f2b5e',a+.6)
        dot(c,cos(a)*24,sin(a)*24,1.8,stunned?'#85e8ff':'#ff9e97')
      }
      dot(c,0,0,20,radial(c,0,0,20,'#2c0e44',stunned?'#235784':'#6f2446',alert))
      ring(c,0,0,17,alert,1.4)
      oval(c,0,0,10,6,alert,t*.13)
      dot(c,-2,-2,3,'#fff1b9')
      if(!stunned)ring(c,0,0,r+2,'#ff93b650',1.5)
    }else{
      c.scale(s.x>x?1:-1,1)
      const a=sin(t*5)*20
      c.beginPath();c.moveTo(-10,0);c.bezierCurveTo(-37,-26,-44,a,-100,a*.7)
      stroke(c,'#110f31',10);stroke(c,alert,1.8)
      path(c,'M-32 1 L-41 -25 Q-5 -11 5 -30 Q31 -29 35 -3 L14 1 L33 11 Q10 34 -32 1',gradient(c,0,-24,0,15,alert,'#402561','#090f29'),alert,2)
      for(let n=0;n<6;n++)line(c,-18+n*6,3,-20+n*7,7+n,alert,1.4)
      dot(c,16,-12,7,'#040f23')
      dot(c,18,-12,4,stunned?'#42f0dc':'#ffffc6')
      c.beginPath();c.moveTo(4,-25);c.quadraticCurveTo(15,-57,44,-29);stroke(c,alert,2)
      glow(c,44,-29,16,alert,.8);dot(c,44,-29,4,'#fff9d9')
    }
    if(stunned) {
      ring(c,0,0,52,'#65ffdf82',1.8,-Math.PI/2,TAU*clamp(s.hazard[j+3]/3.5))
      dot(c,0,-49,3,'#baffda')
    }
    c.restore()
  }
}
