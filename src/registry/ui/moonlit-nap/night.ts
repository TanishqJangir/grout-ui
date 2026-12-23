// The scene is drawn 1000 units tall and as wide as its box asks for.
const HEIGHT = 1000

const { sin, cos, PI, max, min, floor, exp, abs } = Math
const TAU = PI * 2

type Ctx = CanvasRenderingContext2D
type Pointer = { x: number; y: number; force: number }
type Blade = {
  x: number
  y: number
  height: number
  lean: number
  half: number
  shade: number
  phase: number
}

// Night greens, from deep shadow to moonlight. Wind moves a blade up this list.
const GRASS = ['#0b2630', '#0f323a', '#164446', '#1f5953', '#2f7263', '#4d9479', '#86bd98']

// Seeded, so the field is the same on every visit and every resize.
function seeded(seed: number) {
  return (from = 0, to = 1) => {
    seed = (seed + 0x6d2b79f5) | 0
    let n = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    n = (n + Math.imul(n ^ (n >>> 7), 61 | n)) ^ n
    return from + ((to - from) * ((n ^ (n >>> 14)) >>> 0)) / 4294967296
  }
}

// A picture painted once at screen resolution, with its origin at `left`, `top` from the corner.
function paint(
  width: number,
  height: number,
  left: number,
  top: number,
  scale: number,
  draw: (ctx: Ctx) => void,
) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(width * scale)
  canvas.height = Math.ceil(height * scale)
  const ctx = canvas.getContext('2d')!
  ctx.scale(scale, scale)
  ctx.translate(left, top)
  ctx.lineCap = ctx.lineJoin = 'round'
  draw(ctx)
  return (to: Ctx) => to.drawImage(canvas, -left, -top, canvas.width / scale, canvas.height / scale)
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

const fill = (ctx: Ctx, d: string, colour: string | CanvasGradient) => {
  ctx.fillStyle = colour
  ctx.fill(new Path2D(d))
}

const fade = (ctx: Ctx, top: number, bottom: number, stops: [number, string][]) => {
  const gradient = ctx.createLinearGradient(0, top, 0, bottom)
  for (const [at, colour] of stops) gradient.addColorStop(at, colour)
  return gradient
}

/* ----------------------------------- Cat ------------------------------------ */

// Curled up facing left. The origin is on the ground under the middle of the body.
const BODY =
  'M-116 -4 C-130 -46 -104 -96 -46 -114 C16 -132 92 -114 124 -66 C142 -36 138 -8 116 0 C60 10 -60 10 -116 -4Z'
const HEAD =
  'M-45 4 C-47 -12 -43 -24 -36 -32 C-39 -44 -40 -55 -37 -62 C-28 -59 -18 -51 -11 -43 C-4 -45 8 -45 15 -43 C22 -51 32 -58 41 -61 C43 -53 42 -42 38 -31 C45 -21 49 -6 45 9 C40 27 20 35 0 35 C-21 35 -41 25 -45 4Z'

function paintBody(ctx: Ctx) {
  const random = seeded(4)
  fill(
    ctx,
    BODY,
    fade(ctx, -122, 6, [
      [0, '#e9a066'],
      [0.4, '#c8743f'],
      [0.75, '#8d4a3f'],
      [1, '#54304a'],
    ]),
  )
  ctx.save()
  ctx.clip(new Path2D(BODY))
  // The back leg, folded under.
  const thigh = ctx.createRadialGradient(56, -66, 6, 66, -40, 70)
  thigh.addColorStop(0, '#e2945c')
  thigh.addColorStop(0.65, '#b9683d')
  thigh.addColorStop(1, '#b9683d00')
  ctx.fillStyle = thigh
  ctx.fillRect(-20, -120, 170, 130)
  stroke(ctx, 'M6 0 C-6 -40 20 -86 66 -88', '#7a3c3599', 5)
  for (const d of [
    'M-62 -116 C-60 -96 -66 -80 -76 -66',
    'M-34 -122 C-30 -98 -36 -76 -46 -60',
    'M-4 -126 C2 -104 -2 -82 -12 -66',
    'M28 -126 C36 -112 38 -102 36 -92',
    'M60 -120 C70 -104 74 -88 72 -72',
    'M90 -106 C100 -90 104 -74 100 -56',
    'M114 -82 C122 -68 124 -52 118 -36',
  ]) {
    stroke(ctx, d, '#8a432fb0', 11)
    stroke(ctx, d, '#6f3229a0', 5)
  }
  // Fur, combed from the back towards the ground.
  for (let i = 0; i < 1500; i++) {
    const x = random(-126, 136)
    const y = random(-124, 4)
    const lean = x * 0.05 + random(-3, 3)
    ctx.strokeStyle = random() < 0.5 - y * 0.002 ? '#ffd9a03a' : '#5b2b3a34'
    ctx.lineWidth = random(0.5, 1.6)
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(x + lean * 0.3, y + 4, x + lean, y + random(5, 12))
    ctx.stroke()
  }
  // Moonlight along the back.
  ctx.strokeStyle = fade(ctx, -124, -30, [
    [0, '#fff3d6'],
    [0.45, '#ffdca880'],
    [1, '#ffdca800'],
  ])
  ctx.lineWidth = 9
  ctx.stroke(new Path2D(BODY))
  ctx.restore()
  // Loose hairs break up the edge.
  for (let i = 0; i < 210; i++) {
    const angle = random(PI * 1.02, PI * 1.98)
    const x = 6 + 126 * cos(angle)
    const y = -30 + 90 * sin(angle) + 3
    if (
      !ctx.isPointInPath(new Path2D(BODY), (x + 170) * ctx.getTransform().a, (y + 150) * ctx.getTransform().a)
    )
      continue
    ctx.strokeStyle = random() < 0.6 ? '#ffe6bd90' : '#dd935c'
    ctx.lineWidth = random(0.6, 1.5)
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + cos(angle) * random(2, 5) + random(1, 5), y + sin(angle) * random(2, 5))
    ctx.stroke()
  }
}

function paintHead(ctx: Ctx) {
  const random = seeded(9)
  fill(
    ctx,
    HEAD,
    fade(ctx, -60, 36, [
      [0, '#e79c62'],
      [0.5, '#cf7d46'],
      [1, '#8f4e45'],
    ]),
  )
  fill(ctx, 'M-33 -33 C-35 -43 -35 -50 -33 -55 C-26 -51 -20 -46 -16 -40 C-22 -39 -28 -37 -33 -33Z', '#a4525a')
  fill(ctx, 'M35 -32 C38 -42 38 -49 37 -54 C30 -50 24 -46 19 -40 C25 -39 30 -36 35 -32Z', '#a4525a')
  ctx.save()
  ctx.clip(new Path2D(HEAD))
  oval(ctx, -10, 24, 21, 15, '#f3dcc0')
  oval(ctx, 11, 24, 21, 15, '#f3dcc0')
  oval(ctx, 0, 36, 26, 12, '#d9b6a6')
  for (const d of [
    'M1 -44 V-24',
    'M-12 -42 C-12 -34 -11 -30 -9 -26',
    'M14 -42 C14 -34 13 -30 11 -26',
    'M-46 0 L-31 3',
    'M-44 12 L-30 11',
    'M47 0 L33 3',
    'M46 12 L32 11',
  ])
    stroke(ctx, d, '#83402fc0', 5)
  for (let i = 0; i < 420; i++) {
    const x = random(-46, 46)
    const y = random(-46, 34)
    ctx.strokeStyle = random() < 0.6 ? '#ffe3b440' : '#5b2b3a30'
    ctx.lineWidth = random(0.4, 1.2)
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + x * 0.09, y + (y + 6) * 0.1 + random(-1, 2))
    ctx.stroke()
  }
  ctx.strokeStyle = fade(ctx, -62, 6, [
    [0, '#fff3d6'],
    [0.5, '#ffe0b090'],
    [1, '#ffe0b000'],
  ])
  ctx.lineWidth = 6
  ctx.stroke(new Path2D(HEAD))
  ctx.restore()
  // Closed eyes, nose and a small smile.
  stroke(ctx, 'M-30 1 C-26 8 -17 9 -12 3', '#3a1c2b', 3)
  stroke(ctx, 'M14 3 C19 9 28 8 32 1', '#3a1c2b', 3)
  fill(ctx, 'M-5 11 C-2 9 4 9 7 11 C6 15 3 17 1 17 C-1 17 -4 15 -5 11Z', '#c4666c')
  stroke(ctx, 'M1 17 V20 M1 20 C-2 25 -9 25 -12 21 M1 20 C4 25 11 25 14 21', '#5a2c38', 1.8)
  stroke(
    ctx,
    'M-22 18 C-38 15 -52 15 -66 18 M-22 22 C-38 23 -51 26 -63 31 M24 18 C40 15 54 15 68 18 M24 22 C40 23 53 26 65 31',
    '#fff2dcb0',
    1,
  )
}

function drawCat(ctx: Ctx, seconds: number, body: (to: Ctx) => void, head: (to: Ctx) => void) {
  const breath = 0.5 - 0.5 * cos(seconds * 1.35)
  // A soft shadow in the grass.
  ctx.save()
  ctx.translate(0, 6)
  ctx.scale(1, 0.17)
  const shadow = ctx.createRadialGradient(0, 0, 70, 0, 0, 178)
  shadow.addColorStop(0, '#06202acc')
  shadow.addColorStop(1, '#06202a00')
  ctx.fillStyle = shadow
  ctx.fillRect(-178, -178, 356, 356)
  ctx.restore()
  ctx.save()
  ctx.scale(1 + breath * 0.006, 1 + breath * 0.038)
  body(ctx)
  ctx.restore()

  // The tail wraps round the front, and only its tip dreams.
  const flick = max(0, sin(seconds * 0.7)) ** 8 * sin(seconds * 5)
  const tail = Array.from({ length: 61 }, (_, i) => {
    const t = i / 60
    const u = 1 - t
    const at = (a: number, b: number, c: number, d: number) =>
      u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d
    return { x: at(120, 156, 40, -40), y: at(-30, 22, 14, -4) - flick * 14 * t ** 6, r: 15 - 5 * t }
  })
  for (const { x, y, r } of tail) oval(ctx, x, y + 2, r + 1.5, r + 1.5, '#4d2838')
  tail.forEach(({ x, y, r }, i) =>
    oval(ctx, x, y, r, r, i > 52 ? '#f0d6b8' : i % 12 > 7 ? '#8a4632' : '#c3723f'),
  )
  tail.forEach(
    ({ x, y, r }, i) =>
      i > 6 && oval(ctx, x, y - r * 0.55, r * 0.5, r * 0.28, i > 52 ? '#fff6e2' : '#f2b47b70'),
  )

  oval(ctx, -66, -5, 26, 10, '#b98f84')
  oval(ctx, -68, -7, 25, 9, '#ecd2b6')
  ctx.save()
  ctx.translate(-88, -40 - breath * 2.2)
  ctx.rotate(-0.1 + breath * 0.018)
  oval(ctx, 4, 8, 44, 32, '#3c1f3355')
  head(ctx)
  ctx.restore()
  oval(ctx, -112, -3, 25, 10, '#b98f84')
  oval(ctx, -114, -5, 24, 9, '#f3dcc0')
  stroke(ctx, 'M-130 -6 v4 M-122 -7 v5', '#a5776e', 1.6)
}

/* ---------------------------------- Scene ----------------------------------- */

// The line of the hill the cat sleeps on.
const hill = (across: number) => 676 + 74 * (across - 0.5) ** 2 * 4 + 9 * sin(across * 9)

// Paints the still parts once and returns the function that draws one moment.
function createScene(canvas: HTMLCanvasElement, width: number, scale: number, pointer: Pointer) {
  canvas.width = Math.round(width * scale)
  canvas.height = Math.round(HEIGHT * scale)
  const ctx = canvas.getContext('2d')!
  const random = seeded(21)
  const middle = width / 2
  const catScale = min(1.45, width / 330)
  const catY = hill(0.5) + 78

  const sky = paint(width, HEIGHT, 0, 0, scale, (to) => {
    to.fillStyle = fade(to, 0, 720, [
      [0, '#070a22'],
      [0.35, '#121a47'],
      [0.7, '#2c3570'],
      [1, '#5b5b93'],
    ])
    to.fillRect(0, 0, width, HEIGHT)
    // The Milky Way: thousands of faint specks along a slope.
    for (let i = 0; i < width * 3; i++) {
      const x = random(0, width)
      const spread = random(-1, 1) * random(0, 1) * 190
      to.globalAlpha = random(0.05, 0.4)
      oval(to, x, 420 - (x / width) * 330 + spread, random(0.4, 1.1), random(0.4, 1.1), '#cdd6ff')
    }
    for (let i = 0; i < width * 0.3; i++) {
      const y = random(0, 1) ** 1.5 * 620
      const size = random(0.6, 1.9)
      to.globalAlpha = random(0.3, 0.95) * (1 - y / 900)
      oval(to, random(0, width), y, size, size, random() < 0.2 ? '#ffe2b8' : '#eef1ff')
    }
    to.globalAlpha = 1
    // Moonlight spilling from behind the title.
    const glow = to.createRadialGradient(middle, 265, 40, middle, 265, 620)
    glow.addColorStop(0, '#ffeec458')
    glow.addColorStop(0.35, '#c3c2ff26')
    glow.addColorStop(1, '#c3c2ff00')
    to.fillStyle = glow
    to.fillRect(0, 0, width, HEIGHT)
    // Far hills, each a little nearer and darker, with trees on the last.
    for (const [base, tall, colour, wave] of [
      [628, 46, '#474d86', 0.0042],
      [664, 38, '#30406f', 0.0065],
      [700, 30, '#1c3355', 0.0051],
    ] as const) {
      const ridge = (x: number) => base - tall * sin(x * wave + base) - tall * 0.4 * sin(x * wave * 2.7 + 2)
      to.fillStyle = colour
      to.beginPath()
      to.moveTo(0, HEIGHT)
      for (let x = 0; x <= width + 6; x += 6) to.lineTo(x, ridge(x))
      to.lineTo(width, HEIGHT)
      to.fill()
      if (base === 628) continue
      for (let i = 0; i < width * 0.09; i++) {
        const x = random(0, width)
        const size = random(5, 15) * (base === 700 ? 1.5 : 1)
        if (sin(x * 0.013 + base) < 0.1) continue
        for (let j = 0; j < 4; j++)
          oval(
            to,
            x + random(-size, size) * 0.6,
            ridge(x) - size * random(0.1, 1),
            size * 0.6,
            size * 0.6,
            colour,
          )
      }
    }
  })

  const ground = paint(width, HEIGHT, 0, 0, scale, (to) => {
    to.beginPath()
    to.moveTo(0, HEIGHT)
    for (let x = 0; x <= width + 6; x += 6) to.lineTo(x, hill(x / width))
    to.lineTo(width, HEIGHT)
    to.clip()
    to.fillStyle = fade(to, 660, HEIGHT, [
      [0, '#38786a'],
      [0.18, '#205650'],
      [0.55, '#123b40'],
      [1, '#081c27'],
    ])
    to.fillRect(0, 600, width, 400)
    const pool = to.createRadialGradient(middle, 740, 20, middle, 740, 430)
    pool.addColorStop(0, '#a9d8a550')
    pool.addColorStop(1, '#a9d8a500')
    to.fillStyle = pool
    to.fillRect(0, 600, width, 400)
  })

  const body = paint(340, 170, 170, 150, scale * catScale, paintBody)
  const head = paint(150, 110, 75, 68, scale * catScale, paintHead)
  const spark = paint(64, 64, 32, 32, scale, (to) => {
    const light = to.createRadialGradient(0, 0, 0, 0, 0, 32)
    for (const [at, colour] of [
      [0, '#fffbd0'],
      [0.09, '#fff08a'],
      [0.2, '#e6f06a66'],
      [1, '#c8f06a00'],
    ] as const)
      light.addColorStop(at, colour)
    to.fillStyle = light
    to.fillRect(-32, -32, 64, 64)
  })

  // Blades from the crest down, so near ones cover far ones. The cat goes in between.
  const blades: Blade[] = []
  const rows = 26
  for (let row = 0; row < rows; row++) {
    const near = row / (rows - 1)
    for (let x = random(-20, 0); x < width + 20; x += random(4, 11) * (0.75 + near * 0.9)) {
      const light = 1 - min(1, abs(x - middle) / 620)
      const y = hill(x / width) + 5 + near ** 1.25 * 330 + random(-7, 7)
      // Flattened where the cat lies, so its paws and tail show.
      const flat = y >= catY - 8 && y < catY + 62 && abs(x - middle) < 175 * catScale ? 0.36 : 1
      blades.push({
        x,
        y,
        height: (17 + near * 62) * random(0.55, 1.35) * flat,
        lean: random(-0.45, 0.45),
        half: 1.3 + near * 2.7,
        shade: 3.4 - near * 3.2 + light * 1.3 + random(-1.1, 1.1),
        phase: random(-0.8, 0.8),
      })
    }
  }
  blades.sort((a, b) => a.y - b.y)
  const behind = blades.filter((blade) => blade.y < catY)
  const front = blades.filter((blade) => blade.y >= catY)
  const twinkles = Array.from({ length: 34 }, () => ({
    x: random(0, width),
    y: random(10, 520),
    size: random(1.2, 2.6),
    phase: random(0, TAU),
  }))
  const flies = Array.from({ length: Math.round(min(34, 12 + width / 70)) }, () => ({
    x: random(0, width),
    y: random(590, 930),
    pace: random(0.16, 0.4),
    phase: random(0, TAU),
    size: random(0.5, 1.15),
  }))

  function drawGrass(list: Blade[], seconds: number) {
    // One path for each colour in each band of depth keeps the drawing calls few.
    const band = 140
    for (let start = 0; start < list.length; start += band) {
      const paths = GRASS.map(() => new Path2D())
      for (let i = start; i < min(start + band, list.length); i++) {
        const { x, y, height, lean, half, shade, phase } = list[i]
        const gust = (0.5 + 0.5 * sin(seconds * 0.95 - x * 0.0062 - y * 0.004)) ** 4
        const dx = x - pointer.x * width
        const dy = y - height / 2 - pointer.y * HEIGHT
        const push = pointer.force * exp(-(dx * dx + dy * dy) / 9000) * (dx < 0 ? -1 : 1)
        const bend = lean + 0.13 * sin(seconds * 1.9 + phase * 2 - x * 0.011) + 0.75 * gust + push
        const tipX = x + height * bend * 0.8
        const tipY = y - height / (1 + 0.24 * bend * bend)
        const path = paths[max(0, min(GRASS.length - 1, floor(shade + gust * 1.7)))]
        path.moveTo(x - half, y)
        path.quadraticCurveTo(x + (tipX - x) * 0.22 - half * 0.5, y - height * 0.68, tipX, tipY)
        path.quadraticCurveTo(x + (tipX - x) * 0.3 + half * 0.7, y - height * 0.6, x + half, y)
      }
      paths.forEach((path, i) => {
        ctx.fillStyle = GRASS[i]
        ctx.fill(path)
      })
    }
  }

  return (seconds: number) => {
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
    ctx.lineCap = ctx.lineJoin = 'round'
    ctx.globalAlpha = 1
    sky(ctx)

    for (const { x, y, size, phase } of twinkles) {
      const shine = (0.5 + 0.5 * sin(seconds * 1.3 + phase * 3)) ** 3
      ctx.globalAlpha = 0.25 + 0.75 * shine
      const arm = size * (1.5 + shine * 3)
      stroke(ctx, `M${x - arm} ${y}H${x + arm}M${x} ${y - arm}V${y + arm}`, '#f5f3ff', size * 0.4)
      oval(ctx, x, y, size * 0.7, size * 0.7, '#ffffff')
    }
    // A shooting star every 11 seconds.
    const fall = ((seconds + 7) % 11) / 0.9
    if (fall < 1) {
      const x = width * (0.12 + 0.62 * ((floor((seconds + 7) / 11) * 0.37) % 1)) + fall * 330
      const y = 70 + fall * 130
      const trail = ctx.createLinearGradient(x - 130, y - 51, x, y)
      trail.addColorStop(0, '#ffffff00')
      trail.addColorStop(1, '#ffffff')
      ctx.globalAlpha = sin(PI * fall)
      ctx.strokeStyle = trail
      ctx.lineWidth = 2.4
      ctx.beginPath()
      ctx.moveTo(x - 130, y - 51)
      ctx.lineTo(x, y)
      ctx.stroke()
    }
    // Mist lies in the valley.
    for (let i = 0; i < 3; i++) {
      ctx.save()
      ctx.translate(width * (0.5 + 0.42 * sin(seconds * 0.045 + i * 2.1)), 668 + i * 14)
      ctx.scale(5.4, 0.42)
      const mist = ctx.createRadialGradient(0, 0, 0, 0, 0, 110)
      mist.addColorStop(0, '#b9c0ee55')
      mist.addColorStop(1, '#b9c0ee00')
      ctx.globalAlpha = 1
      ctx.fillStyle = mist
      ctx.fillRect(-110, -110, 220, 220)
      ctx.restore()
    }

    ctx.globalAlpha = 1
    ground(ctx)
    drawGrass(behind, seconds)
    ctx.save()
    ctx.translate(middle + 8 * catScale, catY)
    ctx.scale(catScale, catScale)
    drawCat(ctx, seconds, body, head)
    for (let i = 0; i < 3; i++) {
      const life = (seconds * 0.21 + i / 3) % 1
      ctx.save()
      ctx.translate(-112 - life * 34 + 7 * sin(life * 7 + i), -104 - life * 74)
      ctx.rotate(-0.2 + 0.25 * sin(life * 5))
      ctx.scale(0.5 + life * 0.9, 0.5 + life * 0.9)
      ctx.globalAlpha = sin(PI * life) * 0.9
      stroke(ctx, 'M-6 -7H6L-6 7H6', '#fff1cf', 2.6)
      ctx.restore()
    }
    ctx.restore()
    ctx.globalAlpha = 1
    drawGrass(front, seconds)

    // Fireflies wander, blink, and drift towards the cursor.
    ctx.globalCompositeOperation = 'lighter'
    for (const { x, y, pace, phase, size } of flies) {
      const home = {
        x: x + 95 * sin(seconds * pace + phase) + 30 * sin(seconds * pace * 2.7),
        y: y + 42 * cos(seconds * pace * 1.3 + phase * 2),
      }
      const dx = pointer.x * width - home.x
      const dy = pointer.y * HEIGHT - home.y
      const pull = pointer.force * 0.55 * exp(-(dx * dx + dy * dy) / 60000)
      ctx.save()
      ctx.translate(home.x + dx * pull, home.y + dy * pull)
      ctx.scale(size, size)
      ctx.globalAlpha = 0.08 + 0.92 * max(0, sin(seconds * (0.9 + pace) + phase * 4)) ** 1.6
      spark(ctx)
      ctx.restore()
    }
    ctx.globalCompositeOperation = 'source-over'
  }
}

// Runs the night on a canvas. It rests while off screen, in a hidden tab, or paused.
export function createNight(canvas: HTMLCanvasElement) {
  const pointer: Pointer = { x: 0.5, y: 0, force: 0 }
  let draw: ((seconds: number) => void) | undefined
  let moving = !matchMedia('(prefers-reduced-motion: reduce)').matches
  let seen = true
  let frame = 0
  let last = 0
  // Starts where the still picture looks best: a gust passing and fireflies lit.
  let seconds = 3

  function tick(now: number) {
    const delta = min(0.1, (now - last) / 1000)
    last = now
    seconds += delta
    pointer.force *= exp(-delta * 1.1)
    draw?.(seconds)
    frame = requestAnimationFrame(tick)
  }

  function run() {
    cancelAnimationFrame(frame)
    last = performance.now()
    if (moving && seen) frame = requestAnimationFrame(tick)
  }

  function onPointer(event: PointerEvent) {
    const box = canvas.getBoundingClientRect()
    pointer.x = (event.clientX - box.left) / box.width
    pointer.y = (event.clientY - box.top) / box.height
    pointer.force = 1
  }

  const resize = new ResizeObserver(() => {
    const { width, height } = canvas.getBoundingClientRect()
    if (!width || !height) return
    const across = HEIGHT * max(0.4, min(3.4, width / height))
    draw = createScene(canvas, across, min((devicePixelRatio * height) / HEIGHT, 2300 / across), pointer)
    draw(seconds)
  })
  const sight = new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting
    run()
  })
  resize.observe(canvas)
  sight.observe(canvas)
  canvas.addEventListener('pointermove', onPointer)
  canvas.addEventListener('pointerdown', onPointer)

  return {
    moving,
    move(on: boolean) {
      moving = on
      run()
    },
    destroy() {
      cancelAnimationFrame(frame)
      resize.disconnect()
      sight.disconnect()
      canvas.removeEventListener('pointermove', onPointer)
      canvas.removeEventListener('pointerdown', onPointer)
    },
  }
}
