'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { AsciiClouds, useNight } from './ascii-clouds'

// Same cell and glyph size as the clouds banner, so the two grids line up.
const CELL = 5
const FONT_PX = 7
const FRAME_MS = 1000 / 24
const SCRAMBLE = '!<>-_\\/[]{}=+*^?#%&$@01'
const HOLD_MS = 3200
const MORPH_MS = 900

// A 5 x 7 pixel font, drawn by hand so every pixel lands on whole cells.
const FONT: Record<string, string[]> = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  C: ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  I: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '#####'],
  J: ['..###', '...#.', '...#.', '...#.', '#..#.', '#..#.', '.##..'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  N: ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
}

const hash = (x: number, y: number, z: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453
  return n - Math.floor(n)
}

// 0 empty, 1 letter, 2 extruded side (the 3D depth below and right).
function layout(word: string, cols: number, rows: number, px: number) {
  const grid = new Uint8Array(cols * rows)
  const fontCols = word.length * 6 - 1
  // A little left of centre, clear of the moon and sun on the right.
  const left = Math.floor((cols - fontCols * px) * 0.42)
  const top = Math.floor((rows - 7 * px) / 2) - 1
  const on = (c: number, r: number) => {
    const fc = Math.floor((c - left) / px)
    const fr = Math.floor((r - top) / px)
    if (fr < 0 || fr > 6 || fc < 0 || fc >= fontCols || fc % 6 === 5)
      return false
    return FONT[word[Math.floor(fc / 6)]]?.[fr][fc % 6] === '#'
  }
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      if (on(c, r)) grid[r * cols + c] = 1
      else
        for (let d = 1; d <= px; d++)
          if (on(c - d, r - d)) {
            grid[r * cols + c] = 2
            break
          }
    }
  return { grid, top, height: 7 * px }
}

// Big pixel letters in ASCII that sit on the clouds' sky: lit from above like
// the clouds, extruded into 3D, and dissolving from one word into the next.
// The cursor works as a torch over them.
function AsciiGreeting({
  words,
  hold,
  className = '',
}: {
  words: string[]
  hold?: string
  className?: string
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const holdRef = useRef(hold)
  useEffect(() => {
    holdRef.current = hold
  }, [hold])
  const night = useNight()

  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')!
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // The clouds' own light and shade, so letters read as cloud.
    const light = night ? [206, 216, 240] : [255, 250, 240]
    const shade = night ? [58, 70, 108] : [138, 160, 192]
    // Must match the clouds canvas background.
    const sky = night ? [5, 8, 20] : [58, 118, 186]
    const hot = night ? [110, 180, 240] : [26, 102, 176]
    const pointer = { x: -999, y: -999, power: 0, target: 0 }
    let width = 0
    let height = 0
    let cols = 0
    let rows = 0
    let px = 1
    let raf = 0
    let last = 0
    let visible = false
    let alive = true

    // The word on show, the one coming in, and when the swap started.
    let index = 0
    let from = ''
    let to = words[0]
    let swapAt = -Infinity
    let nextAt = 0
    const cache = new Map<string, ReturnType<typeof layout>>()
    const shape = (w: string) => {
      const key = `${w}|${cols}|${rows}|${px}`
      let s = cache.get(key)
      if (!s) {
        s = layout(w, cols, rows, px)
        cache.set(key, s)
      }
      return s
    }
    const rgba = (c: number[], al: number) =>
      `rgba(${c.map((v) => Math.round(v)).join(',')},${al})`

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = canvas.clientWidth
      height = canvas.clientHeight
      canvas.width = width * dpr
      canvas.height = height * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.font = `600 ${FONT_PX}px ${getComputedStyle(canvas).fontFamily}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      cols = Math.floor(width / CELL)
      rows = Math.floor(height / CELL)
      // Whole cells per font pixel, as big as the longest word allows.
      const longest = Math.max(...words.map((w) => w.length), 6) * 6
      px = Math.max(1, Math.min(3, Math.floor((cols * 0.86) / longest)))
      px = Math.min(px, Math.max(1, Math.floor((rows * 0.62) / 8)))
      cache.clear()
    }

    function draw(now: number) {
      if (!width || !height) return
      const t = now / 1000

      // Hold a word (THANKS after sending), or cycle through the words.
      const want = holdRef.current
      if (want) {
        if (to !== want) {
          from = to
          to = want
          swapAt = now
        }
      } else if (to !== words[index] || (!still && now >= nextAt)) {
        if (to === words[index]) index = (index + 1) % words.length
        from = to
        to = words[index]
        swapAt = now
        nextAt = now + MORPH_MS + HOLD_MS
      }
      const p = still ? 1 : Math.min(1, (now - swapAt) / MORPH_MS)

      pointer.power += (pointer.target - pointer.power) * 0.12
      const a = shape(to)
      const b = from && p < 1 ? shape(from) : null

      ctx.clearRect(0, 0, width, height)
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c
          // Each cell flips from the old word to the new at its own moment;
          // around that moment it flickers through random symbols.
          const h = hash(c, r, 3) * 0.75
          let kind = a.grid[i]
          let top = a.top
          let tall = a.height
          if (b && p < h) {
            kind = b.grid[i]
            top = b.top
            tall = b.height
          }
          const edge = b ? Math.abs(p - h) < 0.12 : false
          if (!kind && !(edge && (a.grid[i] || b?.grid[i]))) continue

          const x = (c + 0.5) * CELL
          const y = (r + 0.5) * CELL
          // Cover the sky glyph underneath with the plain sky colour.
          ctx.fillStyle = rgba(sky, 1)
          ctx.fillRect(c * CELL, r * CELL, CELL, CELL)

          if (edge) {
            ctx.fillStyle = rgba(hot, 0.9)
            ctx.fillText(
              SCRAMBLE[
                Math.floor(hash(c, r, Math.floor(t * 20)) * SCRAMBLE.length)
              ],
              x,
              y
            )
            continue
          }

          const d = Math.hypot(x - pointer.x, y - pointer.y)
          const torch = Math.max(0, 1 - d / 90) * pointer.power

          if (kind === 2) {
            // The extruded side, falling away down and to the right.
            ctx.fillStyle = night ? 'rgba(104,120,176,0.9)' : rgba(shade, 0.9)
            ctx.fillText(a.grid[i - cols - 1] === 1 ? '\\' : ':', x, y)
            continue
          }

          // A solid face lit from above: one glyph so it reads as a surface,
          // a bright bevel on its top edge, and the cursor as a torch.
          const v = (r - top) / Math.max(1, tall - 1)
          const bevel = r > 0 && a.grid[i - cols] !== 1
          const lit = Math.min(1, 0.95 - v * 0.45 + torch * 0.45)
          const col = light.map((l, j) => shade[j] + (l - shade[j]) * lit)
          ctx.fillStyle = rgba(col, 1)
          ctx.fillText(bevel ? '=' : '#', x, y)
        }
      }
    }

    const loop = (now: number) => {
      raf = 0
      if (now - last >= FRAME_MS) {
        last = now
        draw(now)
      }
      if (visible) raf = requestAnimationFrame(loop)
    }
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect()
      pointer.x = e.clientX - r.left
      pointer.y = e.clientY - r.top
      pointer.target =
        pointer.x >= 0 &&
        pointer.y >= 0 &&
        pointer.x <= r.width &&
        pointer.y <= r.height
          ? 1
          : 0
    }

    const sized = new ResizeObserver(() => {
      resize()
      draw(performance.now())
    })
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible && !raf) raf = requestAnimationFrame(loop)
    })
    void document.fonts.ready.then(() => {
      if (!alive) return
      resize()
      nextAt = performance.now() + HOLD_MS
      draw(performance.now())
      sized.observe(canvas)
      seen.observe(canvas)
    })
    if (!still) window.addEventListener('pointermove', onMove)

    return () => {
      alive = false
      cancelAnimationFrame(raf)
      sized.disconnect()
      seen.disconnect()
      window.removeEventListener('pointermove', onMove)
    }
  }, [night, words])

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none block font-mono ${className}`}
    />
  )
}

const corner =
  'pointer-events-none absolute flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-white/80'

const GREETINGS = ['HELLO', 'NAMASTE', 'HOLA', 'BONJOUR', 'CIAO']

// A ticket-style card: a cloudy ASCII sky with big pixel words on it, a label
// in each corner, and a dashed tear line above whatever you put inside.
export function AsciiCard({
  words = GREETINGS,
  hold,
  topLeft,
  topRight,
  bottomLeft,
  bottomRight,
  children,
  className = '',
}: {
  words?: string[]
  hold?: string
  topLeft?: ReactNode
  topRight?: ReactNode
  bottomLeft?: ReactNode
  bottomRight?: ReactNode
  children?: ReactNode
  className?: string
}) {
  return (
    <div
      className={`relative rounded-xl border border-border bg-surface/40 ${className}`}
    >
      <div className="relative">
        <AsciiClouds className="h-52 rounded-t-xl sm:h-60" />
        <AsciiGreeting
          words={words}
          hold={hold}
          className="absolute inset-0 size-full rounded-t-xl"
        />
        <span className={`${corner} top-3 left-4`}>{topLeft}</span>
        <span className={`${corner} top-3 right-4 tabular-nums`}>
          {topRight}
        </span>
        <span className={`${corner} bottom-3 left-4`} aria-live="polite">
          {bottomLeft}
        </span>
        <span className={`${corner} right-4 bottom-3 max-sm:hidden`}>
          {bottomRight}
        </span>
      </div>

      {/* A ticket's tear line: dashes between two notches in the card edge. */}
      <div aria-hidden="true" className="relative h-px">
        <span className="absolute inset-x-5 top-0 border-t border-dashed border-border" />
        <span className="absolute -top-2.5 -left-2.5 size-5 rounded-full border border-border bg-background [clip-path:inset(0_0_0_50%)]" />
        <span className="absolute -top-2.5 -right-2.5 size-5 rounded-full border border-border bg-background [clip-path:inset(0_50%_0_0)]" />
      </div>

      <div className="px-5 pt-2 pb-5 sm:px-6 sm:pb-6">{children}</div>
    </div>
  )
}
