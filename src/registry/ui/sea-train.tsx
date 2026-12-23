'use client'

import { useEffect, useRef, type ReactNode } from 'react'

/* ---------------------------------- Colours --------------------------------- */

// Every pixel is a number: which tone it is, how much haze lies over it, and how deep it is
// mirrored in the water. A new theme only swaps the colours those numbers stand for.
const SKY = 0 // 24 tones from the top of the sky down, then 8 for where a cloud catches the most light
const LAND = 32 // 8, mountains from shade to light
const DISC = 40 // 6, the sun or moon, from its marks to its face
const STAR = 46
const GLINT = 47
// The train and its line: these keep their own reflection.
const BODY = 48 // 5, from shade to light
const ROOF = 53 // 3
const GLASS = 56 // 3, from dark to lit
const STRIPE = 59
const IRON = 60 // 3
const STONE = 63 // 4
const LAMP = 67
const TONES = 68

const HAZE = 1 << 7
const WET = 1 << 10

type Theme = 'dawn' | 'day' | 'dusk' | 'night' | 'rain'
type Look = {
  // Each list is blended into as many tones as its group has.
  sky: string
  cloud: string
  land: string
  disc: string
  // Star, glint, haze, deep water.
  lone: string
  body: string
  roof: string
  glass: string
  // Stripe, then iron, stone and the lamp.
  stripe: string
  iron: string
  stone: string
  lamp: string
  // Where the sun or moon hangs, as a part of the width and of the sky's height, then its size,
  // how far its glow reaches, how many stars are out, and how hard it rains.
  at: number[]
}

const THEMES: Record<Theme, Look> = {
  dawn: {
    sky: '5b7299 788bab 9aa3bb bcb6c3 d8c5c1 ecd3bd f8e2c0 fff0d2',
    cloud: 'fff2da fffaf0',
    land: '4c5a78 66708a 8b8c9e',
    disc: 'fff2cc fffbe8',
    lone: 'ffffff fff6dc f3dcc4 3a5670',
    body: '7d7f8f a9a6aa d3cbc2 ece2d3 fff6e6',
    roof: '4e566c 6f768a 9b9ca8',
    glass: '39475d 8b93a0 ffe9b0',
    stripe: 'a5534f',
    iron: '39445a 566076 7d8496',
    stone: '4c566a 727889 9c9ba4 c9c0bb',
    lamp: 'fffbe0',
    at: [0.72, 0.76, 0.036, 0.6, 0, 0],
  },
  day: {
    sky: '2a5f9e 3b73b0 5389c1 709fcf 90b6db b0cbe5 cbdcea dfe8ec',
    cloud: 'e6edf0 ffffff',
    land: '35506a 4d6b7e 73909a',
    disc: 'fffdf2 ffffff',
    lone: 'ffffff ffffff d3e2ec 14456b',
    body: '8d959b b9bfc1 dcdedb f0f0ea ffffff',
    roof: '4f5c68 75828c a3adb3',
    glass: '1f3345 44627a 9fc0d4',
    stripe: 'b8443c',
    iron: '2f3f4d 4d5e6c 7b8b96',
    stone: '55626b 818b90 aeb3b2 d5d5cf',
    lamp: 'fffbe0',
    at: [0.87, 0.2, 0.022, 0.5, 0, 0],
  },
  dusk: {
    sky: '232c4d 36395f 534a70 7a5c79 a7707a d28a72 f2ab70 ffd08c',
    cloud: 'ffd69a ffeccb',
    land: '252a47 38375a 5b4a69',
    disc: 'ffe9b4 fff8dc',
    lone: 'fff4e0 ffe2a6 efa777 1d2745',
    body: '3b3852 5d5064 8d7072 bf9580 eec39a',
    roof: '22253e 3a3852 7a5f6c',
    glass: '2a2c46 b98a62 ffdc92',
    stripe: '7c3643',
    iron: '1b1e36 2f2f4b 5a4a60',
    stone: '23263f 3d3a54 655468 a97f78',
    lamp: 'fff3c8',
    at: [0.7, 0.76, 0.042, 0.72, 0.16, 0],
  },
  night: {
    sky: '060a18 0a1122 101a2f 18253e 22324e 2f425f 3f5471 526884',
    cloud: '5b7089 93a5b8',
    land: '080e1c 101929 1c283b',
    disc: 'b9b7a8 d6d3c2 efecdd fbf9ef',
    lone: 'f0f4ff dfe8f2 3a4d69 050a16',
    body: '1a2233 2a3447 414c60 5f6b80 8894a6',
    roof: '0a101d 172032 36435a',
    glass: '1a2233 c08f4c ffd98a',
    stripe: '4a2532',
    iron: '070c17 131b2b 2b384d',
    stone: '0a101d 172133 2a374b 4d5d73',
    lamp: 'fff1c4',
    at: [0.87, 0.24, 0.042, 0.4, 1, 0],
  },
  rain: {
    sky: '252d36 2e3741 39434e 47525d 57636e 6a757f 808b93 98a2a7',
    cloud: 'a5adb1 b9c0c2',
    land: '1f2831 2e3943 46525c',
    disc: 'b9c0c2 c9cfd0',
    lone: 'e6ebec c8d1d5 8c979e 18232b',
    body: '545d65 757e85 989fa3 b4b9ba cfd2d0',
    roof: '272f38 434d56 6b757c',
    glass: '222c35 a88b58 ffe0a0',
    stripe: '8c3f3d',
    iron: '171e26 2c353e 4d5861',
    stone: '262f37 424c54 667077 8a9397',
    lamp: 'fff4cc',
    at: [0.7, 0.95, 0, 0.5, 0, 1],
  },
}

const { sin, hypot, min, max, floor, ceil, round, sqrt, abs, exp, PI } = Math
const clamp = (v: number, lo: number, hi: number) => max(lo, min(hi, v))
const rgb = (hex: string) => [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16))

// All the tones of a theme, as one run of red, green, blue. Haze and deep water come last.
function tonesOf(theme: Theme) {
  const look = THEMES[theme]
  const [star, glint, haze, deep] = look.lone.split(' ')
  const blend = (list: string, count: number) => {
    const stops = list.split(' ').map(rgb)
    return Array.from({ length: count }, (_, i) => {
      const at = count === 1 ? 0 : (i / (count - 1)) * (stops.length - 1)
      const from = stops[floor(at)]
      const to = stops[min(floor(at) + 1, stops.length - 1)]
      return from.map((v, c) => v + (to[c] - v) * (at % 1))
    }).flat()
  }
  return [
    ...blend(look.sky, 24), ...blend(look.cloud, 8), ...blend(look.land, 8),
    ...blend(look.disc, 6), ...rgb(star), ...rgb(glint), ...blend(look.body, 5), ...blend(look.roof, 3),
    ...blend(look.glass, 3), ...rgb(look.stripe), ...blend(look.iron, 3), ...blend(look.stone, 4),
    ...rgb(look.lamp), ...rgb(haze), ...rgb(deep),
  ]
}

// The final colour of every number a pixel can be.
function mixColours(tones: number[], colours: Uint32Array) {
  const [haze, deep] = [TONES * 3, TONES * 3 + 3]
  for (let wet = 0; wet < 8; wet++)
    for (let fog = 0; fog < 8; fog++)
      for (let tone = 0; tone < TONES; tone++) {
        const [r, g, b] = [0, 1, 2].map((c) => {
          const dry = tones[tone * 3 + c] + (tones[haze + c] - tones[tone * 3 + c]) * (fog / 8)
          return dry + (tones[deep + c] - dry) * (wet / 8)
        })
        colours[tone + fog * HAZE + wet * WET] = (255 << 24) | (b << 16) | (g << 8) | r
      }
}

/* ----------------------------------- Noise ---------------------------------- */

// Seeded, so the sky is the same on every visit and every resize.
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let n = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    n = (n + Math.imul(n ^ (n >>> 7), 61 | n)) ^ n
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296
  }
}

// A number from 0 to 1 that is always the same for the same pixel.
function hash(x: number, y: number) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

// Smooth noise from 0 to 1 that repeats every `wrap` steps sideways.
function noise(x: number, y: number, wrap: number) {
  const ix = floor(x)
  const iy = floor(y)
  const fx = x - ix
  const fy = y - iy
  const ux = fx * fx * (3 - 2 * fx)
  const uy = fy * fy * (3 - 2 * fy)
  const a = ((ix % wrap) + wrap) % wrap
  const b = (a + 1) % wrap
  const top = hash(a, iy) + (hash(b, iy) - hash(a, iy)) * ux
  const low = hash(a, iy + 1) + (hash(b, iy + 1) - hash(a, iy + 1)) * ux
  return top + (low - top) * uy
}

// Layers of it, each twice as fine and half as strong.
function layered(x: number, y: number, wrap: number, layers: number) {
  let sum = 0
  let size = 0.5
  for (let i = 0; i < layers; i++) {
    sum += noise(x, y + i * 37, wrap) * size
    x *= 2
    y *= 2
    wrap *= 2
    size /= 2
  }
  return sum / (1 - size * 2)
}

// The dither: a fixed 4 by 4 pattern of thresholds that mixes two tones without a third.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16)
const dither = (x: number, y: number) => BAYER[(y & 3) * 4 + (x & 3)]

/* ----------------------------------- Scene ---------------------------------- */

// Waves to look up while drawing: a square that repeats both ways.
const SWELL = 128
function paintSwell() {
  const swell = new Float32Array(SWELL * SWELL)
  const random = seeded(5)
  const waves = Array.from({ length: 34 }, () => {
    const fx = round((random() - 0.5) * 14)
    const fy = 1 + floor(random() * 13)
    return { fx, fy, phase: random() * PI * 2, size: 1 / hypot(fx, fy) ** 0.8 }
  })
  const total = sqrt(waves.reduce((sum, { size }) => sum + size * size, 0) / 2)
  for (let y = 0; y < SWELL; y++)
    for (let x = 0; x < SWELL; x++)
      for (const { fx, fy, phase, size } of waves)
        swell[y * SWELL + x] += (sin(((fx * x + fy * y) / SWELL) * PI * 2 + phase) * size) / total
  return swell
}

// The same for clouds: puffs in rows, torn into threads.
const DECK = 256
function paintDeck() {
  const deck = new Float32Array(DECK * DECK)
  for (let y = 0; y < DECK; y++)
    for (let x = 0; x < DECK; x++) {
      const at = (dx: number, dy: number, cell: number, layers: number) => {
        // Faded into its own copy, so the top meets the bottom.
        const fade = y / DECK
        const [u, wrap] = [(x + dx) / cell, DECK / cell]
        return layered(u, (y + dy) / cell, wrap, layers) * (1 - fade) + layered(u, (y - DECK + dy) / cell, wrap, layers) * fade
      }
      const bend = (at(0, 900, 64, 3) - 0.5) * 50
      deck[y * DECK + x] = at(bend, bend * 0.6, 32, 6) * 0.72 + at(bend, 400, 128, 2) * 0.28
    }
  return deck
}

// The few clouds: where each starts along its way, how high its foot floats as a part of the
// sky, how wide it is and how fast it drifts. Lower ones are further off, so slower.
const PUFFS = [
  [0.25, 0.46, 0.28, 2.4],
  [0.4, 0.84, 0.16, 0.9],
  [0.63, 0.75, 0.21, 1.4],
  [0.87, 0.45, 0.24, 2.2],
  [0.1, 0.82, 0.14, 0.8],
]
// The heavy ones that take their place in the rain, shoulder to shoulder, the lowest in front.
const STORM = [
  [0.02, 0.27, 0.56, 2],
  [0.24, 0.24, 0.5, 2],
  [0.45, 0.29, 0.56, 2],
  [0.68, 0.25, 0.5, 2],
  [0.86, 0.28, 0.56, 2],
  [0.12, 0.47, 0.42, 3],
  [0.4, 0.42, 0.5, 3],
  [0.62, 0.49, 0.42, 3],
  [0.9, 0.44, 0.5, 3],
]

// Smooth noise in a block, for the billows. It repeats every 32 steps each way.
const BLOCK = 32
function paintBlock() {
  const random = seeded(23)
  return Float32Array.from({ length: BLOCK ** 3 }, random)
}
function inBlock(block: Float32Array, x: number, y: number, z: number) {
  const [ix, iy, iz] = [floor(x), floor(y), floor(z)]
  const [fx, fy, fz] = [x - ix, y - iy, z - iz]
  const [ux, uy, uz] = [fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy), fz * fz * (3 - 2 * fz)]
  const [x0, x1] = [ix & 31, (ix + 1) & 31]
  const side = (y0: number, z0: number) => {
    const row = (((z0 & 31) << 5) | (y0 & 31)) << 5
    return block[row | x0] + (block[row | x1] - block[row | x0]) * ux
  }
  const near = side(iy, iz) + (side(iy + 1, iz) - side(iy, iz)) * uy
  const far = side(iy, iz + 1) + (side(iy + 1, iz + 1) - side(iy, iz + 1)) * uy
  return near + (far - near) * uz
}

// One cloud, as a real volume: a low, wide body with billows pushed out of it, and light falling
// through from above and the right. Kept as how solid and how lit each point looks from the front.
function paintPuff(size: number, seed: number, block: Float32Array) {
  // Built no wider than this and then enlarged, so a huge screen does not wait for it.
  const width = min(size, 110)
  const height = round(width * 0.42)
  const depth = round(width * 0.26)
  const foot = height * 0.8
  const random = seeded(seed * 71)
  const peak = 0.34 + random() * 0.32
  const lumps = Array.from({ length: 7 }, (_, i) => {
    const along = 0.19 + (i / 6) * 0.62 + (random() - 0.5) * 0.08
    const tall = max(0, 1 - abs(along - peak) * 2.1) ** 1.3 * (0.65 + random() * 0.35)
    return {
      x: along * width,
      z: depth * (0.5 + (random() - 0.5) * 0.3),
      wide: width * (0.1 + tall * 0.06),
      tall: width * (0.045 + tall * 0.2),
    }
  })
  const solid = new Float32Array(width * height)
  const light = new Float32Array(width * height)
  // How much vapour the light has crossed to reach each point of a row, handed down row by row.
  let above = new Float32Array(width * depth)
  let crossed = new Float32Array(width * depth)
  const unit = 100 / width
  // Nothing but clear air above the tallest lump.
  const first = max(0, floor(foot - max(...lumps.map(({ tall }) => tall)) * 1.35))
  for (let y = first; y < height; y++)
    for (let x = 0; x < width; x++) {
      let clear = 1
      let glow = 0
      for (let z = 0; z < depth; z++) {
        let near = -99
        for (const lump of lumps) {
          const dx = (x - lump.x) / lump.wide
          const dy = (y - foot) / lump.tall
          const dz = (z - lump.z) / lump.wide
          near = max(near, (1 - sqrt(dx * dx + dy * dy + dz * dz)) * min(lump.wide, lump.tall) * unit)
        }
        // Billows stay on the body: further out they would come off as specks.
        if (near < 0) near *= 3.5
        let vapour = 0
        if (near > -7 && y < foot + height * 0.1) {
          // Creases where the noise crosses its middle, round billows between them.
          const [a, b, c] = [x * unit, y * unit, z * unit]
          let push = 0
          let reach = 7.5
          let fine = 0.085
          for (let i = 0; i < 4; i++) {
            const n = inBlock(block, a * fine + b * fine * 0.3 + seed * 5.3, b * fine * 1.1 - a * fine * 0.3 + i * 9.1, c * fine + seed * 3.7)
            push += (abs(n * 2 - 1) - 0.3) * reach
            reach *= 0.52
            fine *= 2.1
          }
          const base = clamp((foot - y) * unit * 0.3 + push * 0.12 + 0.5, 0, 1)
          vapour = clamp((near + push) * 0.45, 0, 1) * base
        }
        const right = min(width - 1, x + 1)
        const front = max(0, z - 1)
        const crossing =
          (above[z * width + x] * 0.4 + above[z * width + right] * 0.6) * 0.55 +
          (above[front * width + x] * 0.4 + above[front * width + right] * 0.6) * 0.45
        crossed[z * width + x] = crossing + vapour
        if (!vapour || clear < 0.02) continue
        const stop = 1 - exp(-vapour * 0.6 * unit)
        const tau = crossing * unit
        glow += clear * stop * (exp(-tau * 0.34) * 0.68 + exp(-tau * 0.06) * 0.32)
        clear *= 1 - stop
      }
      solid[y * width + x] = 1 - clear
      light[y * width + x] = clear < 1 ? glow / (1 - clear) : 0
      if (x === width - 1) [above, crossed] = [crossed, above]
    }
  if (size === width) return { width, height, solid, light }
  const grow = width / size
  const tall = floor(height / grow)
  const larger = (from: Float32Array) =>
    Float32Array.from({ length: size * tall }, (_, i) => {
      const [x, y] = [(i % size) * grow, floor(i / size) * grow]
      const [x0, y0] = [floor(x), floor(y)]
      const [x1, y1] = [min(x0 + 1, width - 1), min(y0 + 1, height - 1)]
      const top = from[y0 * width + x0] + (from[y0 * width + x1] - from[y0 * width + x0]) * (x - x0)
      const low = from[y1 * width + x0] + (from[y1 * width + x1] - from[y1 * width + x0]) * (x - x0)
      return top + (low - top) * (y - y0)
    })
  return { width: size, height: tall, solid: larger(solid), light: larger(light) }
}

// A smooth look into one of those squares.
function sample(square: Float32Array, size: number, x: number, y: number) {
  const ix = floor(x)
  const iy = floor(y)
  const fx = x - ix
  const fy = y - iy
  const x0 = ix & (size - 1)
  const x1 = (ix + 1) & (size - 1)
  const y0 = (iy & (size - 1)) * size
  const y1 = ((iy + 1) & (size - 1)) * size
  return (square[y0 + x0] * (1 - fx) + square[y0 + x1] * fx) * (1 - fy) + (square[y1 + x0] * (1 - fx) + square[y1 + x1] * fx) * fy
}

type Scene = ReturnType<typeof makeScene>

function makeScene(cols: number, rows: number) {
  const horizon = round(rows * 0.77)
  const long = max(cols, rows * 1.5)
  // Three ranges of mountains, as heights above the water: sharp crests over broad slopes.
  const ridge = (seed: number, step: number) =>
    Float32Array.from({ length: cols }, (_, x) => {
      let height = 0
      for (let i = 0, size = 0.55, f = step; i < 6; i++, size *= 0.46, f *= 2.1)
        height += (1 - abs(2 * noise((x / long) * f + seed * (i + 1), seed + i, 9999) - 1)) * size
      return height
    })
  const block = paintBlock()
  // Clouds of one width share a shape, so there are fewer to build.
  const widths = [...new Set([...PUFFS, ...STORM].map(([, , wide]) => wide))]
  const shapes = new Map(widths.map((wide, i) => [wide, paintPuff(round(long * wide), i + 1, block)]))
  return {
    cols,
    rows,
    // Whole steps only, so every pixel of the train stays the same size as the rest.
    unit: max(1, round(min(rows / 260, cols / 200))),
    horizon,
    pixels: new Uint16Array(cols * rows),
    slopes: new Float32Array(cols * (rows - horizon)),
    sky: new Uint16Array(cols * horizon),
    // What the sky was painted for.
    skyAt: '',
    deck: paintDeck(),
    long,
    puffs: [...PUFFS, ...STORM].map(([, , wide]) => shapes.get(wide)!),
    swell: paintSwell(),
    ridges: [ridge(3, 5), ridge(12, 7), ridge(21, 9)],
  }
}

// The gradient, bent into rings of light around the sun, under a high sheet of cloud. The sheet
// is flat and seen from below, so it runs together towards the horizon.
function paintSky(scene: Scene, [sx, sy, , glow, , rain, clouds]: number[], t: number) {
  const { cols, rows, horizon, sky, deck } = scene
  for (let y = 0; y < horizon; y++) {
    const up = 1 - y / horizon
    const away = 1 / (up + 0.16)
    // Gone in the haze at the very bottom.
    const clear = clamp(up * 5 - 0.35, 0, 1)
    const v = away * 58
    for (let x = 0; x < cols; x++) {
      const sun = max(0, 1 - hypot(x / cols - sx, ((y / horizon - sy) * horizon * 1.25) / cols) / glow)
      let tone = (1 - up) ** 1.2 * 19 + sun * sun * 11
      const u = ((x - cols * 0.5) / rows) * away * 34 + v * 0.35 + t * 0.35
      const thick = sample(deck, DECK, u, v)
      const cover = clamp((thick - 0.5) * 5.5, 0, 1) * clear * clouds * (1 - rain)
      if (cover > 0) {
        // Edges that face the sun glow, thick middles stay in shade.
        const edge = thick - sample(deck, DECK, u + (sx - x / cols) * 7, v + 3.5)
        tone += cover * (3.2 + edge * 42 - cover * 2.6 + sun * 5)
      }
      // In the rain the whole sky is one heavy ceiling, darker where it sags.
      if (rain) {
        const sag = sample(deck, DECK, u * 0.55 + t * 0.5, v * 0.7)
        const lip = sag - sample(deck, DECK, u * 0.55 + t * 0.5, v * 0.7 + 3)
        tone += rain * clamp(up * 3, 0, 1) * ((0.5 - sag) * 30 + lip * 45 + 2)
      }
      sky[y * cols + x] = SKY + clamp(floor(tone + dither(x, y) - 0.5), 0, 31)
    }
  }
}

function drawScene(scene: Scene, at: number[], t: number) {
  const { cols, rows, unit: u, horizon, pixels, slopes, swell, sky, ridges, puffs, long } = scene
  const [sx, sy, size, , stars, rain, clouds] = at
  // The clouds move so slowly that a few new skies a second are enough.
  const skyAt = `${at.map((v) => v.toFixed(3))} ${floor(t * 5)}`
  if (scene.skyAt !== skyAt) {
    scene.skyAt = skyAt
    paintSky(scene, at, t)
  }
  pixels.set(sky)

  const box = (x: number, y: number, w: number, h: number, tone: number) => {
    const from = max(0, x)
    const to = min(cols, x + w)
    if (from < to) for (let row = max(0, y); row < min(rows, y + h); row++) pixels.fill(tone, row * cols + from, row * cols + to)
  }

  // Stars: mostly faint, a few bright, thinning out towards the haze.
  if (stars > 0.02)
    for (let i = 0; i < (cols * horizon) / 210; i++) {
      if (hash(i, 3) > stars) continue
      const y = floor(hash(i, 2) ** 1.3 * horizon * 0.85)
      if (sky[y * cols + floor(hash(i, 1) * cols)] > 11 && stars < 0.6) continue
      const faint = hash(i, 5) ** 0.45 * 6.5 + (y / horizon) * 2 + sin(t * (0.8 + hash(i, 4) * 2) + i) * 0.8
      box(floor(hash(i, 1) * cols), y, 1, 1, STAR + clamp(round(faint), 0, 7) * HAZE)
    }

  // The sun, or the moon with its seas.
  const sunX = round(sx * cols)
  const sunY = round(sy * horizon)
  const r = size * min(rows * 1.5, cols * 1.3)
  for (let y = -ceil(r); y <= r; y++)
    for (let x = -ceil(r); x <= r; x++) {
      const px = sunX + x
      const py = sunY + y
      if (x * x + y * y > r * r || px < 0 || px >= cols || py < 0 || py >= horizon) continue
      const mark = stars > 0.6 ? layered((x / r) * 1.6 + 9, (y / r) * 1.6 + 4, 99, 4) * 11 - 1.6 : 5
      pixels[py * cols + px] = DISC + clamp(floor(mark + dither(px, py) - 0.5), 0, 5)
    }

  // Clouds on the wind. Each one is a lighter shade of the sky behind it, so it suits any time of day.
  puffs.forEach(({ width, height, solid, light }, i) => {
    const storm = i >= PUFFS.length
    const amount = clouds * (storm ? rain : 1 - rain)
    if (amount < 0.02) return
    const [start, high, , pace] = storm ? STORM[i - PUFFS.length] : PUFFS[i]
    const trip = long * 1.6
    const place = (((start * trip - t * pace) % trip) + trip) % trip
    const left = floor(place) - width
    // They drift too slowly to step a whole pixel at a time, so they slide from one to the next.
    const slide = place - floor(place)
    const top = round(high * horizon - height)
    for (let y = max(0, -top); y < height && top + y < horizon; y++)
      for (let x = max(1, -left); x < width && left + x < cols; x++) {
        const i = y * width + x
        const here = solid[i] * (1 - slide)
        const beside = solid[i - 1] * slide
        const cover = (here + beside) * amount
        if (cover < 0.04) continue
        const at = (top + y) * cols + left + x
        // Thin parts let the sun, moon and stars through.
        if (pixels[at] !== sky[at] && cover < 0.5) continue
        const lit = (light[i] * here + light[i - 1] * beside) / (here + beside)
        const cloud = storm ? 0.5 + lit * lit * 15 + (top + y) / horizon * 4 : min(29, sky[at] * 0.68 + 0.5 + lit * 21)
        const behind = storm ? min(31, pixels[at] & 127) : sky[at]
        const tone = behind + cover * (cloud - behind)
        pixels[at] = SKY + clamp(floor(tone + dither(left + x, top + y)), 0, 31)
      }
  })

  // Mountains, each range paler than the one before it, their feet in the mist.
  ridges.forEach((heights, i) => {
    const tall = [0.2, 0.15, 0.15][i]
    for (let x = 0; x < cols; x++) {
      const w = x / cols
      // They leave a low sun a gap, and the nearest one is a headland on the left.
      const reach = i === 2 ? clamp(1.05 - w * 3.4, 0, 1) : 1 - 0.72 * exp(-(((w - 0.72) / (i ? 0.2 : 0.15)) ** 2))
      const top = round(rows * tall * max(0.02, heights[x] - 0.22 - i * 0.06) * reach * 1.25)
      const tilt = (heights[min(x + 2, cols - 1)] - heights[max(x - 2, 0)]) * -22
      for (let y = 1; y <= top; y++) {
        const row = horizon - y
        const rough = (layered(x * 0.12 + (top - y) * 0.06, row * 0.1, 9999, 3) - 0.5) * 5
        const tone = clamp(floor(3 + tilt + rough + dither(x, row) - 0.5), 0, 7)
        const fog = [4.6, 3, 1.2][i] + (1 - y / max(top, rows * 0.05)) * [3, 3.2, 3][i]
        pixels[row * cols + x] = LAND + tone + clamp(floor(fog + dither(x, row)), 0, 7) * HAZE
      }
    }
  })

  // The sea, in perspective: small tight waves far out, long ones at your feet. Every wave tips
  // the mirror a little, so it shows another height of the sky, or the water below.
  const deep = rows - horizon
  const wave = (a: number, b: number) => sample(swell, SWELL, a, b)
  for (let y = 0; y < deep; y++) {
    const d = (y + 0.5) / deep
    const away = 1 / (d + 0.07)
    const row = horizon + y
    const rough = min(1, 0.3 + d * 1.4)
    for (let x = 0; x < cols; x++) {
      const a = ((x - cols / 2) / rows) * away * 60
      const b = away * 120
      const slope = (wave(a + t * 1.1, b + t * 2.6) + wave(a * 1.9 - t * 1.4 + 31, b * 1.7 + t * 1.9 + 57)) * 0.5
      slopes[y * cols + x] = slope
      const up = clamp(horizon - 1 - floor(y * 1.9 + max(-0.6, slope) * rough * deep * 0.42), 0, horizon - 1)
      const above = pixels[up * cols + clamp(x + round(slope * d * 5), 0, cols - 1)]
      const wet = clamp(floor((0.13 + d * 0.5 + slope * 0.2) * 8 + dither(x, row) - 0.5), 0, 7)
      let tone = above + wet * WET
      // The sun's path: only the waves that tip its way flash.
      const path = abs(x - sunX) / (max(r, 0.01) * (0.7 + d * 2.6))
      const flash = exp(-path * path) * 1.1 - 0.75 + slope * 0.75
      if (flash > 0.35 && path < 1.7) tone = GLINT + clamp(floor((0.95 - flash) * 7), 0, 5) * WET
      pixels[row * cols + x] = tone
    }
  }

  /* The line: a low concrete bridge on piers, with a mast every so often. */
  const deck = horizon + round(deep * 0.27)
  const foot = deck + 7 * u
  for (let x = 6 * u; x < cols; x += 22 * u) {
    box(x, deck + 3 * u, 3 * u, 4 * u, STONE + 1)
    box(x + 2 * u, deck + 3 * u, u, 4 * u, STONE + 2)
    box(x - u, foot - u, 5 * u, u, STONE)
  }
  box(0, deck, cols, u, STONE + 3)
  box(0, deck + u, cols, u, STONE + 1)
  box(0, deck + 2 * u, cols, u, STONE)
  box(0, deck - u, cols, u, IRON + 1)
  const span = 66 * u
  for (let x = 25 * u - span; x < cols + span; x += span) {
    box(x, deck - 25 * u, u, 25 * u, IRON)
    box(x + 1, deck - 25 * u, 1, 25 * u, IRON + 1)
    box(x - 7 * u, deck - 23 * u, 7 * u, 1, IRON)
    box(x - 4 * u, deck - 21 * u, 4 * u, 1, IRON + 1)
    // The wire hangs in a curve from mast to mast, the one the train touches runs level.
    for (let i = 0; i < span; i++) {
      const sag = round((1 - (2 * (i / span) - 1) ** 2) * 3 * u)
      box(x - 6 * u + i, deck - 23 * u + sag, 1, 1, IRON + 1 + HAZE)
    }
  }
  box(0, deck - 18 * u, cols, 1, IRON + 1 + 2 * HAZE)

  // Four cars, crossing from right to left. It is already on its way when the page opens.
  const car = 53 * u
  const cars = cols < car * 3 ? 2 : 4
  const trip = cols * 1.4 + car * cars
  const front = round(cols - ((t * 20 * u + cols * 0.72) % trip))
  for (let c = 0; c < cars; c++) {
    const left = front + c * car
    const top = deck - 15 * u
    const part = (x: number, y: number, w: number, h: number, tone: number) => box(left + x * u, top + y * u, w * u, h * u, tone)
    const w = 51
    // Bogies and the boxes slung between them.
    for (const x of [5, 39]) {
      part(x, 12, 8, 1, IRON + 1)
      part(x + 1, 13, 2, 1, IRON)
      part(x + 5, 13, 2, 1, IRON)
    }
    part(17, 12, 7, 1, IRON)
    part(27, 12, 8, 1, IRON)
    // The roof curves away from the light, the side is darker towards its foot.
    part(2, 0, w - 4, 1, ROOF + 2)
    part(1, 1, w - 2, 1, ROOF + 1)
    part(0, 2, w, 1, BODY + 4)
    part(0, 3, w, 4, BODY + 3)
    part(0, 7, w, 1, STRIPE)
    part(0, 8, w, 2, BODY + 2)
    part(0, 10, w, 1, BODY + 1)
    part(0, 11, w, 1, BODY)
    for (const x of [8, 18, 32]) part(x, -1, 7, 1, ROOF)
    // Pairs of windows between the doors, each with a dark frame above.
    for (const x of [3, 14, 19, 27, 32, 45]) {
      part(x, 3, 4, 1, GLASS)
      part(x, 4, 4, 2, GLASS + 2)
      // Heads, here and there.
      if (hash(x, c + 5) > 0.4) part(x + 1, 5, 1, 1, GLASS + 1)
      if (hash(x, c + 9) > 0.7) part(x + 3, 5, 1, 1, GLASS)
    }
    for (const x of [9, 38]) {
      part(x, 3, 3, 8, BODY + 1)
      part(x + 1, 3, 1, 8, BODY)
      part(x, 4, 1, 2, GLASS + 2)
      part(x + 2, 4, 1, 2, GLASS + 2)
    }
    if (c < cars - 1) part(w, 3, 2, 8, ROOF)
    if (c % 2) {
      // The arm up to the wire.
      part(24, -1, 6, 1, IRON)
      part(28, -2, 1, 1, IRON)
      part(26, -3, 2, 1, IRON)
      part(24, -3, 7, 1, IRON)
    }
    if (c === 0) {
      part(0, 3, 1, 3, GLASS + 1)
      part(-1, 9, 1, 1, LAMP)
      part(0, 9, 1, 1, LAMP)
    }
  }

  // The bridge and train once more, upside down and broken up by the same waves.
  for (let y = foot; y < rows; y++) {
    const below = (y - foot) / deep
    for (let x = 0; x < cols; x++) {
      const slope = slopes[(y - horizon) * cols + x]
      const from = 2 * foot - y - 1 - round(slope * (0.8 + below * 9))
      if (from < deck - 26 * u || from >= foot) continue
      const tone = pixels[from * cols + clamp(x + round(slope * (0.5 + below * 3)), 0, cols - 1)]
      const kind = tone & 127
      if (kind < BODY || tone >= WET) continue
      const lit = kind === GLASS + 2 || kind === LAMP
      const wet = (lit ? 0.05 : 0.3) + below * 1.3 + slope * 0.16
      if (wet < 0.92) pixels[y * cols + x] = tone + clamp(floor(wet * 8 + dither(x, y) - 0.5), 0, 7) * WET
    }
  }

  if (rain < 0.02) return
  // Drops landing on the sea: a dot, then a ring that opens and is gone.
  for (let i = 0; i < (cols * deep) / 70; i++) {
    if (hash(i, 40) > rain) continue
    const life = t * 2.6 + hash(i, 41)
    const turn = floor(life)
    const age = life - turn
    const d = hash(i, turn + 43)
    const x = floor(hash(i, turn + 42) * cols)
    const y = horizon + 2 + floor(d * (deep - 3))
    const wide = round(age * (1 + d * 4))
    const tone = GLINT + (2 + floor(age * 5)) * WET
    if (wide < 1) box(x, y - 1, 1, 2, tone)
    else {
      box(x - wide, y, max(1, wide >> 1), 1, tone)
      box(x + wide, y, max(1, wide >> 1), 1, tone)
    }
  }
  // The rain itself: thin pale streaks on a slant, the near ones longer, faster and brighter.
  for (let i = 0; i < (cols * rows) / 150; i++) {
    if (hash(i, 50) > rain) continue
    const near = hash(i, 51) ** 2
    const long = round((5 + near * 13) * (rows / 260) ** 0.5)
    const fall = hash(i, 52) * 9 + t * (0.9 + near * 1.1)
    const turn = floor(fall)
    const y = floor((fall - turn) * (rows + long)) - long
    const x = floor(hash(i, turn + 53) * (cols + rows * 0.2)) - y * 0.16
    const pale = 1 + round(near * 2)
    for (let n = 0; n < long; n++) {
      const px = floor(x - n * 0.16)
      const row = y + n
      if (px < 0 || px >= cols || row < 0 || row >= rows) continue
      const under = pixels[row * cols + px]
      const fog = (under >> 7) & 7
      const wet = under >> 10
      pixels[row * cols + px] = (under & 127) + min(7, fog + pale) * HAZE + max(0, wet - pale) * WET
    }
  }
}

/* --------------------------------- Component -------------------------------- */

const CHANGE_SECONDS = 2.5

// A small train crossing the sea below misty mountains, in pixels, drawn entirely in code.
// Anything inside it sits on top, so it can hold a whole hero.
export function SeaTrain({
  className = 'h-96',
  theme = 'dusk',
  clouds = true,
  speed = 1,
  pixelSize = 3,
  children,
}: {
  className?: string
  theme?: 'dawn' | 'day' | 'dusk' | 'night' | 'rain'
  clouds?: boolean
  speed?: number
  pixelSize?: number
  children?: ReactNode
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  // Read while it runs, so changing these does not restart the scene.
  const live = useRef({ theme, clouds, speed, redraw: () => {} })
  useEffect(() => {
    live.current.theme = theme
    live.current.clouds = clouds
    live.current.speed = speed
    live.current.redraw()
  }, [theme, clouds, speed])

  useEffect(() => {
    const canvas = canvasRef.current!
    const box = canvas.parentElement!
    const ctx = canvas.getContext('2d')!
    const now = live.current
    const pixel = max(1, round(pixelSize))
    const calm = matchMedia('(prefers-reduced-motion: reduce)')
    let scene: Scene | null = null
    let image: ImageData | null = null
    let clock = 0
    let last = 0
    let raf = 0
    let visible = false
    // The colours and sun on screen, on their way to those of the current theme.
    const target = () => [...THEMES[now.theme].at, now.clouds ? 1 : 0]
    let shown = now.theme
    let cloudy = now.clouds
    let mix = 1
    let tones = tonesOf(shown)
    let at = target()
    let fromTones = tones
    let fromAt = at
    const colours = new Uint32Array(8 * WET)
    mixColours(tones, colours)

    function draw(step: number) {
      if (!scene || !image) return
      if (shown !== now.theme || cloudy !== now.clouds) {
        shown = now.theme
        cloudy = now.clouds
        mix = 0
        fromTones = tones
        fromAt = at
      }
      if (mix < 1) {
        mix = calm.matches ? 1 : min(1, mix + step / CHANGE_SECONDS)
        const ease = mix * mix * (3 - 2 * mix)
        const blend = (from: number[], to: number[]) => to.map((v, i) => from[i] + (v - from[i]) * ease)
        tones = blend(fromTones, tonesOf(shown))
        at = blend(fromAt, target())
        mixColours(tones, colours)
      }
      drawScene(scene, at, clock)
      const { pixels } = scene
      const screen = new Uint32Array(image.data.buffer)
      for (let i = 0; i < pixels.length; i++) screen[i] = colours[pixels[i]]
      ctx.putImageData(image, 0, 0)
    }

    function frame(time: number) {
      raf = requestAnimationFrame(frame)
      // About 30 pictures a second is plenty for pixels this size.
      if (time - last < 30) return
      const step = min((time - last) / 1000, 0.1)
      last = time
      clock += step * max(0, now.speed)
      draw(step)
    }

    function play() {
      cancelAnimationFrame(raf)
      if (!visible) return
      if (calm.matches) return draw(0)
      last = performance.now()
      raf = requestAnimationFrame(frame)
    }

    now.redraw = () => {
      if (calm.matches) draw(0)
    }

    function build() {
      const { clientWidth, clientHeight } = box
      if (!clientWidth || !clientHeight) return
      const cols = Math.ceil(clientWidth / pixel)
      const rows = Math.ceil(clientHeight / pixel)
      canvas.style.width = `${cols * pixel}px`
      canvas.style.height = `${rows * pixel}px`
      if (scene?.cols === cols && scene.rows === rows) return
      canvas.width = cols
      canvas.height = rows
      scene = makeScene(cols, rows)
      image = ctx.createImageData(cols, rows)
      draw(0)
    }

    // Painting the clouds takes a moment, so while the size changes the old picture is stretched.
    let settle = 0
    const resize = new ResizeObserver(() => {
      clearTimeout(settle)
      if (!scene) return build()
      canvas.style.width = `${box.clientWidth}px`
      canvas.style.height = `${box.clientHeight}px`
      settle = window.setTimeout(build, 150)
    })
    resize.observe(box)
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      play()
    })
    seen.observe(box)
    calm.addEventListener('change', play)
    return () => {
      now.redraw = () => {}
      cancelAnimationFrame(raf)
      clearTimeout(settle)
      resize.disconnect()
      seen.disconnect()
      calm.removeEventListener('change', play)
    }
  }, [pixelSize])

  return (
    <div className={`relative isolate w-full overflow-hidden bg-[#534a70] ${className}`}>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="A small train crossing a calm sea below misty mountains"
        className="absolute top-0 left-0 -z-10 max-w-none [image-rendering:pixelated]"
      />
      {children}
    </div>
  )
}
