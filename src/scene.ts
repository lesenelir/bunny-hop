import {
  HEIGHT,
  REGION,
  SPEED,
  ZONES,
  clamp,
  solid,
  capHeight,
  ledgeWidth,
  lightning,
  type Run,
  type Action,
  type Ledge,
} from './game'
import { brush, carrot, mushroom, sparkle, type Pen } from './paint'
import { rabbit } from './rabbit'
import { surface, item, equipped } from './effects'
import dayUrl from './art/bg.webp'
import nightUrl from './art/night.webp'
import duskUrl from './art/pink.webp'
import tallDay from './art/bg-tall.webp'
import tallNight from './art/night-tall.webp'
import tallDusk from './art/pink-tall.webp'
import ledgeUrl from './art/platform.webp'

import frost from './art/frost.webp'
import frostTall from './art/frost-tall.webp'
import grove from './art/grove.webp'
import groveTall from './art/grove-tall.webp'
import storm from './art/storm.webp'
import stormTall from './art/storm-tall.webp'
import ruins from './art/ruins.webp'
import ruinsTall from './art/ruins-tall.webp'
import cosmos from './art/cosmos.webp'
import cosmosTall from './art/cosmos-tall.webp'

function image(src: string) {
  const img = new Image()
  img.src = src
  return img
}
export const panoramas = [dayUrl, duskUrl, nightUrl, frost, grove, storm, ruins, cosmos].map(image)
const portrait = [tallDay, tallDusk, tallNight, frostTall, groveTall, stormTall, ruinsTall, cosmosTall].map(
  image,
)
const islands = image(ledgeUrl)
// Only the home scene blocks the first frame. Remaining art loads in parallel.
export const ready = Promise.all([panoramas[0], portrait[0], islands].map((img) => img.decode()))
const { sin, cos, PI } = Math
const tau = 2 * PI
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const frac = (n: number) => n - Math.floor(n)
const field = Array.from({ length: 72 }, (_, i) => ({
  x: frac(Math.sin(i * 3.257) * 780.1),
  y: frac(Math.cos(i * 7.21) * 448.1),
  k: frac(Math.sin(i * 3.11) * 713.5),
  a: i * 1.78,
}))

type Particle = {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  age: number
  size: number
  type: 'dust' | 'star' | 'shard' | 'leaf'
  color: string
}

function platform(c: Pen, x: number, y: number, w: number, variant: number, hit = 0) {
  const r = 1080 / 1254
  const row = [
    [51, 396, 170],
    [470, 790, 563],
    [850, 1180, 960],
  ][variant]
  const h = ((row[1] - row[0]) / 1164) * w
  c.save()
  c.translate(x, y + hit * 6)
  c.scale(1 + hit * 0.04, 1 - hit * 0.12)
  c.drawImage(
    islands,
    44 * r,
    row[0] * r,
    1164 * r,
    (row[1] - row[0]) * r,
    -w / 2,
    ((row[0] - row[2]) * w) / 1164,
    w,
    h,
  )
  c.restore()
}

function wing(c: Pen, x: number, y: number, dir: number, t: number) {
  c.save()
  c.translate(x, y)
  c.scale(dir, 1)
  c.rotate(0.3 * sin(t * 11))
  const { path, grad } = brush(c)
  path(
    'M-2 0 Q11 -3 26 -18 Q39 -20 28 -5 Q36 -1 23 6 Q27 13 11 13 Q1 13 -2 0Z',
    grad(-13, 14, '#fff', '#a7edff'),
    2.5,
    '#3e6283',
  )
  c.restore()
}

function ledge(c: Pen, p: Ledge, t: number, clock: number, screenY: number) {
  const { x, variant } = p,
    w = ledgeWidth(p, clock),
    y = -p.y
  const dt = clock - p.hit
  const hit = dt < 0.28 ? sin((dt * PI) / 0.28) * Math.exp(-dt * 6) : 0
  if (p.broken) return
  c.save()
  if (!solid(p, clock)) c.globalAlpha *= 0.2
  if (p.kind === 'moving' && p.world !== 'cosmos') {
    for (const d of [-1, 1]) wing(c, x + (w * 0.5 - 4) * d, y + 7, d, t)
  }
  if (!['frost', 'ruins', 'cosmos'].includes(p.world) && p.kind !== 'cloud')
    platform(c, x, y, w, variant, hit)
  if (p.world !== 'valley') surface(c, p, w, y + hit * 6, t, clock)
  // Fade collectibles in below the HUD, before they enter jumping range.
  const itemOpacity = clamp((screenY - 54 / HEIGHT - 0.055) * 12, 0, 1)
  if (p.power || p.star) {
    c.save()
    c.globalAlpha *= itemOpacity
    item(c, p, y, t)
    c.restore()
  }
  if (p.kind === 'brittle') {
    const { path } = brush(c)
    c.save()
    c.translate(x, y)
    c.scale(w / 140, w / 140)
    path('M-19 -4 L-8 1 L-17 5 L-3 10 L-6 17 L0 21 M24 -4 L13 1 L22 5 L14 13', '', 3.4, '#492419')
    path('M-23 -4 L-13 1 L-21 5 M20 -4 L10 1 L19 6', '', 1.8, '#ffe995')
    c.restore()
  }
  if (p.kind === 'spring') {
    c.save()
    c.translate(x, y + 5 + hit * 5)
    c.scale(1 + hit * 0.22, 1 - hit * 0.5)
    mushroom(c, 0, 0, p.world === 'grove' ? 77 : 54)
    c.restore()
  }
  if (p.carrot) {
    c.globalAlpha *= itemOpacity
    const cy = y - 52 + 4 * sin(t * 3 + p.phase)
    carrot(c, x, cy, 39, 0.57 + sin(t * 3) * 0.11)
    sparkle(c, x + 19, cy - 13, 3 + sin(t * 5 + p.phase) * 2, '#fffbd6')
  }
  c.restore()
}

function drift(c: Pen, w: number, h: number, t: number, scroll: number, zone: number, clock: number) {
  const world = ZONES[zone]
  const gust = sin(t * 0.94) * sin(t * 0.63)
  if (world === 'storm' && !reduced && lightning(clock)) {
    const flash = 1 - (clock % 5.5) / 1.1
    c.save()
    c.globalAlpha = flash * 0.75
    c.translate(w * (Math.floor(clock / 5.5) % 2 ? 0.88 : 0.13), 0)
    c.scale(h / 810, h / 810)
    const { path } = brush(c)
    const bolt = 'M10 -20L-15 77L-6 83L-44 143L-8 125L-16 157L15 149L-22 242L0 234L-32 315'
    path(bolt, '', 13, '#8e9cff6f')
    path(bolt, '', 3.4, '#fffbea')
    path('M-44 143L-63 169L-80 173L-120 235 M-15 77L29 88L55 118', '', 1.6, '#edffff')
    c.restore()
  }
  const { path, oval } = brush(c)
  for (const [i, v] of field.entries()) {
    const depth = 0.24 + v.k * 0.76
    if (world === 'frost' || world === 'storm') {
      const snow = world === 'frost'
      const speed = snow ? 0.15 : 0.98
      const y = h * frac(v.y + t * speed * depth + scroll * depth * 0.0006)
      const x = w * frac(v.x - t * depth * 0.023) + (snow ? 27 * gust * depth : (h / 2 - y) * 0.27)
      c.save()
      c.globalAlpha = 0.24 + 0.62 * v.k
      c.translate((x + w) % w, y)
      if (snow) {
        oval(0, 0, 3.7 * depth, 3.7 * depth, '#fff')
        if (i % 9 === 0) sparkle(c, 0, 0, 6 * depth)
      } else {
        c.rotate(0.27)
        oval(0, 0, depth, 18 * depth, '#d5edffe0')
      }
      c.restore()
      continue
    }
    if ((world === 'cosmos' || world === 'aurora') && i % 18 === 0 && !reduced) {
      const f = frac(t * 0.28 + v.a)
      if (f < 0.29) {
        c.save()
        c.globalAlpha = sin((f / 0.29) * PI)
        c.translate(w * (v.x + 0.22 - f * 1.46), h * (v.y * 0.55 + f))
        c.rotate(-0.63)
        const trail = c.createLinearGradient(0, 0, 132, 0)
        trail.addColorStop(0, '#fffde7')
        trail.addColorStop(1, '#9bfeff00')
        path('M0 -2L140 0L0 2Z', trail)
        sparkle(c, 0, 0, 8)
        c.restore()
      }
    }
    const x = w * frac(v.x + t * 0.011 * depth) + sin(v.a + t * 0.62) * 11
    const y = h * frac(v.y + scroll * depth * 0.0006 + t * 0.031 * depth) + sin(v.a + t * 0.87) * 19
    const pulse = sin(v.a * 3 + t * 2)
    c.save()
    c.translate(x, y)
    const size = depth * Math.min(1.3, h / 850)
    c.scale(size, size)
    if (world === 'grove') {
      c.translate(16 * sin(t + v.a), 28 * cos(t + v.a))
      c.globalAlpha = (pulse + 1) * 0.44
      oval(0, 0, 10, 10, '#daff7336')
      oval(0, 0, 4, 4, '#fff786')
      oval(0, 0, 2, 2, '#fffefb')
    } else if (i % 4 === 0 && (zone === 0 || zone === 1)) {
      c.globalAlpha = 0.4 + depth * 0.5
      c.translate(gust * 33, 0)
      c.rotate(v.a + t * 1.29)
      c.scale(0.34 + 0.66 * Math.abs(cos(v.a + t * 1.5)), 1)
      path('M0 -11 Q11 2 0 11 Q-10 3 0 -11', zone === 0 ? '#a3d92c' : '#ffadd4')
      path('M0 -11 Q-10 3 0 11 L2 2Z', zone === 0 ? '#72b73e' : '#f483ac')
      path('M0 -8 Q4 -3 3 3', '', 1.5, zone === 0 ? '#dff968' : '#ffebf4')
    } else {
      c.globalAlpha = (pulse + 1) * 0.35
      if (i % 3 === 0) sparkle(c, 0, 0, 6 + 3 * pulse)
      else oval(0, 0, 2.6, 2.6, '#fffde0')
    }
    c.restore()
  }
}

// A slowly rising foreground, keeping the horizon and the painted islands in frame.
function landscape(c: Pen, w: number, h: number, t: number, run: Run | null) {
  const zone = run?.zone ?? 0
  const mix = !run || !zone || run.practice ? 1 : clamp((run.peak / (REGION * 10) - zone) * 6, 0, 1)
  const scroll = run ? run.bottom + 134 : 0
  const dx = (run ? (-run.x / run.width) * 0.035 : 0) + (reduced ? 0 : 0.0025 * sin(t * 0.45))
  const dy = run ? 0.068 * (1 - Math.exp(-scroll * 0.0012)) : 0
  const ratio = w / h
  const tall = ratio < 0.95
  const sw = tall ? w * 1.042 : Math.max(w * 1.04, Math.min(h * 1.31, w * 1.23))
  const sh = tall ? Math.max(h * 1.09, w * 1.95) : Math.max(h * 1.075, w / 2.18)
  const top = tall ? h - sh + (dy + 0.014) * h : (h - sh) * 0.49 + (dy - 0.035) * h
  const left = (w - sw) * 0.5 + dx * w
  const art = tall ? portrait : panoramas
  const draw = (i: number) => c.drawImage(art[i].naturalWidth ? art[i] : art[0], left, top, sw, sh)
  if (mix < 1) draw(zone - 1)
  c.globalAlpha = mix
  draw(zone)
  c.globalAlpha = 1
  if (run) {
    c.fillStyle = zone === 2 || zone === 5 || zone === 7 ? '#0e295120' : '#d2faff25'
    c.fillRect(0, 0, w, h)
  }
  drift(c, w, h, t, scroll, zone, run?.time ?? 0)
}

function menuScene(c: Pen, w: number, h: number, t: number, outfit: number, joy: number) {
  const unit = Math.min(h, w * 1.82)
  const compact = w / h <= 0.88
  const floor = h * (compact ? 0.582 : 0.597)
  const tw = unit * (compact ? 0.325 : 0.314)
  const breath = reduced ? 0 : sin(2 * t) * unit * 0.004
  const cx = w / 2
  const cy = floor + breath
  const stride = (t * 0.62) % 1
  const arc = 4 * stride * (1 - stride)
  const hop = reduced ? 0 : arc * 0.05
  const jump = joy > 0 ? 0.027 * sin(joy * PI) : 0
  const squash = Math.max(0, 1 - Math.min(stride, 1 - stride) * 18)
  const { oval, path } = brush(c)
  const dx = compact ? w * 0.368 : Math.min(w * 0.23, h * 0.39)
  const sw = compact ? Math.min(w * 0.211, unit * 0.162) : Math.min(unit * 0.174, w * 0.16)
  for (const dir of [-1, 1]) {
    const sideX = cx + dx * dir
    const sideY = h * (dir < 0 ? 0.531 : 0.447) + sin(1.6 * t + dir) * sw * 0.036
    platform(c, sideX, sideY, sw, dir < 0 ? 2 : 1)
    if (dir > 0) {
      const sy = sideY - sw * 0.34 + sin(t * 3) * sw * 0.026
      carrot(c, sideX, sy, sw * 0.33, 0.6 + sin(t * 3) * 0.07)
      sparkle(c, sideX - sw * 0.19, sy, sw * 0.045 * (1 + sin(t * 4) * 0.4), '#fffbe9')
      sparkle(c, sideX + sw * 0.19, sy - sw * 0.07, sw * 0.068 * (1 + cos(t * 4) * 0.3))
    } else mushroom(c, sideX, sideY + 0.025 * sw, sw * 0.41)
  }
  platform(c, cx, cy, tw, 0)
  oval(cx, cy + tw * 0.005, tw * (0.18 - hop), tw * 0.026, '#58331752')
  const feet = cy + tw * 0.01 - (hop + jump) * unit
  if (!reduced && stride < 0.23) {
    c.save()
    c.globalAlpha = (1 - stride / 0.23) * 0.87
    for (const d of [-1, 1])
      for (let i = 0; i < 3; i++) {
        oval(
          cx + d * (0.13 + i * 0.062 + stride * 0.69) * tw,
          cy - (0.015 + stride * (0.42 - i * 0.13)) * tw,
          tw * (0.031 + stride * 0.033 - i * 0.004),
          tw * (0.024 - i * 0.003),
          'white',
        )
      }
    c.restore()
  }
  rabbit(
    c,
    cx + unit * 0.012,
    feet,
    unit * (compact && w / h < 0.6 ? 0.218 : 0.198),
    t,
    outfit,
    (1 - 2 * stride) * 0.72,
    1,
    reduced ? 0 : squash,
    -0.1,
    joy > 0,
  )
  if (joy > 0) {
    for (let i = 0; i < 9; i++) {
      const a = (i * tau) / 9
      const r = unit * (0.09 + (1 - joy) * 0.13)
      sparkle(c, cx + r * cos(a), feet - unit * 0.09 + r * sin(a), unit * joy * 0.016, '#fff89d')
    }
  }
  // Hand-drawn emphasis marks and little motes neighboring the logo.
  const logo = Math.min(h * (w / h <= 1.28 ? 0.59 : 0.705), w * 0.79)
  const ly = w / h <= 1.28 ? h * 0.218 : h * 0.206
  for (const d of [-1, 1]) {
    c.save()
    c.translate(cx + d * logo * 0.53, ly)
    c.scale((d * logo) / 600, logo / 600)
    c.rotate(0.06 * sin(t * 2))
    path(
      'M0 0 Q30 -23 34 -17 Q37 -11 0 0 M5 9 Q39 4 38 11 Q37 17 5 9 M2 18 Q30 21 26 28 Q24 32 2 18',
      '#ffffe8',
    )
    c.restore()
    sparkle(c, cx + d * logo * 0.36, ly + logo * 0.21 + sin(t * 3 + d) * 3, logo * 0.019, '#fff9aa')
    sparkle(c, cx + d * logo * 0.4, ly + logo * 0.19, logo * 0.009)
    sparkle(c, cx + d * logo * (d > 0 ? 0.32 : 0.24), ly - logo * 0.142 + sin(t * 3 + d) * 3, logo * 0.016)
  }
}

// Pick a corner once so the record marker stays still even when islands move.
type Flag = { side: number; up: number }
function flagPlacement(run: Run, left: number, right: number): Flag {
  let best = { side: 1, up: 1 }
  let leastOverlap = Infinity
  const width = 53 + String(run.previousBest).length * 13 + 26
  for (const up of [1, -1]) {
    const y = run.previousBest * 10 + up * 28
    for (const side of [1, -1]) {
      const x = side > 0 ? left + 15 + width / 2 : right - 15 - width / 2
      let overlap = 0
      for (const p of run.platforms) {
        const dx = Math.abs(p.base - x) - p.range - width / 2
        const dy = y - p.y
        // Prioritize keeping the landing surface clear, then the collectibles.
        overlap += Math.max(0, p.w / 2 - dx) * Math.max(0, 46 - Math.abs(dy + 10))
        if (p.carrot || p.power || p.star || p.kind === 'spring') {
          const top = p.kind === 'spring' ? 19 : 52
          overlap += Math.max(0, 23 - dx) * Math.max(0, 45 - Math.abs(dy - top))
        }
      }
      if (overlap < leastOverlap) {
        best = { side, up }
        leastOverlap = overlap
      }
    }
  }
  return best
}

function recordLine(c: Pen, left: number, right: number, y: number, age: number, opacity: number) {
  c.save()
  c.translate(0, y)
  c.globalAlpha = opacity
  c.setLineDash([10, 9])
  c.lineCap = 'round'
  c.beginPath()
  c.moveTo(left, 0)
  c.lineTo(right, 0)
  c.strokeStyle = '#8a461d9c'
  c.lineWidth = 5
  c.stroke()
  c.strokeStyle = age >= 0 ? '#fff582' : '#fffcef'
  c.lineWidth = 2.8
  c.stroke()
  c.restore()
}

function recordFlag(c: Pen, x: number, best: number, { side, up }: Flag, opacity: number) {
  c.save()
  c.translate(x + side * 17, -best * 10)
  c.globalAlpha = opacity
  const { path, grad, oval } = brush(c)
  c.save()
  c.scale(side, up)
  path('M0 1V-46', '', 7)
  path('M0 0V-44', '', 3, '#ffdc6f')
  oval(0, -47, 4.6, 4.6, '#ffdc41', 2.4)
  path(
    'M2 -42 Q17 -47 29 -41 L43 -40 L34 -29 L43 -16 Q33 -14 23 -18 Q13 -21 2 -16Z',
    grad(-46, -16, '#ff9872', '#ff4b32', '#d52426'),
    2.8,
  )
  path(
    'M17 -40 L20 -34 L27 -33 L22 -28 L23 -21 L17 -24 L11 -21 L12 -28 L7 -33 L14 -34Z',
    '#fff16c',
    1.2,
    '#b74313',
  )
  c.restore()
  c.font = '900 21px ui-rounded, system-ui, sans-serif'
  c.textAlign = side > 0 ? 'left' : 'right'
  c.lineWidth = 5
  c.strokeStyle = '#64351b'
  c.fillStyle = '#fff9da'
  const label = best + ' m'
  c.textBaseline = 'middle'
  c.strokeText(label, side * 50, -up * 29)
  c.fillText(label, side * 50, -up * 29)
  c.restore()
}

function confetti(c: Pen, w: number, h: number, age: number) {
  if (reduced || age < 0 || age > 1.6) return
  const colors = ['#ff6767', '#ffdc3d', '#fffced', '#6df2ac', '#ff98d8']
  const unit = Math.min(h, w * 1.35)
  for (const [i, v] of field.entries()) {
    const t = age - v.k * 0.22
    if (t < 0) continue
    const dir = i % 2 ? 1 : -1
    const x = (dir > 0 ? 0 : w) + dir * unit * t * (0.15 + v.x * 0.64)
    const y = h * 0.58 + unit * t * (0.88 * t - 0.6 - v.y * 0.83)
    c.save()
    c.globalAlpha = clamp((1.6 - age) * 2.4, 0, 1)
    c.translate(x, y)
    c.rotate(v.a + t * 7)
    c.fillStyle = colors[i % colors.length]
    c.fillRect(-4, -6, 8, 12 * cos(v.a + t * 11))
    c.restore()
  }
}

export class Scene {
  private c: Pen
  private parts: Particle[] = []
  private clock = 0
  private joy = 0
  private shake = 0
  private rings: { x: number; y: number; start: number; color: string }[] = []
  private pulls: { x: number; y: number; start: number }[] = []
  private combo?: { x: number; y: number; count: number; start: number; bonus: boolean }
  private recordTime?: number
  private flag?: Flag
  w = 0
  h = 0
  constructor(canvas: HTMLCanvasElement) {
    this.c = canvas.getContext('2d', { alpha: false })!
    this.resize()
  }
  resize() {
    this.w = window.innerWidth
    this.h = window.innerHeight
    const canvas = this.c.canvas
    const ratio = Math.min(window.devicePixelRatio, 2, 2700 / Math.max(this.w, this.h))
    canvas.width = Math.round(this.w * ratio)
    canvas.height = Math.round(this.h * ratio)
    this.c.setTransform(canvas.width / this.w, 0, 0, canvas.height / this.h, 0, 0)
  }
  cheer() {
    this.joy = 1
  }
  reset() {
    this.parts = []
    this.rings = []
    this.pulls = []
    this.shake = 0
    this.combo = undefined
    this.recordTime = undefined
    this.flag = undefined
  }
  celebrate() {
    this.recordTime = this.clock
  }
  fx(event: Action, x: number, y: number, streak: number, magnet: boolean) {
    const r = Math.random
    if (event === 'fall' || event === 'zone') return
    if (event === 'record') {
      this.recordTime = this.clock
      return
    }
    const landed = event === 'bounce' || event === 'spring' || event === 'break' || event === 'gust'
    if (!reduced && event === 'carrot' && magnet) this.pulls.push({ x, y, start: this.clock })
    if (!reduced && ((streak && landed) || event === 'warp' || event === 'rescue')) {
      this.rings.push({
        x,
        y,
        start: this.clock,
        color: event === 'rescue' ? '#77faff' : event === 'warp' ? '#c8a5ff' : '#ffed65',
      })
    }
    if (streak > 1 && landed) {
      this.combo = { x, y, count: streak, start: this.clock, bonus: false }
    }
    if (event === 'bonus' && this.combo) this.combo.bonus = true
    const burst =
      event === 'boost' || event === 'spring' || event === 'rescue' || event === 'warp' || event === 'gust'
    if (burst && !reduced) this.shake = 5
    const reward =
      event === 'bonus' ||
      event === 'star' ||
      event === 'magnet' ||
      event === 'shield' ||
      event === 'balloon' ||
      event === 'jetpack'
    const n = reduced ? 3 : burst ? 24 : reward ? 18 : event === 'carrot' ? 12 : 9
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1
      const type =
        event === 'break'
          ? 'shard'
          : event === 'carrot' || burst || reward
            ? 'star'
            : i % 3 === 0
              ? 'leaf'
              : 'dust'
      this.parts.push({
        x,
        y,
        vx: (60 + r() * 155) * side,
        vy: burst || event === 'carrot' ? r() * 540 - 270 : r() * 155,
        life: 0.28 + r() * 0.32,
        age: 0,
        size: (r() * 6 + 4) * (burst || reward ? 1.65 : 1),
        type,
        color:
          type === 'shard'
            ? '#b6612b'
            : type === 'leaf'
              ? '#abdf43'
              : type === 'star' && i % 2
                ? '#ffdb27'
                : '#fff',
      })
    }
  }
  draw(run: Run | null, dt: number, outfit: number, perfect: string) {
    const c = this.c,
      w = this.w,
      h = this.h
    this.clock += dt
    this.joy = Math.max(0, this.joy - dt * 1.95)
    const t = this.clock
    landscape(c, w, h, reduced ? 0 : t, run)
    if (!run) {
      menuScene(c, w, h, reduced ? 0.58 : t, outfit, this.joy)
      return
    }
    const ageOfRecord = this.recordTime === undefined ? -1 : this.clock - this.recordTime
    confetti(c, w, h, ageOfRecord)
    const scale = h / HEIGHT
    // Keep the jump arc at a consistent visual height after a rotation.
    const pan = Math.max(0, (run.width - w / scale) / 2)
    const sx = w / 2 - clamp(run.x, -pan, pan) * scale,
      sy = h + run.bottom * scale
    c.save()
    c.translate(sx, sy + sin(this.shake * 3) * this.shake)
    c.scale(scale, scale)
    this.shake = Math.max(0, this.shake - dt * 24)
    const { x, y, vy, vx } = run
    const { oval, path } = brush(c)
    if (!reduced && vy > 850) {
      c.save()
      c.globalAlpha = clamp((vy - 850) / 1000, 0, 0.55)
      c.fillStyle = '#fff'
      for (const v of field.slice(0, 32)) {
        const dx = ((v.x - 0.5) * w) / scale
        c.fillRect(
          dx - sx / scale + w / scale / 2,
          HEIGHT * (frac(v.y + t * 1.8) - 1) - run.bottom,
          1.8,
          v.k * 89,
        )
      }
      c.restore()
    }
    const left = -sx / scale
    const right = (w - sx) / scale
    const lineY = -run.previousBest * 10
    const fromTop = HEIGHT + run.bottom + lineY
    const opacity =
      run.previousBest && fromTop < HEIGHT + 55
        ? clamp((fromTop - 40) / 110, 0, 1) * clamp((1.2 - ageOfRecord) * 1.4, 0, 1)
        : 0
    if (opacity > 0) {
      this.flag ??= flagPlacement(run, left, right)
      recordLine(c, left, right, lineY, ageOfRecord, opacity)
    }
    for (const p of run.platforms) {
      const screenY = (run.bottom + HEIGHT - p.y) / HEIGHT
      if (screenY < -0.05 || screenY > 1.12) continue
      c.globalAlpha = clamp((screenY - 0.02) * 7, 0.08, 1)
      ledge(c, p, reduced ? 0 : t, run.time, screenY)
      c.globalAlpha = 1
      const d = y - p.y
      if (d > 0 && d < 155 && solid(p, run.time) && Math.abs(p.x - x) < ledgeWidth(p, run.time) * 0.49) {
        c.globalAlpha = 1 - d / 155
        oval(x, -p.y + 1, 19 - d * 0.06, 3.5, '#5e27146b')
        // Golden landing shadow when the descending feet line up for a perfect hit.
        if (vy < 0 && run.isPerfectLanding(p)) {
          const cap = capHeight(p)
          const surface = d >= cap ? p.y + cap : p.y
          oval(x, -surface, 18 - d * 0.045, 3.6, '#ffea3d', 1.7, '#fffcd8')
        }
        c.globalAlpha = 1
      }
    }
    if (opacity > 0 && this.flag) {
      recordFlag(c, this.flag.side > 0 ? left : right, run.previousBest, this.flag, opacity)
    }
    if (run.boost || run.spring) {
      const size = run.boost ? 155 : 90
      c.save()
      c.translate(x, -y)
      const f = clamp(vy / 300, 0, 1)
      c.scale(1, f)
      for (let i = -2; i <= 2; i++) {
        const dx = i * 7
        const length = size * (1 - Math.abs(i) * 0.19)
        const g = c.createLinearGradient(0, 0, 0, length)
        g.addColorStop(0, i % 2 ? '#fff' : '#fff657')
        g.addColorStop(1, '#fff0')
        c.fillStyle = g
        c.fillRect(dx, -20, 7, length)
        sparkle(c, dx * 2.2, length * frac(t * 4 + i * 0.17), 6, '#fffc98')
      }
      c.restore()
    }
    if (this.rings.length)
      this.rings = this.rings.filter((r) => {
        const f = (t - r.start) / 0.4
        if (f >= 1) return false
        c.save()
        c.globalAlpha = (1 - f) * 0.9
        const size = 16 + 72 * Math.sqrt(f)
        oval(r.x, -r.y, size, size * 0.205, '', 5 * (1 - f), r.color)
        oval(r.x, -r.y, size * 0.79, size * 0.16, '', 2 * (1 - f), '#fff')
        c.restore()
        return true
      })
    if (this.pulls.length)
      this.pulls = this.pulls.filter((p) => {
        const f = (t - p.start) / 0.26
        if (f >= 1) return false
        carrot(
          c,
          p.x + (x - p.x) * f,
          -p.y + (p.y - y - 33) * f - 35 * sin(f * PI),
          34 * (1 - f * 0.6),
          f * 5,
        )
        return true
      })
    if (run.magnet || run.shield || run.flight) equipped(c, run, reduced ? 0 : t)
    for (const p of this.parts) {
      p.age += dt
      if (p.age > p.life) continue
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.vy -= dt * (p.type === 'shard' ? 880 : 230)
      c.save()
      c.translate(p.x, -p.y)
      const k = 1 - p.age / p.life
      c.globalAlpha = k
      const s = p.size * (0.5 + k * 0.5)
      if (p.type === 'dust') oval(0, 0, s, s * 0.73, p.color)
      else if (p.type === 'star') sparkle(c, 0, 0, s, p.color)
      else {
        c.rotate(p.age * 11)
        c.scale(s, s)
        path('M0 -1 L1 0 L0 1 L-1 .2 Z', p.color)
      }
      c.restore()
    }
    this.parts = this.parts.filter((p) => p.age < p.life)
    if (this.combo) {
      const { bonus, count, start } = this.combo
      const age = (t - start) / (bonus ? 0.84 : 0.65)
      if (age < 1) {
        c.save()
        c.font = '1000 24px ui-rounded, system-ui, sans-serif'
        const label = perfect + ' × ' + count
        const half = c.measureText(label).width / 2
        const margin = (half + 23) * scale
        const offsetX = clamp(this.combo.x, (margin - sx) / scale, (w - margin - sx) / scale)
        c.translate(offsetX, -this.combo.y - 40 - age * 34)
        c.globalAlpha = Math.min(1, 4 * (1 - age))
        const size = reduced ? 1 : 0.93 + 0.15 * sin(Math.min(1, age * 3) * PI)
        c.scale(size, size)
        c.rotate(-0.07)
        c.textAlign = 'center'
        c.lineWidth = 6
        c.strokeStyle = '#672d13'
        c.fillStyle = bonus ? '#fff86c' : '#ffed91'
        c.strokeText(label, 0, 0)
        c.fillText(label, 0, 0)
        sparkle(c, -half - 12, -7, 8, '#fffcd1')
        sparkle(c, half + 12, -16, 8, '#fffcd1')
        if (bonus) {
          c.fillStyle = '#fff9ef'
          c.strokeText('+1', -12, 28)
          c.fillText('+1', -12, 28)
          carrot(c, 18, 18, 31)
        }
        c.restore()
      } else this.combo = undefined
    }
    const squash = Math.max(0, 1 - (run.time - run.lastLand) * 9)
    rabbit(
      c,
      x,
      -y + 2,
      80,
      t,
      outfit,
      vy / 850,
      run.face,
      squash,
      (vx / SPEED) * run.face,
      run.boost || run.spring || !!run.flight,
      vy < -910,
    )
    c.restore()
  }
}
