import {decorate,icon} from './icons.js'
import {controls} from './controls.js'
import {waves} from './waves.js'

const $=q=>document.querySelector(q)
const all=q=>Array.from(document.querySelectorAll(q))
decorate()

// Keep the navigation usable when one hand is holding the phone.
const menu=$('#menu'), toggle=$('#hamburger')
function openNav(open){
  toggle.setAttribute('aria-expanded',String(open))
  menu.classList.toggle('open',open)
  if(open)menu.querySelector('a').focus({preventScroll:true})
}
toggle.addEventListener('click',()=>openNav(!menu.classList.contains('open')))
document.addEventListener('click',e=>{
  if(!toggle.contains(e.target))openNav(false)
})
document.addEventListener('focusin',e=>{
  if(!e.target.closest('.mast'))openNav(false)
})

const logs=[
  {file:'bellmouth',place:'Bellmouth',title:$('#chapter').textContent,
    memory:$('#memory').textContent,advice:$('#advice').textContent,depth:170,alt:$('#photo').alt},
  {file:'lattice',place:'The Lattice',title:'A visitor at the glass',depth:290,
    memory:'I flashed the lamp to scare off a stinger. Out of the weeds came a little skate, bright as a ribbon. It followed us for seven whole seconds.',
    advice:'Light up a local animal to open the hollows here. Every new field note brings three brass back to the lamp shop.',
    alt:'Lantern explores a dense green waterway full of luminous life in the Lattice.'},
  {file:'kilns',place:'Cinder Kilns',title:'The hot breath',depth:239,
    memory:'There’s a row of chimneys in the east lung. First a scatter of sparks. Then a column of water hot enough to buckle brass.',
    advice:'Wait for the vent to fade before you cross. When the island exhales, the walls draw back and your thrusters get an extra kick.',
    alt:'An orange vent erupts in the dark blue Cinder Kilns beside the little yellow sub.'},
  {file:'nightwell',place:'Nightwell',title:'Out past the light',depth:515,
    memory:'I shut off the propellers. The hunter made a long slow turn and passed under us. I could count the little teeth in its lower jaw.',
    advice:'Brake to stay still. Flash a hollow to open its petals, then graft a valve before they close. Your new reef makes air and ships brass home.',
    alt:'Lantern illuminates a pink hollow in the deep indigo Nightwell.'}
]
let entry=0
const photo=$('#photo'), viewer=$('#viewer')
function enlarge(){
  $('#view-label').textContent=logs[entry].place
  $('#large').src=photo.src
  $('#large').alt=photo.alt
}
function turn(n){
  entry=(n+logs.length)%logs.length
  const row=logs[entry],idx=entry+1
  $('#number').textContent=String(idx).padStart(2,'0')
  $('#current').textContent=idx
  $('#fathoms').textContent=row.depth+' m'
  $('#memory').textContent=row.memory
  $('#chapter').textContent=row.title
  $('#advice').textContent=row.advice
  $('#plate').textContent='Fig. '+idx+'   '+row.place
  photo.src='./media/'+row.file+'.webp'
  photo.alt=row.alt
  all('[data-entry]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.entry)===entry))
  if(viewer.open)enlarge()
}
for(const button of all('[data-entry]'))button.onclick=()=>turn(Number(button.dataset.entry))
for(const button of all('[data-shift]'))button.onclick=()=>turn(entry+Number(button.dataset.shift))
$('#zoom').onclick=()=>{enlarge();viewer.showModal()}
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&menu.classList.contains('open')){openNav(false);toggle.focus()}
  if(viewer.open||e.target.closest('#log')){
    if(e.key==='ArrowLeft')turn(entry-1)
    if(e.key==='ArrowRight')turn(entry+1)
  }
})
for(const area of [$('#zoom'),$('#large')]){
  let start
  area.addEventListener('touchstart',e=>{start=e.touches[0].clientX},{passive:true})
  area.addEventListener('touchend',e=>{
    const dx=e.changedTouches[0].clientX-start
    if(Math.abs(dx)>60)turn(entry-Math.sign(dx))
  },{passive:true})
}

const parts=[
  ['Winch','One tap reels salvage or grafts a valve at a pink hollow. Keep close until the line holds.'],
  ['Air flasks','Refill at a living reef or reel in air pearls. The first valve earns enough brass to add 17 seconds of air capacity.'],
  ['Lamp','A flash records animals in your journal and briefly stuns stingers, combs and hunters.'],
  ['Thrusters','Graft your first valve to unlock a surge. Ride an exhale for more speed and a shorter recharge.']
]
all('[data-part]').forEach(b=>b.onclick=()=>{
  const i=Number(b.dataset.part), [title,note]=parts[i]
  all('[data-part]').forEach(part=>part.setAttribute('aria-pressed',part===b))
  $('#designation').innerHTML='<b>'+(i+1)+'. '+title+'</b> '+note
})
function scheme(id){
  all('[data-scheme]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.scheme===id))
  $('#bindings').innerHTML=controls(id)
}
all('[data-scheme]').forEach(b=>b.onclick=()=>scheme(b.dataset.scheme))
scheme(matchMedia('(pointer:coarse)').matches?'touch':'key')

const tide=new Audio()
tide.loop=true
tide.preload='none'
tide.src='./sound/water.mp3'
const ambient=$('#ocean')
let waterOn=false,waterRequest=0
function pauseWater(){
  waterRequest++
  tide.pause()
}
function water(enabled) {
  waterOn=enabled
  ambient.setAttribute('aria-pressed',String(enabled))
  $('#ocean-label').textContent=enabled?'Water sounds on':'Water sounds off'
  if(!enabled){pauseWater();return}
  tide.volume=.76
  // Opening the film while the audio is still loading cancels play().
  // Preserve the user's choice and ignore the obsolete rejection.
  const request=++waterRequest
  tide.play().catch(()=>{if(request===waterRequest)water(false)})
}
ambient.onclick=()=>water(!waterOn)

const recordings=[
  ['dew','Soft chirps and a descending trill.','We call her the dew lantern. She carries her own little moon.'],
  ['curl','A series of hollow clicks.','The kettle curl clicks its beak just before it sneezes. Stand well back.'],
  ['kit','A glassy rising call.','The cinder kit lives in boiling water. Its bell is cold to the touch.'],
  ['fourth','A low double beat.','I put my ear to the floor of the lamp shop. There it was again. A heartbeat. Bigger than the town.']
]
const specimens=all('[data-fish]')
const record=new Audio()
const transcript=$('#transcript')
const collected=new Set()
let playing=-1,recordRequest=0
const foundKey='lungsea.hydrophone.v1'
try{
  const prior=JSON.parse(localStorage.getItem(foundKey)||'[]')
  if(Array.isArray(prior))for(const i of prior)if([0,1,2].includes(i))collected.add(i)
}catch{/* The survey also works until the page is closed. */}

function mark(){
  all('.dots i').forEach((d,i)=>{
    d.classList.toggle('on',collected.has(i))
    specimens[i].classList.toggle('found',collected.has(i))
  })
  $('#heard').textContent=['Three calls to collect','Two calls left','One call left','Another sound on the wire'][collected.size]
  specimens[3].hidden=collected.size!==3
}
function endCall(){
  if(playing<0)return
  const key=playing
  playing=-1
  recordRequest++
  record.pause()
  tide.volume=.76
  specimens[key].setAttribute('aria-pressed','false')
  specimens[key].querySelector('[data-icon]').innerHTML=icon('play',14)
}

function listen(index){
  const again=playing===index
  endCall()
  if(again)return
  const [file,description,words]=recordings[index]
  if(index!==3){
    collected.add(index)
    try{localStorage.setItem(foundKey,JSON.stringify([...collected]))}catch{}
    mark()
  }
  transcript.textContent=description+' Ruth — “'+words+'”'
  transcript.hidden=false
  tide.volume=.19
  playing=index
  const button=specimens[index]
  button.querySelector('[data-icon]').innerHTML=icon('pause',14)
  button.setAttribute('aria-pressed','true')
  record.src='./sound/'+file+'.mp3'
  const request=++recordRequest
  record.play().catch(()=>{if(recordRequest===request)endCall()})
}

mark()
record.addEventListener('ended',endCall)
record.addEventListener('timeupdate',()=>{
  if(playing<0)return
  const bars=specimens[playing].querySelectorAll('.wave i')
  bars.forEach((bar,n)=>bar.classList.toggle('past',n/bars.length<record.currentTime/record.duration))
})
specimens.forEach((button,i)=>{
  const wave=button.querySelector('.wave')
  if(wave)for(const h of waves[recordings[i][0]]){
    const bar=document.createElement('i')
    bar.style.setProperty('--h',h+'%')
    wave.append(bar)
  }
  button.onclick=()=>listen(i)
})

const cinema=$('#cinema'), video=$('video')
const subtitles=$('#cc')
let firstScreening=true
function captions(enabled){
  const track=video.textTracks[0]
  if(track)track.mode=enabled?'showing':'disabled'
  subtitles.setAttribute('aria-pressed',String(enabled))
}
subtitles.onclick=()=>captions(subtitles.getAttribute('aria-pressed')!=='true')
video.textTracks.addEventListener('change',()=>{
  if(video.textTracks[0])subtitles.setAttribute('aria-pressed',String(video.textTracks[0].mode==='showing'))
})
$('#watch').addEventListener('click',event=>{
  if(!cinema.showModal||event.ctrlKey||event.metaKey||event.shiftKey)return
  event.preventDefault()
  endCall();pauseWater()
  cinema.showModal()
  if(firstScreening){
    firstScreening=false
    captions(true)
  }
  video.play().catch(()=>{})
})
cinema.addEventListener('close',()=>{
  video.pause()
  if(waterOn&&!document.hidden)water(true)
})
for(const dialog of all('dialog')){
  dialog.querySelector('[data-close]').onclick=()=>dialog.close()
  dialog.addEventListener('click',e=>{
    const r=dialog.getBoundingClientRect()
    if(e.target===dialog&&(e.clientX<r.x||e.clientX>r.right||e.clientY<r.y||e.clientY>r.bottom))dialog.close()
  })
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){video.pause();endCall();pauseWater()}
  else if(waterOn&&!cinema.open)water(true)
})

// Slow parallax plankton in the illuminated half of the cover. Never run
// the animation when the reader is below deck or prefers reduced motion.
const motion=matchMedia('(prefers-reduced-motion: reduce)')
const canvas=$('#plankton'), c=canvas.getContext('2d')
const dust=Array.from({length:116},()=>({x:Math.random(),y:Math.random(),z:Math.random(),phase:Math.random()*6.28}))
let busy=false,visible=false,previous=0
function resize(){
  const density=Math.min(devicePixelRatio,1.25)
  canvas.width=canvas.clientWidth*density
  canvas.height=canvas.clientHeight*density
}
function render(ms){
  if(!visible||motion.matches||cinema.open){
    busy=false
    if(motion.matches)c.clearRect(0,0,canvas.width,canvas.height)
    return
  }
  requestAnimationFrame(render)
  if(ms-previous<49)return
  previous=ms
  const t=ms/1000,w=canvas.width,h=canvas.height
  c.clearRect(0,0,w,h)
  c.fillStyle='#cffef7'
  for(const p of dust){
    const x=(p.x*w+Math.sin(t*.24+p.phase)*18+t*(p.z+1)*3)%w
    const y=h-((p.y*h+t*(2+12*p.z))%h)
    c.globalAlpha=(.28+Math.sin(t+p.phase)*.2)*(.3+p.z*.7)
    c.beginPath()
    c.arc(x,y,p.z*p.z*1.55+.42,0,Math.PI*2)
    c.fill()
  }
}
function start(){
  if(busy||!visible||motion.matches)return
  busy=true
  requestAnimationFrame(render)
}
resize()
window.addEventListener('resize',resize)
motion.addEventListener('change',start)
cinema.addEventListener('close',start)
new IntersectionObserver(rows=>{visible=rows[0].isIntersecting;start()}).observe(canvas)
