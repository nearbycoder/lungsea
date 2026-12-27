// Small drawing primitives. All coordinates except the dashboard are world units.
export const TAU = Math.PI * 2
export const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v))
export const lerp = (a,b,t) => a + (b-a)*t
export function random(seed) {
  return () => {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

export function surface(w,h,read=false) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c.getContext('2d', {willReadFrequently:read})
}
export function dot(c,x,y,r,color) {
  c.beginPath()
  c.arc(x,y,r,0,TAU)
  c.fillStyle = color
  c.fill()
}
export function oval(c,x,y,w,h,color,angle=0) {
  c.beginPath()
  c.ellipse(x,y,w,h,angle,0,TAU)
  c.fillStyle = color
  c.fill()
}
export function stroke(c,color,width=1) {
  c.lineWidth = width
  c.strokeStyle = color
  c.stroke()
}
export function line(c,x,y,a,b,color,width=1) {
  c.beginPath()
  c.moveTo(x,y)
  c.lineTo(a,b)
  stroke(c,color,width)
}
export function ring(c,x,y,r,color,width=1,start=0,span=TAU) {
  c.beginPath()
  c.arc(x,y,r,start,start+span)
  stroke(c,color,width)
}
export function path(c,d,fill,outline,width=1) {
  const p = typeof d === 'string' ? new Path2D(d) : d
  if (fill) { c.fillStyle=fill; c.fill(p) }
  if (outline) { c.lineWidth=width; c.strokeStyle=outline; c.stroke(p) }
}
export function gradient(c,x,y,tx,ty,...stops) {
  const g = c.createLinearGradient(x,y,tx,ty)
  stops.forEach((color,i)=>g.addColorStop(i/(stops.length-1),color))
  return g
}
export function radial(c,x,y,r,...stops) {
  const g = c.createRadialGradient(x,y,0,x,y,r)
  stops.forEach((color,i)=>g.addColorStop(i/(stops.length-1),color))
  return g
}

// Keep the most common glows in postage-stamp sized offscreen surfaces.
const glows = new Map()
export function glow(c,x,y,r,color,intensity = 0.6) {
  if (r <= 0 || intensity <= 0) return
  if (!glows.has(color)) {
    const q = surface(128,128)
    q.fillStyle = radial(q,64,64,64,color,color+'92',color+'3d',color+'11',color+'00')
    q.fillRect(0,0,128,128)
    glows.set(color,q.canvas)
  }
  const alpha = c.globalAlpha
  c.globalAlpha = Math.min(1,alpha*intensity)
  c.drawImage(glows.get(color),x-r,y-r,r*2,r*2)
  c.globalAlpha = alpha
}
export function star(c,x,y,r,color,turn=0) {
  c.save()
  c.translate(x,y)
  c.rotate(turn)
  c.beginPath()
  c.moveTo(-r,0)
  c.quadraticCurveTo(-r*.07,-r*.06,0,-r*1.33)
  c.quadraticCurveTo(r*.07,-r*.06,r,0)
  c.quadraticCurveTo(r*.07,r*.06,0,r*1.33)
  c.quadraticCurveTo(-r*.07,r*.06,-r,0)
  c.fillStyle = color
  c.fill()
  c.restore()
}

const plantFrames = [
  [5,0,480,470],[488,0,556,481],[1060,0,473,481],
  [5,495,464,510],[486,488,545,526],[1033,497,503,510]
]
const parts = [[0,0,433,411],[443,0,437,411],[0,422,431,423],[430,421,450,424]]
export function sprite(c,img,frame,x,y,w,anchor=0.5,flip=1) {
  const [sx,sy,sw,sh] = frame
  const h = w*sh/sw
  if (flip < 0) { c.save(); c.translate(x,0); c.scale(-1,1); x=0 }
  c.drawImage(img,sx,sy,sw,sh,x-w/2,y-h*anchor,w,h)
  if (flip < 0) c.restore()
}
export const plant = (c,art,n,x,y,w,flip=1) => sprite(c,art.flora,plantFrames[n],x,y,w,0.95,flip)
export const kit = (c,art,n,x,y,w,anchor) => sprite(c,art.kit,parts[n],x,y,w,anchor)

export async function loadArt(progress) {
  const files = ['sub','study','port','flora','kit','membrane','shallows','garden','kiln','narrows','night','hearth','daylight']
  const art = {}
  let count = 0
  await Promise.all(files.map(async name=>{
    const img = new Image()
    img.src = new URL('../media/'+name+'.webp',import.meta.url)
    await img.decode()
    art[name]=img
    progress?.(++count/files.length)
  }))
  return art
}
