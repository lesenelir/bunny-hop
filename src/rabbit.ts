import { brush, ink, sparkle, type Pen } from './paint'

import { outfits } from './progress'

const snow = '#fffef6'
const apricot = '#ffc7a0'
const pink = '#ff9883'
const sin = Math.sin
function adorn(c: Pen, id: number, time: number) {
  const { path, oval, grad } = brush(c)
  if (id === 1) {
    c.rotate(0.12 * sin(time * 4))
    path('M0 2 Q-5 -15 0 -25', '', 6)
    path('M0 -19 Q-34 -15 -32 -42 Q-1 -43 0 -19Z', grad(-42, -15, '#caff38', '#52bc25'), 4)
    path('M0 -19 Q0 -53 32 -49 Q35 -19 0 -19Z', grad(-49, -19, '#dfff3c', '#65c833'), 4)
    path('M-20 -33 L-7 -25 M7 -26 L18 -38', '', 3, '#459921')
  } else if (id === 2) {
    c.translate(-32, 2)
    c.rotate(-0.42)
    for (let i = 0; i < 2; i++) {
      c.scale(-1, 1)
      path('M2 -3 Q34 -39 32 -6 L32 6 Q32 38 2 4Z', grad(-18, 17, '#ffafc7', '#ff4275'), 4)
      path('M4 0 L19 -4 L15 4Z', '#cb2c59')
      oval(24, -10, 3, 5, snow)
    }
    oval(0, 0, 10, 11, '#ffb3c3', 4)
  } else if (id === 3) {
    c.translate(4, 16)
    path('M-52 2 Q-8 -22 47 1', '', 15)
    path('M-52 2 Q-8 -22 47 1', '', 8, '#c0884f')
    for (const dir of [-1, 1]) {
      c.save()
      c.translate(22 * dir, -7)
      c.rotate(0.22 * dir)
      oval(0, 0, 21, 18, '#ffbc4b', 4)
      oval(0, 0, 16, 13, grad(-13, 13, '#22509a', '#2ab7de'), 3)
      path('M-11 3 L-2 -8 M-5 8 L6 -6', '', 4, snow)
      c.restore()
    }
  } else if (id === 4) {
    c.rotate(0.12)
    path(
      'M-24 1 L-31 -31 L-13 -22 L-2 -42 L12 -23 L31 -31 L24 1 Q0 6 -24 1Z',
      grad(-38, 0, '#ffff6c', '#ffc014', '#ff931e'),
      4,
    )
    path('M-2 -24 L5 -16 L-2 -8 L-9 -16 Z', '#ff5651', 2)
    for (const d of [-1, 0, 1]) oval(d * 30, d === 0 ? -41 : -31, 5, 5, '#fff442', 3)
    sparkle(c, 16, -9, 6)
  } else if (id === 5) {
    c.rotate(-0.23)
    oval(0, 0, 52, 11, grad(-8, 10, '#9f7bff', '#5343bc'), 4)
    path('M-33 -4 Q-16 -72 34 -58 Q12 -42 31 -4 Q4 4 -33 -4Z', grad(-60, 0, '#ba90ff', '#5231bf'), 4)
    path('M-28 -17 Q2 -9 26 -17 L31 -6 Q0 5 -32 -6Z', '#ffb01c', 3)
    sparkle(c, 3, -31, 10, '#fff780')
    sparkle(c, 36, -57, 10, '#ffe947')
  } else if (id === 6) {
    // Strawberry beret with a leafy crown.
    c.rotate(-0.12)
    path('M-53 15Q-58 -30 -6 -35Q47 -38 54 14Q3 3 -53 15Z', grad(-33, 14, '#ffada3', '#fb4961', '#cf1540'), 5)
    for (const i of [-2, -1, 0, 1, 2]) {
      oval(i * 18, -3 - (i % 2) * 4, 2.6, 4.3, '#fff29f', 0.9, '#bb3c21', i * 0.2)
    }
    path('M-4 -30Q-13 -38 -3 -49', '', 6, '#3d7329')
    path(
      'M-3 -35Q16 -48 31 -34L13 -28L22 -19Q7 -18 -3 -26Q-22 -14 -32 -21L-19 -31L-28 -37Q-15 -44 -3 -35Z',
      grad(-41, -19, '#c3f339', '#359c41'),
      3,
    )
    path('M-44 -6Q-41 -17 -31 -18', '', 5, '#ffdcc7')
  } else if (id === 7) {
    // Honeybee hood and springy antennae.
    for (const d of [-1, 1]) {
      c.save()
      c.scale(d, 1)
      c.rotate(sin(time * 4) * 0.075)
      path('M17 -16 Q18 -48 38 -52', '', 5)
      oval(39, -52, 8, 8, '#ffcc3e', 4)
      oval(36, -55, 2, 2, '#fff')
      oval(46, -17, 12, 22, '#c3faff', 3, ink, 0.68)
      c.restore()
    }
    path('M-60 31Q-60 -37 0 -35Q60 -36 61 31Q9 3 -60 31Z', grad(-31, 26, '#fff56c', '#ffb21b'), 5)
    path(
      'M-30 -29L-17 -33Q-34 -5 -29 21L-42 24Q-47 -4 -30 -29 M30 -29L17 -33Q34 -5 29 21L42 24Q47 -4 30 -29',
      ink,
    )
    path('M-9 -23Q0 -28 10 -21', '', 5, '#fffcdf')
  } else if (id === 8) {
    for (const d of [-1, 1]) {
      c.save()
      c.scale(d, 1)
      path('M22 -11Q42 -23 36 -56L48 -42L62 -50Q61 -24 38 -5Z', grad(-51, -7, '#fff8aa', '#ffaf3b'), 4)
      path('M44 8L77 -9L71 13L80 20L57 37Z', grad(-8, 36, '#a4f83e', '#28a884'), 4)
      c.restore()
    }
    path(
      'M-61 31Q-61 -22 -35 -19Q-23 -32 -5 -25L0 -40L13 -25Q59 -26 62 31Q7 9 -61 31Z',
      grad(-24, 31, '#b1ffb9', '#36e4c5', '#009d84'),
      4.8,
    )
    for (const d of [-1, 1]) {
      oval(34 * d, 2, 6, 7, ink)
      oval(34 * d - 1, 0, 2, 2, snow)
    }
    path('M-18 19L-15 29L-8 18M11 18L15 29L20 19', snow, 3)
    path('M0 -12L10 0L0 12L-10 0Z', '#ffb840', 3)
  } else if (id === 9) {
    // Sunrise cap.
    path('M-52 20Q-58 -33 4 -33Q53 -32 57 18Z', grad(-28, 16, '#ffad66', '#f5482a'), 5)
    path('M-27 13Q-27 -29 2 -33Q32 -30 32 15Z', snow, 3)
    oval(3, -6, 12, 12, '#ffbd24', 2.5, '#eb5f22')
    oval(3, -33, 9, 5, '#ff452e', 3)
    path('M-55 12Q-3 4 53 11Q96 22 69 30Q-6 16 -55 24Z', grad(9, 28, '#ffb141', '#ef3b20'), 4)
    path('M1 13L35 14', '', 3, '#fff6c5')
  } else if (id === 10) {
    path('M-56 9Q-49 -43 -4 -43Q47 -42 56 12Z', grad(-42, 10, '#b1ffff', '#278bff', '#1866ce'), 5)
    path('M-39 -13L-27 -24L-15 -13L-3 -24L9 -13L21 -24L33 -13', '', 5, snow)
    oval(-4, -50, 15, 15, '#fff9e3', 4)
    path('M-54 5Q0 -5 54 5Q67 7 60 28Q0 16 -58 28Q-66 12 -54 5Z', grad(1, 23, snow, '#bfefff'), 4)
    for (const d of [-1, 1]) {
      oval(d * 57, 42, 15, 21, '#2372dc', 4)
      oval(d * 59, 41, 10, 14, '#8ff3ff', 2.5)
    }
  } else if (id === 11) {
    oval(3, 50, 78, 69, '#92dfff20', 13, '#362459')
    oval(3, 50, 78, 69, '', 6, '#c0faff')
    path('M-60 30Q-31 -24 23 -7', '', 7, '#ffffffbe')
    for (const d of [-1, 1]) {
      oval(d * 75 + 3, 59, 14, 23, grad(39, 75, '#f3fcff', '#9d9be8'), 4)
      oval(d * 75 + 3, 60, 8, 13, '#3d41b9', 2.5)
    }
    path('M-49 103Q0 125 55 100L41 119Q0 133 -38 120Z', '#e2ecff', 4)
    sparkle(c, 53, 6, 13, '#ffef65')
  }
}

// Articulated ears, paws and scarf share a local coordinate system, with
// the origin at the landing point. The scarf responds to vertical velocity.
export function rabbit(
  c: Pen,
  x: number,
  y: number,
  h: number,
  time: number,
  outfit: number,
  velocity = 0,
  facing = 1,
  squish = 0,
  lean = 0,
  excited = false,
  falling = false,
) {
  const { path, oval, grad, shape } = brush(c)
  const scarf = outfits[outfit].scarf
  const flap = sin(time * 7)
  const travel = Math.min(1, Math.max(-1, velocity))
  const bob = flap * 1.7
  c.save()
  c.translate(x, y)
  c.scale((h / 222) * facing * (1 + squish * 0.12), (h / 222) * (1 - squish * 0.17))
  c.rotate(lean * 0.115)
  c.translate(0, -3)

  // Two fluttering scarf tails.
  for (let i = 1; i >= 0; i--) {
    c.save()
    c.translate(-23, -58)
    c.rotate(-0.09 + travel * -0.32 + flap * 0.08 - i * 0.41)
    const p = new Path2D()
    const a = sin(time * 9 + i) * 10
    const b = sin(time * 9 - 1.8 + i) * 13
    const len = i === 0 ? 113 : 87
    p.moveTo(1, -9)
    p.bezierCurveTo(-37, -15 + a, -54, -36 + b, -len, -23 + b)
    p.lineTo(-len + 14, -8 + b)
    p.lineTo(-len + 5, 6 + b)
    p.bezierCurveTo(-63, -8 + b, -43, 11 + a, 3, 10)
    p.closePath()
    shape(p, i ? scarf[2] : grad(-25, 6, ...scarf), 5, ink)
    if (!i) {
      c.beginPath()
      c.moveTo(-51, -11 + a * 0.3 + b * 0.65)
      c.quadraticCurveTo(-76, -23 + b, -94, -18 + b)
      c.lineWidth = 4
      c.strokeStyle = scarf[0]
      c.stroke()
    }
    c.restore()
  }
  const fur = grad(-65, -4, '#ffe6c7', snow, '#ffdeb9')
  oval(-38, -26, 17, 16, fur, 5)
  oval(-41, -31, 8, 7, snow)
  oval(-2, -35, 38, 32, fur, 5)

  // Kicking hind feet with pink toe pads.
  for (const d of [-1, 1]) {
    c.save()
    c.translate(d * 26 - 1, -13 - d * travel * 6 + Math.abs(lean) * d * 3)
    c.rotate(d * 0.44 - travel * 0.16)
    oval(0, 0, 15.6, 13.5, grad(-10, 11, snow, '#ffe6c9'), 5)
    if (d > 0 && !squish) {
      oval(2, 1, 6.2, 5.3, '#ffa695')
      for (let i = -1; i <= 1; i++) oval(i * 5 + 1, -6 + Math.abs(i) * 1.5, 1.7, 1.9, pink)
    }
    c.restore()
  }
  // Paws and collar.
  for (const d of [-1, 1]) {
    c.save()
    c.translate(d * 24, -48)
    c.rotate((travel * 0.46 + 0.12 * flap + d * 0.33 - 0.25) * d)
    c.scale(d, 1)
    path('M0 -7 C18 -11 29 -29 37 -14 C47 6 15 22 2 12', grad(-18, 13, snow, snow, apricot), 5)
    c.restore()
  }
  path('M-43 -66 C-48 -47 -19 -43 7 -41 Q44 -40 42 -64Z', grad(-64, -41, ...scarf), 5)
  oval(-39, -56, 12, 13, scarf[1], 4)
  oval(13, -45, 8, 8, '#ffa719', 3)
  oval(11, -48, 4, 3, '#fff7a5')

  c.translate(0, bob)
  c.rotate(-0.075 + 0.035 * sin(time * 3.4) - travel * 0.05)
  for (const d of [-1, 1]) {
    c.save()
    c.translate(d * 26, -134)
    c.rotate(d * 0.14 - 0.19 + d * 0.04 * flap - travel * 0.23 - lean * 0.3)
    if (d < 0) {
      c.rotate(-0.06 + sin(time * 6 + 0.2) * 0.1)
      path('M-13 0 C-26 -27 -36 -65 -22 -76 C-6 -91 15 -69 17 -3Z', grad(-52, -8, snow, '#fff3df'), 5.5)
      path('M-8 -6 C-15 -23 -25 -64 -16 -65 C-5 -67 7 -31 7 -6Z', grad(-64, -10, '#fb826c', '#ffb6a1'))
    } else {
      path('M-18 -2 C-24 -55 -11 -93 9 -92 C31 -92 31 -50 11 3Z', grad(-60, -8, snow, '#ffedd3'), 5.5)
      path('M-10 -6 C-12 -32 -6 -76 8 -76 C19 -76 15 -42 4 -6Z', grad(-71, -14, '#ff8165', '#ffb9a6'))
    }
    c.restore()
  }
  const head =
    'M-55 -112 C-54 -143 -22 -155 6 -154 C40 -153 57 -136 60 -109 C80 -69 44 -53 6 -53 C-42 -51 -79 -68 -55 -112Z'
  path(head, grad(-119, -54, snow, snow, '#ffe5cc'), 5.6)
  path('M-54 -85 Q-39 -62 7 -62 Q44 -61 60 -86 Q54 -57 5 -56 Q-44 -56 -54 -85', '#ffddbd')
  path('M-43 -133 Q-30 -151 -5 -148', '', 6, '#fff')
  // Peach cheeks and eyes.
  for (const d of [-1, 1]) {
    const ex = 9 + d * 29
    oval(7 + d * 40, -84, 11.7, 7.1, '#ffaca0')
    oval(5 + d * 40, -85, 4, 2, '#ffdad0')
    if (excited) {
      path(d === 1 ? 'M30 -96 Q38 -111 46 -96' : 'M-29 -96 Q-21 -111 -13 -96', '', 5.2)
    } else if (time % 4.6 > 4.44 && !falling) {
      path(d === 1 ? 'M31 -99 Q38 -91 45 -99' : 'M-28 -99 Q-21 -91 -14 -99', '', 4.2)
    } else {
      oval(ex, -99, 8.4, 11.9, grad(-108, -89, '#2f1814', '#542919', '#904723'), 1.8, '#341911')
      oval(ex - 2.4, -104, 3.4, 3.8, 'white')
      oval(ex + 2.6, -94, 1.6, 1.6, '#ffde96')
    }
  }
  if (falling) oval(10, -82, 6, 7, ink)
  else {
    path('M-2 -89 Q10 -84 23 -90 C21 -68 1 -68 -2 -89Z', '#782b25', 3.8)
    path('M3 -80 Q10 -86 18 -81 Q11 -70 3 -80', '#ff8c89')
  }
  path('M6 -97 Q10 -99 14 -97 Q10 -91 6 -97', ink, 1.7)
  c.translate(-1, -151)
  adorn(c, outfit, time)
  c.restore()
}
