import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {startEngine} from '../site/play/engine.js'
import {Pilot, buy} from './pilot.mjs'

const wasm = readFileSync(new URL('../site/play/game.wasm', import.meta.url))
const boot = () => startEngine(wasm)

test('shipped Blood library has no host imports and supplies the chart', async () => {
  const module = new WebAssembly.Module(wasm)
  assert.deepEqual(WebAssembly.Module.imports(module), [])
  const s = await boot()
  assert.equal(s.world.sockets.length, 10)
  assert.equal(s.world.shoals.length, 35)
  assert.equal(s.world.walls.length, 93)
  assert.equal(s.target, 1)
  assert.equal(s.action, 1)
})

test('a fresh catch can pay for any starting module', async () => {
  for (let i = 0; i < 4; i++) {
    const s = await boot()
    assert.equal(s.command(1,i), false)
    s.step(0,0,1)
    for (let frame = 0; frame < 55; frame++) s.step()
    assert.equal(s.reeled, 1)
    assert.equal(s.command(1,i), true)
    assert.equal(s.levels[i], 1)
    assert.equal(s.brass, 0)
    assert.equal(s.valves, 1)
    assert.equal(s.command(1, i), false)
  }
})

test('a first outing can restore the east lip and record the kettle curl',async()=>{
  const s=await boot(),pilot=new Pilot(s,{side:1})
  // The crew can earn the first stamp without a previous save or upgrade.
  while(s.time<20 && !(s.graft[1]&&s.seen[0])){
    assert.ok(!s.lost)
    s.step(...pilot.input(s))
  }
  assert.ok(s.graft[1]&&s.seen[0])
  assert.equal(s.dives,1)
  assert.ok(s.brass>=7)
  assert.equal(s.reefs,1)
})

test('mid-reel resume through a new Wasm instance is deterministic', async () => {
  const a = await boot(), b = await boot()
  a.step(0,0,1)
  for (let i=0;i<20;i++) a.step(-1,0)
  assert.equal(b.restore([0,NaN]), false)
  assert.ok(b.restore(JSON.parse(JSON.stringify(a.save()))))
  for (let i=0;i<600;i++) {
    const frame = [Math.sin(i*0.01),0,i % 211 === 0 ? 2 : 0]
    assert.deepEqual(a.step(...frame), b.step(...frame))
  }
  assert.deepEqual(a.save(), b.save())
  assert.equal(b.valves, 1)
})

test('all 32 sets of graft choices can reach daylight via normal inputs', async () => {
  for (let side = 0; side < 32; side++) {
    const s = await boot()
    const p = new Pilot(s, {side})
    const stages = []
    for (let i=0; i<18000 && s.phase<7; i++) {
      buy(s)
      for(const [type,arg] of s.step(...p.input(s))) if(type===14) stages.push(arg)
    }
    assert.equal(s.phase, 7, 'Route ' + side + ' halted on task ' + s.task)
    assert.deepEqual(stages,[1,2,3,4,5,6,7])
    assert.equal(s.stays,3)
    assert.equal(s.town,4490)
    assert.equal(s.reefs,5)
    assert.equal(s.dives,1)
    for (let n=0; n<5; n++) assert.ok(s.graft[2*n+(side>>n&1)])
  }
})

test('finish, restore, complete all four jobs and bring home an apprentice', async () => {
  let s = await boot()
  const p = new Pilot(s)
  let stage = 0
  for (let i=0; i<60000 && !s.wins; i++) {
    if (s.lost) assert.ok(s.command(2))
    buy(s)
    if (!stage && s.phase === 7) {
      const saved = s.save()
      s = await boot()
      assert.ok(s.restore(saved))
      assert.ok(s.command(3,0))
      stage++
    }
    if (stage === 1 && s.reefs === 10 && s.stamps === 10) {
      assert.ok(s.command(5,3))
      stage++
    }
    if (stage === 2 && s.saved === 5) {
      assert.ok(s.command(4))
      stage++
    }
    s.step(...p.input(s))
  }
  assert.deepEqual([s.phase,s.reefs,s.stamps,s.saved,s.wins], [7,10,10,5,1])
  assert.ok(s.best > 0 && s.best < 90)
  assert.ok(s.freight > 0)
  assert.equal(s.task,14)
  assert.equal(s.pip,0)
  assert.deepEqual(Array.from(s.levels),[3,3,3,3])
  assert.ok(s.command(6,0))
  assert.ok(s.command(6,0))
  assert.equal(s.command(6,10),false)
  assert.ok(s.command(6,0))
  const before = s.yield
  assert.ok(s.command(6,11))
  assert.ok(s.yield>before)
  assert.equal(s.special[0], 3)
  assert.equal(s.special[1], -1)
  const previous=s.valves
  for (let i=0;i<2400;i++) s.step(0,0,8,1)
  assert.ok(s.valves > previous)
  let visitors=0
  for(let i=0;i<6000&&!s.pip;i++){
    if(s.lost)assert.ok(s.command(2))
    for(const [event] of s.step(...p.input(s)))if(event===24)visitors++
  }
  assert.equal(visitors,1)
  assert.equal(s.task,10)
  // Guide Lantern near scrap to the west of the heart, then let Pip
  // retrieve it. Close the window as the scrap lifts off the bottom.
  for(let i=0;i<500&&s.pipGoal>=0;i++)s.step(-1,0,0)
  assert.equal(s.pipGoal,-43)
  const copy=await boot()
  assert.ok(copy.restore(s.save()))
  const balance=copy.brass-copy.freight
  let paid=0
  for(let i=0;i<160;i++){
    for(const [event] of copy.step(0,0,8))if(event===25)paid++
  }
  assert.equal(paid,1)
  assert.equal(copy.pipGoal,0)
  assert.equal(copy.brass-copy.freight, balance+7)
  assert.ok(copy.picked[42]>0)
  assert.ok(copy.command(4))
  assert.equal(copy.buoy,1)
  assert.ok(copy.command(5,0))
  assert.equal(copy.buoy,0)
  assert.equal(copy.pip,1)
})

test('reject corrupt frames without touching the live dive',async()=>{
  const s=await boot()
  s.step(-1,0,1)
  const original=s.save()
  for(const [field,bad] of [['air',Infinity],['phase',3.2],['berth',2],['hook',301],
      ['action',30],['gates',1],['seen',1],['levels',-1],['special',11],['target',44],
      ['pip',1],['pipGoal',-43],['pipGoal',45]]){
    const copy=original.slice()
    const {fields}=await import('../site/play/indices.js')
    copy[fields[field]]=bad
    assert.equal(s.restore(copy),false,field)
    assert.deepEqual(s.save(),original)
  }
})
