'use client'

import { useEffect, useRef } from 'react'

// The only colours that reach the screen. Everything is dithered down to these.
const PALETTE = [
  '#06130f', '#0a2b23', '#0d493c', '#14644f', '#218663', '#58a765', '#a1c87b', '#dae7a3',
  '#0e5b5a', '#2d9888', '#87ccb8', '#d4f1e2', '#ffffff', '#291c10', '#3b3a22', '#6a4825',
  '#a77839', '#dab16b', '#fbcb9f', '#fff1cc', '#b6320b', '#f15a15', '#f7965a',
]

type Ctx = CanvasRenderingContext2D
type Point = [x: number, y: number]

const { PI, sin, cos, hypot, atan2, min, max } = Math
const TAU = PI * 2
const clamp = (v: number, lo: number, hi: number) => max(lo, min(hi, v))
const range = (n: number) => Array.from({ length: n }, (_, i) => i)

// Seeded, so the pond is the same on every visit and every resize.
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let n = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    n = (n + Math.imul(n ^ (n >>> 7), 61 | n)) ^ n
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296
  }
}

const canvasOf = (width: number, height: number) => {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}

/* ---------------------------------- Garden ---------------------------------- */

// How the shader treats each spot: red is water, green falls, blue sways.
const WATER = '#f00'
const FALL = '#0f0'
const LEAF = '#00f'
const ROCK = '#000'

type Garden = {
  scene: HTMLCanvasElement
  zones: HTMLCanvasElement
  // Where the waterfall lands, and the paths its water takes there: `u` across the streams, `v` along them.
  impact: Point
  strand: (u: number, v: number) => Point
}

// Paints the still parts once: the water, its shade, the banks, rocks and leaves.
function paintGarden(W: number, H: number, scale: number, k: number): Garden {
  const scene = canvasOf(Math.ceil(W * scale), Math.ceil(H * scale))
  const zones = canvasOf(scene.width, scene.height)
  const ctx = scene.getContext('2d')!
  const zone = zones.getContext('2d')!
  const random = seeded(11)
  const near = (v: number, by: number) => v + (random() - 0.5) * 2 * by
  const pick = <T,>(list: T[]) => list[Math.floor(random() * list.length)]
  for (const c of [ctx, zone]) {
    c.setTransform(scale, 0, 0, scale, 0, 0)
    c.lineCap = c.lineJoin = 'round'
  }

  const fill = (path: Path2D, colour: string, kind?: string) => {
    ctx.fillStyle = colour
    ctx.fill(path)
    if (!kind) return
    zone.fillStyle = kind
    zone.fill(path)
  }
  const line = (points: Point[], width: number, colour: string, kind?: string) => {
    const path = new Path2D()
    points.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)))
    for (const [c, stroke] of [[ctx, colour], [zone, kind]] as const) {
      if (!stroke) continue
      c.lineWidth = width
      c.strokeStyle = stroke
      c.stroke(path)
    }
  }

  // Taller ponds show more bank above the waterfall.
  const lift = clamp((H - 606 * k) * 0.35, 38 * k, 130 * k)
  const top = lift - 4 * k
  const cy = (top + H + 280 * k) / 2
  const shore = (a: number, reach = 1): Point => {
    const wobble = 1 + 0.025 * sin(a * 5 + 1) + 0.018 * sin(a * 11)
    const bend = (v: number) => Math.sign(v) * Math.abs(v) ** 0.8
    return [
      W / 2 + bend(cos(a)) * (W / 2 - 22 * k) * wobble * reach,
      cy + bend(sin(a)) * (cy - top) * wobble * reach,
    ]
  }
  const pond = new Path2D()
  for (const i of range(160)) pond.lineTo(...shore((i / 160) * TAU))
  pond.closePath()

  ctx.fillStyle = '#0a3024'
  ctx.fillRect(0, 0, W, H)
  zone.fillStyle = ROCK
  zone.fillRect(0, 0, W, H)
  fill(pond, '#57b6a0', WATER)

  // Broad, soft patches keep the open water from looking flat.
  ctx.save()
  ctx.clip(pond)
  for (let i = 0; i < 90; i++) {
    const patch = new Path2D()
    patch.ellipse(random() * W, random() * H, near(90, 50) * k, near(26, 14) * k, near(0, 0.3), 0, TAU)
    fill(patch, pick(['#8fdcc426', '#3fa0882a', '#5fb87a1c']))
  }
  // Deeper toward the bank: strokes piled up along the shore.
  ctx.strokeStyle = '#073f38'
  ctx.globalAlpha = 0.15
  for (let i = 1; i <= 10; i++) {
    ctx.lineWidth = i * 29 * k
    ctx.stroke(pond)
  }
  ctx.globalAlpha = 1
  ctx.restore()

  // A twig of pointed leaves, the brush for every plant and for its shade.
  const twig = (x: number, y: number, angle: number, size: number, colour: string, kind?: string) => {
    const path = new Path2D()
    for (let i = 0; i < 7; i++) {
      const along = (i / 7) * size * 0.75
      const a = angle + (i === 6 ? 0 : i % 2 ? 0.85 : -0.85) + near(0, 0.25)
      const bx = x + cos(angle) * along
      const by = y + sin(angle) * along * 0.8
      const length = size * near(0.48, 0.1)
      const tx = bx + cos(a) * length
      const ty = by + sin(a) * length * 0.8
      const fat = length * 0.3
      const mx = (bx + tx) / 2
      const my = (by + ty) / 2
      path.moveTo(bx, by)
      path.quadraticCurveTo(mx - sin(a) * fat, my + cos(a) * fat, tx, ty)
      path.quadraticCurveTo(mx + sin(a) * fat, my - cos(a) * fat, bx, by)
    }
    fill(path, colour, kind)
  }

  // Shade the trees throw on the water: boughs reaching in from the bank, feathered with leaves.
  ctx.save()
  ctx.clip(pond)
  for (let i = 0; i < 78; i++) {
    const a = (i / 78) * TAU + near(0, 0.06)
    // The front edge is open to the sun.
    if (sin(a) > 0.8) continue
    const [x, y] = shore(a, 1.02)
    const long = near(205, 95) * k * (sin(a) < -0.3 ? 1.05 : 1)
    const inward = atan2(cy - y, (W / 2 - x) * 1.4) + near(0, 0.4)
    for (let j = 0; j < 30; j++) {
      const u = random()
      const wide = (1 - u * 0.7) * 44 * k
      twig(
        x + cos(inward) * long * u + near(0, wide),
        y + sin(inward) * long * u * 0.8 + near(0, wide * 0.6),
        inward + near(0, 0.7),
        near(38, 12) * k * (1 - u * 0.25),
        u < 0.5 ? '#0a4a41c0' : '#0f675ac8'
      )
    }
  }
  ctx.restore()

  // A broken boulder: a sunlit top slab over a dark, undercut foot. `facing` flips it.
  const SLAB: Point[] = [[-1, 0.2], [-0.62, -0.5], [-0.05, -1], [0.55, -0.85], [1, -0.05], [0.72, 0.5], [0, 0.95], [-0.8, 0.8]]
  const rock = (x: number, y: number, rx: number, ry: number, facing = 1) => {
    const path = new Path2D()
    for (const [u, v] of SLAB) path.lineTo(x + near(u, 0.09) * rx * facing, y + near(v, 0.09) * ry)
    path.closePath()
    // Its shade on whatever is below.
    const shade = new Path2D()
    shade.ellipse(x, y + ry * 0.5, rx * 1.04, ry * 0.75, 0, 0, TAU)
    fill(shade, '#041a16c8')
    fill(path, '#4a3019', ROCK)
    ctx.save()
    ctx.clip(path)
    // Grain runs down the slab, bright on top and gone past the edge.
    for (let i = 0; i < 420; i++) {
      const u = near(0, 1)
      const v = near(0, 1)
      const edge = 0.22 - u * 0.3 + 0.14 * sin(u * 7 + x)
      const lit = (edge - v) * 1.5 + near(0, 0.42)
      const px = x + u * rx * facing
      const py = y + v * ry
      const run = near(9, 5) * k
      line(
        [[px, py], [px + run * facing, py - run * near(0.35, 0.3)]],
        near(4.2, 1.8) * k,
        lit > 0.72 ? '#fff0cf' : lit > 0.4 ? '#fbcb9b' : lit > 0.12 ? '#d6a462' : lit > -0.15 ? '#8d6231' : lit > -0.7 ? '#523519' : '#2a1b0f'
      )
    }
    ctx.restore()
  }

  const greens = [
    ['#08291f', '#0c3d2e', '#1f2a18'],
    ['#17644a', '#1f7a58', '#0f4a3a', '#5b3f1e'],
    ['#3d9164', '#2b8a6c', '#7a5226', '#58a765'],
    ['#a5c76f', '#d5e098', '#7fb765'],
  ]
  // A leafy clump: dark twigs first, sunlit ones last and highest. `sun` is how many are lit.
  const bush = (x: number, y: number, rx: number, ry: number, sun = 1) => {
    const count = 16 + (rx * ry) / (k * k * 130)
    greens.forEach((tones, layer) => {
      const n = count * [1, 0.8, 0.5, 0.5 * sun][layer]
      for (let i = 0; i < n; i++) {
        const a = random() * TAU
        const r = Math.sqrt(random())
        twig(
          x + cos(a) * rx * r,
          y + sin(a) * ry * r - layer * 3 * k,
          a + near(0, 0.9),
          near(27 - layer, 7) * k,
          pick(tones),
          LEAF
        )
      }
    })
  }
  // Bright fronds hanging out over the water, all combed one way.
  const fern = (x: number, y: number, rx: number, ry: number, angle: number) => {
    bush(x, y, rx, ry, 0.5)
    for (let i = 0; i < (rx * ry) / (k * k * 52); i++) {
      const u = near(0, 1)
      const v = near(0, 1)
      if (hypot(u, v) > 1) continue
      twig(x + u * rx, y + v * ry, angle + near(0, 0.6), near(30, 8) * k, pick(['#a8cb74', '#e2ecab', '#cfe094', '#b9d481', '#5fa35e', '#8a5a2a']), LEAF)
    }
  }

  // Undergrowth all along the bank, with stones at the waterline.
  for (let i = 0; i < 46; i++) {
    const a = PI * 0.86 + (i / 45) * PI * 1.28
    const [x, y] = shore(a, 1.03)
    if (i % 3 === 0) rock(x, y, near(44, 14) * k, near(22, 6) * k, i % 2 ? 1 : -1)
    const [bx, by] = shore(a, 1.1)
    bush(bx, by - 12 * k, 62 * k, 34 * k, 0.25)
  }
  for (let y = 0; y < lift; y += 34 * k) {
    for (let x = 0; x < W; x += 90 * k) bush(near(x, 30 * k), near(y - 14 * k, 12 * k), 70 * k, 34 * k, 0.35)
  }

  // From here on, coordinates start at the corner a group is pinned to.
  const left = (x: number) => x * k
  const right = (x: number) => W - x * k
  const down = (y: number) => lift + y * k
  const up = (y: number) => H - y * k

  // The rocky spring, top left.
  bush(left(50), down(50), left(100), left(120), 0.5)
  rock(left(480), down(-2), left(52), left(38), -1)
  // The boulder the water comes over.
  rock(left(338), down(32), left(84), left(78))
  rock(left(205), down(4), left(58), left(32))
  rock(left(135), down(66), left(82), left(56))
  rock(left(266), down(70), left(66), left(40))
  rock(left(204), down(146), left(92), left(48))
  rock(left(70), down(228), left(72), left(36))
  bush(left(150), down(18), left(40), left(24), 0.5)
  bush(left(246), down(4), left(26), left(22), 0.4)
  fern(left(48), down(150), left(48), left(58), 0.9)
  bush(left(98), down(190), left(40), left(24), 1.4)
  bush(left(14), down(300), left(30), left(56), 0.5)

  // The waterfall: separate streams that shoot out over the boulder, then bend down into the pond.
  const impact: Point = [left(376), down(104)]
  // Each stream: where it leaves the rock, where it lands, and how wide it is.
  const streams = [
    [306, -80, 402, 88, 24],
    [318, -44, 384, 102, 20],
    [312, 6, 360, 104, 17],
    [306, -80, 402, 88, 24],
    [376, -20, 420, 80, 15],
    [396, -26, 440, 68, 12],
    [244, -34, 262, 40, 5],
  ]
  const strand = (u: number, v: number): Point => {
    const at = min(u, 0.999) * streams.length
    const [x, y, x2, y2, width] = streams[Math.floor(at)]
    // Never higher than the top edge, so the whole bend is in view.
    const from = max(y, -lift / k - 4)
    const across = ((at % 1) - 0.5) * width * (0.55 + 0.6 * v)
    // Thrown water: quick sideways at first, then ever steeper.
    return [left(x + (x2 - x) * (1 - (1 - v) ** 1.9) + across), down(from + (y2 - from) * v ** 1.75 - across * 0.35 * (1 - v))]
  }
  const course = (u: number, from: number, to: number) => range(7).map((i) => strand(u, min(1, from + ((to - from) * i) / 6)))
  streams.forEach(([, , , , width], i) => line(course((i + 0.5) / streams.length, 0, 1), width * 0.9 * k, '#17594fb0', FALL))
  for (let i = 0; i < 230; i++) {
    const v = random() * 0.95
    const lit = random() + v * 0.2
    line(
      course(random(), v, v + near(0.2, 0.12)),
      near(2.6, 1.2) * k,
      lit > 1.02 ? '#e8fbf2' : lit > 0.74 ? '#a5dccb' : lit > 0.45 ? '#5fb3a3' : lit > 0.25 ? '#2c8a7c' : '#0a3a31',
      FALL
    )
  }
  // Broken water where the right-hand streams land, spreading away over the pond.
  for (let i = 0; i < 80; i++) {
    const u = random()
    const x = left(392 + u * 82)
    const y = down(88 - 8 * u) + near(0, left(17 - u * 9))
    line([[x, y], [x + left(9), y + left(2)]], near(3.4, 1.4) * k, pick(['#7cc4b4', '#a5dccb', '#4ba596', '#d4f1e2']))
  }
  // The mossy stone it lands on, under the water.
  for (let i = 0; i < 130; i++) {
    const moss = new Path2D()
    const a = random() * TAU
    const r = Math.sqrt(random())
    moss.ellipse(impact[0] + left(18) + cos(a) * left(50) * r, impact[1] + left(27) + sin(a) * left(15) * r, left(9), left(3), 0, 0, TAU)
    fill(moss, pick(['#6fae5c', '#9cc47a', '#4b9560', '#8a9a55']))
  }

  // An old tree leaning in from the top right, its leaves over the water.
  const bark = (points: Point[], width: number) => {
    line(points, width, '#4a311a', ROCK)
    for (let i = 0; i < width / k / 3; i++) {
      const off = near(0, width * 0.42)
      line(points.map(([x, y]): Point => [near(x + off, 3 * k), near(y + off * 0.5, 3 * k)]), near(2.6, 1.4) * k, pick(['#7a5229', '#a37239', '#2d1d0f', '#5f401f']))
    }
  }
  bush(right(130), down(8), left(130), left(34), 0.2)
  bark([[right(330), down(-14)], [right(210), down(-2)], [right(80), down(-20)]], left(26))
  bark([[right(-30), down(180)], [right(10), down(70)], [right(62), down(-40)]], left(112))
  bush(right(170), down(34), left(48), left(26), 0.25)
  bush(right(116), down(66), left(60), left(28), 0.35)
  bush(right(74), down(98), left(44), left(20), 0.6)

  // The right bank, then the front corners, which are pinned to the bottom edge.
  const mid = down(0) + (up(0) - down(0)) * 0.27
  rock(right(16), mid + left(124), left(72), left(54), -1)
  rock(right(6), mid + left(236), left(62), left(50), -1)
  fern(right(40), mid + left(8), left(74), left(42), 2.7)
  fern(right(118), mid + left(34), left(36), left(16), 2.7)

  rock(left(38), up(52), left(84), left(60))
  fern(left(22), up(176), left(36), left(38), 0.8)
  fern(left(50), up(124), left(34), left(18), 0.8)
  bush(left(112), up(14), left(40), left(22), 1)
  fern(right(58), up(26), left(84), left(36), 2.9)
  fern(right(26), up(66), left(40), left(26), 2.6)
  return { scene, zones, impact, strand }
}

// The moving water of the fall: streaks that speed up as they drop, and drops thrown up where they land.
function drawFall(ctx: Ctx, { strand, impact }: Garden, t: number, scale: number, k: number) {
  const random = seeded(5)
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  ctx.lineCap = 'round'
  ctx.strokeStyle = ctx.fillStyle = '#effffa'
  for (let i = 0; i < 95; i++) {
    const u = random()
    const life = (t * (0.8 + random() * 0.7) + random()) % 1
    const long = 0.05 + random() * 0.12
    const shake = sin(t * 9 + i * 2.4) * 0.8 * k
    ctx.globalAlpha = (0.3 + random() * 0.65) * min(1, sin(life * PI) * 1.6)
    ctx.lineWidth = (1.4 + random() * 2.6) * k
    ctx.beginPath()
    for (const step of [0, 0.33, 0.66, 1]) {
      const [x, y] = strand(u, min(1, life + long * step))
      ctx.lineTo(x + shake, y)
    }
    ctx.stroke()
  }
  for (let i = 0; i < 120; i++) {
    const life = (t * (0.9 + random() * 1.7) + random()) % 1
    // Most of it boils at the foot; the rest skips away over the water to the right.
    const skips = i % 4 === 0
    const from = skips ? 22 + random() * 48 : (random() - 0.5) * 84
    const drift = skips ? 12 + random() * 30 : (random() - 0.45) * 44
    const hop = 4 * life * (1 - life) * (4 + random() * 18)
    const lie = (random() - 0.5) * 14 - (skips ? 20 : 0)
    ctx.globalAlpha = (skips ? 0.5 : 0.85) * sin(life * PI)
    ctx.beginPath()
    ctx.arc(
      impact[0] + (from + drift * life) * k,
      impact[1] + (lie - hop + 9 * life) * k,
      (1.2 + random() ** 3 * 3.6) * k,
      0,
      TAU
    )
    ctx.fill()
  }
  ctx.globalAlpha = 1
}

/* ------------------------------------ Koi ----------------------------------- */

const LENGTH = 250
const JOINTS = 26
const STEP = LENGTH / (JOINTS - 1)
// Half the sprite's height: room for the tail.
const HALF = 32
// Half the body's width, every 20 units from nose to tail.
const GIRTH = [0, 19.5, 24.5, 26.5, 25.2, 21.5, 16.8, 12, 7.8, 5.6, 5]

// Each koi's own print, as orange patches: x, y, half length, half width.
const PATCHES = [
  // A red cap, then loose spots all the way down.
  [[9, 0, 14, 20], [48, -8, 18, 17], [66, 15, 10, 9], [91, -7, 10, 8], [112, 7, 12, 10], [138, -5, 8, 6], [164, 2, 6, 5]],
  // Red from the head down one side, the other side white.
  [[20, -2, 21, 23], [54, -7, 32, 19], [88, 5, 20, 12], [130, 7, 14, 8], [168, -2, 8, 7]],
  // A red cap, a white collar, then a wide saddle.
  [[13, 0, 14, 24], [70, 2, 31, 30], [96, -6, 15, 17], [136, 5, 12, 11], [173, 0, 9, 8]],
  // The big one: a white nose, one long saddle, and a red tail root.
  [[42, 0, 28, 27], [66, -3, 28, 26], [88, 6, 20, 15], [150, 0, 15, 13], [171, -1, 15, 9]],
  // A red head running into a slim back, with one red band before the tail.
  [[22, -5, 21, 23], [50, 0, 28, 18], [76, 6, 16, 14], [98, -15, 9, 6], [153, 0, 13, 12]],
]
const SIZES = [0.84, 1.05, 0.98, 1.08, 0.93]

function girth(x: number) {
  // A round nose, then straight from one measure to the next.
  if (x < 20) return max(2, GIRTH[1] * Math.sqrt(x / 20))
  const i = min(x / 20, GIRTH.length - 1.001)
  const j = Math.floor(i)
  return GIRTH[j] + (GIRTH[j + 1] - GIRTH[j]) * (i - j)
}

// One paddle fin, rooted at (8, 6) and reaching down. It is mirrored for the other side.
function paintFin() {
  const canvas = canvasOf(46, 48)
  const ctx = canvas.getContext('2d')!
  const path = new Path2D('M4 4 C2 20 8 42 24 43 C38 42 36 24 20 4 Z')
  ctx.lineJoin = 'round'
  ctx.fillStyle = '#fdf1cc'
  ctx.fill(path)
  ctx.strokeStyle = '#c2ad6c90'
  ctx.stroke(new Path2D('M9 9 L15 36 M12 9 L22 37 M15 9 L29 33'))
  ctx.strokeStyle = '#5c5029'
  ctx.lineWidth = 1.5
  ctx.stroke(path)
  return canvas
}

// One koi from above, lying straight with its nose at the left. It is bent when drawn.
function paintKoi(id: number) {
  const canvas = canvasOf(LENGTH, HALF * 2)
  const ctx = canvas.getContext('2d')!
  const random = seeded(id + 40)
  ctx.translate(2, HALF)
  ctx.lineJoin = ctx.lineCap = 'round'

  const tail = new Path2D('M176 -5 C200 -8 216 -25 244 -25 C239 -13 226 -8 221 0 C226 8 239 13 244 25 C216 25 200 8 176 5 Z')
  ctx.fillStyle = '#f3e8bce6'
  ctx.fill(tail)
  ctx.strokeStyle = '#5c5029'
  ctx.lineWidth = 1.5
  ctx.stroke(tail)
  ctx.strokeStyle = '#a89455a0'
  ctx.stroke(new Path2D('M196 -3 L238 -19 M202 -3 L228 -12 M196 3 L238 19 M202 3 L228 12'))

  const body = new Path2D()
  for (let x = 0; x <= 200; x += 4) body.lineTo(x, -girth(x))
  for (let x = 200; x >= 0; x -= 4) body.lineTo(x, girth(x))
  body.closePath()
  ctx.fillStyle = '#fff5da'
  ctx.fill(body)
  ctx.save()
  ctx.clip(body)
  for (const [x, y, rx, ry] of PATCHES[id]) {
    ctx.beginPath()
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * TAU
      const r = 0.86 + random() * 0.26
      ctx.lineTo(x + cos(a) * rx * r, y + sin(a) * ry * r)
    }
    ctx.fillStyle = '#f35312'
    ctx.fill()
  }
  // Scales catch the light on the back and darken down the flanks.
  for (let i = 0; i < 260; i++) {
    const x = 8 + random() * 180
    const y = (random() - 0.5) * 2 * girth(x)
    ctx.fillStyle = random() > 0.42 ? '#ffc07a66' : '#8a220470'
    ctx.fillRect(x, y, 4, 3)
  }
  ctx.strokeStyle = '#6d4a2458'
  ctx.lineWidth = 7
  ctx.stroke(body)
  ctx.restore()
  // The fin along its back.
  ctx.beginPath()
  ctx.ellipse(102, 0, 36, 2.4, 0, 0, TAU)
  ctx.fillStyle = '#ffeec4c0'
  ctx.fill()
  ctx.strokeStyle = '#4b4427'
  ctx.lineWidth = 1.4
  ctx.stroke(body)
  for (const side of [-1, 1]) {
    ctx.beginPath()
    ctx.arc(17, 15 * side, 2.8, 0, TAU)
    ctx.fillStyle = '#20180f'
    ctx.fill()
  }
  return canvas
}

type Koi = {
  sprite: HTMLCanvasElement
  fin: HTMLCanvasElement
  size: number
  heading: number
  beat: number
  // 1 when just startled, fading to 0, and the way it turns to get away: 1 is right, -1 left.
  fright: number
  veer: number
  // Head to tail. The rest of the body is towed along behind the head.
  spine: Point[]
}

// Five koi around the pond, all swimming the same way round to begin with.
function makeShoal(W: number, H: number, k: number): Koi[] {
  const fin = paintFin()
  return PATCHES.map((_, id) => {
    const a = (id / PATCHES.length) * TAU + 0.5
    const heading = a + PI / 2
    const x = W * (0.5 + 0.25 * cos(a))
    const y = H * (0.54 + 0.24 * sin(a))
    const spine = range(JOINTS).map((i): Point => [x - cos(heading) * i * STEP * k, y - sin(heading) * i * STEP * k])
    return { sprite: paintKoi(id), fin, size: SIZES[id], heading, beat: id * 1.7, fright: 0, veer: 1, spine }
  })
}

const FRIGHT_SECONDS = 1.6

// Scares the koi under a point, if there is one.
function startleAt(shoal: Koi[], [x, y]: Point, k: number) {
  const koi = shoal.find(({ spine, size }) => spine.some(([jx, jy]) => hypot(jx - x, jy - y) < (HALF + 8) * size * k))
  if (!koi) return
  const [hx, hy] = koi.spine[0]
  koi.fright = 1
  koi.veer = sin(atan2(y - hy, x - hx) - koi.heading) > 0 ? -1 : 1
}

function swim(shoal: Koi[], dt: number, t: number, W: number, H: number, k: number) {
  shoal.forEach((koi, id) => {
    const [x, y] = koi.spine[0]
    // How sharply to turn to face (dx, dy): 1 is hard right, -1 hard left.
    const toward = (dx: number, dy: number) => {
      const off = atan2(dy, dx) - koi.heading
      return clamp(atan2(sin(off), cos(off)) * 1.4, -1, 1)
    }
    let turn = 0.5 * sin(t * 0.43 + id * 2.1) + 0.36 * sin(t * 1.07 + id * 4.3)
    for (const other of shoal) {
      if (other === koi) continue
      for (const joint of [0, 9, 18]) {
        const [ox, oy] = other.spine[joint]
        const gap = hypot(ox - x, oy - y) / (180 * k)
        if (gap < 1) turn -= (1 - gap) * 1.1 * toward(ox - x, oy - y)
      }
    }
    // Near the bank, turning back outweighs everything else, or a crowd could push one ashore.
    const out = hypot((x - W / 2) / (W * 0.47), (y - H * 0.55) / (H * 0.36))
    const bank = clamp((out - 0.55) * 2.6, 0, 1)
    koi.fright = max(0, koi.fright - dt / FRIGHT_SECONDS)
    const dash = koi.fright ** 2
    const rush = 1 + 4.5 * dash
    // The bank turns a rushing koi just as much faster, so it never overshoots.
    koi.heading += ((clamp(turn, -1.1, 1.1) + 3 * dash * koi.veer) * (1 - bank) + 1.5 * rush * bank * toward(W / 2 - x, H * 0.55 - y)) * dt
    const pace = (72 + 16 * sin(t * 0.6 + id * 1.8)) * k * rush
    koi.beat += dt * (3.6 + id * 0.15) * rush
    koi.spine[0] = [x + cos(koi.heading) * pace * dt, y + sin(koi.heading) * pace * dt]
    const reach = STEP * koi.size * k
    for (let i = 1; i < JOINTS; i++) {
      const [px, py] = koi.spine[i - 1]
      const [qx, qy] = koi.spine[i]
      const d = hypot(qx - px, qy - py) || 1
      koi.spine[i] = [px + ((qx - px) / d) * reach, py + ((qy - py) / d) * reach]
    }
  })
}

// The sprite in slices, each one laid along its stretch of the spine.
function drawKoi(ctx: Ctx, koi: Koi, scale: number, k: number) {
  const { sprite, fin, spine, size, beat } = koi
  // The swimming wave, growing from almost nothing at the head to the tail.
  const joints = spine.map(([x, y], i): Point => {
    const [ax, ay] = spine[max(i - 1, 0)]
    const [bx, by] = spine[min(i + 1, JOINTS - 1)]
    const d = hypot(bx - ax, by - ay) || 1
    const u = i / (JOINTS - 1)
    const sway = (1 + 27 * u * u) * sin(beat - u * 5.2) * size * k
    return [x - ((by - ay) / d) * sway, y + ((bx - ax) / d) * sway]
  })
  // Fins go under the body: paddles behind the head, a small pair further back, all sculling.
  for (const [joint, length] of [[10, 0.62], [4, 1]]) {
    const [x, y] = joints[joint]
    const [nx, ny] = joints[joint + 1]
    const a = atan2(ny - y, nx - x)
    const s = scale * size * k
    ctx.globalAlpha = length === 1 ? 1 : 0.85
    for (const side of [-1, 1]) {
      const root = girth(joint * STEP) * 0.62
      ctx.setTransform(cos(a) * s, sin(a) * s, -sin(a) * s * side, cos(a) * s * side, x * scale, y * scale)
      ctx.translate(0, root)
      ctx.rotate(-0.12 + 0.24 * sin(beat * 0.8 + side * 0.5 + joint))
      ctx.scale(length, length)
      ctx.drawImage(fin, -8, -6)
    }
  }
  ctx.globalAlpha = 1
  for (let i = JOINTS - 2; i >= 0; i--) {
    const [x, y] = joints[i]
    const [nx, ny] = joints[i + 1]
    const a = atan2(ny - y, nx - x)
    const s = scale * size * k
    // Stretched to reach the next joint, as the wave makes the body's path longer.
    const along = hypot(nx - x, ny - y) / (STEP * size * k)
    ctx.setTransform(cos(a) * s * along, sin(a) * s * along, -sin(a) * s, cos(a) * s, x * scale, y * scale)
    const from = i * STEP
    const width = min(STEP * 1.7, LENGTH - from)
    ctx.drawImage(sprite, from, 0, width, HALF * 2, 0, -HALF, width, HALF * 2)
  }
}

/* ----------------------------------- Water ---------------------------------- */

const RIPPLES = 6
const RIPPLE_SECONDS = 2

const VERTEX = `
attribute vec2 corner;
void main() { gl_Position = vec4(corner, 0.0, 1.0); }`

// One fragment is one chunky pixel: the canvas is that small, and CSS scales it up.
const FRAGMENT = `
precision highp float;
uniform sampler2D scene, zones, koi;
uniform vec2 cells, world, impact;
uniform vec3 ripples[${RIPPLES}];
uniform vec3 palette[${PALETTE.length}];
uniform float t, k;

float hash(vec2 p) {
  p = fract(p * vec2(0.1031, 0.1137));
  p += dot(p, p.yx + 33.33);
  return fract((p.x + p.y) * p.x * 7.13);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
// The net of light on a pond floor: bright where two drifting cells meet.
float net(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  float a = 9.0, b = 9.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(x, y);
    float h = hash(i + g);
    vec2 d = g + 0.5 + 0.42 * sin(t * 0.5 + 6.283 * vec2(h, fract(h * 17.3))) - f;
    float r = dot(d, d);
    if (r < a) { b = a; a = r; } else if (r < b) b = r;
  }
  return 1.0 - smoothstep(0.0, 0.11, sqrt(b) - sqrt(a));
}
float bayer(vec2 c) {
  float v = 0.0, weight = 0.25;
  for (int i = 0; i < 3; i++) {
    vec2 b = mod(c, 2.0);
    v += weight * (b.x < 0.5 ? b.y * 3.0 : 2.0 - b.y);
    weight *= 0.25;
    c = floor(c / 2.0);
  }
  return v;
}

void main() {
  vec2 cell = vec2(floor(gl_FragCoord.x), cells.y - 1.0 - floor(gl_FragCoord.y));
  vec2 uv = (cell + 0.5) / cells;
  vec2 p = uv * world / k;
  vec3 zone = texture2D(zones, uv).rgb;

  vec2 swell = vec2(sin(p.y * 0.052 + t * 1.1 + 1.6 * sin(p.x * 0.017 - t * 0.5)),
                    cos(p.x * 0.031 - t * 0.8 + 1.4 * sin(p.y * 0.036 + t * 0.6)));
  vec2 push = swell * 3.0;
  float shine = 0.0;
  for (int i = 0; i < ${RIPPLES}; i++) {
    float age = ripples[i].z;
    if (age <= 0.0) continue;
    vec2 d = p - ripples[i].xy / k;
    d.y *= 1.25;
    float r = length(d);
    float behind = r - 150.0 * age;
    float ring = max(0.0, 1.0 - abs(behind + 16.0) / 34.0) * (1.0 - age / ${RIPPLE_SECONDS.toFixed(1)});
    push += d / (r + 1.0) * sin(behind * 0.36) * ring * 7.0;
    shine += max(0.0, cos(behind * 0.36)) * ring * 0.42;
  }
  // Rings keep rolling out from where the waterfall lands.
  vec2 fromFall = (p - impact / k) * vec2(1.0, 1.9);
  float reach = length(fromFall);
  float churn = 1.0 - smoothstep(20.0, 190.0, reach);
  float roll = sin(reach * 0.2 - t * 6.0) * churn;
  push += vec2(roll, roll * 1.6);

  vec2 sway = vec2(sin(t * 0.9 + p.y * 0.02 + p.x * 0.011), cos(t * 0.8 + p.x * 0.017)) * 2.2;
  // Falling water never holds still: its strands shiver sideways and are dragged down.
  float rush = sin(p.y * 0.13 - t * 14.0 + p.x * 0.45);
  vec2 drag = vec2(1.2 * sin(p.y * 0.17 - t * 17.0 + p.x * 0.3), 3.0 * rush);
  vec2 bend = (push * zone.r + sway * zone.b + drag * zone.g) * k / world;
  vec3 color = texture2D(scene, uv + bend).rgb;

  // Bands of light rush down the fall.
  color += (0.09 * rush + 0.06 * sin(p.x * 0.6 + t * 1.3)) * zone.g;

  // Shadows lie on the floor, below and to the right of the fish.
  float shade = texture2D(koi, uv + bend - vec2(9.0, 38.0) * k / world).a * zone.r;
  // Spray is in the air and casts none.
  shade *= smoothstep(70.0, 130.0, length(p - impact / k));
  color = mix(color, vec3(0.0, 0.25, 0.22), shade * 0.6);

  float open = zone.r * smoothstep(0.3, 0.72, color.g);
  vec2 q = p + swell * 5.0;
  float lace = net(q / vec2(74.0, 40.0)) * smoothstep(0.42, 0.7, noise(q * vec2(0.034, 0.06) + t * 0.12));
  color += vec3(0.8, 1.0, 0.86) * open * (lace * 0.22 + 0.03 * swell.x + 0.16 * (hash(cell) - 0.5));
  color += vec3(0.75, 1.0, 0.88) * zone.r * (shine + roll * 0.07);

  vec4 fish = texture2D(koi, uv + bend * 0.45);
  color = color * (1.0 - fish.a) + fish.rgb * (0.98 + lace * 0.08);

  // Short slanted glints that wink on and off across the surface.
  vec2 spot = floor(vec2(cell.x + cell.y * 2.0, cell.y) / vec2(4.0, 2.0));
  float glint = hash(spot + 7.0);
  float wink = pow(max(0.0, sin(t * (0.6 + glint * 1.4) + glint * 210.0)), 10.0);
  color += step(0.955, fract(glint * 57.0)) * step(0.35, hash(cell + 3.0)) * wink * open * 0.4;

  // Foam thrown up at the foot of the fall.
  float spray = noise(vec2(p.x * 0.16, p.y * 0.2) + vec2(sin(t * 2.0), -t * 5.0));
  float foam = 1.0 - smoothstep(0.35, 1.0, length((p - impact / k) / vec2(56.0, 19.0)) + (spray - 0.5) * 1.1);
  color = mix(color, vec3(0.93, 1.0, 0.97), foam * 0.92);

  // Nudge by the dither pattern, then take the nearest colour in the palette.
  color += (bayer(cell) - 0.5) * 0.28;
  vec3 best = palette[0];
  float closest = 9.0;
  for (int i = 0; i < ${PALETTE.length}; i++) {
    vec3 d = color - palette[i];
    float far = dot(d * d, vec3(0.3, 0.59, 0.11));
    if (far < closest) { closest = far; best = palette[i]; }
  }
  gl_FragColor = vec4(best, 1.0);
}`

function makeWater(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false })
  if (!gl) return null
  const program = gl.createProgram()!
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    if (!gl.isContextLost()) console.error('KoiPond:', gl.getProgramInfoLog(program))
    return null
  }
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const corner = gl.getAttribLocation(program, 'corner')
  gl.enableVertexAttribArray(corner)
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0)

  const at = (name: string) => gl.getUniformLocation(program, name)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
  const images = ['scene', 'zones', 'koi']
  images.forEach((name, unit) => {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.uniform1i(at(name), unit)
  })
  gl.uniform3fv(
    at('palette'),
    PALETTE.flatMap((hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255))
  )
  return {
    gl,
    at,
    upload(name: string, image: HTMLCanvasElement) {
      gl.activeTexture(gl.TEXTURE0 + images.indexOf(name))
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
    },
  }
}

/* --------------------------------- Component -------------------------------- */

// Five koi in a pixel-art pond, drawn entirely in code. Click the water for ripples,
// or a koi to startle it.
export function KoiPond({
  className = 'h-96',
  speed = 1,
  pixelSize = 4,
  startle = true,
}: {
  className?: string
  speed?: number
  pixelSize?: number
  startle?: boolean
}) {
  const boxRef = useRef<HTMLDivElement>(null)
  // Read on every frame, so changing these does not restart the pond.
  const speedRef = useRef(speed)
  const startleRef = useRef(startle)
  useEffect(() => {
    speedRef.current = speed
    startleRef.current = startle
  }, [speed, startle])

  useEffect(() => {
    const box = boxRef.current!
    const pixel = max(1, Math.round(pixelSize))
    // Made here rather than in the markup: a lost WebGL context stays with its canvas.
    const canvas = document.createElement('canvas')
    canvas.style.cssText = 'position:absolute;top:0;left:0;image-rendering:pixelated'
    box.append(canvas)
    const life = canvasOf(1, 1)
    const lifeCtx = life.getContext('2d')!
    const calm = matchMedia('(prefers-reduced-motion: reduce)')
    let water = makeWater(canvas)
    let garden: Garden | null = null
    let shoal: Koi[] = []
    let ripples: { at: Point; born: number }[] = []
    let W = 0
    let H = 0
    // Texture pixels per world unit, and the size of the garden's things.
    let scale = 1
    let k = 1
    // The koi shrink less than the garden, to stay easy to see on a phone.
    let fish = 1
    let clock = 0
    let last = 0
    let raf = 0
    let visible = false

    function draw() {
      if (!water || !garden) return
      const { gl, at } = water
      lifeCtx.setTransform(1, 0, 0, 1, 0, 0)
      lifeCtx.clearRect(0, 0, life.width, life.height)
      for (const koi of shoal) drawKoi(lifeCtx, koi, scale, fish)
      drawFall(lifeCtx, garden, clock, scale, k)
      water.upload('koi', life)
      const rings = new Float32Array(RIPPLES * 3)
      ripples.forEach(({ at: [x, y], born }, i) => rings.set([x, y, clock - born], i * 3))
      gl.uniform3fv(at('ripples'), rings)
      gl.uniform1f(at('t'), clock)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }

    function frame(now: number) {
      raf = requestAnimationFrame(frame)
      const dt = min((now - last) / 1000, 0.05) * max(0, speedRef.current)
      last = now
      clock += dt
      ripples = ripples.filter(({ born }) => clock - born < RIPPLE_SECONDS)
      swim(shoal, dt, clock, W, H, fish)
      draw()
    }

    function play() {
      cancelAnimationFrame(raf)
      if (!visible) return
      if (calm.matches) return draw()
      last = performance.now()
      raf = requestAnimationFrame(frame)
    }

    function layout() {
      const { clientWidth: width, clientHeight: height } = box
      if (!width || !height) return
      const cols = Math.ceil(width / pixel)
      const rows = Math.ceil(height / pixel)
      // About 1500 units across a wide pond, or down a tall one, whatever its size on screen.
      const unit = width > height ? min(1500 / width, 940 / height) : min(940 / width, 1500 / height)
      W = cols * pixel * unit
      H = rows * pixel * unit
      k = clamp(min(W / 1400, H / 600), 0.35, 1)
      fish = k ** 0.6
      canvas.width = cols
      canvas.height = rows
      canvas.style.width = `${cols * pixel}px`
      canvas.style.height = `${rows * pixel}px`
      life.width = cols * 2
      life.height = rows * 2
      scale = life.width / W
      garden = paintGarden(W, H, scale, k)
      ripples = []
      // Let them settle into a swim before anyone sees them.
      shoal = makeShoal(W, H, fish)
      for (let i = 0; i < 240; i++) swim(shoal, 1 / 40, clock + i / 40 - 6, W, H, fish)
      upload()
      draw()
    }

    function upload() {
      if (!water || !garden) return
      const { gl, at } = water
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform2f(at('cells'), canvas.width, canvas.height)
      gl.uniform2f(at('world'), W, H)
      gl.uniform2f(at('impact'), ...garden.impact)
      gl.uniform1f(at('k'), k)
      water.upload('scene', garden.scene)
      water.upload('zones', garden.zones)
    }

    function touch(event: PointerEvent) {
      if (!garden || calm.matches) return
      const { left, top, width, height } = canvas.getBoundingClientRect()
      const u = (event.clientX - left) / width
      const v = (event.clientY - top) / height
      const { zones } = garden
      const [wet] = zones.getContext('2d')!.getImageData(u * zones.width, v * zones.height, 1, 1).data
      if (wet < 128) return
      const point: Point = [u * W, v * H]
      ripples = [...ripples.slice(1 - RIPPLES), { at: point, born: clock }]
      if (startleRef.current) startleAt(shoal, point, fish)
    }

    const onLost = (event: Event) => {
      event.preventDefault()
      water = null
    }
    const onRestored = () => {
      water = makeWater(canvas)
      upload()
      draw()
    }

    const resize = new ResizeObserver(layout)
    resize.observe(box)
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      play()
    })
    seen.observe(box)
    calm.addEventListener('change', play)
    box.addEventListener('pointerdown', touch)
    canvas.addEventListener('webglcontextlost', onLost)
    canvas.addEventListener('webglcontextrestored', onRestored)
    return () => {
      cancelAnimationFrame(raf)
      resize.disconnect()
      seen.disconnect()
      calm.removeEventListener('change', play)
      box.removeEventListener('pointerdown', touch)
      canvas.removeEventListener('webglcontextlost', onLost)
      canvas.removeEventListener('webglcontextrestored', onRestored)
      // Browsers allow only a few contexts at once: hand this one back.
      water?.gl.getExtension('WEBGL_lose_context')?.loseContext()
      canvas.remove()
    }
  }, [pixelSize])

  return (
    <div
      ref={boxRef}
      role="img"
      aria-label="Five orange and white koi swimming in a garden pond below a small waterfall"
      className={`relative w-full overflow-hidden bg-[#14644f] ${className}`}
    />
  )
}
