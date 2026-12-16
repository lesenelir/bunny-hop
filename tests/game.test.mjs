import test from 'node:test'
import assert from 'node:assert/strict'
import { Run, LEAP, GRAVITY, SPEED, STEP, REGION, CHARGE } from '../src/game.ts'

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
          const distance = SPEED * (time - (0.5 * SPEED) / 3470 - STEP)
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

test('steering with ordinary left/right inputs can climb through all three biomes', () => {
  for (const width of [372, 430, 840, 1280]) {
    const events = {}
    const run = new Run(width, (action) => (events[action] = (events[action] ?? 0) + 1), seeded(12))
    // Aim at the highest reachable landing and brake as we approach its center.
    for (let i = 0; i < 65 / STEP && !run.over; i++) {
      const apex = run.y + Math.max(0, run.vy - (GRAVITY * STEP) / 2) ** 2 / (2 * GRAVITY)
      const target = run.platforms
        .filter((p) => p.main && !p.broken && p.y <= apex && p.y > run.bottom)
        .at(-1)
      const stoppingDistance = (run.vx * Math.abs(run.vx)) / (2 * 4840)
      const dx = target ? target.x - run.x - stoppingDistance : 0
      run.step(Math.abs(dx) > 2 ? Math.sign(dx) : 0)
    }
    assert.equal(run.over, false)
    assert.ok(run.score > REGION * 3)
    for (const action of ['spring', 'boost', 'break', 'zone', 'bounce']) assert.ok(events[action] > 0)
  }
})
