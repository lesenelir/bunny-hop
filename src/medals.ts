import { brush, carrot, sparkle, type Pen } from './paint'
import type { Medal } from './progress'

// Ribbon and beveled metal are shared. Each achievement has its own enamel.
export function drawMedal(c: Pen, medal: Medal) {
  c.save()
  c.clearRect(0, 0, c.canvas.width, c.canvas.height)
  c.scale(c.canvas.width / 108, c.canvas.height / 108)
  c.translate(54, 46)
  const { oval, path, grad } = brush(c)
  const { color, id } = medal
  for (const d of [-1, 1]) {
    c.save()
    c.scale(d, 1)
    path('M4 29L26 16L41 53L24 49L14 59Z', grad(24, 56, '#771c2d', '#ff5952'), 3)
    path('M16 35L30 48', '', 3, '#ffb550')
    c.restore()
  }
  oval(0, 2, 42, 42, '#df741b', 3.8)
  oval(0, -1, 42, 42, grad(-44, 42, '#ffffcd', '#ffda39', '#f69a11', '#ffe267'), 3.5)
  oval(0, -1, 33, 33, grad(-33, 32, '#ffffff', color, color), 3, '#9b4a12')
  path('M-29 -23Q-21 -35 -5 -37', '', 4, '#fff')
  c.translate(0, -1)
  const gold = grad(-24, 24, '#fffce2', '#ffe359', '#ff962b')
  if (id === 'hopper') {
    oval(-9, -9, 7, 15, '#fffefa', 3, undefined, -0.28)
    oval(9, -9, 7, 15, '#fffefa', 3, undefined, 0.28)
    oval(0, 7, 21, 15, '#fffefa', 3)
    for (const d of [-1, 1]) oval(d * 9, 7, 2.6, 4, '#642718')
    oval(0, 12, 3, 2, '#fd9280')
  } else if (id === 'petals') {
    for (let i = 0; i < 5; i++) {
      path('M0 -2Q-19 -25 -5 -26L0 -22L5 -26Q19 -25 0 -2', '#fff0f0', 2.5, '#a32e49')
      c.rotate(Math.PI * 0.4)
    }
    oval(0, 0, 7, 7, gold, 2.5)
  } else if (id === 'farmer' || id === 'harvest') {
    if (id === 'harvest') carrot(c, 10, 3, 49, -0.24)
    carrot(c, id === 'harvest' ? -7 : 0, 0, 54, 0.55)
  } else if (id === 'explorer') {
    oval(0, 0, 24, 24, '#fdfcec', 3)
    path('M-17 17L-6 -6L17 -17L6 6Z', '#ec4537', 3)
    path('M-12 12L-6 -3L3 6Z', '#2ba9f2')
    oval(0, 0, 3.7, 3.7, '#ffdf39', 2)
  } else if (id === 'winter') {
    for (let i = 0; i < 6; i++) {
      path('M0 0V-24M-7 -18L0 -12L7 -18', '', 4, '#fff')
      c.rotate(Math.PI / 3)
    }
  } else if (id === 'sunrise') {
    for (let i = 0; i < 8; i++) {
      path('M0 -19V-24', '', 5, '#fff')
      c.rotate(Math.PI / 4)
    }
    oval(0, 0, 14, 14, gold, 3)
  } else if (id === 'orbit') {
    oval(0, 0, 18, 18, grad(-19, 15, '#fff2aa', '#ff9488'), 3)
    path('M-19 1C-47 29 36 1 17 -12', '', 4, '#ffef8f')
    sparkle(c, 18, -18, 5)
  } else if (id === 'comet') {
    path('M3 -25L-20 4H-5L-10 25L21 -7H5L14 -25Z', gold, 3)
  } else if (id === 'week') {
    path('M-20 14L-24 -14L-10 -6L0 -21L11 -6L24 -14L20 14Z', gold, 3)
    oval(0, 4, 5, 5, '#ff656a', 2)
  } else {
    path('M0 -26L8 -9L26 -6L13 6L16 24L0 15L-16 24L-13 6L-26 -6L-8 -9Z', gold, 3)
    if (id === 'ace') sparkle(c, 0, 0, 10)
  }
  sparkle(c, 31, -25, 9, '#fffde4')
  c.restore()
}
