import { brush, ink, sparkle, type Pen } from './paint'

export const outfits = [
  { name: 'classic', cost: 0, scarf: ['#ff6651', '#f33124', '#ac1f28'] },
  { name: 'sprout', cost: 5, scarf: ['#b7ef3f', '#6bc733', '#278135'] },
  { name: 'peach', cost: 15, scarf: ['#ff96c4', '#fc5691', '#bb2264'] },
  { name: 'pilot', cost: 32, scarf: ['#68edff', '#26b8e9', '#1661bd'] },
  { name: 'prince', cost: 60, scarf: ['#ff675c', '#de263c', '#791a3c'] },
  { name: 'wizard', cost: 100, scarf: ['#c992ff', '#8b5ff5', '#4825aa'] },
] as const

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
