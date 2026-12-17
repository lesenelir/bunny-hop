import type { Run, Power } from './game'

// Share one coordinate system and a deterministic stream across aspect ratios.
// The camera can pan on narrow phones, just as it does after rotation.
export const DAILY_WIDTH = 408
export const DAILY_GIFT = 20
export const dayKey = (now = new Date()) => now.toISOString().slice(0, 10)

export function dailyChallenge(day: string) {
  let seed = 2166136261
  for (const ch of day) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619)
  const goal = [80, 100, 120, 150, 180, 200, 220][(seed >>> 0) % 7]
  return {
    day,
    goal,
    random: () => {
      // Mulberry32. Cosmetic particles never consume the level generator's stream.
      seed = (seed + 0x6d2b79f5) | 0
      let n = Math.imul(seed ^ (seed >>> 15), 1 | seed)
      n ^= n + Math.imul(n ^ (n >>> 7), 61 | n)
      return ((n ^ (n >>> 14)) >>> 0) / 4294967296
    },
  }
}
export type Daily = ReturnType<typeof dailyChallenge>

export const medals = [
  { id: 'hopper', stat: 'height', goal: 50, color: '#39b482' },
  { id: 'petals', stat: 'height', goal: 150, color: '#f66390' },
  { id: 'farmer', stat: 'carrots', goal: 25, color: '#ff8033' },
  { id: 'rhythm', stat: 'combo', goal: 3, color: '#aa65ee' },
  { id: 'explorer', stat: 'powers', goal: 4, color: '#48b8fc' },
  { id: 'sunrise', stat: 'days', goal: 1, color: '#ff933d' },
  { id: 'winter', stat: 'height', goal: 450, color: '#49bce9' },
  { id: 'orbit', stat: 'height', goal: 1050, color: '#6976d8' },
  { id: 'harvest', stat: 'carrots', goal: 250, color: '#ff615c' },
  { id: 'ace', stat: 'combo', goal: 10, color: '#ec54ac' },
  { id: 'comet', stat: 'dashes', goal: 25, color: '#fa743b' },
  { id: 'week', stat: 'days', goal: 7, color: '#7363de' },
] as const
export type Medal = (typeof medals)[number]
export type Title = Medal['id']

// Indices are persisted in v1 saves. Append new outfits without reordering.
export const outfits = [
  { name: 'classic', cost: 0, scarf: ['#ff6651', '#f33124', '#ac1f28'] },
  { name: 'sprout', cost: 5, scarf: ['#b7ef3f', '#6bc733', '#278135'] },
  { name: 'peach', cost: 15, scarf: ['#ff96c4', '#fc5691', '#bb2264'] },
  { name: 'pilot', cost: 32, scarf: ['#68edff', '#26b8e9', '#1661bd'] },
  { name: 'prince', cost: 60, scarf: ['#ff675c', '#de263c', '#791a3c'] },
  { name: 'wizard', cost: 100, scarf: ['#c992ff', '#8b5ff5', '#4825aa'] },
  { name: 'berry', cost: 160, scarf: ['#ff8b91', '#e62552', '#ac1234'] },
  { name: 'bee', cost: 300, scarf: ['#ffeb56', '#ffac14', '#b56218'] },
  { name: 'dragon', cost: 500, scarf: ['#8dffe1', '#13c795', '#068579'] },
  { name: 'sunny', medal: 'sunrise', scarf: ['#fff28b', '#ff8d36', '#e34532'] },
  { name: 'frosty', medal: 'winter', scarf: ['#affbff', '#36aff7', '#304bb8'] },
  { name: 'astro', medal: 'orbit', scarf: ['#81f6ff', '#6462eb', '#43229d'] },
] as const
export type Outfit = (typeof outfits)[number]

export type Progress = {
  best: number
  carrots: number
  combo: number
  dashes: number
  powers: Power[]
  daily: Record<string, number>
  height: number
  days: number
  outfit: number
  title: Title | null
  newOutfit: boolean
  newMedal: boolean
}

export function amount(p: Progress, medal: Medal) {
  return medal.stat === 'powers' ? p.powers.length : p[medal.stat]
}
export function earned(p: Progress, m: Medal) {
  return amount(p, m) >= m.goal
}
export function unlocked(p: Progress, o: Outfit) {
  if ('cost' in o) return p.carrots >= o.cost
  return medals.some((m) => m.id === o.medal && earned(p, m))
}

const validCount = (value: unknown): number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0 ? value : 0

export function restore(saved: Partial<Progress> = {}): Progress {
  const best = validCount(saved.best)
  const known: Power[] = ['magnet', 'shield', 'balloon', 'jetpack']
  const daily: Record<string, number> = {}
  let height = best,
    days = 0
  for (const [day, value] of Object.entries(saved.daily ?? {})) {
    const score = validCount(value)
    if (!score || !/^\d{4}-\d\d-\d\d$/.test(day)) continue
    daily[day] = score
    height = Math.max(height, score)
    if (score >= dailyChallenge(day).goal) days++
  }
  const progress: Progress = {
    best,
    carrots: validCount(saved.carrots),
    combo: validCount(saved.combo),
    dashes: validCount(saved.dashes),
    powers: known.filter((power) => Array.isArray(saved.powers) && saved.powers.includes(power)),
    daily,
    height,
    days,
    outfit: 0,
    title: null,
    newOutfit: !!saved.newOutfit,
    newMedal: !!saved.newMedal,
  }
  const id = validCount(saved.outfit)
  if (outfits[id] && unlocked(progress, outfits[id])) progress.outfit = id
  const worn = medals.find((m) => m.id === saved.title)
  if (worn && earned(progress, worn)) progress.title = worn.id
  // v1.2 already stored lifetime carrots and the record. Give returning
  // players the corresponding badges without crediting any rewards twice.
  if (saved.combo === undefined) {
    if (medals.some((m) => earned(progress, m))) progress.newMedal = true
    if (outfits.slice(6).some((o) => unlocked(progress, o))) progress.newOutfit = true
  }
  return progress
}

// A run owns its original UTC date through pauses and midnight. Retrying
// creates a new tracker and looks up the current day.
export class RunProgress {
  private carrots = 0
  private dashes = 0
  private powerCount = 0
  private score = 0
  private readonly knownMedals: Set<Title>
  private readonly knownOutfits: Set<Outfit>
  readonly medals: Medal[] = []
  readonly outfits: Outfit[] = []
  gift = 0
  readonly challenge?: Daily
  constructor(p: Progress, challenge?: Daily) {
    this.challenge = challenge
    this.knownMedals = new Set(medals.filter((m) => earned(p, m)).map((m) => m.id))
    this.knownOutfits = new Set(outfits.filter((o) => unlocked(p, o)))
  }

  get reachedGoal() {
    return !!this.challenge && this.score >= this.challenge.goal
  }

  // Reconcile cumulative run counters. Repeated syncs on pause, game over
  // and a final animation frame are safe. Return true for durable changes.
  update(p: Progress, run: Run) {
    if (run.practice) return false
    if (
      run.score === this.score &&
      run.carrots === this.carrots &&
      run.dashes === this.dashes &&
      this.powerCount === run.powers.size &&
      run.bestStreak <= p.combo
    )
      return false
    const oldMedals = this.medals.length
    const oldOutfits = this.outfits.length
    const beforeGift = this.gift
    const changed =
      run.carrots !== this.carrots ||
      run.dashes !== this.dashes ||
      this.powerCount !== run.powers.size ||
      run.bestStreak > p.combo
    p.carrots += run.carrots - this.carrots
    p.dashes += run.dashes - this.dashes
    this.carrots = run.carrots
    this.dashes = run.dashes
    this.score = run.score
    this.powerCount = run.powers.size
    for (const power of run.powers) if (!p.powers.includes(power)) p.powers.push(power)
    p.combo = Math.max(p.combo, run.bestStreak)
    p.height = Math.max(p.height, run.score)
    if (this.challenge) {
      const { day, goal } = this.challenge
      const prev = p.daily[day] ?? 0
      p.daily[day] = Math.max(prev, run.score)
      if (prev < goal && this.reachedGoal) {
        this.gift = DAILY_GIFT
        p.carrots += this.gift
        p.days++
      }
    } else p.best = Math.max(p.best, run.score)
    for (const m of medals) {
      if (!this.knownMedals.has(m.id) && earned(p, m)) {
        this.knownMedals.add(m.id)
        this.medals.push(m)
        p.newMedal = true
      }
    }
    for (const outfit of outfits) {
      if (!this.knownOutfits.has(outfit) && unlocked(p, outfit)) {
        this.knownOutfits.add(outfit)
        this.outfits.push(outfit)
        p.newOutfit = true
      }
    }
    return (
      changed ||
      this.gift !== beforeGift ||
      this.medals.length !== oldMedals ||
      this.outfits.length !== oldOutfits
    )
  }
}
