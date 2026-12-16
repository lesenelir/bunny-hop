export type Pen = CanvasRenderingContext2D
const cache = new Map<string, Path2D>()
export const ink = '#502918'
export type Paint = string | CanvasGradient
export function brush(c: Pen, outline = ink) {
  c.lineJoin = 'round'
  c.lineCap = 'round'
  function shape(p: Path2D, fill: Paint, line: number, edge: string) {
    if (fill) {
      c.fillStyle = fill
      c.fill(p)
    }
    if (line) {
      c.lineWidth = line
      c.strokeStyle = edge
      c.stroke(p)
    }
  }
  function path(d: string, fill: Paint, line = 0, edge = outline) {
    let p = cache.get(d)
    if (!p) {
      p = new Path2D(d)
      cache.set(d, p)
    }
    shape(p, fill, line, edge)
  }
  function oval(
    x: number,
    y: number,
    rx: number,
    ry: number,
    fill: Paint,
    line = 0,
    edge = outline,
    rad = 0,
  ) {
    const p = new Path2D()
    p.ellipse(x, y, rx, ry, rad, 0, 2 * Math.PI)
    shape(p, fill, line, edge)
  }
  function grad(y1: number, y2: number, ...colors: string[]) {
    const g = c.createLinearGradient(0, y1, 0, y2)
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
    return g
  }
  return { path, oval, grad, shape }
}

export function sparkle(c: Pen, x: number, y: number, size: number, color = '#fff') {
  c.save()
  c.translate(x, y)
  c.scale(size / 10, size / 10)
  brush(c).path('M0 -13 Q1 -2 10 0 Q1 1 0 13 Q-1 1 -10 0 Q-1 -2 0 -13', color)
  c.restore()
}

export function carrot(c: Pen, x: number, y: number, size: number, angle = 0.7) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(size / 100, size / 100)
  const { path, oval, grad } = brush(c, '#723610')
  path(
    'M-6 -12 C-34 -18 -37 -50 -13 -35 Q-12 -52 0 -52 Q14 -51 11 -32 C36 -50 36 -21 6 -13Z',
    grad(-49, -14, '#ddff41', '#72cf21', '#2d921d'),
    4.6,
    '#375420',
  )
  path('M-3 -16 L-15 -28 M0 -20 L2 -38 M6 -17 L18 -27', '', 3, '#499316')
  oval(-5, -42, 2.8, 5, '#f8ff9e', 0, ink, 0.4)
  path(
    'M-24 -5 C-25 -29 23 -30 24 -7 Q24 11 6 46 Q0 56 -8 45 Q-23 18 -24 -5Z',
    grad(-22, 48, '#ffde4c', '#ff9721', '#ff6917'),
    4.8,
  )
  path('M8 -19 Q31 -17 17 12 L6 39 Q-1 54 -9 37 Q5 40 12 1 Q14 -16 8 -19', '#ef5312')
  path('M-21 -2 L-7 1 M20 9 L11 11 M-13 25 L-4 25', '', 4, '#d04d10')
  path('M-15 -10 Q-12 -15 -5 -15', '', 5.8, '#fff9b8')
  oval(-14, 8, 2.6, 4, '#fff9b8')
  c.restore()
}

export function mushroom(c: Pen, x: number, y: number, w: number) {
  c.save()
  c.translate(x, y)
  c.scale(w / 100, w / 100)
  const { path, oval, grad } = brush(c)
  oval(0, -4, 38, 7, '#44361255')
  path(
    'M-23 -36 Q-14 -21 -24 -12 C-32 5 30 5 24 -12 Q16 -26 24 -36Z',
    grad(-30, -5, '#bc6240', '#ffdc90', '#fff1c7'),
    4,
  )
  path(
    'M-49 -31 C-49 -50 -29 -76 0 -76 C29 -76 49 -51 49 -31 C49 -13 -49 -13 -49 -31Z',
    grad(-74, -19, '#ff9972', '#ff3d2b', '#c81827'),
    4,
  )
  oval(0, -54, 14, 13, '#fff8e7')
  oval(-32, -42, 8, 12, '#fff8e7', 0, ink, 0.52)
  oval(32, -42, 8, 12, '#ffe6cb', 0, ink, -0.52)
  path('M-27 -60 Q-21 -66 -14 -67', '', 4, '#fff')
  path('M-41 -29 Q-4 -23 42 -29', '', 4, '#a1192f')
  c.restore()
}
