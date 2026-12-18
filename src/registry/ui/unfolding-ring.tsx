'use client'

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'

export type RingItem = {
  image: string
  title: string
  href: string
}

// Scroll progress 0..1 through the section:
//  - 0 → OPEN_END: the closed ring opens into a wide, shallow arc. Each card
//    moves in a straight line from its ring spot to its arc spot while its
//    lean on the ring winds back to its small tilt on the arc.
//  - OPEN_END → 1: the cards walk left along the arc at a constant speed, one
//    full lap, so every card passes through the middle.
const OPEN_END = 0.124
// With fewer cards the ring has gaps and the arc does not reach the edges.
const LEAST_CARDS = 14
// Every card is a portrait: its height is TALL times its width.
const TALL = 1.35
const DEG = 180 / Math.PI
// Space between the heading and the top of the arc, in px.
const GAP = 46

// floor: the lowest the arc's top edge may sit, in px from the stage top (just
// under the heading), so a short stage never puts the cards over it.
type Viewport = { w: number; h: number; floor: number }

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
// 0..1 as p goes from a to b.
const range = (p: number, a: number, b: number) => clamp01((p - a) / (b - a))
// Allows for the spring settling a hair short of fully open.
const opened = (p: number) => p >= OPEN_END * 0.98
const shortSide = ({ w }: Viewport) => Math.min(200, Math.max(78, w * 0.096))

// Position (of its centre), size and rotation of card i of n, relative to the stage centre.
function cardPose(i: number, n: number, p: number, vp: Viewport) {
  const short = shortSide(vp)
  const t = clamp01(p / OPEN_END)
  const width = short
  const height = short * TALL

  // Ring: card 0 on the right, going clockwise; each card points out from the centre.
  const ringAngle = (i / n) * 2 * Math.PI
  const ringLean = 90
  const ringR = Math.min(vp.w, vp.h) * 0.34
  // Ring cards are 54px wide with a clear gap between neighbours, shrinking on
  // narrow screens so the gap stays.
  const ringScale = Math.min(54, (2 * Math.PI * ringR) / n / 1.35) / short

  // Arc: a circle about as wide as the screen; the middle card's top edge sits
  // 9% of the height above the centre, leaving room for the heading above.
  const arcR = Math.max(vp.w, 700)
  const arcTop = (short * TALL) / 2 + Math.max(-vp.h * 0.09, vp.floor - vp.h / 2)
  const step = (short * 1.3) / arcR
  const walk = clamp01((p - OPEN_END) / (1 - OPEN_END)) * n
  const raw = i - (n - 1) / 2 - walk
  // Wraps around, so a card leaving one end re-enters at the other.
  const slot = ((((raw + n / 2) % n) + n) % n) - n / 2
  const theta = slot * step

  const x = lerp(ringR * Math.cos(ringAngle), arcR * Math.sin(theta), t)
  const y = lerp(ringR * Math.sin(ringAngle), arcTop + arcR * (1 - Math.cos(theta)), t)
  const rotate = lerp(ringAngle * DEG + ringLean, theta * DEG, t)
  const scale = lerp(ringScale, 1, t)
  return { x, y, rotate, scale, width, height }
}

function cardStyle(i: number, n: number, p: number, vp: Viewport) {
  const { x, y, rotate, scale, width, height } = cardPose(i, n, p, vp)
  // Fixed precision so the server and client render the same string.
  const f = (v: number) => v.toFixed(2)
  return {
    width: `${f(width)}px`,
    height: `${f(height)}px`,
    transform: `translate(${f(x - width / 2)}px, ${f(y - height / 2)}px) rotate(${f(rotate)}deg) scale(${f(scale)})`,
  }
}

// Image cards that start as a closed ring, open into an arc as the page
// scrolls (the heading fades in once it has opened), then walk along it. The
// section is 6.5 screens tall and pins its stage while you scroll through it.
export function UnfoldingRing({
  items,
  hint = 'Scroll to explore',
  zoomOnClick = true,
  children,
}: {
  items: RingItem[]
  hint?: string
  zoomOnClick?: boolean
  children?: ReactNode
}) {
  const cards = useMemo(
    () =>
      items.length && items.length < LEAST_CARDS
        ? Array.from({ length: Math.ceil(LEAST_CARDS / items.length) }, () => items).flat()
        : items,
    [items]
  )
  const sectionRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const hintRef = useRef<HTMLParagraphElement>(null)
  const headRef = useRef<HTMLElement>(null)
  const cardRefs = useRef<(HTMLLIElement | null)[]>([])
  // Where the cards are, for the zoom to start from and land back on.
  const progress = useRef(0)
  const floor = useRef(0)
  const [zoom, setZoom] = useState<{ index: number; from: Rect; aspect: number } | null>(null)
  const listRef = useRef<HTMLUListElement>(null)
  // The card to focus once the zoom has closed and the cards are no longer inert.
  const returnTo = useRef<number | null>(null)
  useEffect(() => {
    if (zoom || returnTo.current === null) return
    cardRefs.current[returnTo.current]?.querySelector('a')?.focus({ preventScroll: true })
    returnTo.current = null
  }, [zoom])

  // Where card i sits on screen right now: centre, rendered size and rotation.
  const cardRect = (i: number): Rect => {
    const stage = stageRef.current!.getBoundingClientRect()
    const vp = { w: stage.width, h: stage.height, floor: floor.current }
    const c = cardPose(i, cards.length, progress.current, vp)
    return {
      x: stage.left + stage.width / 2 + c.x,
      y: stage.top + stage.height / 2 + c.y,
      w: c.width * c.scale,
      h: c.height * c.scale,
      // The shortest way back to upright, not up to two full turns.
      r: ((((c.rotate % 360) + 540) % 360) - 180),
    }
  }

  useEffect(() => {
    const section = sectionRef.current!
    const stage = stageRef.current!
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const n = cards.length
    // Reduced motion: no pinned scroll, just the opened arc.
    const target = () => {
      if (still) return OPEN_END
      const r = section.getBoundingClientRect()
      const span = r.height - stage.clientHeight
      return span > 0 ? clamp01(-r.top / span) : 0
    }
    let p = target()
    let v = 0
    let raf = 0
    let last = 0

    const draw = () => {
      progress.current = p
      // Cards only zoom once the ring has opened into the arc.
      listRef.current!.style.pointerEvents = opened(p) ? '' : 'none'
      const vp = { w: stage.clientWidth, h: stage.clientHeight, floor: floor.current }
      cardRefs.current.forEach((li, i) => {
        if (li) Object.assign(li.style, cardStyle(i, n, p, vp))
      })
      hintRef.current!.style.opacity = String(1 - range(p, 0, OPEN_END * 0.8))
      const head = range(p, OPEN_END * 0.8, OPEN_END * 1.05)
      headRef.current!.style.opacity = String(head)
      // Fully faded out, its links can't be clicked or tabbed to.
      headRef.current!.style.visibility = head > 0 ? '' : 'hidden'
      headRef.current!.style.transform = `translateY(${(1 - head) * 18}px)`
    }

    // Spring-follow the scroll so the ring glides and coasts to a stop
    // instead of stepping per wheel tick.
    const tick = (now: number) => {
      raf = 0
      const dt = Math.min(0.032, (now - (last || now)) / 1000)
      last = now
      const goal = target()
      v += ((-70 * (p - goal) - 20 * v) / 0.6) * dt
      p += v * dt
      if (Math.abs(p - goal) < 1e-4 && Math.abs(v) < 1e-3) {
        p = goal
        v = 0
        last = 0
      } else raf = requestAnimationFrame(tick)
      draw()
    }
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(tick)
    }

    // The heading's bottom edge plus the gap to the cards. Its translateY
    // fade-in is ignored: offsetTop is the resting position.
    const measure = () => {
      const head = headRef.current!
      floor.current = head.offsetTop + head.offsetHeight + GAP
    }
    // Re-measured whenever the heading's size changes (fonts, wrapping, resize).
    const sized = new ResizeObserver(() => {
      measure()
      kick()
    })
    measure()
    draw()
    sized.observe(headRef.current!)
    window.addEventListener('resize', kick)
    // Capture catches scrolls of any element, whichever box holds the section.
    document.addEventListener('scroll', kick, { capture: true, passive: true })
    return () => {
      cancelAnimationFrame(raf)
      sized.disconnect()
      window.removeEventListener('resize', kick)
      document.removeEventListener('scroll', kick, { capture: true })
    }
  }, [cards])

  // Placeholder size for the server render; replaced with the real one on mount.
  const placeholder = { w: 1440, h: 900, floor: 0 }

  return (
    <section ref={sectionRef} className="relative h-[650svh] motion-reduce:h-auto">
      <div ref={stageRef} inert={!!zoom} className="sticky top-0 h-svh w-full overflow-hidden">
        <p
          ref={hintRef}
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 w-max max-w-[44vmin] -translate-x-1/2 -translate-y-1/2 text-center text-[clamp(1.125rem,3vmin,1.875rem)] leading-[1.1] font-extrabold tracking-[-0.02em] text-balance text-foreground/80"
        >
          {hint}
        </p>

        <header
          ref={headRef}
          style={{ opacity: 0, visibility: 'hidden' }}
          className="absolute inset-x-0 top-[9svh] z-10 mx-auto flex max-w-3xl flex-col items-center px-6 text-center"
        >
          {children}
        </header>

        <ul ref={listRef} className="absolute top-1/2 left-1/2">
          {cards.map((item, i) => (
            <li
              key={i}
              ref={(el) => {
                cardRefs.current[i] = el
              }}
              style={cardStyle(i, cards.length, 0, placeholder) as CSSProperties}
              className={`absolute top-0 left-0 will-change-transform ${zoom?.index === i ? 'invisible' : ''}`}
            >
              <a
                href={item.href}
                draggable={false}
                onClick={(e) => {
                  // Without zoom, and on modified clicks (new tab or window), the card is a plain link.
                  if (!zoomOnClick || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
                  e.preventDefault()
                  // Enter on a focused card still clicks it while the ring is closed.
                  if (!opened(progress.current)) return
                  const img = e.currentTarget.querySelector('img')!
                  setZoom({
                    index: i,
                    from: cardRect(i),
                    aspect: img.naturalWidth / img.naturalHeight || 1 / TALL,
                  })
                }}
                className={`group block size-full overflow-hidden ${zoomOnClick ? 'cursor-zoom-in' : ''} rounded-[14px] border border-foreground/15 bg-surface shadow-[0_1px_2px_rgba(0,0,0,.12),0_12px_28px_-10px_rgba(0,0,0,.35)] ring-foreground/60 ring-offset-2 ring-offset-background outline-none focus-visible:ring-2`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- plain img keeps it framework-free */}
                <img
                  src={item.image}
                  alt={item.title}
                  decoding="async"
                  draggable={false}
                  className="size-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.06]"
                />
              </a>
            </li>
          ))}
        </ul>
      </div>

      {zoom && (
        <Zoom
          item={cards[zoom.index]}
          from={zoom.from}
          aspect={zoom.aspect}
          back={() => cardRect(zoom.index)}
          onClosed={() => {
            returnTo.current = zoom.index
            setZoom(null)
          }}
        />
      )}
    </section>
  )
}

// A card on screen: centre, size and rotation, in viewport pixels.
type Rect = { x: number; y: number; w: number; h: number; r: number }

const frame = (r: Rect) => ({
  left: `${r.x}px`,
  top: `${r.y}px`,
  width: `${r.w}px`,
  height: `${r.h}px`,
  transform: `translate(-50%, -50%) rotate(${r.r}deg)`,
})
const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)'

// The clicked image, grown from its card to fill most of the screen, and
// flown back into the card's current place on close.
function Zoom({
  item,
  from,
  aspect,
  back,
  onClosed,
}: {
  item: RingItem
  from: Rect
  aspect: number
  back: () => Rect
  onClosed: () => void
}) {
  const box = useRef<HTMLDivElement>(null)
  const shade = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const closing = useRef(false)

  // The whole image, as large as fits with room for the buttons below.
  const target = (): Rect => {
    const w = Math.min(window.innerWidth * 0.9, window.innerHeight * 0.78 * aspect)
    return { x: window.innerWidth / 2, y: window.innerHeight * 0.46, w, h: w / aspect, r: 0 }
  }
  const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

  useEffect(() => {
    const fit = () => Object.assign(box.current!.style, frame(target()))
    fit()
    if (!still()) {
      box.current!.animate([frame(from), frame(target())], { duration: 550, easing: EASE })
      shade.current!.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, easing: EASE })
    }
    closeRef.current!.focus({ preventScroll: true })
    const root = document.documentElement
    const overflow = root.style.overflow
    root.style.overflow = 'hidden'
    window.addEventListener('resize', fit)
    return () => {
      root.style.overflow = overflow
      window.removeEventListener('resize', fit)
    }
    // Runs once per opening; from, aspect and target are fixed for it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const close = () => {
    if (closing.current) return
    closing.current = true
    if (still()) return onClosed()
    const opts = { duration: 450, easing: EASE, fill: 'forwards' as const }
    shade.current!.animate([{ opacity: 1 }, { opacity: 0 }], opts)
    void box.current!.animate([frame(target()), frame(back())], opts).finished.then(onClosed)
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
      onKeyDown={(e) => e.key === 'Escape' && close()}
      className="fixed inset-0 z-50"
    >
      <div ref={shade} className="absolute inset-0">
        <div onClick={close} className="absolute inset-0 bg-background/85 backdrop-blur-sm" />
        <div className="absolute inset-x-0 bottom-5 flex justify-center gap-2 px-4">
          {/* Placeholder: wire it to your own action, such as opening the project. */}
          <button
            type="button"
            className="rounded-full border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground outline-none hover:bg-background focus-visible:ring-2 focus-visible:ring-foreground/60"
          >
            Open
          </button>
          <button
            ref={closeRef}
            type="button"
            onClick={close}
            className="rounded-full border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground outline-none hover:bg-background focus-visible:ring-2 focus-visible:ring-foreground/60"
          >
            Close
          </button>
        </div>
      </div>
      <div
        ref={box}
        onClick={close}
        className="fixed cursor-zoom-out overflow-hidden rounded-[14px] bg-surface shadow-[0_30px_80px_-20px_rgba(0,0,0,.6)]"
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- plain img keeps it framework-free */}
        <img src={item.image} alt={item.title} className="size-full object-cover object-top" />
      </div>
    </div>
  )
}
