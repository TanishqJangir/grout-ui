'use client'

import { useEffect, useRef, useState } from 'react'

// Same rule as the theme toggle: data-theme on <html> wins, else the OS.
function isDark() {
  const theme = document.documentElement.dataset.theme
  return theme
    ? theme === 'dark'
    : matchMedia('(prefers-color-scheme: dark)').matches
}

// Follows the page theme without a theme library.
export function useNight() {
  const [night, setNight] = useState(false)
  useEffect(() => {
    const update = () => setNight(isDark())
    update()
    const theme = new MutationObserver(update)
    theme.observe(document.documentElement, { attributeFilter: ['data-theme'] })
    const scheme = matchMedia('(prefers-color-scheme: dark)')
    scheme.addEventListener('change', update)
    return () => {
      theme.disconnect()
      scheme.removeEventListener('change', update)
    }
  }, [])
  return night
}

const CELL = 5
const FRAME_MS = 1000 / 24
// Dark to bright: denser glyphs read as brighter cloud.
const RAMP = ['.', ':', '-', '=', '+', '*', '#', '%', '@']
// The sun and moon use a long ramp on a finer grid, so it reads as detailed.
const FINE_RAMP =
  '.\'`^",:;Il!i><~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$'
const FINE_CELL = CELL / 2
// Sparse glyphs for the sky itself: denser toward the horizon and the glow.
const SKY = [' ', '.', '.', ':', '-', '=', '+', '*']

const hash = (x: number, y: number, z: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453
  return n - Math.floor(n)
}
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (t: number) => t * t * (3 - 2 * t)

function noise(x: number, y: number, z: number) {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const iz = Math.floor(z)
  const fx = ease(x - ix)
  const fy = ease(y - iy)
  const layer = (k: number) =>
    mix(
      mix(hash(ix, iy, k), hash(ix + 1, iy, k), fx),
      mix(hash(ix, iy + 1, k), hash(ix + 1, iy + 1, k), fx),
      fy
    )
  return mix(layer(iz), layer(iz + 1), ease(z - iz))
}

type Puff = { x: number; y: number; r: number }
type Cloud = {
  seed: number
  w: number
  base: number
  depth: number
  puffs: Puff[]
}

// A cumulus: a lumpy row of puffs on a flat base, a tower of smaller puffs
// piled on top. Offsets are relative to the cloud's centre.
function makeCloud(seed: number, w: number, base: number, depth: number) {
  const h = w * (0.24 + hash(seed, 1, 1) * 0.08)
  const n = 6 + Math.floor(hash(seed, 2, 2) * 3)
  const puffs: Puff[] = []
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1)
    const r =
      h * (0.32 + 0.38 * Math.sin(Math.PI * u) + hash(seed, i, 3) * 0.22)
    puffs.push({ x: (u - 0.5) * w * 0.82, y: -r * 0.5, r })
  }
  const peak = (hash(seed, 0, 7) - 0.5) * w * 0.3
  const tower = 3 + Math.floor(hash(seed, 1, 7) * 3)
  for (let i = 0; i < tower; i++) {
    const r = h * (0.3 + hash(seed, i, 4) * 0.22)
    const x = peak + (hash(seed, i, 5) - 0.5) * w * 0.42
    const lift = 1 - Math.abs(x - peak) / (w * 0.3)
    puffs.push({ x, y: -h * (0.55 + lift * 0.45 + hash(seed, i, 6) * 0.15), r })
  }
  return { seed, w, base, depth, puffs }
}

// A sky of drifting characters: day on the light theme, night on the dark one.
export function AsciiClouds({
  className = 'h-36 sm:h-48',
}: {
  className?: string
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const night = useNight()

  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')!
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const pointer = { x: 0, y: 0, power: 0, target: 0 }
    const light = night ? [206, 216, 240] : [255, 250, 240]
    const shade = night ? [58, 70, 108] : [138, 160, 192]
    let clouds: Cloud[] = []
    let width = 0
    let height = 0
    let raf = 0
    let last = 0
    let visible = false

    // The sky never changes, so it is drawn once per resize onto this layer.
    const layer = document.createElement('canvas')
    const lctx = layer.getContext('2d')!
    const orbAt = () => ({
      x: width * 0.84,
      y: height * 0.3,
      r: Math.min(25, height * 0.145),
    })

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = canvas.clientWidth
      height = canvas.clientHeight
      const font = `600 7px ${getComputedStyle(canvas).fontFamily}`
      for (const [el, c] of [
        [canvas, ctx],
        [layer, lctx],
      ] as const) {
        el.width = width * dpr
        el.height = height * dpr
        c.setTransform(dpr, 0, 0, dpr, 0, 0)
        c.font = font
        c.textAlign = 'center'
        c.textBaseline = 'middle'
      }
      // Far clouds are small, high and faint; near ones big and low.
      clouds = []
      const count = Math.ceil(width / 230) + 2
      for (let i = 0; i < count; i++) {
        const depth = i % 3 === 0 ? 0.55 : 1
        const w =
          (130 + hash(i, 9, 9) * 110) * depth * Math.min(1, height / 160)
        const base =
          height *
          (depth < 1 ? 0.35 + hash(i, 8, 8) * 0.15 : 0.6 + hash(i, 7, 7) * 0.3)
        clouds.push(makeCloud(i, w, base, depth))
      }
      paintSky()
    }

    // A dithered ASCII gradient: brighter glyphs toward the horizon and the orb.
    function paintSky() {
      // At night the sky colours are too dark to read as glyphs; lift them.
      const mid = night ? [44, 62, 112] : [128, 176, 222]
      const low = night ? [96, 110, 168] : [222, 232, 240]
      const warm = night ? [190, 205, 255] : [255, 228, 160]
      const orb = orbAt()
      const cols = Math.ceil(width / CELL)
      const rows = Math.ceil(height / CELL)
      lctx.clearRect(0, 0, width, height)
      for (let row = 0; row < rows; row++) {
        const v = row / Math.max(1, rows - 1)
        for (let col = 0; col < cols; col++) {
          const x = (col + 0.5) * CELL
          const y = (row + 0.5) * CELL
          const g =
            Math.max(0, 1 - Math.hypot(x - orb.x, y - orb.y) / (orb.r * 6)) ** 2
          let b =
            0.12 + v ** 1.5 * 0.85 + g * 0.9 + (hash(col, row, 21) - 0.5) * 0.2
          b = Math.min(1, Math.max(0, b)) * (night ? 0.8 : 1)
          const i = Math.floor(b * SKY.length)
          if (i <= 0) continue
          const k = Math.min(1, g * 1.6)
          const c = mid.map((m, j) =>
            Math.round(mix(mix(m, low[j], v), warm[j], k))
          )
          lctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${0.25 + b * 0.55})`
          lctx.fillText(SKY[Math.min(i, SKY.length - 1)], x, y)
        }
      }
    }

    // Where each cloud sits this frame: drifting right, wrapping around.
    function placed(t: number) {
      const span = width + 240
      return clouds.map((c, i) => {
        const x = ((hash(i, 3, 3) * span + t * 4 * c.depth) % span) - 120
        return { c, x, minX: x - c.w * 0.6, maxX: x + c.w * 0.6 }
      })
    }

    function draw(now: number) {
      // Zero-size while the page unmounts or is hidden; drawImage throws then.
      if (!width || !height) return
      const t = now / 1000
      const cols = Math.ceil(width / CELL)
      const rows = Math.ceil(height / CELL)
      const orb = orbAt()
      pointer.power += (pointer.target - pointer.power) * 0.1
      ctx.clearRect(0, 0, width, height)
      ctx.drawImage(layer, 0, 0, width, height)
      // Clear a cell of sky glyphs before drawing over it.
      const wipe = (col: number, row: number) =>
        ctx.clearRect(col * CELL, row * CELL, CELL, CELL)

      const sky = placed(t)
      const veils = new Float32Array(cols * rows)

      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const x = (col + 0.5) * CELL
          const y = (row + 0.5) * CELL

          const dx = x - orb.x
          const dy = y - orb.y
          const fromOrb = Math.hypot(dx, dy)

          // Nearest cloud wins, so near clouds cover far ones.
          let best = 0
          let lit = 0
          let depth = 1
          for (const { c, x: cx, minX, maxX } of sky) {
            if (
              x < minX ||
              x > maxX ||
              y > c.base + 3 ||
              (best > 0 && c.depth <= depth)
            )
              continue
            let d = 0
            let d2 = 0
            let p: Puff | null = null
            for (const puff of c.puffs) {
              const k =
                1 - Math.hypot(x - cx - puff.x, y - c.base - puff.y) / puff.r
              if (k > d) {
                d2 = d
                d = k
                p = puff
              } else if (k > d2) d2 = k
            }
            // Where two puffs meet, a shadowed crease separates the lobes.
            const crease = d2 > 0 ? Math.max(0, 1 - (d - d2) / 0.12) : 0
            // Ragged edges, so the outline isn't a set of perfect circles.
            d += (noise(x * 0.09, y * 0.09, t * 0.15 + c.seed) - 0.5) * 0.22
            d *= Math.min(1, (c.base + 3 - y) / 6)
            if (d <= 0 || !p) continue
            // Light from the upper right; the flat base sits in shadow.
            const nx = (x - cx - p.x) / p.r
            const ny = (y - c.base - p.y) / p.r
            best = d
            depth = c.depth
            lit =
              0.6 +
              nx * 0.3 -
              ny * 0.6 -
              crease * 0.35 -
              Math.max(0, 1 - (c.base - y) / (c.w * 0.12)) * 0.3
          }

          // Inside the sun or moon the orb is always drawn; clouds only veil it.
          // Partial coverage on the rim keeps the glyph disc round.
          const cover = Math.min(1, Math.max(0, (orb.r - fromOrb) / CELL + 0.5))
          if (best > 0) {
            const near = Math.max(
              0,
              1 - Math.hypot(x - pointer.x, y - pointer.y) / 70
            )
            const l = Math.min(1, Math.max(0, lit + near * 0.3 * pointer.power))
            const col3 = light.map((v, i) =>
              Math.round(shade[i] + (v - shade[i]) * l)
            )
            const edge = Math.min(1, best * 5)
            const glyph =
              RAMP[
                Math.min(RAMP.length - 1, Math.floor(l * edge * RAMP.length))
              ]
            const alpha = edge * (depth < 1 ? 0.55 : 1) * (night ? 0.8 : 1)
            wipe(col, row)
            ctx.fillStyle = `rgba(${col3[0]},${col3[1]},${col3[2]},${alpha})`
            ctx.fillText(glyph, x, y)
            // Clouds pass in front: only their thin edges let the orb show.
            if (cover > 0) veils[row * cols + col] = 1 - edge
            continue
          }

          if (cover > 0) {
            // The sun or moon is drawn afterwards on its own fine grid.
            wipe(col, row)
            veils[row * cols + col] = 1
          } else if (
            night &&
            fromOrb > orb.r * 1.4 &&
            hash(col, row, 7) > 0.982 &&
            row < rows * 0.8
          ) {
            const twinkle = Math.sin(t * 1.6 + hash(row, col, 3) * 20)
            const bright = hash(col, row, 9)
            wipe(col, row)
            ctx.fillStyle = `rgba(230,236,255,${(0.25 + bright * 0.55) * (0.75 + twinkle * 0.25)})`
            ctx.fillText(bright > 0.88 ? '+' : bright > 0.55 ? '*' : '.', x, y)
          }
        }
      }
      drawOrb(orb, t, veils, cols)
    }

    const CRATERS = [
      [0.55, -0.35, 0.16],
      [0.7, 0.25, 0.11],
      [0.3, 0.6, 0.13],
      [0.78, -0.02, 0.07],
      [0.45, 0.15, 0.06],
    ]

    // Half-size glyphs from a 70-step ramp. The sun is a shaded sphere with
    // moving granules; the moon a crescent with maria, craters and earthshine.
    function drawOrb(
      orb: { x: number; y: number; r: number },
      t: number,
      veils: Float32Array,
      cols: number
    ) {
      const font = ctx.font
      ctx.font = font.replace('600 7px', '800 4.5px')
      const lo = night ? [118, 112, 98] : [255, 112, 0]
      const hi = night ? [255, 251, 234] : [255, 240, 160]
      const steps = Math.ceil((orb.r * 2) / FINE_CELL) + 1
      const x0 = orb.x - (steps / 2) * FINE_CELL
      const y0 = orb.y - (steps / 2) * FINE_CELL
      for (let j = 0; j < steps; j++) {
        for (let i = 0; i < steps; i++) {
          const x = x0 + (i + 0.5) * FINE_CELL
          const y = y0 + (j + 0.5) * FINE_CELL
          const dx = x - orb.x
          const dy = y - orb.y
          const d = Math.hypot(dx, dy) / orb.r
          const cover = Math.min(
            1,
            Math.max(0, ((1 - d) * orb.r) / FINE_CELL + 0.5)
          )
          if (cover === 0) continue
          const veil = veils[Math.floor(y / CELL) * cols + Math.floor(x / CELL)]
          if (veil <= 0.02) continue // behind a cloud
          // Limb darkening: brightest facing us, dimmer toward the rim.
          const sphere = Math.sqrt(Math.max(0, 1 - d * d))
          let b: number
          if (!night) {
            const grain =
              noise(dx * 0.45, dy * 0.45, t * 0.4) * 0.6 +
              noise(dx * 1.1, dy * 1.1, t * 0.7) * 0.4
            b = 0.2 + sphere * 0.75 + (grain - 0.5) * 0.45
          } else {
            // A soft terminator where the shadow circle bites the disc.
            const bite = Math.hypot(dx + orb.r * 0.45, dy + orb.r * 0.2)
            const day = Math.min(
              1,
              Math.max(0, (bite - orb.r * 0.85) / (orb.r * 0.12))
            )
            if (day === 0) {
              if (hash(i, j, 11) > 0.6) {
                ctx.fillStyle = `rgba(170,185,230,${0.28 * cover * veil})`
                ctx.fillText(hash(i, j, 12) > 0.7 ? ':' : '.', x, y)
              }
              continue
            }
            const maria = noise(dx * 0.13 + 3, dy * 0.13 + 7, 0)
            b = 0.5 + sphere * 0.4 - Math.max(0, maria - 0.5) * 0.7
            b += (noise(dx * 0.9, dy * 0.9, 5) - 0.5) * 0.15
            for (const [cx, cy, cr] of CRATERS) {
              const k =
                Math.hypot(dx - cx * orb.r, dy - cy * orb.r) / (cr * orb.r)
              if (k < 1) b -= 0.35 * (1 - k)
              else if (k < 1.25) b += 0.1 // sunlit rim
            }
            b *= 0.35 + day * 0.65
          }
          b = Math.min(1, Math.max(0, b))
          const c = hi.map((v, k) => Math.round(lo[k] + (v - lo[k]) * b))
          ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${cover * veil})`
          ctx.fillText(
            FINE_RAMP[Math.round(b * cover * (FINE_RAMP.length - 1))],
            x,
            y
          )
        }
      }
      ctx.font = font
    }

    const loop = (now: number) => {
      raf = 0
      if (now - last >= FRAME_MS) {
        last = now
        draw(now)
      }
      if (visible) raf = requestAnimationFrame(loop)
    }
    const onMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      pointer.x = event.clientX - rect.left
      pointer.y = event.clientY - rect.top
      pointer.target = 1
    }
    const onLeave = () => {
      pointer.target = 0
    }

    const sized = new ResizeObserver(() => {
      resize()
      draw(still ? 20000 : performance.now())
    })
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && !still
      if (visible && !raf) raf = requestAnimationFrame(loop)
    })
    // Draw now, not on the observer's next frame: a theme switch clears the
    // canvas, and the reveal would otherwise snapshot an empty banner.
    resize()
    draw(still ? 20000 : performance.now())
    sized.observe(canvas)
    seen.observe(canvas)
    if (!still) {
      canvas.addEventListener('pointermove', onMove)
      canvas.addEventListener('pointerleave', onLeave)
    }

    return () => {
      cancelAnimationFrame(raf)
      sized.disconnect()
      seen.disconnect()
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerleave', onLeave)
    }
  }, [night])

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      // Flat base; the gradient is drawn in ASCII on the canvas.
      style={{ background: night ? 'rgb(5 8 20)' : 'rgb(58 118 186)' }}
      className={`block w-full font-mono ${className}`}
    />
  )
}
