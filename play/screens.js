import {icon,crest} from '../icons.js'
import {controls,schemes} from '../controls.js'
import {chapters,depthAt,difficulty,formatTime,journalHeading,modules,objective,reefNames,regions,species} from './messages.js'
import {lines} from './sound.js'
import {story} from './radio.js'

const coffee=`<a href="https://buymeacoffee.com/nearbycoder" target="_blank" rel="noopener">${icon('cup',17)}Buy Me a Coffee</a>`
const back=`<button class="circle" data-do="back" aria-label="Back">${icon('back')}</button>`
const mute=opts=>`<button class="circle" data-do="mute" aria-label="${opts.mute?'Enable sound':'Mute sound'}" title="Sound (K)">${icon(opts.mute?'mute':'sound')}</button>`
const resume=`<button class="button gold" data-do="resume" data-primary>${icon('play',17)}Resume</button>`
const brass=n=>`<span class="money">${icon('gear',17)} ${n}<span class="accessible"> brass</span></span>`
const berth=n=>n?reefNames[n-1]:'Highwater'
const storage=book=>!book.durable?'Browser storage is unavailable. This dive lasts until you leave this page.':book.invalid?'The last log could not be read. A new dive will replace it.':''
const levels=(rank,max=3)=>`<span role="img" aria-label="Rank ${rank} of ${max}" class="levels">${Array.from({length:max},(_,i)=>`<i class="${i<rank?'lit':''}"></i>`).join('')}</span>`
const navButton=(kind,art,text,extra='')=>`<button class="row-link" data-do="${kind}" ${extra}>${icon(art)}<span>${text}</span>${icon('arrow',16)}</button>`

function page(heading,tag,inner,side='',cls='') {
  return `<article class="sheet ${cls}">
    <header>${back}<div><span class="kicker">${tag}</span><h1 id="screenHeading">${heading}</h1></div>${side}</header>
    <div class="pages">${inner}</div>
  </article>`
}

function tabs(values,active,act,descr) {
  return `<div class="tabs" role="group" aria-label="${descr}">${values.map(([key,title])=>
    `<button data-do="${act}" data-arg="${key}" aria-pressed="${key===active}">${title}</button>`).join('')}</div>`
}

function title({s,opts,book}) {
  const prior=book.started
  return `<div class="jacket">
    <div class="title-bar"><span class="seal">${crest}</span><span class="kicker">Bellweather Island</span>${mute(opts)}</div>
    <div class="title-copy">
      <h1 id="screenHeading" class="wordmark">Lungsea</h1>
      <p>${prior?`${chapters[s.phase]} <span>·</span> ${regions[s.region]}`:'A sleeping island. One last pocket of air.'}</p>
      <div class="start-group">
        <button class="button gold start" data-do="start" data-primary>${icon('play',19)}${prior?'Continue dive':'Begin dive'}</button>
        <div class="start-extra">
          <button data-do="help">${icon('book',18)}How to play</button>
          <button data-do="options">${icon('settings',18)}Options</button>
        </div>
        ${prior?'<button class="new" data-do="replace">New expedition</button>':''}
      </div>
      ${storage(book)?`<p class="warning">${storage(book)}</p>`:''}
    </div>
    <footer class="title-links"><a href="../">${icon('back',17)}Dive log</a>${coffee}</footer>
  </div>`
}

function pause({book,opts,s}) {
  const scene=book.story
  const data=`<div class="pause-loc">${icon('compass')} ${regions[s.region]} <small>·</small> ${depthAt(s.y)} m <small>·</small> ${formatTime(s.time)}</div>`
  return `<article class="sheet pocket paused">
    <header><div><span class="kicker">${chapters[s.phase]}</span><h1 id="screenHeading">Dive paused</h1></div>${mute(opts)}</header>
    <div class="pages">
      ${data}
      ${resume}
      <nav class="pause-nav">
      ${scene?'':navButton('chart','map','Chart')+navButton('dock','upgrade','Outfit')+navButton('journal','book','Journal')}
      ${navButton('options','settings','Options')}
      ${navButton('help','help','How to play')}
      ${scene?'':navButton('recall','repeat',s.buoy?'Leave circuit':'Recall to berth')}
      ${navButton('title','home',book.durable?'Save & quit':'Title screen')}
      </nav>
      <p class="footnote">${storage(book)||(scene?'Transmission paused.':'Saved on this device · '+difficulty[opts.assist])}</p>
    </div>
  </article>`
}

function preferences({opts}) {
  const setting=(key,label)=>`<button class="setting" data-do="switch" data-arg="${key}" role="switch" aria-checked="${opts[key]}">
    <span>${label}</span><i></i></button>`
  const levels=[['master','Master'],['music','Music'],['effects','Effects'],['voice','Voices']]
  return page('Options','Pilot preferences',
    `<div class="cols options">
      <section>
        <h2>Sea conditions</h2>
        ${tabs(difficulty.map((d,i)=>[i,d]),opts.assist,'assist','Difficulty')}
        <p class="footnote">${[
          'Air runs down as you dive. Refill at reefs or reel in air pearls.',
          'Unlimited air and gentler currents. Hazards cannot end a dive.',
          'Air drains 56% faster. Invest in flasks and find your shortcuts.'
        ][opts.assist]} Change at any time.</p>
        ${setting('guide','Guiding lights')}
        ${setting('reduce','Reduced motion')}
        ${setting('low','Performance mode')}
        <p class="footnote">Reduced motion calms the camera and swaying plants. Performance mode lowers resolution and particle detail.</p>
      </section>
      <section>
        <h2>Sound &amp; text</h2>
        ${setting('mute','Mute all sound')}
        ${setting('captions','Radio captions')}
        ${levels.map(([id,name])=>`<label class="mix"><span>${name}</span><input type="range" data-level="${id}" min="0" max="100" step="5" value="${opts[id]}"><output>${opts[id]}%</output></label>`).join('')}
        <button data-do="audition" class="button ghost">${icon('radio',19)}Test voice</button>
        <p class="footnote">Ruth · “Our little reef is breathing.”</p>
      </section>
    </div>`,'','wide')
}

function help({guideType,input}) {
  const inputType=guideType||input.type
  return page('How to play','Highwater lamp shop',
    `<div class="cols help">
      <section>
        ${tabs(Object.entries(schemes).map(([id,d])=>[id,d[0]]),inputType,'scheme','Input method')}
        ${controls(inputType)}
        <p class="footnote">${{
          key:'K toggles sound. Press / for this guide in the water.',
          pad:'Scroll pages with the right stick. Browsers may need one click or keypress to allow sound.',
          touch:'Drag with one thumb and tap actions with the other. Your stick follows the first touch.',
          mouse:'Steer toward the pointer. Click the glowing target to use the winch. All actions also have buttons.'
        }[inputType]}</p>
      </section>
      <section class="tips">
        <h2>The first descent</h2>
        <p>Highwater has drifted into a breathing island. Pilot <em>Lantern</em> down the airway. Restore one reef in each of five regions to reach the heart.</p>
        <p>${icon('hook')}<b>Reel</b> a gold wheel with the winch. Stay close for a moment. Your first four brass buy any one module in Outfit.</p>
        <p>${icon('reef')}<b>Graft</b> with the same winch at a pink hollow. Both routes work. A living reef gives air, a safe berth and brass deliveries. Visit it again from the chart.</p>
        <p>${icon('surge')}<b>Surge</b> after the first reef. Time it with the exhale for a longer dash. Hold Brake to stay still.</p>
        <p>${icon('flash')}<b>Flash</b> to study animals or quiet stingers. Wait for hot jets to fade. On empty, keep your cargo and try again.</p>
        <p class="footnote">Follow the dotted lights or wander. Change to Calm at any time for unlimited air.</p>
      </section>
    </div>`,'','wide')
}

function price(n,amount){
  return n===0?'Complete':n===-1?'Rescue the fry':(n>amount?'Need ':'Fit ')+brass(n)
}
function dock({s,shop}) {
  const ship=modules.map(([image,name,description],i)=>{
    const rank=s.levels[i],n=s.cost[i]
    return `<div class="module" data-part="${i}">
      <div class="part">${icon(image,29)}</div>
      <div><h2>${name} ${levels(rank)}</h2><p>${description}</p></div>
      <button class="price" data-do="fit" data-arg="${i}" ${n>s.brass||!n?'disabled':''}>${price(n,s.brass)}<span class="accessible"> for ${name}</span></button>
    </div>`
  }).join('')
  const cutaway=`<div class="bench">
    <figure class="draught">
      <div class="drawing">
        <div data-drawing></div>
        ${[[32,43],[13,56],[44,63],[56,18]].map(([x,y],i)=>
          `<i style="left:${x}%;top:${y}%" class="pin pin${i} ${s.levels[i]?'active':''}"></i>`).join('')}
      </div>
      <figcaption><span class="kicker">Fig. 01 · Lantern</span>
        ${s.tank} s tank · ${Math.round(s.reach/15)} m line · ${s.jetCd.toFixed(2)} s surge cycle
      </figcaption>
    </figure>
    <div class="racks">${ship}</div>
  </div>`
  const gardens=reefNames.map((name,i)=>{
    if(!s.graft[i])return ''
    const v=s.special[i],n=s.price[i]
    const order=(code,goal)=>`<button class="price" data-do="special" data-arg="${code}" ${n>s.brass||n<=0?'disabled':''}>
      ${v!==0?price(n,s.brass):goal+' '+brass(n)}<span class="accessible"> at ${name}</span></button>`
    return `<div class="module colony">
      <div class="part">${icon(v<0?'gear':'reef',27)}</div>
      <div><h2>${name} ${levels(Math.abs(v))}</h2><p>${regions[Math.floor(i/2)]} · ${v===0?'Unassigned':v<0?'Salvage co-op':'Air garden'}</p></div>
      <div class="orders">${v>=0?order(i,'Garden'):''}${v<=0?order(i+10,'Co-op'):''}</div>
    </div>`
  }).join('')
  const school=`<div class="trade">
      <p><b>Air gardens</b> widen the safe zone, recharge surge faster and shield you as you leave.</p>
      <p><b>Salvage co-ops</b> speed up deliveries. Every five brass shipped can supply a spare valve.</p>
    </div>
    <p class="footnote">Each reef keeps its first specialty. Rescue its local fry after the story to open rank III.</p>
    ${gardens||'<p class="vacant">Graft a valve to start your first outpost.</p>'}
    ${s.foundry>0?`<p class="footnote">Co-op · ${s.nextValve}/5 shipments toward the next spare, up to ${Math.min(3,1+Math.floor(s.foundry/3))} aboard.</p>`:''}`
  return page('Outfit','Highwater dry dock',
    `${tabs([['ship','Lantern'],['reefs','Reef network · '+s.reefs]],shop,'shop','Upgrade type')}
    ${shop==='ship'?cutaway:school}
    <div class="ledger">${icon('gear',18)}${s.freight} delivered <span>·</span> ${(s.yield*60).toFixed(1)} brass per minute at sea</div>`,
    brass(s.brass),shop==='ship'?'outfit wide':'outfit')
}


function chart({s,input,opts}){
  const [task,hint]=objective(s,input.type)
  const movable=(s.phase===0||s.phase===7)&&!s.buoy&&!s.escort
  const transit=[0,...Array.from(s.graft,(v,i)=>v?i+1:-1).filter(i=>i!==-1)]
  const place=regions[s.region]+' · '+depthAt(s.y)+' m'
  const waterline=depthAt(s.deepest)+' m deepest'
  return page('Dive chart','Bellweather Island',
    `<div class="map-grid">
      <div>
        <canvas id="cross-section" width="1120" role="img" aria-label="Cave cross section. Your location is ${place}. Destination is ${task}."></canvas>
        <ul class="legend"><li><i></i>Lantern</li><li><i></i>Hollow</li><li><i></i>Reef</li><li><i></i>Valve</li><li><i></i>Air pearl</li><li><i></i>Goal</li></ul>
      </div>
      <section class="routes">
        <div class="kicker">${place}</div>
        <h2>${task}</h2><p>${hint}</p>
        <p class="footnote">${s.reefs} reefs · ${waterline}</p>
        <button data-do="switch" data-arg="guide" role="switch" aria-checked="${opts.guide}" class="setting">Guiding lights<i></i></button>
        <h3>Ride a line</h3>
        <p class="footnote">${movable?'Travel to any living reef with a full tank.':s.escort?'Bring your passenger home first.':s.buoy?'Finish or leave the circuit first.':'Lines are carrying the weight of Highwater.'}</p>
        <div class="berths">${transit.map(i=>`<button class="row-link" data-do="travel" data-arg="${i}" ${movable?'':'disabled'}>
          ${icon(i?'reef':'home',17)}
          <span>${berth(i)} ${i===s.berth?'<small>Berth</small>':''}</span>${icon('arrow',15)}
        </button>`).join('')}</div>
      </section>
    </div>`,'','wide map')
}

function jobs(s){
  const activities=[
    ['reef','Restore every hollow. Each becomes a new berth and another link in the salvage network.',s.reefs+'/10'],
    ['shell','Bring a flash to each animal. Your field guide fills as the light falls on their markings.',s.stamps+'/10'],
    ['compass','Start at Highwater. Thread ten buoys for 20 brass. Each hoop gives air and recharges surge.',s.best?s.best.toFixed(2)+' s':'No time'],
    ['heart','Winch a lost fry, then swim it to its local reef for 25 brass and access to rank III.',s.saved+'/5']
  ]
  const list=activities.map(([art,detail,score],i)=>{
    const done=i===0&&s.reefs===10||i===1&&s.stamps===10||i===3&&s.saved===5
    return `<section class="job"><h2>${icon(art)} ${journalHeading[i]}</h2>
      <p>${detail}</p><div><b>${score}</b><button class="price" data-do="job" data-arg="${i}" ${done||s.escort?'disabled':''}>
      ${done?'Complete':i===2?s.buoy?'Restart':'Race':'Set course'}<span class="accessible"> · ${journalHeading[i]}</span></button></div></section>`
  }).join('')
  const dispatch=s.buoy?`<button class="price" data-do="job" data-arg="0">Leave race</button> · ${s.buoy-1} buoys passed`:
      s.pip?'Pip is on board. She brings you 7 brass for every scrap bundle she fetches.':
      s.task===14?'One last call from the heart. Follow the lights back to the island.':
      s.escort?'Your fry needs a safe berth before you can change course.':
      'Complete all four dives for one last visit to the heart. Changing course ends a timed circuit.'
  return `<p class="footnote">${dispatch}</p>
    <div class="jobs">${list}</div>`
}

function notes(s) {
  return `<p class="footnote">${s.stamps} of 10 field notes. Flash a nearby animal for a close look and 3 brass.</p>
    <div class="plates">${species.map(([name,desc],i)=>`<div class="plate">
      ${s.seen[i]?`<canvas width="224" height="192" data-plate="${i}" role="img" aria-label="${name}"></canvas>`:`<div class="unseen">${icon('shell',35)}</div>`}
      <div><span class="kicker">${String(i+1).padStart(2,'0')} · ${regions[Math.floor(i/2)]}</span>
      <h2>${s.seen[i]?name:'Unrecorded'}</h2>${s.seen[i]?`<p>${desc}</p>`:''}</div>
    </div>`).join('')}</div>`
}

function messages(book) {
  return `<p class="footnote">Incoming from Ruth at Highwater light. Select any recording to listen again.</p>
    <div class="replays">${[...book.heard].filter(id=>lines[id]).map(id=>{
      const {speaker,text}=lines[id]
      return `<button class="record" data-do="replay" data-arg="${id}">${icon('radio')} <b>${speaker}</b> <span>${text}</span></button>`
    }).join('')||'<p class="vacant">The water is still.</p>'}</div>`
}

function mail() {
  return `<div class="envelope">
    <span class="postmark">${crest}</span>
    <p class="kicker">Ruth · Highwater Light<br>Above the old lamp shop</p>
    <p>Dear Ruth,</p>
    <p>Snow on the pass again. The wind took Mr Hale’s good hat up the mountain and sent it back on the afternoon wire. Butter’s up to nine a pound. I’ve sent you half.</p>
    <p>Here’s one for the lamp shop. What did the sea say to the shore?</p>
    <p>Nothing. It just waved.</p>
    <p>Write soon, little sister. I still look for your light when the clouds lift.</p>
    <p class="signature">Nell</p>
  </div>`
}

function journal({s,book,leaf}) {
  const pages=[['notes','Field notes'],['radio','Radio'],['letter','Post']]
  if(s.phase===7)pages.unshift(['jobs','Dives'])
  return page('Journal','Aboard Lantern',
    tabs(pages,leaf,'leaf','Journal page')+
    (leaf==='jobs'?jobs(s):leaf==='letter'?mail():leaf==='radio'?messages(book):notes(s)),'','wide log')
}

function choice({s,mode}) {
  const restart=mode==='replace',lost=mode==='lost'
  const destination=berth(s.phase===5?0:s.berth)
  const heading=restart?'Begin again?':lost?'Out of air':'Recall Lantern?'
  const about=restart?'Starting over replaces the dive and all its upgrades. Your options stay as they are.':
    'Return to '+destination+' with a full tank. Your reefs, brass, cargo and upgrades stay with you.'+
    (s.escort?' The fry will wait where you found it.':s.buoy?' This ends the timed circuit.':'')
  return `<article class="sheet pocket decision"><div class="pages">
    <div class="emblem">${icon(restart?'repeat':lost?'tank':'anchor',33)}</div>
    <h1 id="screenHeading">${heading}</h1>
    <p>${about}</p>
    <button class="button gold" data-do="${restart?'back':'retry'}" data-primary>${restart?'Keep this dive':lost?'Dive again':'Recall to berth'}</button>
    ${lost&&s.cost[0]>0&&s.cost[0]<=s.brass?`<button class="button ghost" data-do="flask">Fit flask &amp; retry · ${s.cost[0]} brass</button>`:''}
    ${lost?'<button class="button ghost" data-do="calm">Retry with unlimited air</button>':`<button class="button ghost" data-do="${restart?'reset':'back'}">${restart?'Replace & begin':'Go back'}</button>`}
    ${lost?'<button class="new" data-do="title">Title screen</button>':''}
  </div></article>`
}

function scene({radio,mode,book}){
  const last=story[mode].length-1
  const {speaker,text}=radio.current
  return `<div class="transmission">
    <div class="cinema-top">
      <h1 class="kicker" id="screenHeading">${mode==='awakening'?'At the heart':mode==='visitor'?'A visitor':'After the rain'}</h1>
      <button data-do="pause" aria-label="Pause transmission" class="circle">${icon('pause',18)}</button>
    </div>
    <div class="words" aria-live="polite">
      <span class="kicker">${icon('radio')} ${speaker}</span>
      <p>${text}</p>
    </div>
    <div class="scene-controls">
      <button data-do="skip">Skip scene</button>
      ${levels(book.page+1,last+1)}
      <button data-do="next" data-primary>${book.page===last?'Continue':'Next'} ${icon('arrow',18)}</button>
    </div>
  </div>`
}

function ending({book,s}){
  return `<article class="home">
    <span class="kicker">Bellweather Island</span>
    <h1 id="screenHeading">A full breath</h1>
    <p>On the first morning, Highwater’s windows were wet with rain. At the lamp shop, six hundred people queued to tell Ruth what the sky looked like.</p>
    <div class="journey">${formatTime(book.timeAtLight)} under water · ${s.reefs} reefs · ${s.freight} brass shipped</div>
    <div class="home-actions"><button class="button gold" data-do="epilogue" data-primary>${icon('book')}More dives</button>
    <button data-do="title" class="button ghost">Title screen</button></div>
  </article>`
}

export const screens={
  title,pause,help,options:preferences,chart,dock,journal,lost:choice,recall:choice,replace:choice,
  awakening:scene,ending:scene,visitor:scene,home:ending
}
