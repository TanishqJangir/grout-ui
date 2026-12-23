// Taking a Nap by Palak Sharma (https://palakonweb.in).
import { melody, purr, RATE, LOOP } from './sound'

// The scene is painted 1004 units tall and as wide as its box asks for.
const HEIGHT = 1004

const { sin, cos, PI, max, min, abs, pow } = Math
const TAU = PI * 2

type Track = 'music' | 'purr'
type Pointer = { x: number; y: number; force: number }
type Tuft = { x: number; y: number; h: number; index: number; slant: number; phase: number }
type Flower = { x: number; y: number; h: number; scale: number; col: string }

// Runs the meadow on a canvas: the animation, the grass under the cursor, and the sound.

export function createMeadow(canvas: HTMLCanvasElement) {
  let moving = !matchMedia('(prefers-reduced-motion: reduce)').matches
  let frame = 0
  let clock = 0
  let last = performance.now()
  let drawn = -1
  let gone = false
  let render: ((seconds: number) => void) | undefined
  const pointer: Pointer = { x: -1, y: -1, force: 0 }
  let timer: ReturnType<typeof setTimeout> | undefined

  function build() {
    if (gone) return
    const { width, height } = canvas.getBoundingClientRect()
    if (!width || !height) return
    const sceneWidth = HEIGHT * min(4, max(0.32, width / height))
    render = createScene(
      canvas,
      sceneWidth,
      min(1.55, 2176 / sceneWidth, ((devicePixelRatio || 1) * height) / HEIGHT),
      pointer,
    )
    render(clock)
  }

  function tick(now: number) {
    if (gone || document.hidden || !moving) return
    const delta = max(0, (now - last) / 1e3)
    clock = (clock + delta) % 48
    last = now
    pointer.force *= Math.exp(-delta * 2.65)
    const step = Math.floor(clock * 30)
    if (step !== drawn) {
      render?.(clock)
      drawn = step
    }
    frame = requestAnimationFrame(tick)
  }

  function start() {
    cancelAnimationFrame(frame)
    last = performance.now()
    if (moving && !document.hidden) {
      frame = requestAnimationFrame(tick)
    }
  }

  function touch(event: PointerEvent) {
    const box = canvas.getBoundingClientRect()
    pointer.x = (event.clientX - box.left) / box.width
    pointer.y = (event.clientY - box.top) / box.height
    pointer.force = 1
  }
  const observer = new ResizeObserver(() => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      const box = canvas.getBoundingClientRect()
      if (abs(canvas.width / canvas.height - box.width / box.height) > 0.002 || !render) {
        build()
      }
    }, 110)
  })
  observer.observe(canvas)
  canvas.addEventListener('pointermove', touch)
  canvas.addEventListener('pointerdown', touch)
  const on = { purr: false, music: false }
  const buffers: Partial<Record<Track, AudioBuffer>> = {}
  const playing: Partial<Record<Track, AudioBufferSourceNode>> = {}
  let audio: AudioContext | undefined

  function stop(track: Track) {
    const source = playing[track]
    if (source) {
      source.stop()
      source.disconnect()
      delete playing[track]
    }
  }

  function play(track: Track) {
    stop(track)
    if (!audio || !on[track] || document.hidden || gone) return
    if (!buffers[track]) {
      const channels = track === 'music' ? melody() : purr()
      const buffer = audio.createBuffer(2, channels[0].length, RATE)
      channels.forEach((samples, side) => buffer.getChannelData(side).set(samples))
      buffers[track] = buffer
    }
    const source = audio.createBufferSource()
    const gain = audio.createGain()
    source.buffer = buffers[track]
    source.loop = true
    gain.gain.value = 0
    gain.gain.linearRampToValueAtTime(track === 'music' ? 0.81 : 0.58, audio.currentTime + 0.15)
    source.connect(gain)
    gain.connect(audio.destination)
    source.onended = () => gain.disconnect()
    source.start(0, track === 'purr' ? clock % LOOP : 0)
    playing[track] = source
  }

  function onVisibility() {
    start()
    if (audio) {
      if (document.hidden) {
        audio.suspend().catch(() => {})
      } else if (on.purr || on.music) {
        audio.resume().catch(() => {})
        play('purr')
        if (on.music && !playing.music) {
          play('music')
        }
      }
    }
  }
  document.addEventListener('visibilitychange', onVisibility)
  build()
  start()
  return {
    moving: () => moving,
    set(track: Track | 'motion', value: boolean) {
      if (track === 'motion') {
        moving = value
        start()
        play('purr')
        return true
      }
      try {
        if (value) {
          audio ??= new AudioContext()
          audio.resume().catch(() => {})
        }
        on[track] = value
        play(track)
        if (!on.music && !on.purr) {
          audio?.suspend().catch(() => {})
        }
        return true
      } catch {
        on[track] = false
        return false
      }
    },
    destroy() {
      gone = true
      cancelAnimationFrame(frame)
      clearTimeout(timer)
      observer.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      canvas.removeEventListener('pointermove', touch)
      canvas.removeEventListener('pointerdown', touch)
      stop('music')
      stop('purr')
      if (audio) {
        audio.close()
      }
    },
  }
}

// Paints the still ground once and returns the function that draws one moment of the 12-second loop.

// Every random number comes from one seeded row, so changing the order of the drawing changes the grass.
function createScene(canvas: HTMLCanvasElement, width: number, density: number, pointer: Pointer) {
  const centre = width * 0.5
  const catY = HEIGHT * 0.709
  const catScale = min(1.235, width / 586)

  function enterCat() {
    ctx.save()
    ctx.translate(centre, catY)
    ctx.scale(catScale, catScale)
    ctx.translate(-347, -616)
  }
  const prepare = (canvas: HTMLCanvasElement) => {
    canvas.width = Math.round(width * density)
    canvas.height = Math.round(HEIGHT * density)
    const context = canvas.getContext('2d')!
    context.scale(canvas.width / width, canvas.height / HEIGHT)
    context.lineJoin = 'round'
    context.lineCap = 'round'
    return context
  }
  const layer = () => prepare(document.createElement('canvas'))
  const main = prepare(canvas)
  const ground = layer()
  const grain = layer()
  let ctx = ground
  let seed = 52037

  function random(from = 0, to = 1) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return from + ((to - from) * seed) / 4294967296
  }
  const pick = (list: string[]) => list[Math.floor(random(0, list.length))]

  function oval(x: number, y: number, rx: number, ry: number, colour: string, turn = 0) {
    ctx.fillStyle = colour
    ctx.beginPath()
    ctx.ellipse(x, y, rx, ry, turn, 0, TAU)
    ctx.fill()
  }

  function line(x1: number, y1: number, x2: number, y2: number, colour: string, thickness = 1) {
    ctx.beginPath()
    ctx.moveTo(x1, y1)
    ctx.lineTo(x2, y2)
    ctx.lineWidth = thickness
    ctx.strokeStyle = colour
    ctx.stroke()
  }

  function shape(d: string, colour: string) {
    ctx.fillStyle = colour
    ctx.fill(new Path2D(d))
  }

  function stroke(d: string, colour: string, thickness: number) {
    ctx.strokeStyle = colour
    ctx.lineWidth = thickness
    ctx.stroke(new Path2D(d))
  }

  function gradient(top: number, height: number, colours: string[]) {
    const fill = ctx.createLinearGradient(0, top, 0, top + height)
    colours.forEach((colour, i) => fill.addColorStop(i / (colours.length - 1), colour))
    return fill
  }

  function blade(x: number, y: number, height: number, lean: number, half: number) {
    ctx.moveTo(x - half, y)
    ctx.quadraticCurveTo(x + lean * 0.28 - half * 0.6, y - height * 0.78, x + lean, y - height)
    ctx.quadraticCurveTo(x + lean * 0.39 + half * 0.5, y - height * 0.73, x + half, y)
  }

  function flower(x: number, y: number, size: number, colour: string) {
    for (let i = 0; i < 5; i++) {
      const angle = (TAU * i) / 5 + 0.31
      oval(x + size * 2 * cos(angle), y + size * 1.46 * sin(angle), size * 1.85, size * 1.07, colour, angle)
    }
    oval(x, y, size * 1.3, size, '#edb82f')
  }
  ctx.fillStyle = gradient(0, HEIGHT, [
    '#6eb467',
    '#acd86a',
    '#97c952',
    '#85be46',
    '#72b53e',
    '#68ac3c',
    '#60a73a',
    '#52953c',
    '#3f863b',
    '#36733c',
  ])
  ctx.fillRect(0, 0, width, HEIGHT)
  // The ground: washes of green, short grass, then tufts along each ridge.
  const SHADE = ['#133f35', '#205431', '#255a31', '#1b4a32', '#336132']
  const DARK = ['#255f33', '#448631', '#558f2e', '#407f2e', '#236337', '#609b36']
  const LIGHT = ['#b2dc66', '#b7db6c', '#91cc55', '#95d754', '#acd066', '#75b542']
  const GREENS = [...DARK, ...LIGHT]
  for (let i = 0; i < width * 23; i++) {
    const x = random(-35, width + 35)
    const y = random(-12, 1039)
    const turn = random(-0.24, 0.43)
    const size = random(1, 19)
    ctx.globalAlpha = random(0.022, 0.12)
    oval(x, y, size, size * random(0.13, 0.54), pick(GREENS), turn)
  }
  for (let i = 0; i < width * 21; i++) {
    const x = random(0, width)
    const y = random(0, HEIGHT)
    ctx.globalAlpha = random(0.06, 0.32)
    const reach = random(0.3, 4.1)
    line(x, y, x + random(-reach, reach), y - reach * 0.62, pick(GREENS), random(0.7, 2.2))
  }
  ctx.globalAlpha = 1
  // Where each row of grass sits: height, slope, size.
  const RIDGES = [
    [10, 0.021, 19], [65, 0.045, 12], [116, 0.094, 9], [189, 0.125, 15], [240, 0.163, 16],
    [324, 0.155, 27], [377, 0.157, 12], [435, 0.14, 32], [537, 0.113, 21], [615, 0.125, 21],
    [730, 0.165, 22], [785, 0.151, 31], [888, 0.126, 38], [954, 0.122, 45],
  ]

  function tuft(x: number, y: number, height: number, dark: number, sparse: boolean) {
    const lean = random(-0.73, 0.52)
    const count = Math.floor(random(5, 14))
    for (let i = 0; i < count; i++) {
      const offset = random(-0.68, 0.68)
      const length = height * random(0.49, 1.38) * (1 - abs(offset) * 0.33)
      const colour = pick(random() < dark ? (random() < 0.18 ? SHADE : DARK) : LIGHT)
      const bx = x + offset * height * 0.74
      const by = y + random(-3, 3)
      const reach = length * (lean + offset + random(-0.25, 0.31) + 0.3)
      const half = random(0.55, 1.36) * (1 + length / 45)
      if (!sparse || random() < 0.54) {
        ctx.fillStyle = colour
        ctx.beginPath()
        blade(bx, by, length, reach, half)
        ctx.fill()
      }
    }
  }
  for (const [base, slope, height] of RIDGES)
    for (let i = 0; i < width * 0.17; i++) {
      const x = random(-22, width + 24)
      const y = base + (x - width * 0.5) * slope * 0.61 + 5 * sin(x * 0.026 + base) + random(-6, 7)
      const patch = 0.5 + 0.24 * sin(x * 0.021 + base) + 0.26 * sin(x * 0.046 + 2 * base)
      if (!(patch < 0.16)) {
        ctx.globalAlpha = random(0.08, 0.32) * patch
        oval(x, y, random(10, 41), random(3, 11), pick(DARK), slope)
        ctx.globalAlpha = random(0.28, 0.91) * (0.42 + 0.58 * patch)
        tuft(x, y + random(-4, 7), height * random(0.39, 1.19) * (0.56 + 0.54 * patch), 0.87, true)
      }
    }
  for (let i = 0; i < width * 1.18; i++) {
    const x = random(-8, width + 15)
    const y = random(15, 1025)
    ctx.globalAlpha = random(0.22, 0.7)
    tuft(x, y, random(2, 5.8) * (1 + y / 1400), 0.66, false)
  }
  for (const [x, y, height] of [
    [26, 585, 40], [574, 487, 21], [504, 825, 48], [551, 858, 39], [41, 835, 32], [5, 981, 62],
    [237, 730, 17], [612, 949, 51], [390, 963, 36], [145, 493, 31], [192, 432, 20], [34, 277, 16],
    [587, 686, 22],
  ])
    for (let i = 0; i < 10; i++) {
      ctx.globalAlpha = random(0.48, 0.99)
      tuft(x + random(-31, 31), y + random(-4, 14), height * random(0.41, 1.13), i < 6 ? 0.9 : 0.26, true)
    }
  ctx.globalAlpha = 1
  for (let i = 0; i < width * 0.122; i++) {
    const x = random(2, width - 2)
    const y = random(70, HEIGHT - 12)
    for (let j = 0; j < 4; j++)
      oval(
        x + random(-13, 13),
        y + random(-5, 5),
        random(0.52, 1.94),
        random(0.5, 1.25),
        pick(['#fff9c59f', '#fdd343a4', '#b9ebfe80', '#e7fe907f']),
      )
  }
  for (const [x, y, size] of [
    [507, 595, 1.9], [525, 582, 0.86], [32, 835, 1.7], [10, 838, 1.2], [388, 923, 1.34],
    [349, 950, 0.77], [144, 643, 0.8], [574, 477, 0.98], [189, 780, 1.03], [334, 840, 1.2],
    [149, 390, 0.73], [478, 861, 0.72], [115, 988, 1.42], [361, 476, 0.6], [357, 480, 0.6],
    [294, 486, 0.68], [175, 205, 0.51], [501, 917, 1.1],
  ]) {
    line(x, y, x - 2, y + size * 6, '#507e30', 1.1)
    flower(x, y, size, pick(['#fffad5', '#fffced', '#c7ebff']))
  }
  // Paper grain over everything.
  const noise = grain.createImageData(grain.canvas.width, grain.canvas.height)
  for (let i = 0; i < noise.data.length; i += 4) {
    const value = random()
    noise.data[i] = noise.data[i + 1] = noise.data[i + 2] = value < 0.5 ? 0 : 255
    noise.data[i + 3] = Math.abs(value - 0.5) * 21
  }
  grain.putImageData(noise, 0, 0)
  // The moving grass: 96 painted tufts, reused and bent each frame.
  const sprites: HTMLCanvasElement[] = []
  const tufts: Tuft[] = []
  for (let i = 0; i < 96; i++) {
    const sprite = document.createElement('canvas')
    sprite.width = 48
    sprite.height = 60
    const pen = sprite.getContext('2d')!
    pen.scale(0.375, 0.375)
    sprites.push(sprite)
    const colours =
      i < 32
        ? ['#1f592e', '#327431', '#4f8d36', '#3a792e']
        : i < 64
          ? ['#6fa838', '#9bcc45', '#bbde70', '#8fc54f']
          : ['#1a5d31', '#317832', '#7eb146', '#57973b']
    for (let i = 0; i < 13; i++) {
      const spread = random(-1, 1)
      const x = 64 + spread * 21
      const base = 141 + random(-5, 5)
      const tall = random(42, 114) * (1 - 0.37 * abs(spread))
      const half = random(2, 5)
      const tip = 64 + spread * 48 + random(-12, 12)
      pen.beginPath()
      pen.moveTo(x - half, base)
      pen.quadraticCurveTo(x - half * 0.6, base - tall * 0.73, tip, base - tall)
      pen.quadraticCurveTo(x + half, base - tall * 0.67, x + half, base)
      pen.fillStyle = pick(colours)
      pen.globalAlpha = random(0.67, 1)
      pen.fill()
    }
  }

  function addTuft(x: number, y: number, h: number, shade: number) {
    const index = Math.floor(random(0, 32)) + (shade === 2 ? 64 : shade === 1 ? 32 : 0)
    tufts.push({ x: x, y: y, h: h, index: index, slant: random(-0.56, 0.21), phase: random(-0.75, 0.75) })
  }
  for (const [base, slope, height] of RIDGES)
    for (let x = -24; x < width + 26; x += random(9, 25)) {
      const y = base + x * slope + 5 * sin(x * 0.026 + base) + random(-7, 8)
      const h = height * random(0.4, 1.54) * (0.68 + 0.31 * sin(x * 0.028 + base))
      addTuft(x, y, h, random() < 0.27 ? 1 : 2)
    }
  const flowers: Flower[] = []
  for (let i = 0; i < width * 0.052; i++) {
    const x = random(0, width)
    const y = random(148, 1022)
    const reach = random(13, 42)
    for (let j = 0; j < 7; j++) {
      const fx = x + random(-reach, reach)
      const fy = y + random(-8, 9)
      addTuft(fx, fy, random(13, 43) * (0.49 + (0.83 * fy) / HEIGHT), j < 3 ? 0 : 1)
      if (j < 2) {
        flowers.push({
          x: fx,
          y: fy,
          h: random(13, 35),
          scale: random(0.52, 1.37),
          col: pick(['#fffad2', '#fffce4', '#ffd969', '#fcf4c4']),
        })
      }
    }
  }
  for (let x = -50; x < width + 50; x += random(4, 10)) {
    const y = HEIGHT - 20 + random(-12, 71) + 22 * sin(0.019 * x)
    addTuft(x, y, random(40, 123) * (1 + 0.28 * cos(x * 0.039)), random() < 0.09 ? 1 : 2)
  }
  tufts.sort((a, b) => a.y - b.y)

  function drawGrass(time: number) {
    const px = pointer.x * width
    const py = pointer.y * HEIGHT
    function sway(x: number, y: number, phase: number) {
      const wave = 3 * time - 0.0125 * x + 0.0084 * y
      const gust = pow(0.5 + 0.5 * sin(2 * time - x * 0.0076 - y * 0.004), 4)
      const dx = x - px
      const dy = y - py
      const push =
        pointer.force > 0.003 && abs(dx) < 176 && abs(dy) < 176
          ? (Math.exp(-(dx * dx + dy * dy) / 8700) * pointer.force * dx) / 28
          : 0
      return 0.25 + 0.3 * sin(wave + phase * 0.4) + 0.49 * gust + 0.085 * sin(time * 6 - x * 0.021 + phase) + push
    }
    const sx = canvas.width / width
    const sy = canvas.height / HEIGHT
    ctx.save()
    for (const tuft of tufts) {
      const bend = sway(tuft.x, tuft.y, tuft.phase) + tuft.slant
      const h = tuft.h / (1 + 0.23 * bend * bend)
      if (!(h < 3)) {
        ctx.globalAlpha = tuft.y > 935 ? 0.91 : 0.4 + tuft.y * 29e-5
        ctx.setTransform(sx, 0, -bend * sx, sy, tuft.x * sx, tuft.y * sy)
        ctx.drawImage(sprites[tuft.index], -tuft.h * 0.59, -h * 1.27, tuft.h * 1.18, h * 1.44)
      }
    }
    ctx.restore()
    for (const bloom of flowers) {
      const bend = sway(bloom.x, bloom.y, 0) * 0.62
      const x = bloom.x + bend * bloom.h
      const y = bloom.y - bloom.h / (1 + 0.18 * bend * bend)
      ctx.strokeStyle = '#537f24'
      ctx.lineWidth = 1.35
      ctx.beginPath()
      ctx.moveTo(bloom.x, bloom.y)
      ctx.quadraticCurveTo(bloom.x, bloom.y - bloom.h * 0.47, x, y)
      ctx.stroke()
      flower(x, y, bloom.scale, bloom.col)
    }
  }

  function drawTail(time: number, shadow: boolean) {
    let x = 406
    let y = 654
    const spine = [{ x: x, y: y }]
    const flick = pow(0.5 + 0.5 * cos(2 * time - 1), 7) * sin(5 * time - 0.9)
    for (let i = 0; i < 45; i++) {
      const along = i / 45
      const angle =
        0.73 -
        0.24 * along -
        1.77 * along * along * along +
        0.17 * sin(2 * time - along * 3.3) +
        0.19 * along * cos(3 * time - along * 3) +
        0.89 * flick * along * along
      x += 4.51 * cos(angle)
      y += 4.51 * sin(angle)
      spine.push({ x: x, y: y })
    }
    const thickness = (i: number) => 24 - (7 * i) / 45 + 1.6 * sin(i * 1.2)
    for (let i = 0; i < 45; i++) {
      const from = spine[i]
      const to = spine[i + 1]
      line(from.x, from.y, to.x, to.y, shadow ? '#193f20' : '#432b24', thickness(i) + 2)
    }
    if (!shadow)
      for (let i = 0; i < 45; i++) {
        const from = spine[i]
        const to = spine[i + 1]
        const dark = i % 8 >= 4 || i > 39
        const colour = dark ? '#513326' : '#977052'
        line(from.x, from.y - 1, to.x, to.y - 1, colour, thickness(i) - 1)
        line(from.x - 1, from.y - 6, to.x + 1, to.y - 5, dark ? '#714832' : '#b18864', thickness(i) * 0.37)
        if (i % 3 == 0) {
          line(from.x, from.y + 5, to.x + 3, to.y + 7, dark ? '#3d2822' : '#78533e', 3)
        }
      }
  }
  // The cat.
  const CREAM = '#ffedd4'
  const TAN = '#c6a387'
  const BROWN = '#72533f'
  const DEEP = '#4f392f'
  const PALE = '#fff5e3'

  function drawPaw(x: number, y: number, turn: number, scale: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(turn)
    ctx.scale(scale, scale)
    oval(0, 0, 11.6, 14, CREAM)
    oval(0, 2, 8, 7, '#efb399')
    shape('M-6 4 Q-7 1 -4 0 Q-1 -6 2 -2 L6 1 Q9 8 2 7 Q-6 9 -6 4', '#a55140')
    oval(-7, -4, 2.25, 3.5, '#b3604d', -0.5)
    oval(-2.7, -8, 2.4, 3.4, '#b66049', -0.28)
    oval(3, -8, 2.4, 3.6, '#cd7157', 0.28)
    oval(7, -4, 2, 3.1, '#a64d43', 0.45)
    ctx.restore()
  }

  function drawCat(time: number, breath: number) {
    const twitch = pow(0.5 + 0.5 * cos(2 * time - 0.73), 20) * sin(8 * time)
    ctx.save()
    ctx.translate(-8, 9)
    drawTail(time, true)
    ctx.restore()
    shape(
      'M126 616 Q141 611 160 611 L194 602 Q121 607 145 587 L218 566 L257 578 L304 544 L368 578 L430 622 L474 658 L507 647 Q520 651 507 665 L471 682 L429 673 L398 687 L385 736 Q361 783 355 741 L339 710 Q276 666 237 635 L186 628 L129 632 Q111 630 126 616',
      '#163e20',
    )
    for (let i = 0; i < 75; i++) {
      const along = random()
      const x = 213 + along * 143
      const y = 625 + along * along * 61
      ctx.beginPath()
      blade(x, y + random(0, 8), random(4, 16), -random(5, 14), random(1, 3))
      ctx.fillStyle = pick(['#123817', '#296220', '#163e20'])
      ctx.fill()
    }
    drawTail(time, false)
    shape(
      'M375 603 Q417 604 445 637 L471 651 Q478 650 501 638 C511 631 523 637 515 648 L484 665 Q475 675 459 669 L431 660 L424 667 L407 660 L382 647',
      TAN,
    )
    shape(
      'M392 603 Q428 619 445 637 L445 633 L454 643 L452 638 L471 651 Q482 652 501 638 Q519 628 518 644 L479 663 Q473 668 465 665 L443 652 L449 660 L429 647 L430 651 L399 638',
      CREAM,
    )
    drawPaw(509, 643, 1.03, 0.72)
    ctx.save()
    ctx.translate(302, 557)
    ctx.rotate(0.027 * sin(4 * time) + 0.063 * twitch)
    ctx.translate(-302, -557)
    shape('M267 566 Q283 552 292 532 L299 504 L321 502 L325 536 L333 557 L318 578', CREAM)
    shape('M270 557 L290 538 L299 510 L312 512 L305 526 L303 549 L299 542 L297 554 L291 551 L281 563', TAN)
    shape('M284 552 L297 530 L299 512 L306 524 L304 539 L298 534 L290 554', BROWN)
    shape('M297 511 Q287 482 308 484 Q328 480 320 510 L312 523Z', CREAM)
    drawPaw(310, 498, -0.21, 1.05)
    ctx.restore()
    shape(
      'M287 551 L239 579 Q204 596 153 601 Q127 598 125 612 Q122 627 144 624 L174 617 L173 620 L206 620 Q252 635 277 623',
      TAN,
    )
    shape(
      'M252 568 Q219 594 144 602 Q125 602 127 616 L163 616 L206 606 L195 612 L232 609 L225 613 L256 596',
      CREAM,
    )
    shape(
      'M161 617 L196 609 L190 614 L219 608 L215 611 L239 603 L245 621 L225 617 L229 620 L203 617 L192 618',
      '#a57f69',
    )
    drawPaw(135, 614, -2.14, 0.8)
    ctx.save()
    ctx.translate(330, 634)
    ctx.rotate(0.4)
    ctx.scale(1 + 0.012 * breath, 1 + 0.098 * breath)
    ctx.rotate(-0.4)
    ctx.translate(-330, -634)
    const body =
      'M223 587 Q237 557 267 552 L264 548 L280 551 L278 546 L299 554 L295 548 L322 556 L320 552 L333 557 L347 553 L342 558 L369 568 L365 563 L389 579 L387 575 L408 587 L408 583 L432 603 L427 593 L441 614 L439 607 Q468 644 431 665 L433 660 L414 668 L419 669 L391 673 L381 699 L367 701 L333 682 L327 688 L318 677 L308 671 L309 675 L293 656 L295 665 L276 643 L280 652 L259 631 L258 638 L236 620 L228 608 L224 609Z'
    shape(body, CREAM)
    ctx.save()
    ctx.clip(new Path2D(body))
    shape(
      'M204 560 L228 579 L253 605 L247 589 L267 605 L260 587 L286 610 L278 599 L310 631 L307 616 L335 639 L355 674 L380 668 L401 685 L424 650 L412 646 L438 647 L452 622 L475 677 L383 733 L239 663',
      '#ddbaa0',
    )
    shape(
      'M215 600 L248 617 L239 603 L263 624 L264 613 L282 641 L278 627 L304 656 L322 665 L358 713 L296 700 L245 654',
      '#af8971',
    )
    shape(
      'M305 665 L297 648 L302 651 L301 627 L307 631 L311 616 L318 627 L320 619 L327 632 L329 627 L337 641 L335 655 L342 647 L343 668 L336 685 L311 682',
      BROWN,
    )
    shape('M310 673 L306 645 L316 658 L322 642 L324 651 L329 646 L331 668 L339 664 L336 685 L321 681', DEEP)
    shape('M246 568 Q300 536 373 573 L349 570 L353 574 L305 567 L316 571 L272 571 L275 576 L255 580', PALE)
    shape('M359 623 Q375 622 402 646 L383 636 L387 641 L370 631 L375 637 L355 628 L362 629', '#e6c5ac')
    for (let i = 0; i < 530; i++) {
      const x = random(221, 462)
      const y = random(542, 682)
      line(
        x,
        y,
        x + random(1, 10),
        y + random(-2, 6),
        pick(['#ffe5c841', '#fffbec35', '#ba836812', '#fbd4aa22']),
        random(0.4, 2.8),
      )
    }
    ctx.restore()
    for (let i = 0; i < 40; i++) {
      const x = random(296, 431)
      const y = 552 + (x - 296) * 0.16 + 0.00195 * (x - 296) ** 2
      line(
        x,
        y + random(1, 6),
        x + random(4, 16),
        y + random(-4, 3),
        pick([CREAM, '#f8e5cc', '#ffefd7']),
        random(0.6, 2.1),
      )
    }
    ctx.restore()
    ctx.save()
    ctx.translate(361, 648)
    ctx.rotate(0.026 * sin(time * 4 - 0.9))
    ctx.translate(-361, -648)
    shape(
      'M342 642 Q345 619 373 633 L397 647 L392 649 L406 650 L399 661 Q393 683 389 697 L395 688 L390 704 L394 702 L392 722 Q389 750 375 743 L371 727 Q366 702 340 685 L337 689 L337 675 L333 678 L339 660',
      CREAM,
    )
    shape(
      'M334 675 L352 687 L351 679 L363 691 L361 684 L377 697 L369 696 L383 722 L375 737 Q366 702 341 687 L338 690 L339 681 L332 683',
      '#d4b297',
    )
    shape('M351 655 L379 643 L367 652 L379 650 L361 660 L365 656', '#f3d8bd')
    drawPaw(382, 733, -2.65, 0.91)
    ctx.restore()
    for (let i = 0; i < 103; i++) {
      const x = random(228, 333)
      const y = 608 + (x - 228) * 0.665
      line(
        x,
        y + random(-4, 6),
        x + random(2, 10),
        y + random(4, 12),
        pick(x < 293 ? ['#c59f86', '#c6a58c', '#d4b598'] : ['#644637', '#735441']),
        random(0.55, 1.46),
      )
    }
    for (let i = 0; i < 47; i++) {
      const x = random(388, 431)
      const y = 662 - (x - 405) * 0.13
      line(
        x,
        y + random(-5, 3),
        x + random(0, 9),
        y + random(1, 7),
        pick(['#d4b197', '#fae3c6', '#e0bfa2']),
        random(0.6, 1.8),
      )
    }
    drawHead(time, breath, twitch)
  }

  function drawHead(time: number, breath: number, twitch: number) {
    ctx.save()
    ctx.translate(231, 575)
    ctx.rotate(-0.042 * breath + 0.012 * sin(time * 2))
    ctx.translate(-231, -575 - breath * 2)
    shape('M208 536 Q212 520 207 504 L228 522 L236 530 L229 550', DEEP)
    shape('M213 530 L210 508 L224 525 L218 523 L218 533', '#df9b76')
    shape(
      'M188 552 Q199 523 223 523 L221 520 L235 526 L235 522 L248 531 Q260 537 259 552 L263 550 L258 561 L261 559 L248 572 Q234 587 203 591 L207 587 L196 586 L194 582 L185 578 L191 576 L182 573',
      CREAM,
    )
    shape(
      'M185 549 L200 535 L198 530 L207 533 L216 523 L227 523 L232 530 L220 529 L212 536 L217 535 L205 546 L210 545 L211 555 L202 554 L212 557 L206 568 L204 583 L209 588 L204 590 L192 583 L193 586 L189 576 L183 578',
      BROWN,
    )
    shape(
      'M190 568 L203 543 L202 552 L215 542 L207 556 L202 556 L203 562 L211 560 L202 570 L196 582 L191 578 L192 583 L186 576',
      DEEP,
    )
    shape('M198 534 L210 517 L209 514 L221 523 L213 530 L209 527', '#9b7959')
    shape('M226 525 L239 522 L238 525 L248 529 L245 531 L234 530 L237 528', '#72513b')
    shape(
      'M203 586 L214 568 L211 574 L230 562 L225 570 L244 562 L238 568 L252 560 L250 565 L246 572 L256 568 L234 581 L239 579 L215 588 L221 584',
      '#d8b598',
    )
    shape('M202 578 L211 566 L212 571 L215 565 L226 561 L218 570 L234 564 L214 582 L207 587', '#a78671')
    ctx.save()
    ctx.translate(193, 562)
    ctx.rotate(0.16 * twitch)
    ctx.translate(-193, -562)
    shape('M194 547 Q175 545 154 550 Q164 570 187 576 L191 574 L199 544', '#68503b')
    shape('M194 550 Q171 548 155 550 Q164 568 187 575 L189 570 L188 565', '#f7d4a4')
    shape('M189 553 L161 553 Q171 568 185 571 L182 564 L188 565 L181 559', '#e79576')
    shape('M167 555 L190 552 L185 556 L188 559 L180 557', '#9b563d')
    ctx.restore()
    shape(
      'M213 554 Q209 544 221 538 Q226 529 235 530 Q246 526 251 538 Q263 551 240 559 L226 564 L229 558 L214 563 L218 558',
      PALE,
    )
    stroke('M206 544 Q210 534 219 537 M236 532 Q241 527 246 530', DEEP, 2.25)
    shape('M222 540 Q224 536 231 537 L229 542 L226 543', '#8f4f40')
    stroke('M228 541 L230 545 Q231 547 234 543 M230 545 Q227 549 222 548', '#643f36', 1.32)
    if (breath < 0.35) {
      oval(230, 547, 1.55, 1.85 - breath * 3, '#824439', -0.48)
    }
    for (let i = 0; i < 3; i++) {
      stroke('M244 ' + (537 + i * 3) + ' Q259 ' + (526 + i * 5) + ' 282 ' + (525 + i * 6), '#fff1c8ac', 0.88)
      stroke('M215 ' + (551 + i * 3) + ' Q199 ' + (549 + i * 3) + ' 178 ' + (541 + i * 6), '#fff1c8a6', 0.85)
    }
    ctx.restore()
    for (let i = 0; i < 150; i++) {
      const along = random()
      const x = 171 + 184 * along
      const y = 627 + 106 * along * along + random(-4, 7)
      ctx.fillStyle = pick(['#4c9137', '#6aab3e', '#437d31', '#31692a'])
      ctx.beginPath()
      blade(x, y, random(2, 11), random(-10, 1) + 2 * sin(time * 3 + x * 0.03), random(0.4, 1.2))
      ctx.fill()
    }
  }

  function drawShade(time: number) {
    ctx.save()
    const edge = 94 + 72 * sin(time + 0.12) + 23 * sin(2 * time - 0.4)
    ctx.beginPath()
    ctx.moveTo(-3, -10)
    ctx.lineTo(width + 6, -10)
    for (let x = width + 5; x >= -4; x -= 2) {
      const y =
        edge +
        0.016 * x +
        19 * sin(0.006 * x + time) +
        4 * sin(x * 0.039 - 3 * time) +
        sin(x * 0.34 + time) * 2.6 +
        sin(x * 1.1) * 1.7 +
        2 * sin(x * 0.128 - time * 3)
      ctx.lineTo(x, y)
    }
    ctx.closePath()
    ctx.fillStyle = gradient(edge - 128, 165, ['#003a36eb', '#064835de', '#035139a2'])
    ctx.fill()
    for (let i = 0; i < 360; i++) {
      const x = random(-45, width + 32)
      const y = edge + 0.016 * x + 19 * sin(0.006 * x + time) + random(-44, 12)
      line(
        x,
        y,
        x + random(1, 22),
        y + random(-1, 4),
        pick(['#06463860', '#2a654a50', '#134a4399', '#86b56669']),
        random(0.4, 2.1),
      )
    }
    const pass = ((time / TAU) * 2 + 0.11) % 1
    const x = width + 600 - (width + 1200) * pass
    const y = 332 + 493 * pass
    ctx.translate(x, y)
    ctx.rotate(0.23)
    ctx.scale(2.34, 1.07)
    const glow = ctx.createRadialGradient(0, 0, 54, 0, 0, 254)
    glow.addColorStop(0, '#06394768')
    glow.addColorStop(0.59, '#0c456355')
    glow.addColorStop(0.83, '#13516a34')
    glow.addColorStop(1, '#1b667200')
    ctx.fillStyle = glow
    ctx.fillRect(-260, -260, 520, 520)
    ctx.restore()
    ctx.fillStyle = gradient(787, 217, ['#09412100', '#08443715', '#083d3569'])
    ctx.fillRect(0, 787, width, 217)
  }

  function drawSnores(time: number) {
    for (let i = 0; i < 2; i++) {
      const phase = ((time * 4) / TAU + 1.62 - i * 0.16) % 1
      if (phase > 0.69) continue
      const life = phase / 0.69
      ctx.save()
      ctx.translate(236 + life * 30 + 5 * sin(life * 5 + i), 523 - life * 58)
      ctx.rotate(-0.24 + life * 0.3)
      ctx.globalAlpha = 0.9 * sin(PI * life) ** 0.72
      const scale = 0.44 + life * 0.86
      ctx.scale(scale, scale)
      stroke('M-4 -5 L4 -5 L-4 5 L5 5', '#2a5d3066', 3.7)
      stroke('M-4 -6 L4 -6 L-4 4 L5 4', '#fff8cf', 2.45)
      ctx.restore()
    }
  }

  function render(seconds: number) {
    seed = 892
    ctx = main
    const time = TAU * ((seconds % LOOP) / LOOP)
    ctx.drawImage(ground.canvas, 0, 0, width, HEIGHT)
    drawGrass(time)
    const breath = pow(0.5 - 0.5 * cos(4 * time), 0.83)
    enterCat()
    drawCat(time, breath)
    ctx.restore()
    seed = 9189
    drawShade(time)
    for (let i = 0; i < width * 0.04; i++) {
      const across = random()
      const down = random()
      const size = random(0.71, 2.2)
      const x = ((across + seconds / LOOP) % 1) * (width + 120) - 60
      const y = 100 + down * 812 + 19 * sin(time * 2 + i * 27) + 8 * cos(time * 4 + i)
      ctx.globalAlpha = 0.28 + 0.29 * sin(time * 3 + i) ** 2
      oval(x, y, size * 1.33, size * 0.49, '#ffefb4', 0.8 * sin(i + time * 4))
    }
    ctx.globalAlpha = 1
    enterCat()
    drawSnores(time)
    ctx.restore()
    const veil = ctx.createLinearGradient(0, 0, 0, catY - 56)
    veil.addColorStop(0, '#062e2398')
    veil.addColorStop(0.43, '#0c3727b6')
    veil.addColorStop(0.68, '#10342185')
    veil.addColorStop(0.92, '#0c392208')
    veil.addColorStop(1, '#0c392200')
    ctx.fillStyle = veil
    ctx.fillRect(0, 0, width, HEIGHT)
    for (let i = 0; i < 2; i++) {
      const x = centre + catScale * ((i ? -199 : 190) + sin(time * 2 + i) * 32 + sin(time * 4 + 2 * i) * 8)
      const y = catY + catScale * (-194 + 29 * cos(3 * time + 2 * i) + 5 * sin(11 * time)) + i * 32
      const flap = 0.15 + 0.85 * abs(sin(25 * time + i))
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(0.32 * cos(3 * time) + i * 0.72)
      ctx.scale(catScale * 0.7, catScale * 0.7)
      oval(-4 * flap, -4, 4 * flap, 8, '#fffbc6', -0.45 * flap)
      oval(4 * flap, -4, 4.8 * flap, 9, '#fffde3', 0.46 * flap)
      oval(-3 * flap, 2, 3.5 * flap, 3.8, '#ffe794')
      oval(3 * flap, 2, 3.3 * flap, 4, '#ffefa7')
      ctx.restore()
    }
    ctx.drawImage(grain.canvas, 0, 0, width, HEIGHT)
  }
  return render
}
