// Compare authored reef routes using only thruster, action and purchase
// inputs. The pilot knows the passages. These are balance checks, not an
// estimate of how long a first-time human player will spend exploring.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {startEngine} from '../site/play/engine.js'
import {Pilot,buy} from './pilot.mjs'

const bytes=await readFile('site/play/game.wasm')
const trials=[
  {name:'Explorer',buy},
  {name:'Explorer, one flask',buy:s=>{if(!s.levels[0]&&s.brass>=4)s.command(1,0)}},
  {name:'Explorer, fit a flask only on retry',rescue:true},
  {name:'Explorer, deliberate pauses',slow:true,buy},
  {name:'Calm, no shopping',slow:true,assist:1},
  {name:'Squall',assist:2,buy}
]

for(const trial of trials){
  const results=[]
  for(let side=0;side<32;side++){
    const s=await startEngine(bytes)
    const pilot=new Pilot(s,{side})
    let hold=0
    for(let k=0;k<28500&&s.phase<7&&s.dives<=7;k++){
      if(s.lost){
        assert.ok(s.command(2))
        if(trial.rescue&&s.cost[0]>0&&s.cost[0]<=s.brass)assert.ok(s.command(1,0))
      }
      trial.buy?.(s)
      let input=pilot.input(s)
      if(trial.slow){
        if(hold>0){hold--;input=[0,0,8]}
        // Brake near a discovery, coast often and save surge for exhalation.
        if(s.tide<.67)input[2]&=~4
        if(s.time%1.12<.22&&!s.hook)input=[0,0,0]
      }
      for(const [kind] of s.step(...input,trial.assist||0)){
        if([3,5,12,13,14].includes(kind))hold=132
      }
    }
    assert.equal(s.phase,7,trial.name+' route '+side+' halted on task '+s.task)
    assert.equal(s.reefs,5)
    assert.equal(s.stays,3)
    for(let n=0;n<5;n++)assert.ok(s.graft[2*n+(side>>n&1)])
    results.push({seconds:Math.round(s.time),dives:s.dives})
  }
  const times=results.map(r=>r.seconds)
  console.log('PASS',trial.name,results.length,'routes',Math.min(...times),'to',Math.max(...times),
    'seconds,',results.reduce((sum,r)=>sum+r.dives-1,0),'total retries')
}
