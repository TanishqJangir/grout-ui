'use client'

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'

export type StackProject = {
  title: string
  description: string
  image: string
  tags: string[]
  href: string
  kind?: string
  codeUrl?: string
  demoUrl?: string
}

const external = { target: '_blank', rel: 'noopener noreferrer' }
const pad = (n: number) => String(n).padStart(2, '0')
// Each card sticks a little lower than the one before, so the edges of the
// cards behind it stay visible like a deck.
const STEP = 14

const CW = 5
const CH = 8
const FONT_PX = 8
const RAMP = ' .:-=+*#%@'
const SCRAMBLE = '<>/\\|_-=+*#01'
const BAND = 3

// Draws the screenshot in ASCII and decodes it into the real image with a
// scanline as it scrolls into view. After that the image stays; hovering the
// card runs one thin ASCII band down over it.
function AsciiShot({ src }: { src: string }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')!
    const card = canvas.closest('article') ?? canvas.parentElement!
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let width = 0
    let height = 0
    let cols = 0
    let rows = 0
    let lum = new Float32Array(0)
    let p = 0
    let sweep = -1
    let raf = 0
    let last = 0
    let alive = true
    const img = new Image()

    const sample = () => {
      if (!img.naturalWidth || !width || !height) return
      const off = document.createElement('canvas')
      off.width = cols
      off.height = rows
      const o = off.getContext('2d', { willReadFrequently: true })!
      // Same crop as object-cover object-top on the screenshot.
      const s = Math.max(cols / img.naturalWidth, rows / img.naturalHeight)
      const w = img.naturalWidth * s
      o.drawImage(img, (cols - w) / 2, 0, w, img.naturalHeight * s)
      const d = o.getImageData(0, 0, cols, rows).data
      const raw = new Float32Array(cols * rows)
      for (let k = 0; k < raw.length; k++)
        raw[k] =
          (d[k * 4] * 0.299 + d[k * 4 + 1] * 0.587 + d[k * 4 + 2] * 0.114) / 255
      // Ink is how far each cell is from the image's own background (its
      // most common shade), so dark and light screenshots both come out as
      // the same calm line drawing instead of an empty or solid block.
      const sorted = Float32Array.from(raw).sort()
      const bg = sorted[Math.floor(sorted.length / 2)]
      lum = raw.map((v) => Math.abs(v - bg))
      const spread = Float32Array.from(lum).sort()
      const top = Math.max(0.08, spread[Math.floor(spread.length * 0.97)])
      lum = lum.map((v) => Math.min(1, v / top))
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = canvas.clientWidth
      height = canvas.clientHeight
      canvas.width = width * dpr
      canvas.height = height * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      cols = Math.ceil(width / CW)
      rows = Math.ceil(height / CH)
      sample()
    }

    function draw(now: number) {
      if (!lum.length) return
      // Until now a plain panel hides the screenshot, so it never flashes
      // in before its ASCII.
      canvas.dataset.ready = ''
      // Colours come from the card itself, so they follow the theme.
      const style = getComputedStyle(canvas)
      const panel = getComputedStyle(card).backgroundColor
      const ink = style.color
      const hot = style.getPropertyValue('--stack-accent')
      // Alpha via globalAlpha, so any CSS colour format works.
      const fill = (color: string, alpha: number) => {
        ctx.fillStyle = color
        ctx.globalAlpha = alpha
      }
      ctx.font = `600 ${FONT_PX}px ${style.fontFamily}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.clearRect(0, 0, width, height)

      // Decoding: rows above the line show the real screenshot, rows below
      // are still ASCII. Once decoded, a hover only runs a thin band of
      // ASCII down over the screenshot.
      const decoding = p < 1
      const at = (decoding ? p : sweep) * (rows + BAND * 2) - BAND
      const tick = Math.floor(now / 60)
      for (let r = 0; r < rows; r++) {
        const band = r >= at - BAND && r < at + BAND
        if (!band && (!decoding || r < at)) continue
        fill(panel, decoding ? 1 : 0.82)
        ctx.fillRect(0, r * CH, width, CH)
        const y = (r + 0.5) * CH
        for (let c = 0; c < cols; c++) {
          const b = lum[r * cols + c]
          const x = (c + 0.5) * CW
          if (band) {
            const n = Math.sin(c * 12.9 + r * 78.2 + tick) * 43758.5
            fill(hot, 0.35 + b * 0.65)
            ctx.fillText(
              SCRAMBLE[Math.floor((n - Math.floor(n)) * SCRAMBLE.length)],
              x,
              y
            )
            continue
          }
          const k = Math.floor(b * (RAMP.length - 1) + 0.5)
          if (k <= 0) continue
          fill(ink, 0.25 + b * 0.6)
          ctx.fillText(RAMP[k], x, y)
        }
      }
    }

    const loop = (now: number) => {
      raf = 0
      const dt = Math.min(0.05, (now - (last || now)) / 1000)
      last = now
      if (p < 1) p = Math.min(1, p + dt * 0.9)
      else if (sweep >= 0) sweep += dt * 1.4
      if (sweep > 1) sweep = -1
      draw(now)
      if (p < 1 || sweep >= 0) raf = requestAnimationFrame(loop)
      else last = 0
    }
    const run = () => {
      if (still) {
        p = 1
        draw(performance.now())
      } else if (!raf) raf = requestAnimationFrame(loop)
    }

    const enter = () => {
      if (p < 1 || sweep >= 0) return
      sweep = 0
      run()
    }
    const sized = new ResizeObserver(() => {
      resize()
      draw(performance.now())
    })
    // Decode once, as the card scrolls into view.
    const seen = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          run()
          seen.disconnect()
        }
      },
      { threshold: 0.15 }
    )

    img.onload = () => {
      if (!alive) return
      void document.fonts.ready.then(() => {
        if (!alive) return
        resize()
        draw(performance.now())
        sized.observe(canvas)
        seen.observe(canvas)
      })
    }
    img.src = src
    card.addEventListener('pointerenter', enter)
    card.addEventListener('focusin', enter)

    return () => {
      alive = false
      cancelAnimationFrame(raf)
      sized.disconnect()
      seen.disconnect()
      card.removeEventListener('pointerenter', enter)
      card.removeEventListener('focusin', enter)
    }
  }, [src])

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 size-full bg-surface font-mono text-foreground data-ready:bg-transparent"
    />
  )
}

const icon = 'size-3.5'
const paths = {
  globe: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20" />
    </>
  ),
  code: <path d="m16 18 6-6-6-6M8 6l-6 6 6 6" />,
  play: <path d="M6 3l14 9-14 9V3z" />,
}

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={icon}
    >
      {children}
    </svg>
  )
}

function Action({
  href,
  glyph,
  text,
  label,
  primary,
}: {
  href: string
  glyph: keyof typeof paths
  text: string
  label: string
  primary?: boolean
}) {
  return (
    <a
      href={href}
      {...external}
      aria-label={label}
      className={`group/a inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium transition-colors ${
        primary
          ? 'border-(--stack-accent) bg-(--stack-accent) text-white hover:opacity-85'
          : 'border-border bg-background text-muted-foreground hover:text-foreground'
      }`}
    >
      <Icon>{paths[glyph]}</Icon>
      {text}
      <Icon>
        <path
          d="M7 17 17 7M7 7h10v10"
          className="transition-transform group-hover/a:-translate-y-px group-hover/a:translate-x-px"
        />
      </Icon>
    </a>
  )
}

// A deck of project cards: each card sticks while the next one slides up
// over it, and the cards underneath shrink and dim. It sticks inside the
// nearest scroll container (the page, or a box with overflow-y-auto); `top`
// is where the first card sticks in it, so raise it to clear a sticky header.
export function ProjectStack({
  projects,
  top = 40,
  accentColor = '#3b82f6',
}: {
  projects: StackProject[]
  top?: number
  accentColor?: string
}) {
  const cards = useRef<(HTMLElement | null)[]>([])
  const spacer = useRef<HTMLDivElement>(null)

  // Room after the last card, so the deck can scroll until it settles in its
  // place: the height of the scroll box below that place, minus the card.
  useEffect(() => {
    const room = spacer.current!
    const last = () => cards.current[projects.length - 1]
    let box: HTMLElement | null = room.parentElement
    while (box && !/auto|scroll/.test(getComputedStyle(box).overflowY)) box = box.parentElement
    const fit = () => {
      const card = last()
      if (!card) return
      const view = box ? box.clientHeight : window.innerHeight
      const place = top + (projects.length - 1) * STEP
      room.style.height = `${Math.max(0, view - place - card.offsetHeight)}px`
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(box ?? document.documentElement)
    if (last()) ro.observe(last()!)
    return () => ro.disconnect()
  }, [projects.length, top])

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let raf = 0
    const update = () => {
      raf = 0
      const els = cards.current
      els.forEach((el, i) => {
        if (!el) return
        // How far the cards after this one have slid over it, 0 to n.
        // Measured against this card, not the viewport, so the deck works
        // in any scroll container as well as the page.
        const at = el.getBoundingClientRect().top
        let depth = 0
        for (let j = i + 1; j < els.length; j++) {
          const next = els[j]
          if (!next) continue
          const gap = next.getBoundingClientRect().top - at - (j - i) * STEP
          depth += Math.min(1, Math.max(0, 1 - gap / el.offsetHeight))
        }
        el.style.setProperty('--depth', depth.toFixed(3))
      })
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    update()
    // Capture catches scrolls of any element, whichever box holds the deck.
    document.addEventListener('scroll', onScroll, { capture: true, passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener('scroll', onScroll, { capture: true })
      window.removeEventListener('resize', onScroll)
    }
  }, [projects.length])

  return (
    <div
      className="relative"
      style={{ '--stack-accent': accentColor } as CSSProperties}
    >
      {projects.map((project, i) => (
        <article
          key={project.title}
          ref={(el) => {
            cards.current[i] = el
          }}
          style={{ top: top + i * STEP }}
          // A sticky card stops short of its parent's end by its margin too, so
          // the last card gets none: in a short view it would be pushed up the deck.
          className={`sticky ${i < projects.length - 1 ? 'mb-10' : ''} origin-top [transform:scale(calc(1-var(--depth)*0.04))] overflow-hidden rounded-2xl border border-border bg-surface shadow-[0_-8px_30px_-12px_rgb(0_0_0/0.25)] [--depth:0] motion-reduce:transform-none`}
        >
          {/* Dims the card as more of the deck covers it. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 bg-background [opacity:calc(var(--depth)*0.5)]"
          />

          <header className="flex items-center gap-3 border-b border-border px-4 py-2.5 font-mono text-[11px] tracking-[0.18em] text-muted-foreground uppercase">
            <span className="text-sm font-semibold tracking-normal text-(--stack-accent)">
              {pad(i + 1)}
            </span>
            <span className="opacity-40">/</span>
            <span>{pad(projects.length)}</span>
            {project.kind && <span className="ml-auto">{project.kind}</span>}
          </header>

          <div className="grid sm:grid-cols-[1.35fr_1fr]">
            {/* A stage for the screenshot: the whole image at its own ratio,
                floating on a dotted backdrop, so nothing is ever cropped. */}
            <div className="flex items-center justify-center border-border bg-background bg-[radial-gradient(color-mix(in_oklab,var(--muted-foreground)_25%,transparent)_1px,transparent_1px)] [background-size:12px_12px] p-5 max-sm:border-b sm:border-r">
              <a
                href={project.href}
                {...external}
                aria-label={`Open ${project.title}`}
                className="relative block w-full overflow-hidden rounded-lg shadow-[0_12px_32px_-12px_rgb(0_0_0/0.35)] ring-1 ring-border transition-transform duration-500 ease-out hover:-translate-y-1 motion-reduce:transform-none"
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- plain img keeps it framework-free */}
                <img
                  src={project.image}
                  alt={`Screenshot of ${project.title}`}
                  loading="lazy"
                  className="block h-auto w-full"
                />
                <AsciiShot src={project.image} />
              </a>
            </div>

            <div className="flex flex-col gap-4 p-5">
              <h2 className="font-mono text-2xl leading-tight font-semibold tracking-tight">
                {project.title}
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {project.description}
              </p>
              <ul className="flex flex-wrap gap-1.5 font-mono text-[11px]">
                {project.tags.map((t) => (
                  <li
                    key={t}
                    className="rounded border border-border bg-background px-1.5 py-0.5 text-foreground/80"
                  >
                    {t}
                  </li>
                ))}
              </ul>
              <div className="mt-auto flex flex-wrap gap-2 pt-1">
                <Action
                  href={project.href}
                  glyph="globe"
                  text="Live site"
                  label={`${project.title} live site`}
                  primary
                />
                {project.codeUrl && (
                  <Action
                    href={project.codeUrl}
                    glyph="code"
                    text="Code"
                    label={`${project.title} source code`}
                  />
                )}
                {project.demoUrl && (
                  <Action
                    href={project.demoUrl}
                    glyph="play"
                    text="Demo"
                    label={`${project.title} demo video`}
                  />
                )}
              </div>
            </div>
          </div>
        </article>
      ))}
      {/* Room after the last card, sized above. A spacer, not padding: sticky
          cards stop at the parent's content edge, so padding gives them no room. */}
      <div ref={spacer} aria-hidden="true" className="h-40" />
    </div>
  )
}
