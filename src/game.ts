// Distances are in world units, positive Y pointing up. The rabbit's
// position is its feet. Display size and refresh rate don't affect physics.
export const STEP = 1 / 120
export const HEIGHT = 840
export const GRAVITY = 1640
export const LEAP = 855
export const SPEED = 425
export const ACCELERATION = 3470
export const BRAKING = 6800
export const COMBO_STEP = 3
export const REGION = 150
export const ZONES = ['valley', 'sakura', 'aurora'] as const
export const CHARGE = 8

export type Kind = 'grass' | 'spring' | 'moving' | 'brittle'
export type Ledge = {
  x: number
  base: number
  y: number
  w: number
  kind: Kind
  phase: number
  range: number
  hit: number
  broken: boolean
  carrot: boolean
  variant: number
  main: boolean
}
export type Action = 'bounce' | 'spring' | 'break' | 'boost' | 'carrot' | 'bonus' | 'fall' | 'zone' | 'record'
export type Emit = (action: Action, x: number, y: number) => void
export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))

const makeLedge = (x: number, y: number, w: number, kind: Kind, phase: number, main = true): Ledge => ({
  base: x,
  x,
  y,
  w,
  kind,
  main,
  phase,
  range: 0,
  broken: false,
  hit: -10,
  variant: 0,
  carrot: false,
})

export class Run {
  readonly width: number
  private readonly random: () => number
  private readonly emit: Emit
  private row = 0
  private top: Ledge
  private previous?: Ledge
  private lastFork = 0
  readonly previousBest: number
  private side = 1
  platforms: Ledge[]
  time = 0
  x = 0
  y = 0
  vx = 0
  vy = LEAP
  face = 1
  bottom = -134
  peak = 0
  carrots = 0
  lastLand = 0
  private highestLanding = 0
  streak = 0
  bestStreak = 0
  bonusCarrots = 0
  boost = false
  spring = false
  over = false
  jumps = 0
  get score() {
    return Math.floor(this.peak / 10)
  }
  get zone() {
    return Math.floor(this.score / REGION) % ZONES.length
  }

  constructor(width: number, emit: Emit = () => {}, random = Math.random, previousBest = 0) {
    this.previousBest = previousBest
    this.width = width
    this.random = random
    this.emit = emit
    this.top = makeLedge(0, 0, Math.min(240, width * 0.46), 'grass', 0)
    this.platforms = [this.top]
    this.populate()
  }

  private populate() {
    const r = this.random
    while (this.top.y < this.bottom + HEIGHT + 280) {
      const n = ++this.row
      const difficulty = Math.min(1, n / 50)
      const narrow = clamp((640 - this.width) / 250, 0, 1)
      const w = (n < 5 ? 168 : 152 + r() * 21 - difficulty * 51) * (1 - 0.19 * narrow)
      const edge = (Math.min(this.width, 1050) - w) / 2 - 10
      const y = this.top.y + (n < 4 ? 123 : 112 + difficulty * 38 + r() * 31)
      // A spine of reachable islands. Bound center-to-center spacing even
      // at the two moving islands' opposite travel extremes.
      const moving = n > 6 && n % 7 === 0
      const kind: Kind =
        n % 9 === 4 ? 'spring' : moving ? 'moving' : n > 8 && n % 5 === 0 ? 'brittle' : 'grass'
      const range = kind === 'moving' ? Math.min(43, edge / 4) : 0
      const limit = edge - range
      const maxStep = Math.min(222 + difficulty * 12 - range - this.top.range, limit * 1.7)
      const dx = Math.min(maxStep, n < 3 ? 145 : 125 + 48 * difficulty + r() * 85)
      if (n === 2 || (n > 3 && r() < 0.49)) this.side *= -1
      if (Math.abs(this.top.base + dx * this.side) > limit) this.side *= -1
      const x = clamp(this.top.base + dx * this.side, -limit, limit)
      const p = makeLedge(x, y, w, kind, r() * 6.28)
      p.variant = n % 3
      p.carrot = kind !== 'spring' && (n <= 3 || r() < 0.74)
      p.range = range
      // Wait for the next main landing before choosing a branch.
      if (this.previous) this.fork(this.previous, this.top, p, difficulty, narrow)
      this.previous = this.top
      this.top = p
      this.platforms.push(p)
    }
  }

  private fork(from: Ledge, main: Ledge, to: Ledge, difficulty: number, narrow: number) {
    const row = this.row - 1
    if (row < 2 || (narrow > 0.5 && this.lastFork === row - 1)) return
    const r = this.random
    const w = main.w * (0.85 - 0.16 * narrow)
    const edge = (Math.min(1050, this.width) - w) / 2 - 10
    const y = main.y - (8 + 14 * r())

    // Reserve enough time to accelerate, brake, and land even when a moving
    // island is at its farthest position. A normal jump must work both ways.
    const reach = (dy: number) => {
      const v = LEAP - (GRAVITY * STEP) / 2
      const flight = (v + Math.sqrt(v * v - 2 * GRAVITY * dy)) / GRAVITY
      return SPEED * (flight - SPEED / (2 * ACCELERATION) - SPEED / (2 * BRAKING) - 2 * STEP)
    }
    const entry = reach(y - from.y) - from.range
    const exit = reach(to.y - y) - to.range
    const low = Math.max(-edge, from.base - entry, to.base - exit)
    const high = Math.min(edge, from.base + entry, to.base + exit)
    const gap = (main.w + w) / 2 + main.range + 32
    const side = main.base - low > high - main.base ? -1 : 1
    const room = side < 0 ? main.base - low : high - main.base
    if (low > high || room < gap) return
    // Guarantee early route choices on narrow screens without stacking
    // recovery islands on consecutive rows.
    if (this.lastFork && row - this.lastFork < 4 && r() > 0.78 - 0.32 * difficulty) return
    const spacing = Math.min(room, gap + (1 - 0.67 * narrow) * (110 + r() * 90))
    const x = clamp(main.base + side * spacing, low, high)
    const kind =
      row > 4 && r() < 0.24 ? 'brittle' : row > 3 && main.kind !== 'spring' && r() < 0.21 ? 'spring' : 'grass'
    const extra = makeLedge(x, y, w, kind, r() * 6.28, false)
    extra.variant = (main.variant + 1) % 3
    extra.carrot = kind !== 'spring' && (!main.carrot || r() < 0.42)
    this.platforms.push(extra)
    this.lastFork = row
  }

  private collect(action: 'carrot' | 'bonus', x: number, y: number) {
    this.carrots++
    if (action === 'bonus') this.bonusCarrots++
    this.emit(action, x, y)
    if (this.carrots % CHARGE === 0) {
      this.boost = true
      this.spring = false
      this.vy = 1430
      this.emit('boost', this.x, this.y)
    }
  }

  isPerfectLanding(p: Ledge) {
    return p.y > this.highestLanding && Math.abs(this.x - p.x) <= p.w * 0.2
  }

  step(direction: number) {
    if (this.over) return
    this.time += STEP
    const target = clamp(direction, -1, 1) * SPEED
    // Releasing and reversing should arrest sideways drift immediately.
    const slowing = !direction || this.vx * target < 0
    const change = (slowing ? BRAKING : ACCELERATION) * STEP
    this.vx += clamp(target - this.vx, -change, change)
    if (direction) this.face = Math.sign(direction)
    this.x += this.vx * STEP
    const wall = this.width / 2 - 19
    if (Math.abs(this.x) > wall) {
      this.x = clamp(this.x, -wall, wall)
      this.vx = 0
    }

    const before = this.y
    this.vy -= GRAVITY * STEP
    this.y += this.vy * STEP
    let landing: Ledge | undefined
    for (const p of this.platforms) {
      if (p.broken || p.y < this.bottom) continue
      p.x = p.base + p.range * Math.sin(this.time * 1.78 + p.phase)
      const dx = Math.abs(this.x - p.x)
      if (p.carrot && Math.hypot(dx, this.y + 31 - (p.y + 52)) < (this.boost ? 112 : 42)) {
        p.carrot = false
        this.collect('carrot', p.x, p.y + 52)
      }
      // The cap has its own landing surface above the grass.
      const surface = p.y + (p.kind === 'spring' && dx < 35 && before >= p.y + 29 ? 29 : 0)
      if (
        this.vy <= 0 &&
        before >= surface &&
        this.y <= surface &&
        dx < p.w * 0.5 + 13 &&
        (!landing || p.y > landing.y)
      )
        landing = p
    }
    if (landing && this.vy < 0) {
      const p = landing
      const distance = Math.abs(this.x - p.x)
      this.spring = p.kind === 'spring' && distance < 35 && before >= p.y + 29
      this.y = p.y + (this.spring ? 29 : 0)
      const perfect = this.isPerfectLanding(p)
      this.streak = perfect ? this.streak + 1 : 0
      this.bestStreak = Math.max(this.streak, this.bestStreak)
      this.highestLanding = Math.max(this.highestLanding, p.y)
      this.vy = this.spring ? 1240 : LEAP
      p.hit = this.lastLand = this.time
      this.jumps++
      if (p.kind === 'brittle') p.broken = true
      this.emit(this.spring ? 'spring' : p.broken ? 'break' : 'bounce', this.x, this.y)
      if (perfect && this.streak % COMBO_STEP === 0) this.collect('bonus', this.x, this.y)
    }
    if (this.vy <= 0) this.boost = this.spring = false
    const oldScore = this.score
    const zone = this.zone
    this.peak = Math.max(this.peak, this.y)
    if (zone !== this.zone) this.emit('zone', this.x, this.y)
    if (this.previousBest > 0 && oldScore <= this.previousBest && this.score > this.previousBest) {
      this.emit('record', this.x, this.y)
    }
    const goal = this.peak - HEIGHT * 0.565
    this.bottom += Math.max(0, goal - this.bottom) * 0.118
    while (this.platforms[0].y < this.bottom - 120) this.platforms.shift()
    this.populate()
    if (this.y < this.bottom - 92) {
      this.over = true
      this.emit('fall', this.x, this.y)
    }
  }
}
