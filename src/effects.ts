import { brush, sparkle, type Pen } from './paint'
import { lightning, type Run, type Ledge, type Power } from './game'

const { sin, cos, PI } = Math
const starPath = 'M0 -41L13 -15L42 -11L21 9L26 39L0 25L-26 39L-21 9L-42 -11L-13 -15Z'

export function powerIcon(c: Pen, power: Power | 'star', x: number, y: number, size: number) {
  c.save()
  c.translate(x, y)
  c.scale(size / 100, size / 100)
  const { path, grad, oval } = brush(c)
  const gold = grad(-38, 30, '#fffede', '#ffed45', '#ffa320')
  if (power === 'magnet') {
    c.rotate(0.44)
    path(
      'M-39 -36H-15V6A15 15 0 0 0 15 6V-36H39V6A39 39 0 0 1 -39 6Z',
      grad(-18, 41, '#ffba79', '#ff4f38', '#cc1824'),
      5,
    )
    path('M-39 -36H-15V-12H-39Z M15 -36H39V-12H15Z', grad(-36, -12, '#fff', '#cbf6ff', '#6798be'), 5)
    path('M-31 -2Q-34 19 -15 28 M23 -28H29 M-31 -28H-25', '', 6, '#fff7cd')
    path('M-4 -47L5 -45L1 -34L10 -35L-7 -13L-3 -27L-12 -26Z', gold, 3)
  } else if (power === 'shield') {
    path('M0 -44Q19 -31 40 -29Q43 26 0 45Q-43 26 -40 -29Q-19 -31 0 -44Z', gold, 5)
    path(
      'M0 -32L29 -21Q31 12 0 33Q-31 12 -29 -21Z',
      grad(-29, 34, '#c5ffff', '#36dfff', '#2272d3'),
      4,
      '#66402d',
    )
    path('M0 -26L23 -18Q24 10 0 27Z', '#1978c9')
    sparkle(c, 0, -1, 15, '#ffffce')
    path('M-21 -14L-10 -19', '', 5, 'white')
  } else if (power === 'balloon') {
    path('M-3 27L-11 41Q0 47 11 41L3 27Z', '#ff5e66', 4)
    path(
      'M0 32C-26 28 -47 -6 -28 -32C-15 -51 17 -51 30 -32C48 -5 23 30 0 32Z',
      grad(-40, 30, '#ffa3bb', '#ff4274', '#d0265c'),
      5,
    )
    c.save()
    c.translate(2, -5)
    c.scale(0.42, 0.42)
    path(starPath, gold, 5, '#da4538')
    c.restore()
    path('M-23 -18Q-21 -26 -12 -30', '', 7, '#fff')
    oval(-23, -8, 3, 4, '#ffe7ef')
  } else if (power === 'jetpack') {
    for (const d of [-1, 1]) {
      c.save()
      c.scale(d, 1)
      path('M8 18L11 41L19 35L22 46Q35 34 33 18Z', gold, 3)
      path('M6 9L2 24H37L33 9Z', grad(9, 24, '#ffffff', '#809bb9'), 4)
      path('M4 10V-16Q3 -32 20 -42Q36 -30 36 -16V10Z', grad(-17, 14, '#ffb85b', '#ff5631', '#bd2430'), 5)
      path('M13 -19L19 -26', '', 5, '#fff9d2')
      c.restore()
    }
    oval(0, -3, 19, 19, grad(-19, 16, '#feffff', '#8aa2d6'), 4)
    oval(0, -3, 11, 11, grad(-14, 7, '#bffffb', '#1099f6'), 3)
    sparkle(c, -4, -8, 5)
  } else {
    path(starPath, gold, 5)
    path('M-26 -6L-11 -9L-4 -23', '', 5, '#fff')
    oval(-8, 4, 2.9, 6, '#663115')
    oval(8, 4, 2.9, 6, '#663115')
  }
  c.restore()
}

export function item(c: Pen, p: Ledge, y: number, t: number) {
  const type = p.power ?? (p.star ? 'star' : undefined)
  if (!type) return
  c.save()
  c.translate(p.x, y - 54 + sin(t * 3 + p.phase) * 4)
  const { oval } = brush(c)
  if (type !== 'star') {
    oval(0, 0, 29, 29, '#ffe66e4f', 1.5, '#fffaad')
    oval(0, 0, 25, 25, '#fffde2d4', 2.5, '#fff')
  } else {
    const tail = c.createLinearGradient(10, 0, 58, -34)
    tail.addColorStop(0, '#fffcb9')
    tail.addColorStop(1, '#a07cfe00')
    for (let i = -1; i <= 1; i++) oval(25 + i * 7, -15 + i * 4, 31, 3, tail, 0, '', -0.58)
  }
  c.rotate(0.11 * sin(t * 2 + p.phase))
  powerIcon(c, type, 0, 0, 44)
  for (const d of [-1, 1]) sparkle(c, d * 23, -d * 18, 5 + sin(t * 5 + d) * 2, '#fffbd3')
  c.restore()
}

export function equipped(c: Pen, run: Run, t: number) {
  c.save()
  c.translate(run.x, -run.y)
  const { path, oval, grad } = brush(c)
  if (run.shield) {
    oval(0, -38, 54, 54, grad(-92, 15, '#b6fffca1', '#76eeff21', '#37b6ff92'), 4, '#5ecbff')
    oval(0, -38, 52, 52, '', 2.5, '#e9ffff')
    path('M-42 -55Q-38 -69 -26 -74', '', 5, '#fff')
    sparkle(c, 41, -10, 7)
  }
  if (run.magnet) {
    for (let i = 0; i < 3; i++) {
      const angle = (i * PI * 2) / 3 + t * 3
      c.save()
      c.translate(0, -35)
      c.rotate(angle)
      path('M53 -36Q70 -15 62 16', '', 3, '#ffe8a8')
      sparkle(c, 62, 16, 5, '#ffeb4e')
      c.restore()
    }
  }
  c.scale(run.face, 1)
  if (run.flight === 'balloon') {
    c.translate(-8 * sin(3 * t), 0)
    path('M-13 -26Q-43 -57 -20 -101', '', 3, '#632f12')
    path('M-13 -26Q-43 -57 -20 -101', '', 1.5, '#ffe7a1')
    powerIcon(c, 'balloon', -20, -124, 64)
  } else if (run.flight === 'jetpack') {
    c.translate(-16, -20)
    c.save()
    c.scale(1, 1 + 0.15 * sin(36 * t))
    path('M-13 4Q-19 28 0 85Q18 25 13 4Z', grad(9, 78, '#fff', '#ffc02e', '#fe4d13aa'))
    path('M-6 12Q-9 23 0 60Q9 19 6 12Z', '#fffcb1')
    c.restore()
    powerIcon(c, 'jetpack', 0, 0, 50)
  }
  c.restore()
}

// Draw themed platforms in the same local space as the grass tops.
export function surface(c: Pen, p: Ledge, w: number, y: number, t: number, clock: number) {
  c.save()
  c.translate(p.x, y)
  c.scale(w / 140, w / 140)
  const { path, oval, grad } = brush(c)
  if (p.kind === 'cloud') {
    const on = lightning(clock)
    path(
      'M-67 1 Q-76 -10 -56 -15 Q-41 -38 -20 -24 Q-2 -43 20 -23 Q42 -33 54 -13 Q80 -9 65 6 Q53 19 33 15 Q12 30 -4 17 Q-31 28 -46 14 Q-68 15 -67 1Z',
      grad(-22, 20, '#fff', '#e0f9ff', on ? '#ffe457' : '#859df8'),
      3,
      '#485396',
    )
    path('M-60 0H60', '', 4, on ? '#fff359' : '#9dc7ef')
    path('M2 -24L-15 2H-3L-8 18L15 -7H4L11 -24Z', on ? '#fff56c' : '#abbaff', 2.5, on ? '#cf741f' : '#5261bb')
  } else if (p.world === 'frost') {
    path(
      'M-66 1L-60 14L-37 18L-29 36L-20 19L17 22L23 40L32 19L54 15L68 1Z',
      grad(3, 37, '#78cbff', '#c9fcff', '#6998ff'),
      2.8,
      '#3b66ac',
    )
    path('M-63 7L-31 14L-16 4L15 17L37 5L53 10 M-29 16L-29 29', '', 3, '#ceffff')
    path(
      'M-70 3Q-71 -6 -52 -9Q-30 -15 -15 -9Q0 -14 18 -9Q42 -14 51 -8Q68 -9 70 2Q63 7 36 4Q31 18 24 6L-46 4Q-60 15 -70 3Z',
      grad(-11, 8, '#fff', '#f7fdff', '#a8e9ff'),
      2.5,
      '#5299db',
    )
    sparkle(c, -43, -8, 6 + sin(t * 3 + p.phase) * 2)
  } else if (p.world === 'ruins') {
    path(
      'M-63 2L-57 20L-30 21L-22 28L24 28L28 19L56 18L62 2Z',
      grad(2, 26, '#a96959', '#f4ad74', '#94524e'),
      3,
    )
    path('M-47 7L-43 20 M40 7L32 20 M-17 7L-10 24 M20 7L13 23', '', 2.5, '#844537')
    path('M-70 -4L-55 -10L52 -10L70 -4L66 7L-65 7Z', grad(-9, 9, '#fff9d3', '#ffe5a7', '#ffa556'), 3)
    path('M-64 -3H64', '', 3, '#fffadd')
    path('M0 -8L10 3L0 14L-10 3Z', '#44ffe9', 2.5)
  } else if (p.world === 'cosmos') {
    for (const d of [-1, 1]) {
      c.save()
      c.translate(d * 42, 8)
      c.rotate(t * 0.8 * d + p.phase)
      path(
        'M-23 0L-15 -14L0 -17L19 -9L21 8L6 19L-7 18Z',
        grad(-18, 16, '#deaaec', '#7564bc', '#484c87'),
        3,
        '#2c2358',
      )
      oval(-8, 5, 6, 4, '#504b8e')
      oval(5, -6, 4, 5, '#5b569b')
      c.restore()
    }
    path(
      'M-69 0L-52 -9L44 -10L69 0L52 12L27 13L9 30L-28 22L-40 13L-53 13Z',
      grad(-12, 28, '#72deff', '#b983e9', '#615696'),
      3,
      '#352967',
    )
    path('M-63 -1Q0 -10 64 0', '', 4, '#befffe')
    oval(3, 12, 8, 5, '#74549c')
    oval(-17, 10, 5, 3, '#7955a0')
    sparkle(c, 36, -4, 6, '#71fff1')
  } else if (p.world === 'aurora') {
    oval(0, -1, 71, 7, '#55ffff66', 2, '#8df3ff')
    path('M-66 0Q0 -6 66 0', '', 4, '#b5ffec')
    sparkle(c, -51, -5, 6 + sin(t * 3) * 2)
  }
  if (p.kind === 'vine') {
    for (const d of [-1, 1]) {
      c.save()
      c.scale(d, 1)
      path('M64 -3C69 27 25 52 23 29Q26 16 36 26 M52 20Q63 38 52 51', '', 5, '#307342')
      path('M56 33Q79 35 64 52Q50 42 56 33Z', '#92d82a', 2, '#22602c')
      c.restore()
    }
  }
  if (p.kind === 'portal') {
    oval(0, -35, 28, 40, grad(-74, 5, '#fff9b5', '#754fda', '#b471ec'), 5, '#ffffbb')
    oval(0, -35, 24, 36, '', 3, '#ffe040')
    for (let i = 0; i < 7; i++) {
      const a = (i * 2 * PI) / 7 + 1.9 * t
      sparkle(c, 26 * cos(a), -35 + 38 * sin(a), 5, '#fffde1')
    }
    path('M-10 -23L0 -33L10 -23M-10 -40L0 -50L10 -40', '', 5, '#fff')
  }
  if (p.kind === 'wind') {
    for (const d of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const f = (t * 1.4 + i / 3) % 1
        c.save()
        c.globalAlpha *= 1 - f
        c.translate(d * 48, -8 - 58 * f)
        path('M-8 0L0 -7L8 0', '', 6, '#cd4975')
        path('M-8 0L0 -7L8 0', '', 3, '#fff7ed')
        c.restore()
      }
    }
  }
  c.restore()
}
