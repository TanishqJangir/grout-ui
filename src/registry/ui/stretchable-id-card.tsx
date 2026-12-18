'use client'

import { useEffect, useRef, useState } from 'react'
import type { Geo, Lanyard } from './lanyard-3d'

// The badge from the About section of ProcessLineAbout, without its ring and
// with a longer strap, which hangs from the top edge of the box. Full size.
const FULL: Geo = { ring: 0, strapW: 34, strap: 180, clip: 48, cardW: 260, cardH: 364, radius: 16, slotW: 36, slotH: 9, slotTop: 14 }

// Full size on a screen at least 680px tall (and 420px wide); smaller in less
// room, such as a phone or an embedded preview, down to half size.
const fit = () => Math.max(0.5, Math.min(1, window.innerHeight / 680, window.innerWidth / 420))
const sized = (scale: number) =>
  Object.fromEntries(Object.entries(FULL).map(([key, px]) => [key, px * scale])) as Geo
// How hard the badge falls, as a preset or in px/s² at full size. It shrinks
// with the badge, so a smaller badge swings with the same feel.
export type CardGravity = 'floaty' | 'natural' | 'snappy' | 'heavy' | number
const GRAVITY = {
  floaty: 5200,
  // The original About section's feel.
  natural: 7850,
  // natural, as it feels on a 75% badge.
  snappy: 10450,
  heavy: 14000,
}
// Room for the strap, clasp and card, plus a little to swing into.
const heightOf = (g: Geo) => g.strap + g.clip + g.cardH + 48

/**
 * A photo ID card hanging on a lanyard. With WebGL it is a 3D physics badge
 * that can be dragged and flung anywhere on the screen: it is drawn on a
 * click-through canvas over the whole viewport, with the strap pinned to the
 * top edge of this box. It drops in the first time it comes into view.
 */
export function StretchableIdCard({
  photo,
  mark,
  alt = '',
  gravity = 'snappy',
  className = '',
}: {
  photo: string
  mark: string
  alt?: string
  gravity?: CardGravity
  className?: string
}) {
  const pull = typeof gravity === 'number' ? gravity : GRAVITY[gravity]
  const boxRef = useRef<HTMLDivElement>(null)
  const hostRef = useRef<HTMLDivElement>(null)
  const lanyard = useRef<Lanyard | null>(null)
  const live = useRef({ seen: false, inView: false })
  const [gl, setGl] = useState(false)
  const [near, setNear] = useState(false)
  const [inView, setInView] = useState(false)
  // Viewport size: the canvas covers it, so a new size means a new canvas.
  const [screen, setScreen] = useState('')
  const [scale, setScale] = useState(1)
  const geo = sized(scale)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const use3d = gl && near && !failed && screen !== ''

  // Where the strap is pinned, on the viewport: the middle of the box's top edge.
  const pinAt = () => {
    const r = boxRef.current!.getBoundingClientRect()
    return { x: r.left + r.width / 2, y: r.top }
  }

  useEffect(() => {
    const box = boxRef.current!
    // The WebGL probe waits for idle time. Reduced motion keeps the still badge.
    const probe = () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      try {
        const c = document.createElement('canvas')
        const ctx = c.getContext('webgl2') || c.getContext('webgl')
        setGl(!!ctx)
        // Release the test context: browsers cap live WebGL contexts per page.
        ctx?.getExtension('WEBGL_lose_context')?.loseContext()
      } catch {
        setGl(false)
      }
    }
    const hasIdle = typeof window.requestIdleCallback === 'function' // Safari < 18 lacks it
    const idle = hasIdle ? window.requestIdleCallback(probe, { timeout: 4000 }) : window.setTimeout(probe, 2500)
    const nearIo = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '400px 0px' })
    const viewIo = new IntersectionObserver(([e]) => {
      live.current.inView = e.isIntersecting
      setInView(e.isIntersecting)
      if (e.isIntersecting) live.current.seen = true
      lanyard.current?.setActive(e.isIntersecting)
      if (e.isIntersecting) lanyard.current?.setOut(true)
    })
    // Keeps the strap on the box as the page scrolls or the layout shifts.
    const follow = () => {
      const { x, y } = pinAt()
      lanyard.current?.setAnchor(x, y)
    }
    const onResize = () => {
      setScreen(`${window.innerWidth}x${window.innerHeight}`)
      setScale(fit())
    }
    const ro = new ResizeObserver(follow)
    onResize()
    nearIo.observe(box)
    viewIo.observe(box)
    ro.observe(box)
    window.addEventListener('scroll', follow, { passive: true, capture: true })
    window.addEventListener('resize', onResize)
    return () => {
      if (hasIdle) window.cancelIdleCallback(idle)
      else window.clearTimeout(idle)
      ;[nearIo, viewIo, ro].forEach((o) => o.disconnect())
      window.removeEventListener('scroll', follow, { capture: true })
      window.removeEventListener('resize', onResize)
    }
  }, [])

  useEffect(() => {
    if (!use3d) return
    let alive = true
    import('./lanyard-3d')
      .then(({ createLanyard }) =>
        createLanyard(hostRef.current!, {
          geo,
          anchor: { ...pinAt(), angle: 0, pts: [], sx: 0, sy: 0 },
          lineW: 0,
          // Hidden until first seen, so the drop plays where it can be watched.
          out: live.current.seen,
          photo,
          mark,
          color: '#000',
          onReady: () => alive && setReady(true),
          onFail: () => alive && setFailed(true),
          // The card can be flung anywhere, so it can be picked up anywhere.
          grabRoot: document.body,
          ring: false,
          gravity: pull * scale,
        }),
      )
      .then((l) => {
        if (!alive) return l.dispose()
        lanyard.current = l
        // The page may have scrolled while the engine loaded.
        const { x, y } = pinAt()
        l.setAnchor(x, y)
        l.setActive(live.current.inView)
        if (live.current.inView) l.setOut(true)
      })
      .catch(() => alive && setFailed(true))
    return () => {
      alive = false
      lanyard.current?.dispose()
      lanyard.current = null
      setReady(false)
    }
    // geo follows scale, which only changes with screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [use3d, screen, scale, photo, mark, pull])

  const show2d = !(use3d && ready)

  return (
    <div
      ref={boxRef}
      className={`relative w-full min-w-72 ${className}`}
      style={{ height: heightOf(geo) }}
      role="img"
      aria-label={alt}
    >
      {/* Still badge: shown until the 3D one is ready, and instead of it without WebGL or with reduced motion. */}
      <div
        aria-hidden="true"
        className={`absolute left-1/2 transition-opacity duration-400 ${show2d ? 'opacity-100' : 'opacity-0'}`}
        style={{ top: 0 }}
      >
        <div className="absolute" style={{ top: 0 }}>
          <span
            className="absolute"
            style={{
              top: 0,
              left: -geo.strapW / 2,
              width: geo.strapW,
              height: geo.strap,
              background: `#0a0a0a url("${mark}") 50% / 56% no-repeat`,
              boxShadow: 'inset 0 0 0 1px #ffffff0a, inset 0 7px 6px -4px #ffffff1f',
            }}
          >
            <span className="absolute inset-x-[3px] top-4 border-t-2 border-dashed border-[#f0f0f0b3]" />
          </span>
          <Clasp geo={geo} />
          <div
            className="absolute shadow-[0_30px_60px_-28px_#0a0a0a73]"
            style={{
              top: geo.strap + geo.clip,
              left: -geo.cardW / 2,
              width: geo.cardW,
              height: geo.cardH,
              borderRadius: geo.radius,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- also the 3D texture source */}
            <img
              src={photo}
              alt=""
              loading="lazy"
              decoding="async"
              className="absolute inset-0 size-full object-cover"
              style={{ borderRadius: geo.radius }}
            />
            <span
              className="absolute rounded-full bg-background shadow-[inset_0_1px_2px_#00000059]"
              style={{
                top: geo.slotTop - geo.slotH / 2,
                left: `calc(50% - ${geo.slotW / 2}px)`,
                width: geo.slotW,
                height: geo.slotH,
              }}
            />
          </div>
        </div>
      </div>
      {/* Covers the viewport and lets every click through. Hidden while the box
          is off screen, where the badge stops drawing and its last frame would linger. */}
      <div
        ref={hostRef}
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-40 transition-opacity duration-400 ${show2d || !inView ? 'opacity-0' : 'opacity-100'} [&_canvas]:pointer-events-none`}
      />
    </div>
  )
}

const metal = (id: string) => (
  <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stopColor="#f6f7f8" />
    <stop offset=".35" stopColor="#b9bec3" />
    <stop offset=".55" stopColor="#eef0f2" />
    <stop offset=".8" stopColor="#80868c" />
    <stop offset="1" stopColor="#c9cdd1" />
  </linearGradient>
)

function Clasp({ geo }: { geo: Geo }) {
  return (
    <svg
      className="absolute z-[1] overflow-visible"
      style={{
        top: geo.strap - 4,
        left: -geo.strapW / 2 - 2,
        width: geo.strapW + 4,
        height: geo.clip + geo.slotTop + 6,
      }}
      viewBox="-20 0 40 66"
      aria-hidden="true"
    >
      <defs>{metal('lb-metal-c')}</defs>
      <path
        d="M-15 4 H15 C15 15 8 20 0 20 C-8 20 -15 15 -15 4 Z"
        fill="none"
        stroke="url(#lb-metal-c)"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      <ellipse cx="0" cy="22.5" rx="2.4" ry="3.6" fill="none" stroke="url(#lb-metal-c)" strokeWidth="2" />
      <rect x="-3.6" y="25.5" width="7.2" height="7" rx="2" fill="url(#lb-metal-c)" />
      <rect x="-2.4" y="32" width="4.8" height="2.6" rx="1" fill="#9aa0a6" />
      <path
        d="M0 34.5 C-7 36 -8.5 48 -5 56 C-3 61 2 63 4.5 59 C6.5 55 5.5 49 3.4 46"
        fill="none"
        stroke="url(#lb-metal-c)"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path d="M0 34.5 C5 36 6 41 3.4 46" fill="none" stroke="url(#lb-metal-c)" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M-4.6 41 l-2.6 -1.6" stroke="#9aa0a6" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}
