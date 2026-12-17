import test from 'node:test'
import assert from 'node:assert/strict'
import {
  Run,
  LEAP,
  GRAVITY,
  SPEED,
  STEP,
  REGION,
  CHARGE,
  HEIGHT,
  ACCELERATION,
  BRAKING,
  COMBO_STEP,
  ZONES,
  zoneAt,
  POWERS,
  DURATION,
  ledgeWidth,
  solid,
  capHeight,
} from '../src/game.ts'

function seeded(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}

const widths = [372, 390, 430, 520, 700, 840, 1110, 1440, 1840]

test('unassisted bounces are stable and do not farm progress', () => {
  for (const width of widths) {
    const run = new Run(width, undefined, seeded(7))
    for (let i = 0; i < 120 * 30; i++) run.step(0)
    assert.equal(run.over, false)
    assert.equal(run.score, 21)
    assert.equal(run.carrots, 0)
    assert.equal(run.jumps, 28)
    assert.equal(run.bottom, -134)
  }
})

test('a keyboard player can reach and collect on the first island', () => {
  for (const width of widths) {
    const actions = []
    const run = new Run(width, (a) => actions.push(a), seeded(12))
    const first = run.platforms[1]
    for (let i = 0; i < 117; i++) {
      const dx = first.x - run.x
      run.step(Math.abs(dx) > 19 ? Math.sign(dx) : 0)
    }
    assert.equal(run.jumps, 1)
    assert.equal(run.carrots, 1)
    assert.equal(first.carrot, false)
    assert.deepEqual(actions, ['carrot', 'bounce'])
    assert.ok(run.y > first.y)
  }
})

test('a fall only ends the round once and then freezes physics', () => {
  const events = []
  const run = new Run(1400, (a) => events.push(a), seeded(55))
  for (let i = 0; i < 360; i++) run.step(-1)
  assert.equal(run.over, true)
  assert.equal(events.filter((a) => a === 'fall').length, 1)
  const saved = { ...run }
  run.step(1)
  assert.deepEqual({ ...run }, saved)
})

test('platforms are one-way, cracked platforms crumble and springs add height', () => {
  const events = []
  for (const kind of ['brittle', 'spring', 'grass']) {
    const run = new Run(700, (a) => events.push(a), seeded(52))
    const p = run.platforms[1]
    p.kind = kind
    p.carrot = false
    run.x = p.base
    run.y = p.y - 2
    run.vy = 600
    run.step(0)
    assert.equal(run.jumps, 0)
    for (let tick = 0; tick < 100 && !run.jumps; tick++) run.step(0)
    assert.equal(run.jumps, 1)
    assert.equal(p.broken, kind === 'brittle')
    assert.equal(run.vy > LEAP, kind === 'spring')
  }
  assert.deepEqual(events, ['break', 'spring', 'bounce'])
})

test('the eighth carrot triggers one dash and crosses a region boundary', () => {
  const events = []
  const run = new Run(1440, (a) => events.push(a), seeded(65))
  run.carrots = CHARGE - 1
  run.peak = 10 * REGION - 100
  const p = run.platforms[1]
  run.x = p.x
  run.y = p.y
  run.step(0)
  assert.equal(run.boost, true)
  assert.ok(run.vy > LEAP)
  assert.equal(events.filter((a) => a === 'boost').length, 1)
  run.y = 10 * REGION - 1
  run.step(0)
  assert.equal(run.zone, 1)
  assert.ok(events.includes('zone'))
})

test('main path stays in bounds and within jump range across seeds and screen sizes', () => {
  for (const width of widths)
    for (let seed = 1; seed <= 25; seed++) {
      const run = new Run(width, undefined, seeded(seed))
      let prev = run.platforms[0]
      // Advance the camera and inspect every segment, including moving extremes.
      for (let step = 0; step < 100; step++) {
        for (const p of run.platforms) {
          assert.ok(Math.abs(p.base) + p.range + p.w / 2 <= width / 2)
          if (!p.main || p.y <= prev.y) continue
          const dy = p.y - prev.y
          const dx = Math.abs(prev.base - p.base) + prev.range + p.range
          const v0 = LEAP - GRAVITY * STEP * 0.5
          const time = (v0 + Math.sqrt(v0 * v0 - 2 * GRAVITY * dy)) / GRAVITY
          const distance = SPEED * (time - (0.5 * SPEED) / ACCELERATION - STEP)
          assert.ok(distance > dx, 'insufficient travel to next ledge')
          prev = p
        }
        run.bottom += 315
        run.y = run.bottom + 120
        run.vy = LEAP
        run.step(0)
        assert.ok(run.platforms.length < 24)
      }
    }
})

test('steering with ordinary left/right inputs can climb through all eight worlds, including wide jumps', () => {
  for (const [width, seed] of [
    [372, 12],
    [430, 12],
    [840, 12],
    [1280, 12],
    [900, 22],
    [1280, 27],
    [1840, 27],
  ]) {
    const events = {}
    const run = new Run(width, (action) => (events[action] = (events[action] ?? 0) + 1), seeded(seed))
    // Aim at the highest reachable landing and brake as we approach its center.
    for (let i = 0; i < 65 / STEP && !run.over; i++) {
      const apex = run.y + Math.max(0, run.vy - (run.gravity * STEP) / 2) ** 2 / (2 * run.gravity)
      const target = run.platforms
        .filter((p) => p.main && !p.broken && p.y <= apex && p.y > run.bottom)
        .at(-1)
      const stoppingDistance = (run.vx * Math.abs(run.vx)) / (2 * BRAKING)
      const dx = target ? target.x - run.x - stoppingDistance : 0
      run.step(Math.abs(dx) > 2 ? Math.sign(dx) : 0)
    }
    assert.equal(run.over, false)
    assert.ok(run.score > REGION * (ZONES.length - 1))
    assert.equal(events.zone, ZONES.length - 1)
    assert.equal(run.zone, ZONES.length - 1)
    for (const action of ['spring', 'boost', 'break', 'zone', 'bounce']) assert.ok(events[action] > 0)
  }
})

test('phone routes have separate, reachable forks back to the main path', () => {
  for (const [w, h] of [
    [320, 740],
    [375, 812],
    [390, 844],
    [430, 932],
    [768, 1024],
    [1440, 900],
  ]) {
    const width = Math.max(372, (w * HEIGHT) / h)
    for (let seed = 1; seed <= 100; seed++) {
      const run = new Run(width, undefined, seeded(seed))
      const seen = new Set()
      let early = 0
      for (let step = 0; step < 38; step++) {
        const path = run.platforms
        for (const [i, p] of path.entries()) {
          if (p.main || seen.has(p)) continue
          seen.add(p)
          if (p.y < REGION * 10) early++
          // The preceding row can have a branch of its own on wide screens.
          const from = path.slice(0, i - 1).findLast((ledge) => ledge.main)
          const main = path[i - 1]
          const to = path[i + 1]
          assert.ok(from && main.main && to.main)
          assert.ok(Math.abs(p.base) + p.w / 2 <= width / 2)
          assert.ok(Math.abs(main.base - p.base) >= (p.w + main.w) / 2 + main.range + 31)
          for (const [a, b] of [
            [from, p],
            [p, to],
          ]) {
            const gap = b.y - a.y
            // Integrate from rest until we descend through the destination.
            let y = 0,
              vy = LEAP,
              vx = 0,
              x = 0
            do {
              vy -= GRAVITY * STEP
              y += vy * STEP
              vx = Math.min(SPEED, vx + STEP * ACCELERATION)
              x += vx * STEP
            } while (vy > 0 || y > gap)
            assert.ok(gap > 0 && gap < 219)
            assert.ok(x > Math.abs(b.base - a.base) + b.range + a.range)
          }
        }
        run.bottom += 315
        run.y = run.bottom + 120
        run.vy = LEAP
        run.step(0)
      }
      assert.ok(early > 0, 'at least one choice before leaving the valley')
      assert.ok(seen.size > 10)
    }
  }
})

test('release and counter-steering arrest full-speed movement within 67 ms', () => {
  for (const dir of [1, -1]) {
    for (const input of [0, -dir]) {
      const run = new Run(390, undefined, seeded(13))
      run.vx = dir * SPEED
      for (let i = 0; i < 8; i++) run.step(input)
      assert.ok(Math.abs(run.x) < 13)
      assert.ok(input === 0 ? run.vx === 0 : Math.sign(run.vx) === input)
    }
  }
})

function land(run, p, offset = 0) {
  p.carrot = false
  p.kind = 'grass'
  p.range = 0
  run.x = p.base + offset
  run.vx = 0
  run.y = p.y + 1
  run.vy = -300
  run.step(0)
  assert.equal(run.y, p.y)
}

test('perfect chains award once every three new center landings, never on repeats', () => {
  const actions = []
  const run = new Run(390, (a) => actions.push(a), seeded(14))
  const path = run.platforms.filter((p) => p.main)
  assert.equal(COMBO_STEP, 3)
  for (let i = 1; i <= 6; i++) {
    land(run, path[i])
    assert.equal(run.bonusCarrots, Math.floor(i / 3))
    assert.equal(run.carrots, run.bonusCarrots)
  }
  assert.equal(actions.filter((x) => x === 'bonus').length, 2)
  land(run, path[6])
  assert.equal(run.streak, 0)
  assert.equal(run.bestStreak, 6)
  assert.equal(run.carrots, 2)
  land(run, path[7])
  assert.equal(run.streak, 1)
  land(run, path[8], path[8].w * 0.32)
  assert.equal(run.streak, 0)
  assert.equal(run.bestStreak, 6)
})

test('a bonus carrot can fill the meter and launch a single dash', () => {
  const events = []
  const run = new Run(388, (a) => events.push(a), seeded(1))
  run.carrots = CHARGE - 1
  for (const p of run.platforms.filter((p) => p.main).slice(1, 4)) land(run, p)
  assert.equal(run.carrots, CHARGE)
  assert.equal(run.bonusCarrots, 1)
  assert.equal(run.boost, true)
  assert.ok(run.vy > LEAP)
  assert.deepEqual(events, ['bounce', 'bounce', 'bounce', 'bonus', 'boost'])
})

test('record event fires once above a nonzero previous best, never on a tie', () => {
  for (const best of [0, 20, 21]) {
    const events = []
    const run = new Run(
      388,
      (a) => {
        if (a === 'record') events.push(run.score)
      },
      seeded(2),
      best,
    )
    for (let i = 0; i < 360; i++) run.step(0)
    assert.equal(run.previousBest, best)
    assert.equal(run.score, 21)
    assert.deepEqual(events, best === 20 ? [21] : [])
  }
})

test('world order ends in endless space, practice stays in the chosen world', () => {
  assert.equal(ZONES.length, 8)
  for (const [i, world] of ZONES.entries()) {
    assert.equal(zoneAt(i * REGION * 10), i)
    assert.equal(zoneAt((i + 1) * REGION * 10 - 0.01), i)
    const practice = new Run(390, undefined, seeded(9), 712, world)
    practice.peak = 12345
    assert.equal(practice.zone, i)
    assert.equal(practice.previousBest, 0)
    assert.ok(practice.platforms.every((p) => p.world === world))
    assert.equal(practice.gravity < GRAVITY, world === 'cosmos')
  }
  assert.equal(zoneAt(1000000), ZONES.length - 1)
})

test('pickups rotate through all four types and always occupy separate main ledges', () => {
  for (const world of [undefined, ...ZONES]) {
    const run = new Run(390, undefined, seeded(3), 0, world)
    const seen = new Set()
    for (let i = 0; i < 30; i++) {
      for (const p of run.platforms) {
        if (p.kind === 'fading') assert.ok(!p.main)
        if (!p.power) continue
        assert.ok(p.main && !p.carrot && !p.star && p.kind !== 'spring' && p.kind !== 'portal')
        seen.add(p.power)
      }
      run.bottom += 300
      run.y = run.bottom + 100
      run.vy = LEAP
      run.step(0)
    }
    assert.deepEqual(Array.from(seen), POWERS)
  }
})

function pickup(power) {
  const events = []
  const run = new Run(890, (a) => events.push(a), seeded(22))
  const first = run.platforms[1]
  for (const p of run.platforms) {
    p.carrot = false
    p.power = undefined
  }
  first.power = power
  run.x = first.x
  run.y = first.y + 25
  run.vy = -95
  run.step(0)
  assert.equal(first.power, undefined)
  assert.deepEqual(events, [power])
  return { run, events, first }
}

test('magnet gathers a distant carrot once, expires, and can trigger a dash', () => {
  const { run, events, first } = pickup('magnet')
  first.carrot = true
  run.x = first.x - 210
  run.carrots = CHARGE - 1
  run.step(0)
  assert.equal(run.carrots, CHARGE)
  assert.equal(run.boost, true)
  assert.equal(first.carrot, false)
  run.time += DURATION.magnet
  first.carrot = true
  run.step(0)
  assert.equal(run.magnet, false)
  assert.equal(first.carrot, true)
  assert.deepEqual(events, ['magnet', 'carrot', 'boost'])
})

test('the bubble saves one fall and returns the bunny to an intact platform', () => {
  const { run, events } = pickup('shield')
  run.x = run.width / 2 - 20
  run.platforms[0].broken = true
  run.streak = 4
  run.y = run.bottom + 32
  run.vy = -800
  run.step(0)
  assert.equal(run.streak, 0)
  assert.equal(run.shield, false)
  assert.ok(run.vy > 0)
  assert.deepEqual(events, ['shield', 'rescue'])
  for (let i = 0; i < 240 && !run.jumps; i++) run.step(0)
  assert.equal(run.jumps, 1)
  run.y = run.bottom - 95
  run.vy = -1200
  run.step(0)
  assert.equal(run.over, true)
  assert.equal(events.filter((e) => e === 'rescue').length, 1)
})

test('balloon and jetpack allow steering, provide distinct lift and end on game time', () => {
  const heights = []
  for (const type of ['balloon', 'jetpack']) {
    const { run, first } = pickup(type)
    const y = run.y
    for (let i = 0; i < 120; i++) run.step(i < 18 ? -1 : 0)
    assert.equal(run.flight, type)
    assert.ok(run.x < first.x)
    assert.ok(run.y > y + 230)
    heights.push(run.y)
    run.time = DURATION[type] + 0.1
    run.step(0)
    assert.equal(run.flight, undefined)
    assert.equal(run.boost, false)
  }
  assert.ok(heights[1] > heights[0] + 400)
})

function surfaceRun(world, kind = 'grass', t = 0) {
  const events = []
  const run = new Run(900, (e) => events.push(e), seeded(2), 0, world)
  const p = run.platforms[1]
  p.kind = kind
  p.carrot = false
  p.star = false
  run.time = t
  run.x = p.x
  run.y = p.y + capHeight(p) + 1
  run.vy = -320
  run.step(0)
  return { run, p, events }
}
test('petal winds and charged clouds lift higher, ice slides and caps grow in the grove', () => {
  assert.ok(surfaceRun('sakura', 'wind').run.vy > LEAP)
  assert.ok(surfaceRun('storm', 'cloud', 0.6).run.vy > LEAP)
  assert.equal(surfaceRun('storm', 'cloud', 2).run.vy, LEAP)
  assert.ok(surfaceRun('grove', 'spring').run.vy > surfaceRun('valley', 'spring').run.vy)
  const { run, p } = surfaceRun('grove', 'vine')
  assert.ok(ledgeWidth(p, run.time) !== ledgeWidth(p, run.time + 1))
  const ice = surfaceRun('frost').run
  const grass = surfaceRun('valley').run
  ice.vx = grass.vx = SPEED
  for (let i = 0; i < 8; i++) {
    ice.step(0)
    grass.step(0)
  }
  assert.equal(grass.vx, 0)
  assert.ok(ice.vx > 100)
})

test('aurora star gives exactly two carrots even when crossing a charge threshold', () => {
  const events = []
  const run = new Run(900, (e) => events.push(e), seeded(14), 0, 'aurora')
  const star = run.platforms.find((p) => p.star)
  run.x = star.x
  run.y = star.y + 16
  run.carrots = CHARGE - 1
  run.step(0)
  run.step(0)
  assert.equal(run.carrots, CHARGE + 1)
  assert.equal(star.star, false)
  assert.equal(events.filter((e) => e === 'boost').length, 1)
})

test('ruins gates teleport exactly two rows and spectral side islands lose collision', () => {
  const { run, events } = surfaceRun('ruins', 'portal')
  const exit = run.platforms.filter((p) => p.main)[3]
  assert.equal(run.y, exit.y)
  assert.equal(run.x, exit.x)
  assert.deepEqual(events, ['bounce', 'warp'])
  const side = run.platforms.find((p) => p.kind === 'fading')
  assert.ok(side && !side.main)
  side.phase = 0
  assert.equal(solid(side, 0), true)
  assert.equal(solid(side, Math.PI / 2), false)
})
