// Exercise the same fixed-step axis, action bits and menu commands as a player.
// The pilot only observes the frame and chart. No state injection or time skips.
import { Course } from '../site/play/course.js'

const dist = (s, [x,y]) => Math.hypot(x - s.x, y - s.y)

export class Pilot {
  constructor(game, { side = -1, digital = true } = {}) {
    this.nav = new Course(game.world)
    this.side = side
    this.digital = digital
    this.ticks = 0
    this.track = ''
  }

  choose(s) {
    let goal = [s.goalX, s.goalY]
    if (this.side >= 0 && !s.phase && (s.task === 2 || s.task === 11)) {
      const i = 2 * s.branch + (this.side >> s.branch & 1)
      goal = (s.task === 11 ? s.world.fauna : s.world.sockets)[i].slice(0,2)
    }
    return goal
  }

  input(s) {
    const goal = this.choose(s)
    if (s.phase === 5) return [1, (540 - s.y) / 170, s.action === 9 ? 1 : s.surge <= 0 ? 4 : 0]
    if (s.hook) return [0, 0, 8]
    if (s.action === 7 && s.task === 2) return [0, 0, 8]
    if (s.action === 8 && s.task === 2) return [0, 0, 10]
    if (s.action === 3 && s.task === 14) return [0, 0, 9]
    if (s.target && ((s.action === s.task && s.action > 1 && dist(s,goal) < 212) ||
        (s.action === 1 && s.task === 1 && s.world.caches[s.target - 1][2] === 1) ||
        (s.action === 10 && s.task === 12))) return [0, 0, 9]
    if (this.track !== String(goal) || !(this.ticks++ % 8)) {
      this.path = this.nav.path(s, ...goal)
      this.track = String(goal)
      if (!this.path.length) throw Error('No course to ' + goal + ' from ' + [s.x,s.y])
    }
    const [tx,ty] = this.path.find(p => dist(s,p) > 74) ?? goal
    const dx = tx - s.x - s.vx * 0.12, dy = ty - s.y - s.vy * 0.12
    const len = Math.max(36, Math.hypot(dx,dy))
    const axis = v => this.digital ? Math.round(v / len) : v / len
    const flash = s.pulse <= 0 ? 2 : 0
    const surge = s.surge <= 0 && len > 395 && !s.escort ? 4 : 0
    return [axis(dx), axis(dy), flash + surge]
  }
}

export function buy(s) {
  for (let rank = 0; rank < 3; rank++) {
    for (const i of [0,1,2,3]) {
      if (s.levels[i] === rank && s.brass >= s.cost[i]) return s.command(1, i)
    }
  }
  return false
}
