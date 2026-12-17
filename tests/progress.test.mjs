import test from 'node:test'
import assert from 'node:assert/strict'
import { Run, BRAKING, STEP, POWERS } from '../src/game.ts'
import {
  amount,
  earned,
  unlocked,
  restore,
  medals,
  outfits,
  RunProgress,
  DAILY_GIFT,
  DAILY_WIDTH,
  dailyChallenge,
  dayKey,
} from '../src/progress.ts'

const today = '2026-12-17'
function dailyRun(profile, day = today) {
  const daily = dailyChallenge(day)
  const run = new Run(DAILY_WIDTH, undefined, daily.random, profile.daily[day] ?? 0)
  const tracker = new RunProgress(profile, daily)
  return { run, tracker, goal: daily.goal }
}

test('old v1 saves retain every outfit ID and gain retroactive medals without free carrots', () => {
  assert.equal(outfits.length, 12)
  assert.deepEqual(
    outfits.slice(0, 6).map((o) => o.name),
    ['classic', 'sprout', 'peach', 'pilot', 'prince', 'wizard'],
  )
  for (const [index, outfit] of outfits.slice(0, 6).entries()) {
    const profile = restore({ best: 473, carrots: outfit.cost, outfit: index })
    assert.equal(profile.outfit, index)
    assert.equal(profile.best, 473)
    assert.equal(profile.height, 473)
    assert.equal(profile.carrots, outfit.cost)
    assert.equal(profile.days, 0)
    assert.ok(profile.newMedal)
    assert.ok(
      unlocked(
        profile,
        outfits.find((o) => o.name === 'frosty'),
      ),
    )
    assert.ok(
      !unlocked(
        profile,
        outfits.find((o) => o.name === 'sunny'),
      ),
    )
    assert.ok(
      !unlocked(
        profile,
        outfits.find((o) => o.name === 'astro'),
      ),
    )
  }
})

test('invalid saves cannot equip locked items, repeat a power or invent completed days', () => {
  const profile = restore({
    title: 'week',
    days: 10,
    height: 3000,
    best: -1,
    carrots: 6.5,
    powers: ['magnet', 'magnet', 'x'],
    daily: { invalid: 3000, [today]: -12 },
    outfit: 10,
  })
  assert.deepEqual(profile.powers, ['magnet'])
  assert.equal(profile.height, 0)
  assert.equal(profile.days, 0)
  assert.equal(profile.outfit, 0)
  assert.equal(profile.title, null)
  assert.equal(profile.carrots, 0)
  assert.deepEqual(profile.daily, {})
})

test('daily routes repeat independently of cosmetics and change on the UTC boundary', () => {
  assert.equal(dayKey(new Date('2026-12-18T08:59:59+09:00')), today)
  assert.equal(dayKey(new Date('2026-12-18T09:00:00+09:00')), '2026-12-18')
  const a = dailyRun(restore()).run
  const b = dailyRun(restore({ outfit: 1, carrots: 25 })).run
  const c = dailyRun(restore(), '2026-12-18').run
  assert.deepEqual(a.platforms, b.platforms)
  assert.notDeepEqual(a.platforms, c.platforms)
  for (let i = 0; i < 1200 && !a.over; i++) {
    const input = Math.sign(Math.sin(i / 90))
    a.step(input)
    b.step(input)
  }
  assert.deepEqual(a.platforms, b.platforms)
  assert.equal(a.score, b.score)
})

test('the first clear grants one gift, without charging the dash or changing the normal record', () => {
  const p = restore({ best: 87, carrots: 2 })
  const { run, tracker, goal } = dailyRun(p)
  run.peak = (goal - 1) * 10
  run.carrots = 3
  tracker.update(p, run)
  assert.equal(p.carrots, 5)
  assert.equal(p.days, 0)
  assert.equal(tracker.gift, 0)
  run.peak = goal * 10
  tracker.update(p, run)
  tracker.update(p, run)
  assert.equal(tracker.gift, DAILY_GIFT)
  assert.equal(DAILY_GIFT, 20)
  assert.equal(run.carrots, 3)
  assert.equal(run.dashes, 0)
  assert.equal(p.carrots, 25)
  assert.equal(p.days, 1)
  assert.equal(p.best, 87)
  assert.ok(tracker.medals.some((m) => m.id === 'sunrise'))
  assert.deepEqual(
    tracker.outfits.map((o) => o.name),
    ['sprout', 'peach', 'sunny'],
  )
  const saved = restore(JSON.parse(JSON.stringify({ ...p, title: 'sunrise', outfit: 9 })))
  assert.equal(saved.title, 'sunrise')
  assert.equal(saved.outfit, 9)
  const retry = dailyRun(saved)
  assert.equal(retry.run.previousBest, goal)
  assert.equal(retry.tracker.reachedGoal, false)
  retry.run.peak = (goal + 30) * 10
  retry.run.carrots = 2
  retry.tracker.update(saved, retry.run)
  assert.equal(retry.tracker.reachedGoal, true)
  assert.equal(retry.tracker.gift, 0)
  assert.equal(saved.carrots, 27)
  assert.equal(saved.days, 1)
  assert.equal(saved.daily[today], goal + 30)
  assert.equal(saved.best, 87)
})

test('a paused run credits its own UTC date, even when a newer route has been completed', () => {
  const p = restore()
  const first = dailyRun(p)
  const next = dailyRun(p, '2026-12-18')
  for (const { run, tracker, goal } of [next, first]) {
    run.peak = goal * 10
    tracker.update(p, run)
  }
  assert.equal(p.days, 2)
  assert.equal(p.daily[today], first.goal)
  assert.equal(p.daily['2026-12-18'], next.goal)
  assert.equal(p.carrots, 2 * DAILY_GIFT)
  assert.equal(restore(p).days, 2)
})

test('practice cannot add scores, items, carrots, badges or outfits', () => {
  const p = restore({ best: 10, carrots: 3 })
  const before = structuredClone(p)
  const practice = new Run(400, undefined, Math.random, 0, 'cosmos')
  const tracker = new RunProgress(p)
  practice.peak = 30000
  practice.carrots = 300
  practice.dashes = 38
  practice.bestStreak = 11
  practice.powers.add('magnet')
  assert.equal(tracker.update(p, practice), false)
  assert.deepEqual(p, before)
  assert.equal(tracker.outfits.length + tracker.medals.length, 0)
})

test('all medals and costumes can be unlocked and remain earned after reloading', () => {
  const p = restore()
  for (let i = 0; i < 7; i++) {
    const { run, tracker, goal } = dailyRun(p, dayKey(new Date(Date.UTC(2026, 11, 17 + i * 2))))
    run.peak = goal * 10
    tracker.update(p, run)
  }
  const run = new Run(600)
  const tracker = new RunProgress(p)
  run.peak = 10500
  run.bestStreak = 10
  run.carrots = 360
  run.dashes = 25
  for (const power of POWERS) run.powers.add(power)
  tracker.update(p, run)
  tracker.update(p, run)
  assert.equal(p.carrots, 500)
  assert.equal(p.dashes, 25)
  assert.equal(p.days, 7)
  assert.equal(medals.length, 12)
  assert.equal(new Set(medals.map((m) => m.id)).size, 12)
  const saved = restore(JSON.parse(JSON.stringify(p)))
  for (const m of medals) {
    assert.ok(earned(saved, m), m.id)
    assert.ok(amount(saved, m) >= m.goal)
  }
  for (const outfit of outfits) assert.ok(unlocked(saved, outfit), outfit.name)
})

test('a month of daily goals can be reached with ordinary controls at fixed width', () => {
  for (let i = 0; i < 31; i++) {
    const day = dayKey(new Date(Date.UTC(2026, 11, 17 + i)))
    const profile = restore()
    const { run, tracker, goal } = dailyRun(profile, day)
    for (let step = 0; step < 50 / STEP && !run.over && run.score < goal; step++) {
      const g = run.gravity
      const apex = run.y + Math.max(0, run.vy - (g * STEP) / 2) ** 2 / (2 * g)
      const target = run.platforms
        .filter((p) => p.main && !p.broken && p.y <= apex && p.y > run.bottom)
        .at(-1)
      const dx = target ? target.x - run.x - (run.vx * Math.abs(run.vx)) / (2 * BRAKING) : 0
      run.step(Math.abs(dx) > 5 ? Math.sign(dx) : 0)
      tracker.update(profile, run)
    }
    assert.equal(profile.daily[day], run.score)
    assert.equal(tracker.gift, DAILY_GIFT, day)
    assert.equal(profile.carrots, run.carrots + DAILY_GIFT)
  }
})
