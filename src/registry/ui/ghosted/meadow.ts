// The scene is painted 1000 units tall and as wide as its box asks for.
const HEIGHT = 1000
const HORIZON = 455

const { sin, cos, PI, max, min, exp, hypot, floor, sign } = Math
const TAU = PI * 2

type Ctx = CanvasRenderingContext2D
type Spot = { x: number; y: number }

// Each colour of the field twice: asleep, and under the lantern.
const NIGHT = {
  far: '#39417f',
  near: '#1b2559',
  blades: ['#222c66', '#2b3a78', '#364b8b', '#435d9b', '#5673ab'],
  petals: ['#8d8fd0', '#a79fdc', '#8fa6d8'],
  heart: '#7d79bd',
}
const LIT: typeof NIGHT = {
  far: '#8fae6c',
  near: '#4f8a63',
  blades: ['#3f7a5c', '#5a9661', '#80b266', '#abca70', '#dbe28a'],
  petals: ['#fffaf0', '#ffc2d1', '#ffe49a'],
  heart: '#f7a63c',
}

// Seeded, so the meadow is the same on every visit and every resize.
function seeded(seed: number) {
  return (from = 0, to = 1) => {
    seed = (seed + 0x6d2b79f5) | 0
    let n = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    n = (n + Math.imul(n ^ (n >>> 7), 61 | n)) ^ n
    return from + ((to - from) * ((n ^ (n >>> 14)) >>> 0)) / 4294967296
  }
}

const smooth = (from: number, to: number, x: number) => {
  const t = max(0, min(1, (x - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

const oval = (ctx: Ctx, x: number, y: number, rx: number, ry: number, colour: string, turn = 0) => {
  ctx.fillStyle = colour
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, turn, 0, TAU)
  ctx.fill()
}

const stroke = (ctx: Ctx, d: string, colour: string, width: number) => {
  ctx.strokeStyle = colour
  ctx.lineWidth = width
  ctx.stroke(new Path2D(d))
}

const glow = (ctx: Ctx, x: number, y: number, r: number, stops: [number, string][]) => {
  const light = ctx.createRadialGradient(x, y, 0, x, y, r)
  for (const [at, colour] of stops) light.addColorStop(at, colour)
  ctx.fillStyle = light
  ctx.fillRect(x - r, y - r, r * 2, r * 2)
}

const fade = (ctx: Ctx, top: number, bottom: number, colours: string[]) => {
  const gradient = ctx.createLinearGradient(0, top, 0, bottom)
  colours.forEach((colour, i) => gradient.addColorStop(i / (colours.length - 1), colour))
  return gradient
}

function layer(width: number, height: number, scale: number, draw?: (ctx: Ctx) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(width * scale)
  canvas.height = Math.ceil(height * scale)
  const ctx = canvas.getContext('2d')!
  ctx.scale(scale, scale)
  ctx.lineCap = ctx.lineJoin = 'round'
  draw?.(ctx)
  return { canvas, ctx }
}

/* ---------------------------------- Meadow ---------------------------------- */

const crest = (x: number) => HORIZON + 16 * sin(x * 0.0037 + 1) + 7 * sin(x * 0.011)

function blade(ctx: Ctx, x: number, y: number, height: number, lean: number, half: number) {
  // Widest a little above the root, so clumps have no flat bottom.
  ctx.moveTo(x, y)
  ctx.quadraticCurveTo(x - half * 1.9, y - height * 0.45, x + lean, y - height)
  ctx.quadraticCurveTo(x + half * 1.9, y - height * 0.4, x, y)
}

function paintSky(ctx: Ctx, width: number) {
  const random = seeded(8)
  ctx.fillStyle = fade(ctx, 0, HORIZON + 40, ['#12143f', '#23235f', '#3d3582', '#6a539f'])
  ctx.fillRect(0, 0, width, HEIGHT)
  for (let i = 0; i < width * 0.16; i++) {
    const y = random() ** 1.4 * 400
    const size = random(0.8, 2)
    ctx.globalAlpha = random(0.35, 0.95) * (1 - y / 520)
    oval(ctx, random(0, width), y, size, size, random() < 0.25 ? '#ffe3c2' : '#f0ecff')
  }
  ctx.globalAlpha = 1

  // The moon, a fat crescent.
  // On a narrow page it moves up, clear of the title.
  const x = width * 0.15
  const y = width < 760 ? 66 : 132
  glow(ctx, x, y, 230, [
    [0, '#ffe9c050'],
    [0.3, '#e6c8ff24'],
    [1, '#e6c8ff00'],
  ])
  ctx.fillStyle = '#fff0cd'
  ctx.beginPath()
  ctx.arc(x, y, 44, -0.95, 2.35)
  ctx.arc(x - 17, y - 14, 39, 2.02, -0.62, true)
  ctx.fill()

  // Long flat clouds with round tops.
  for (const [at, y, size, colour] of [
    [0.08, 330, 1.2, '#5b4b9a80'],
    [0.86, 285, 1.35, '#554793a0'],
    [0.6, 392, 1, '#7c63ad80'],
    [0.3, 410, 0.8, '#7c63ad70'],
  ] as const) {
    ctx.fillStyle = colour
    ctx.beginPath()
    for (const [dx, dy, r] of [
      [-120, 0, 20],
      [-78, -14, 34],
      [-22, -28, 48],
      [40, -18, 40],
      [92, -5, 26],
      [130, 0, 16],
    ]) {
      ctx.moveTo(at * width + (dx + r) * size, y + dy * size)
      ctx.arc(at * width + dx * size, y + dy * size, r * size, 0, TAU)
    }
    ctx.save()
    ctx.clip()
    ctx.fillRect(0, y - 200, width, 200 + 6 * size)
    ctx.restore()
  }

  // Hills, each nearer and darker, with round trees.
  for (const [base, tall, colour, wave] of [
    [405, 34, '#594a96', 0.0046],
    [440, 26, '#453f88', 0.0063],
  ] as const) {
    const ridge = (at: number) => base - tall * sin(at * wave + base) - tall * 0.3 * sin(at * wave * 2.6)
    ctx.fillStyle = colour
    ctx.beginPath()
    ctx.moveTo(0, HEIGHT)
    for (let at = 0; at <= width + 8; at += 8) ctx.lineTo(at, ridge(at))
    ctx.lineTo(width, HEIGHT)
    ctx.fill()
    for (let i = 0; i < width / 26; i++) {
      const at = random(0, width)
      const size = random(9, 20)
      if (sin(at * 0.012 + base) < 0) continue
      oval(ctx, at, ridge(at) - size * 0.8, size * 0.75, size * 1.15, colour)
    }
  }

  // Somebody is home.
  ctx.save()
  ctx.translate(width * 0.8, crest(width * 0.8) - 2)
  glow(ctx, 0, -22, 90, [
    [0, '#ffca7a55'],
    [1, '#ffca7a00'],
  ])
  ctx.fillStyle = '#2f2c6b'
  ctx.fillRect(-25, -32, 50, 38)
  ctx.fillRect(9, -66, 9, 24)
  ctx.fill(new Path2D('M-34 -29 0 -60 34 -29Z'))
  ctx.fillStyle = '#ffd98c'
  ctx.beginPath()
  ctx.roundRect(-14, -24, 13, 14, 3)
  ctx.roundRect(5, -24, 11, 27, [5, 5, 0, 0])
  ctx.fill()
  ctx.restore()
}

// Painted once asleep and once lit. The seed keeps every blade in the same place.
function paintField(ctx: Ctx, width: number, look: typeof NIGHT) {
  const random = seeded(17)
  ctx.beginPath()
  ctx.moveTo(0, HEIGHT)
  for (let x = 0; x <= width + 8; x += 8) ctx.lineTo(x, crest(x))
  ctx.lineTo(width, HEIGHT)
  ctx.fillStyle = fade(ctx, HORIZON, HEIGHT, [look.far, look.near])
  ctx.fill()

  // Broad dabs give the ground its lie, then clumps of blades from back to front.
  for (let i = 0; i < width * 0.42; i++) {
    const t = random()
    const y = HORIZON + 28 + t * 540
    ctx.globalAlpha = random(0.05, 0.2)
    oval(ctx, random(0, width), y, random(40, 130) * (0.5 + t), random(4, 13) * (0.5 + t), look.blades[floor(random(0, 4))], -0.04)
  }
  ctx.globalAlpha = 1
  const clumps = Array.from({ length: Math.round(width * 1.15) }, () => random() ** 0.8).sort((a, b) => a - b)
  for (const t of clumps) {
    const x = random(-20, width + 20)
    const y = crest(x) + 4 + t * 560
    const size = 0.35 + t * 0.95
    const shade = random(0, 3.6)
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = look.blades[min(4, floor(shade + random(0, 1.5)))]
      ctx.beginPath()
      blade(ctx, x + random(-17, 17) * size, y + random(-3, 3), random(9, 32) * size, random(-12, 14) * size, 2.1 * size)
      ctx.fill()
    }
  }
  for (let i = 0; i < width * 0.15; i++) {
    const t = random(0.04, 1)
    const x = random(0, width)
    const y = crest(x) + t * 520
    const size = (0.4 + t * 0.75) * random(0.8, 1.25)
    const colour = look.petals[floor(random(0, 3))]
    ctx.strokeStyle = look.blades[2]
    ctx.lineWidth = 1.5 * size
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x, y + 15 * size)
    ctx.stroke()
    const turn = random(0, 1)
    for (let petal = 0; petal < 5; petal++) {
      const angle = turn + (petal / 5) * TAU
      oval(ctx, x + cos(angle) * 4.3 * size, y + sin(angle) * 3.4 * size, 3.5 * size, 2.8 * size, colour, angle)
    }
    oval(ctx, x, y, 2.3 * size, 1.9 * size, look.heart)
  }
}

/* ---------------------------------- Ghosts ---------------------------------- */

type Mood = {
  seconds: number
  // -1 to 1: how fast it goes, and where it looks.
  drift: number
  look: Spot
  shy: number
  // 0 to 1 through a jump, or 0 for none.
  jump: number
}

const INK = '#43305f'
const EDGE = 104

// A ghost is round, so turning it leaves its outline alone. What it wears goes round it instead.
const turnOf = ({ jump, look }: Pick<Mood, 'jump' | 'look'>) => jump * TAU + look.x * 0.32
// Where something on it lands. `depth` is 1 at the front, 0 at the edge and -1 at the back.
const around = (angle: number, radius: number) => ({ x: radius * sin(angle), depth: cos(angle) })
const lanternOf = (turn: number) => around(1.3 + turn, 108)

// The origin is the middle of the ghost. It is about 200 wide and 250 tall.
function drawGhost(ctx: Ctx, mood: Mood, tint: [string, string], lantern: boolean) {
  const { seconds, drift, shy, jump, look } = mood
  const turn = turnOf(mood)
  const sway = -drift * 30 + 4 * sin(seconds * 1.7)
  ctx.save()
  ctx.rotate(drift * 0.13 - shy * 0.1)
  ctx.scale(1, 1 + 0.02 * sin(seconds * 2.2) - shy * 0.05)
  ctx.globalAlpha *= 1 - shy * 0.22

  // Seen a little from above: near things sit lower and larger than far ones.
  const wear = (angle: number, radius: number, y: number, draw: (depth: number) => void) => {
    const { x, depth } = around(angle, radius)
    return {
      depth,
      draw() {
        ctx.save()
        ctx.translate(x, y + depth * 9)
        ctx.scale(1 + depth * 0.09, 1 + depth * 0.09)
        draw(depth)
        ctx.restore()
      },
    }
  }

  // The free hand goes to the mouth when shy, and waves in a jump.
  const worn = [
    wear(-1.25 + shy * 0.85 + turn, 91, 38 - shy * 20 - sin(jump * PI) * 50, (depth) => {
      const lean = -around(-1.25 + turn, 1).x * (0.75 - shy * 0.6) + jump * sin(seconds * 22) * 0.25
      oval(ctx, 0, 3, 17, 26, '#8f82d650', lean)
      oval(ctx, 0, 0, 16, 25, depth < 0 ? tint[1] : tint[0], lean)
    }),
  ]
  if (lantern) {
    worn.push(
      wear(-0.8 + turn, 66, -94, (depth) => {
        // It faces outwards, so it narrows as it nears the edge.
        ctx.rotate(-0.4 * cos(turn))
        ctx.scale(max(0.4, Math.abs(depth)), 1)
        for (let i = 0; i < 5; i++) {
          const angle = (i / 5) * TAU - PI / 2
          oval(ctx, cos(angle) * 12, sin(angle) * 12, 10.5, 8.5, depth < 0 ? '#d97fae' : '#ff9db8', angle)
        }
        if (depth > 0) oval(ctx, 0, 0, 6.5, 6.5, '#ffd76e')
      }),
      wear(1.3 + turn, 108, 22, () => {
        ctx.save()
        ctx.rotate(drift * 0.35 + 0.07 * sin(seconds * 2) - sin(jump * PI) * 0.3 * cos(turn))
        stroke(ctx, 'M-15 26C-15 0 15 0 15 26', INK, 4)
        ctx.fillStyle = INK
        ctx.beginPath()
        ctx.roundRect(-21, 24, 42, 9, 4)
        ctx.roundRect(-23, 78, 46, 10, 4)
        ctx.fill()
        ctx.fillStyle = '#ffe7a3'
        ctx.beginPath()
        ctx.roundRect(-19, 33, 38, 45, 8)
        ctx.fill()
        const lick = sin(seconds * 9) * 1.5
        ctx.fillStyle = '#ff9d3d'
        ctx.fill(new Path2D(`M0 ${41 - lick}C11 53 12 60 8 68Q0 76 -8 68C-12 60 -7 54 0 ${41 - lick}Z`))
        oval(ctx, 0, 65, 4.5, 6, '#fff6d8')
        stroke(ctx, 'M-19 36V76M19 36V76', INK, 3.5)
        ctx.restore()
        oval(ctx, -8 * sin(1.3 + turn), 3, 26, 16, tint[0], 0.2 * sin(1.3 + turn))
      }),
    )
  }
  worn.sort((a, b) => a.depth - b.depth)
  for (const { depth, draw } of worn) if (depth < 0) draw()

  // The hem is a ring of ten lobes. Only its near half shows, and it turns with the rest.
  const body = new Path2D()
  body.moveTo(-90, 4)
  body.bezierCurveTo(-90, -72, -52, -114, 0, -114)
  body.bezierCurveTo(52, -114, 90, -72, 90, 4)
  body.bezierCurveTo(91, 44, 96 + sway * 0.5, 78, EDGE + sway, 108)
  for (let i = 0; i <= 60; i++) {
    const angle = PI / 2 - (i / 60) * PI
    const lobe = Math.abs(sin((angle - turn) * 5)) ** 0.7
    body.lineTo(EDGE * sin(angle) + sway, 108 + 9 * cos(angle) + lobe * (21 + 5 * sin(seconds * 2.6 + angle * 3)))
  }
  body.bezierCurveTo(-96 + sway * 0.5, 78, -91, 44, -90, 4)
  ctx.fillStyle = fade(ctx, -114, 146, [tint[0], tint[0], tint[1]])
  ctx.fill(body)

  ctx.save()
  ctx.clip(body)
  // Both sides fall away into shade.
  const round = ctx.createLinearGradient(-100, 0, 100, 0)
  for (const [at, colour] of [
    [0, '#7f71cc80'],
    [0.24, '#8f82d626'],
    [0.42, '#8f82d600'],
    [0.7, '#8f82d600'],
    [1, '#7f71cc66'],
  ] as const)
    round.addColorStop(at, colour)
  ctx.fillStyle = round
  ctx.fillRect(-150, -120, 300, 290)
  // A fold runs up from between each two lobes.
  for (let i = 0; i < 10; i++) {
    const { x, depth } = around((i / 10) * TAU + turn, EDGE)
    if (depth < 0.08) continue
    const top = 70 + ((i * 7) % 5) * 7
    stroke(ctx, `M${x * 0.9 + sway * 0.4} ${top}Q${x * 0.95 + sway * 0.7} ${top + 30} ${x + sway} 150`, '#8779cf3d', 8 * depth)
  }
  if (lantern) {
    const lamp = lanternOf(turn)
    const lit = smooth(-0.35, 0.4, lamp.depth)
    // With the lantern behind it, the near side goes dim.
    ctx.fillStyle = '#5f52b0'
    const alpha = ctx.globalAlpha
    ctx.globalAlpha = alpha * 0.34 * (1 - lit)
    ctx.fillRect(-150, -120, 300, 290)
    ctx.globalAlpha = alpha * (0.25 + 0.75 * lit)
    glow(ctx, lamp.x * 1.18, 60, 175, [
      [0, '#ffc060c0'],
      [0.5, '#ffd08058'],
      [1, '#ffd58a00'],
    ])
    ctx.globalAlpha = alpha
  }
  // The moon's shine stays where it is while the ghost turns under it.
  oval(ctx, 26, -88, 19, 8.5, '#ffffffd0', 0.5)

  // Draws one part of the face, flattened as it goes round the side.
  const face = (angle: number, y: number, draw: () => void) => {
    const { x, depth } = around(angle + turn, 90)
    if (depth < 0.04) return
    ctx.save()
    ctx.translate(x, y - 22 + look.y * 8 + depth * 5)
    ctx.scale(depth, 1)
    draw()
    ctx.restore()
  }
  const blink = seconds % 4.3 < 0.14 || (seconds + 1.9) % 9 < 0.14
  for (const eye of [-1, 1]) {
    face(eye * 0.58, 20, () => oval(ctx, 0, 0, 17, 9.5, shy > 0.3 ? '#ff7f9fc0' : '#ff9fb399'))
    face(eye * 0.33, -4, () => {
      if (shy > 0.5 || blink) {
        stroke(ctx, `M-11 0q11 ${shy > 0.5 ? -13 : 9} 22 0`, INK, 5.5)
        return
      }
      oval(ctx, 0, 0, 11, 14.5, INK)
      oval(ctx, 3.4, -5.5, 3.9, 4.6, '#ffffff')
      oval(ctx, -3.5, 5.5, 2, 2.2, '#ffffffb0')
    })
  }
  face(0, 15, () => {
    if (jump) oval(ctx, 0, 8, 9, 12, INK)
    else stroke(ctx, 'M-9 0q4.5 7 9 0q4.5 7 9 0', INK, 4.2)
  })
  ctx.restore()

  for (const { depth, draw } of worn) if (depth >= 0) draw()
  ctx.restore()
}

/* ----------------------------------- Scene ---------------------------------- */

type Ghost = Spot & { drift: number; tint: [string, string]; size: number }

// Paints the still parts once and returns the function that draws one moment.
function createScene(canvas: HTMLCanvasElement, width: number, scale: number) {
  canvas.width = Math.round(width * scale)
  canvas.height = Math.round(HEIGHT * scale)
  const ctx = canvas.getContext('2d')!
  const random = seeded(3)
  const night = layer(width, HEIGHT, scale, (to) => {
    paintSky(to, width)
    paintField(to, width, NIGHT)
  })
  const day = layer(width, HEIGHT, scale, (to) => paintField(to, width, LIT))
  const pool = layer(1100, 620, scale)

  // Grass that moves: some among the rest, and a tall dark row along the bottom.
  const tufts = Array.from({ length: Math.round(width * 0.34) }, (_, i) => {
    const front = i % 2 === 0
    const y = front ? random(985, 1030) : random(HORIZON + 90, 960)
    return {
      x: random(-20, width + 20),
      y,
      front,
      height: front ? random(50, 125) : random(20, 38) * (0.4 + (y - HORIZON) / 500),
      lean: random(-0.4, 0.5),
      shade: front ? random(0, 2.4) : random(1, 4.4),
      phase: random(0, 1.4),
    }
  }).sort((a, b) => a.y - b.y)
  const stars = Array.from({ length: 16 }, () => ({ x: random(0, width), y: random(20, 300), phase: random(0, TAU) }))
  const flies = Array.from({ length: Math.round(min(22, 9 + width / 120)) }, () => ({
    x: random(0, width),
    y: random(500, 900),
    pace: random(0.2, 0.45),
    phase: random(0, TAU),
  }))

  return (seconds: number, ghosts: Ghost[], mood: Omit<Mood, 'seconds' | 'drift' | 'jump'>, since: number) => {
    const [lead] = ghosts
    const flame = 1 + 0.025 * sin(seconds * 8) + 0.02 * sin(seconds * 13)
    // The little ones jump a moment after the first.
    const jumpOf = (i: number) => smooth(0, 1, (since - i * 0.13) / 1.25) % 1
    const held = lanternOf(turnOf({ jump: jumpOf(0), look: mood.look }))
    const lamp = { x: lead.x + held.x * lead.size, y: lead.y + (80 + held.depth * 9) * lead.size }
    const lift = 85 * lead.size * sin(jumpOf(0) * PI)
    // The lantern's own glow, behind the ghosts or before them.
    const shine = (alpha: number) => {
      ctx.globalCompositeOperation = 'lighter'
      ctx.globalAlpha = alpha
      glow(ctx, lamp.x, lamp.y + 4 - lift, 300 * flame, [
        [0, '#ffc46a70'],
        [0.12, '#ffb65628'],
        [0.45, '#ff9f4a10'],
        [1, '#ff9f4a00'],
      ])
      ctx.globalCompositeOperation = 'source-over'
      ctx.globalAlpha = 1
    }
    const before = smooth(-0.35, 0.4, held.depth)
    const floorY = (ghost: Ghost) => ghost.y + 175 * lead.size

    ctx.setTransform(scale, 0, 0, scale, 0, 0)
    ctx.lineCap = ctx.lineJoin = 'round'
    ctx.drawImage(night.canvas, 0, 0, width, HEIGHT)
    for (const { x, y, phase } of stars) {
      const arm = 3 + 5 * (0.5 + 0.5 * sin(seconds * 1.4 + phase)) ** 2
      ctx.fillStyle = '#fff3dc'
      ctx.beginPath()
      ctx.moveTo(x, y - arm)
      ctx.quadraticCurveTo(x, y, x + arm, y)
      ctx.quadraticCurveTo(x, y, x, y + arm)
      ctx.quadraticCurveTo(x, y, x - arm, y)
      ctx.quadraticCurveTo(x, y, x, y - arm)
      ctx.fill()
    }

    // The lit field shows only inside the lantern's pool of light.
    const left = lamp.x - 550
    const top = lamp.y - 250
    const wash = pool.ctx
    wash.globalCompositeOperation = 'source-over'
    wash.clearRect(0, 0, 1100, 620)
    wash.drawImage(day.canvas, -left, -top, width, HEIGHT)
    wash.globalCompositeOperation = 'destination-in'
    wash.save()
    wash.translate(550, 330)
    wash.scale(1, 0.55)
    const mask = wash.createRadialGradient(0, 0, 30, 0, 0, 530 * flame)
    mask.addColorStop(0, '#000')
    mask.addColorStop(0.3, '#000000d8')
    mask.addColorStop(0.65, '#00000050')
    mask.addColorStop(1, '#0000')
    wash.fillStyle = mask
    wash.fillRect(-550, -620, 1100, 1160)
    wash.restore()
    ctx.drawImage(pool.canvas, left, top, pool.canvas.width / scale, pool.canvas.height / scale)

    const grass = (front: boolean) => {
      for (const tuft of tufts) {
        if (tuft.front !== front) continue
        const near = exp(-(((tuft.x - lamp.x) / 270) ** 2) - ((tuft.y - lamp.y - 80) / 165) ** 2)
        const gust = 0.12 * sin(seconds * 1.5 - tuft.x * 0.008 + tuft.phase) + 0.1 * sin(seconds * 2.7 + tuft.phase * 4)
        const push = near * lead.drift * 0.7
        for (let i = -2; i <= 2; i++) {
          const height = tuft.height * (1 - Math.abs(i) * 0.15)
          const at = min(4, floor(tuft.shade + (i + 2) * 0.3))
          for (const [look, alpha] of [
            [NIGHT, 1],
            [LIT, near * 0.9],
          ] as const) {
            if (alpha < 0.03) continue
            ctx.globalAlpha = alpha
            ctx.fillStyle = look.blades[at]
            ctx.beginPath()
            blade(ctx, tuft.x + i * height * 0.1, tuft.y, height, height * (tuft.lean + i * 0.17 + gust + push), front ? 4 : 2.2)
            ctx.fill()
          }
        }
      }
      ctx.globalAlpha = 1
    }
    grass(false)

    for (const ghost of ghosts) {
      ctx.save()
      ctx.translate(ghost.x, floorY(ghost) + (ghost === lead ? 0 : -45))
      ctx.scale(1, 0.2)
      glow(ctx, 0, 0, 120 * ghost.size, [
        [0, '#14184ab0'],
        [0.5, '#14184a70'],
        [1, '#14184a00'],
      ])
      ctx.restore()
    }
    // Fireflies stay behind the ghosts, or they would blot out a face.
    ctx.globalCompositeOperation = 'lighter'
    for (const { x, y, pace, phase } of flies) {
      ctx.globalAlpha = max(0, sin(seconds * (0.8 + pace) + phase * 3))
      glow(ctx, x + 70 * sin(seconds * pace + phase), y + 32 * cos(seconds * pace * 1.4 + phase * 2), 17, [
        [0, '#fff7c4'],
        [0.16, '#ffe98a'],
        [0.3, '#ffdf7038'],
        [1, '#ffdf7000'],
      ])
    }
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = 1
    shine(1 - before)
    // The little ones are drawn first, so they come up from behind.
    for (let i = ghosts.length - 1; i >= 0; i--) {
      const ghost = ghosts[i]
      const jump = jumpOf(i)
      ctx.save()
      ctx.translate(ghost.x, ghost.y + 9 * sin(seconds * 1.9 - i * 1.1) - 85 * ghost.size * sin(jump * PI))
      ctx.scale(ghost.size, ghost.size)
      drawGhost(ctx, { ...mood, seconds: seconds + i * 1.3, drift: ghost.drift, jump }, ghost.tint, !i)
      ctx.restore()
    }

    shine(before)
    grass(true)
  }
}

// Runs the meadow on a canvas. It rests while off screen, in a hidden tab, or paused.
export function createMeadow(canvas: HTMLCanvasElement) {
  const moving = !matchMedia('(prefers-reduced-motion: reduce)').matches
  const ghosts: Ghost[] = [
    { x: 0, y: 0, drift: 0, size: 1, tint: ['#fffaf2', '#cfc3f7'] },
    { x: 0, y: 0, drift: 0, size: 0.46, tint: ['#ffe9ef', '#e0b4e6'] },
    { x: 0, y: 0, drift: 0, size: 0.34, tint: ['#e6f7ff', '#a9bdf2'] },
  ]
  // In scene units, once there is a cursor.
  let pointer: Spot | undefined
  let draw: ReturnType<typeof createScene> | undefined
  let width = 0
  let going = moving
  let seen = true
  let frame = 0
  let last = 0
  let seconds = 1
  let jumped = -9
  let shy = 0
  const look = { x: 0.35, y: 0.2 }

  const paint = () => draw?.(seconds, ghosts, { look, shy }, seconds - jumped)

  function step(delta: number) {
    const [lead] = ghosts
    const ease = (rate: number) => 1 - exp(-delta * rate)
    const near = pointer ? hypot(pointer.x - lead.x, pointer.y - lead.y) : 999
    shy += (smooth(170, 110, near) - shy) * ease(7)

    // It comes to see the cursor, but keeps its distance.
    const edge = min(width * 0.3, 190)
    const away = pointer ? sign(lead.x - pointer.x) || 1 : 0
    const to = {
      x: pointer ? pointer.x + away * 210 : width * (0.47 + 0.16 * sin(seconds * 0.32)),
      y: pointer ? 640 + 90 * smooth(450, 950, pointer.y) : 690,
    }
    to.x = max(edge, min(width - edge, to.x))
    const speed = max(-520, min(520, (to.x - lead.x) * 1.5))
    lead.x += speed * delta
    lead.y += (to.y - lead.y) * ease(1.4)
    lead.drift += (speed / 520 - lead.drift) * ease(5)

    ghosts.slice(1).forEach((ghost, i) => {
      const behind = lead.x - lead.size * (150 + i * 78)
      const dx = behind - ghost.x
      ghost.x += dx * ease(1.9 - i * 0.5)
      ghost.y += (lead.y + 62 * lead.size + i * 12 - ghost.y) * ease(2)
      ghost.drift += (max(-1, min(1, dx / 260)) - ghost.drift) * ease(5)
    })

    const gaze = pointer ?? { x: lead.x + 150 * sin(seconds * 0.7), y: lead.y + 40 }
    look.x += (max(-1, min(1, (gaze.x - lead.x) / 260)) - look.x) * ease(6)
    look.y += (max(-1, min(1, (gaze.y - lead.y) / 260)) - look.y) * ease(6)
  }

  function tick(now: number) {
    const delta = min(0.05, (now - last) / 1000)
    last = now
    seconds += delta
    step(delta)
    paint()
    frame = requestAnimationFrame(tick)
  }

  function run() {
    cancelAnimationFrame(frame)
    last = performance.now()
    if (going && seen) frame = requestAnimationFrame(tick)
  }

  function onMove(event: PointerEvent) {
    const box = canvas.getBoundingClientRect()
    pointer = {
      x: ((event.clientX - box.left) / box.width) * width,
      y: ((event.clientY - box.top) / box.height) * HEIGHT,
    }
  }
  const onLeave = () => {
    pointer = undefined
  }
  const onClick = () => {
    if (seconds - jumped > 1.6) jumped = seconds
  }

  const resize = new ResizeObserver(() => {
    const box = canvas.getBoundingClientRect()
    if (!box.width || !box.height) return
    width = HEIGHT * max(0.4, min(3.6, box.width / box.height))
    draw = createScene(canvas, width, min((devicePixelRatio * box.height) / HEIGHT, 2300 / width, 1.6))
    const size = min(1, width / 640)
    ghosts[0].size = size
    ghosts[1].size = size * 0.46
    ghosts[2].size = size * 0.34
    ghosts.forEach((ghost, i) => {
      ghost.x = width * 0.5 - (i && size * (150 + (i - 1) * 78))
      ghost.y = 690 + (i && size * (50 + i * 12))
    })
    paint()
  })
  const sight = new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting
    run()
  })
  resize.observe(canvas)
  sight.observe(canvas)
  canvas.addEventListener('pointermove', onMove)
  canvas.addEventListener('pointerleave', onLeave)
  canvas.addEventListener('click', onClick)

  return {
    moving,
    move(on: boolean) {
      going = on
      run()
    },
    destroy() {
      cancelAnimationFrame(frame)
      resize.disconnect()
      sight.disconnect()
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerleave', onLeave)
      canvas.removeEventListener('click', onClick)
    },
  }
}
