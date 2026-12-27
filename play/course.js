// The route is the naturalist's pencil line on the chart. It only drives
// the compass and map. Collision response and movement stay in WebAssembly.
const cell = 32, width = 201, height = 276, size = width * height
const node = (x, y) => Math.round((y + 2048) / cell) * width + Math.round(x / cell)
const point = i => [(i % width) * cell, Math.floor(i / width) * cell - 2048]

function clearance(x, y, [x0, y0, x1, y1, r]) {
  const u = x1 - x0, v = y1 - y0
  const p = Math.min(1, Math.max(0, ((x - x0) * u + (y - y0) * v) / (u * u + v * v)))
  return Math.hypot(x - x0 - p * u, y - y0 - p * v) - r
}

export class Course {
  constructor(world) {
    this.world = world
    this.grid = new Float32Array(size)
    this.parent = new Int32Array(size)
    this.queue = new Int32Array(size)
  }

  chart(game) {
    const {gates, town} = game
    const signature = gates.join('') + Math.round(town / 32)
    if (signature === this.signature) return
    this.signature = signature
    this.dest = -1
    this.walls = this.world.walls.filter(w => !gates[w[5]])
    // Mark the widest inhale here. A route through these cells is safe on
    // both strokes, but the pilot may take the inside bend on the exhale.
    for (const [x,y,r,a] of this.world.alveoli)this.walls.push([x,y,x+.5,y,r+a,0])
    this.walls.push([town - 160, 392, town + 160, 392, 57])
    const grid = this.grid
    grid.fill(512)
    for (const w of this.walls) {
      const [a, b, c, d, r] = w, over = 114 + r
      const left = Math.max(0, Math.floor((Math.min(a,c) - over) / cell))
      const right = Math.min(width - 1, Math.ceil((Math.max(a,c) + over) / cell))
      const top = Math.max(0, Math.floor((Math.min(b,d) + 2048 - over) / cell))
      const bottom = Math.min(height - 1, Math.ceil((Math.max(b,d) + 2048 + over) / cell))
      for (let j = top; j <= bottom; j++) for (let i = left; i <= right; i++) {
        const id = j * width + i
        grid[id] = Math.min(grid[id], clearance(i * cell, j * cell - 2048, w))
      }
    }
  }

  nearest(x, y) {
    const p = node(x, y)
    if (this.grid[p] >= 46) return p
    let best = Infinity, found = -1
    for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) {
      const nx = p + i + j * width, d = i*i + j*j
      if (d < best && this.grid[nx] >= 46) { best = d; found = nx }
    }
    return found
  }

  flood(to) {
    const {grid, queue, parent} = this
    if (to === this.dest) return
    this.dest = to
    parent.fill(-1)
    let n = 0
    queue[n++] = to
    parent[to] = to
    const dirs = [1, -1, width, -width, width+1, width-1, 1-width, -width-1]
    for (let head = 0; head < n; head++) {
      const here = queue[head]
      for (const step of dirs) {
        const next = here + step
        if (parent[next] !== -1 || grid[next] < 46) continue
        if (Math.abs(step) > 1 && Math.abs(step) !== width) {
          const across = Math.sign(step) * width
          if (Math.min(grid[here + across], grid[next - across]) < 30) continue
        }
        parent[next] = here
        queue[n++] = next
      }
    }
  }

  clear(x, y, tx, ty, margin = 43) {
    const steps = Math.ceil(Math.hypot(tx - x, ty - y) / 14)
    for (let i = 1; i < steps; i++) {
      const a = i / steps
      if (this.grid[node(x + (tx - x) * a, y + (ty - y) * a)] < margin) return false
    }
    return true
  }

  path(game, tx = game.goalX, ty = game.goalY) {
    this.chart(game)
    const start = this.nearest(game.x, game.y)
    const end = this.nearest(tx, ty)
    if (start < 0 || end < 0) return []
    this.flood(end)
    if (this.parent[start] < 0) return []
    let i = start
    const pts = []
    while (i !== end) {
      pts.push(point(i))
      i = this.parent[i]
    }
    pts.push([tx, ty])
    const result = []
    let x = game.x, y = game.y
    for (let j = 0; j < pts.length; j++) {
      // Prefer sightlines with space to turn at the next bend.
      if (j > 0) while (j + 3 < pts.length && this.clear(x, y, ...pts[j + 3], 68)) j += 3
      while (j + 1 < pts.length && this.clear(x, y, ...pts[j + 1], 58)) j++
      ;[x,y] = pts[j]
      result.push([x,y])
    }
    return result
  }
}
