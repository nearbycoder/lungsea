import { fields as F } from './indices.js'

const tables = ['walls', 'sockets', 'caches', 'shoals', 'jets', 'fauna', 'buoys', 'fry', 'alveoli']
const spans = {
  swell: 12, special: 10, price: 10, rescued: 5, glow: 2, levels: 4, cost: 4,
  graft: 10, picked: 44, seen: 10, fish: 30, hazard: 140, gates: 21
}

export async function startEngine(bytes) {
  if (!bytes) {
    const response = await fetch(new URL('game.wasm', import.meta.url))
    if (!response.ok) throw Error('Could not load the dive computer (' + response.status + ')')
    bytes = await response.arrayBuffer()
  }
  const { instance } = await WebAssembly.instantiate(bytes)
  return new Dive(instance.exports)
}

class Dive {
  constructor(api) {
    this.api = api
    api.__wasm_call_ctors?.()
    const area = api.blood_alloc(16384, 16) >>> 0
    if (!area) throw Error('Chart allocation failed')
    const length = api.dive_chart(area, 2048)
    const data = new Float64Array(api.memory.buffer, area, length)
    this.world = {}
    let k = 0
    for (const table of tables) {
      const count = data[k++], width = data[k++]
      this.world[table] = Array.from({length: count}, () => Array.from(data.slice(k, k += width)))
    }
    if (k !== length) throw Error('Unknown chart edition')
    api.blood_free(area, 16384)
    this.ptr = api.blood_alloc(F.size * 8, 16) >>> 0
    if (!this.ptr) throw Error('Frame allocation failed')
    this.rebind()
    this.reset()
  }

  rebind() {
    if (this.v?.buffer === this.api.memory.buffer) return
    const v = this.v = new Float64Array(this.api.memory.buffer, this.ptr, F.size)
    for (const [name, count] of Object.entries(spans)) {
      this[name] = v.subarray(F[name], F[name] + count)
    }
  }

  reset() {
    this.api.dive_reset(this.ptr, F.size)
    this.rebind()
  }

  save() {
    return Array.from(this.v.subarray(0, F.log))
  }

  restore(data) {
    if(!Array.isArray(data)||data.length!==F.log||!data.every(Number.isFinite))return false
    const prior=this.v.slice(0,F.log)
    this.v.set(data)
    if(!this.api.dive_valid(this.ptr,F.size)){
      this.v.set(prior)
      return false
    }
    this.v.fill(0,F.log)
    return true
  }

  collect() {
    this.rebind()
    const events = []
    for (let i = 0; i < this.v[F.log]; i++) events.push([this.v[F.log + i * 2 + 1], this.v[F.log + i * 2 + 2]])
    return events
  }

  step(x = 0, y = 0, buttons = 0, assist = 0) {
    this.api.dive_step(this.ptr, F.size, x, y, buttons, assist)
    return this.collect()
  }

  command(cmd, arg = 0) {
    const ok = this.api.dive_command(this.ptr, F.size, cmd, arg)
    this.rebind()
    return Boolean(ok)
  }
}

for (const [name, index] of Object.entries(F)) {
  if (!(name in spans) && index < F.log) {
    Object.defineProperty(Dive.prototype, name, { get() { return this.v[index] } })
  }
}
