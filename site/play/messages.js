export const regions=['Bellmouth','The Lattice','Cinder Kilns','The Narrows','Nightwell','The Heart','Skyward Flue']
export const species=[
  ['Kettle curl','A shell full of pressurised water. When it sneezes, it goes backwards.'],
  ['Blush lantern','Draws a constellation across its own back to attract plankton.'],
  ['Veil kit','Two little feelers on its bell sense the light. The hollows open when it does.'],
  ['Thread skate','A courier of pollen. It paints the Lattice green with the tip of its tail.'],
  ['Cinder kit','It rocks on the hot updraft. Its bell is cold enough to make dew.'],
  ['Tinker curl','The tapping is a shell repair in progress. Heat turns the silt to glass.'],
  ['Glass sail','Broods its young in a soft pouch behind the light.'],
  ['Ribbon skate','The dark bands are scars left by the combs. It knows when to tuck its wings.'],
  ['Night kit','Its bell gathers the blue light of a hundred tiny passengers.'],
  ['Dew lantern','It has never seen the sun. I wish I could take it up for one morning.']
]
export const reefNames=['West lip','East lip','Kelp loom','Needle arch','Ash bed','Steam shelf','Whisker sink','Pearl run','Ink garden','Glass dell']
export const modules=[
  ['tank','Air flask','Adds 17 seconds of still-water air.'],
  ['surge','Twin screws','Faster thrust, stronger surges and a shorter recharge.'],
  ['lamp','Optical winch','Reach farther, reel quicker and widen your flash.'],
  ['gear','Courier rig','Each rank adds 55% of base reef income.']
]
export const difficulty=['Explorer','Calm','Squall']
export const formatTime=seconds=>Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0')
export const depthAt=y=>Math.max(0,Math.round((y+1910)/15))

const suggestions=[
  'Choose a pink hollow on either side.',
  'Carry the glow to either hollow.',
  'Fit the valve between hot breaths.',
  'Pass the combs with a flash or surge.',
  'Flash near a hollow to wake its petals.'
]
export function objective(s,method='key'){
  const flash=method==='pad'?'X':method==='key'?'F':'Flash'
  const winch=method==='pad'?'A':method==='key'?'Space':method==='touch'?'Tap':'Click'
  const move=method==='pad'?'Stick or D-pad to steer':method==='key'?'WASD or arrows to steer':method==='touch'?'Drag to steer':'Hold in the water to steer'
  if(s.action===6)return ['Light a Lattice animal',flash+' near the glowing native.']
  if(s.action===7)return ['Let the hollow cool','Winch after the hot breath passes.']
  if(s.action===8)return ['Wake the hollow',flash+' to uncurl its petals.']
  if(s.hook) return [s.action===1?'Reeling in…':s.action===2?'Grafting…':'Fastening the line…','Stay close until the line holds.']
  if(s.action===2)return ['Plant a living valve',winch+(method==='touch'||method==='mouse'?' Graft at this hollow.':' to graft here.')]
  if(s.action===1 && s.world.caches[s.target-1][2]===3 && s.air/s.tank<.5){
    return ['Reel an air pearl',winch+' to refill up to 65% of the tank.']
  }
  if(s.air/s.tank<.24 && s.phase!==5 && ![3,4,5].includes(s.action)){
    const flask=s.cost[0]>0&&s.cost[0]<=s.brass
    return ['Air running low',s.pearl?'Reel in the blue air pearl.':flask?'Add a flask in Outfit or find a reef.':'Find a mint reef or an air pearl.']
  }
  if(s.action===1 && s.task===1 && s.world.caches[s.target-1][2]===1) {
    return ['Reel in a valve',s.reeled===0?move+' · '+winch+(method==='touch'||method==='mouse'?' Reel':' to reel'):winch+' to haul in the brass wheel.']
  }
  switch(s.task){
    case 1:return ['Find a brass valve',s.reeled===0?move:'Follow the flecks of light to a wheel.']
    case 2:return ['Restore '+regions[s.branch],suggestions[s.branch]]
    case 3:return ['Listen at the heart','Winch onto the golden centre.']
    case 4:return ['Rig '+regions[s.branch],'Hook the towline to a living reef.']
    case 5:return ['Hook the harbour','Catch the ring beneath the town.']
    case 6:return s.action===9?['Release the stay',winch+' now, while the line is taut.']:['Tow the town east','Thrust right to pull. '+s.stays+' of 3 stays free.']
    case 7:return ['Ride the first breath','Climb through the flue above the old port.']
    case 8:return ['Pilot circuit · '+s.buoy+'/10',s.timer.toFixed(1)+' s  ·  Fly through each hoop.']
    case 9:return ['Find the '+species[s.goalId][0].toLowerCase(),flash+' nearby to make a field note.']
    case 10:return ['Open water',s.pip?'Pip will fetch nearby scrap for you.':'Choose another dive in the journal.']
    case 11:return ['Light a Lattice animal',flash+' near either native to open the hollows.']
    case 12:return ['Find the stranded fry','Lift it gently with your winch.']
    case 13:return ['Escort the fry home','Reach a reef in '+regions[s.branch]+'. Surge rests.']
    case 14:return ['Back to the heart','The island wants to tell you something.']
    default:return ['Dive the lung',move]
  }
}

export const chapters=[
  'The sleeping island','The first words','A way home','The long line','All hands','Cast off','First breath','After the rain'
]
export const actionName=['Winch','Reel','Graft','Listen','Rig','Hook','Winch','Cool','Winch','Release','Rescue']
export const journalHeading=['Restoration','Field survey','Pilot circuit','Lost fry']
