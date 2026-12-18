'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'

// Few enough for the cards to stay clear at this size.
const CARDS = 16

// Degrees per second.
const DRIFT = 10
const SPIN = 240
const CENTER_SPIN = 540
// How gently the centre eases to a stop facing front, in seconds.
const CENTER_EASE = 0.2

// A small ring of outlined cards drifting around a mark. On hover or keyboard
// focus the cards fill with your images one after another, the ring picks up
// speed and the mark spins, then stops facing front. Made as a "back to all
// projects" button for the corner of a project page.
export function CardOrbit({
  images,
  label = 'All work',
  onClick,
  children,
  className = '',
}: {
  images: string[]
  label?: string
  onClick?: () => void
  children?: ReactNode
  className?: string
}) {
  const [active, setActive] = useState(false)
  const ringRef = useRef<HTMLSpanElement>(null)
  const centerRef = useRef<HTMLSpanElement>(null)
  const motion = useRef({ angle: 0, speed: DRIFT, spin: 0, spinSpeed: 0, stopAt: 0 })

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let raf = 0
    let last = 0
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const ring = ringRef.current
      const center = centerRef.current
      if (!ring || !center) return
      const m = motion.current
      // A long gap (hidden tab) shouldn't make it jump.
      const dt = Math.min(now - (last || now), 50) / 1000
      last = now
      m.speed += ((active ? SPIN : DRIFT) - m.speed) * (1 - Math.exp(-dt / 0.45))
      m.angle = (m.angle + m.speed * dt) % 360
      ring.style.transform = `rotate(${m.angle}deg)`

      if (active) {
        m.spinSpeed += (CENTER_SPIN - m.spinSpeed) * (1 - Math.exp(-dt / 0.15))
        m.spin += m.spinSpeed * dt
        // The next full turn that leaves room to slow down.
        m.stopAt = Math.ceil((m.spin + m.spinSpeed * CENTER_EASE) / 360) * 360
      } else if (m.spin !== m.stopAt) {
        const left = m.stopAt - m.spin
        m.spin = left < 0.5 ? m.stopAt : m.spin + Math.min(CENTER_SPIN, left / CENTER_EASE) * dt
        if (m.spin === m.stopAt) m.spin = m.spinSpeed = m.stopAt = 0
      }
      center.style.transform = `rotateY(${m.spin}deg)`
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [active])

  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      onPointerEnter={() => setActive(true)}
      onPointerLeave={() => setActive(false)}
      onFocus={(e) => setActive(e.currentTarget.matches(':focus-visible'))}
      onBlur={() => setActive(false)}
      className={`group relative grid size-20 origin-bottom-left place-items-center rounded-full text-foreground outline-none backdrop-blur-[2px] transition-[scale,background-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:ring-2 focus-visible:ring-foreground/60 active:scale-100 ${
        active ? 'bg-background/55 motion-safe:scale-[1.2]' : ''
      } ${className}`}
    >
      <span
        ref={ringRef}
        aria-hidden="true"
        className="absolute inset-0 [filter:drop-shadow(0_0_1px_var(--background))]"
      >
        {Array.from({ length: CARDS }, (_, i) => (
          <span
            key={i}
            style={{ transform: `rotate(${(i * 360) / CARDS}deg) translateY(-31px)` }}
            className="absolute top-1/2 left-1/2 -mt-[6px] -ml-[3.75px] h-3 w-[7.5px] overflow-hidden rounded-[2px] border border-foreground/80"
          >
            {images.length > 0 && (
              // eslint-disable-next-line @next/next/no-img-element -- plain img keeps it framework-free
              <img
                src={images[i % images.length]}
                alt=""
                draggable={false}
                style={{ transitionDelay: `${i * 22}ms` }}
                className={`size-full object-cover transition-[opacity,scale] duration-300 ease-out ${
                  active ? 'scale-100 opacity-100' : 'scale-50 opacity-0'
                }`}
              />
            )}
          </span>
        ))}
      </span>

      <span ref={centerRef} aria-hidden="true" className="relative grid">
        {children ?? <span className="size-2.5 rounded-full bg-current" />}
      </span>

      {/* Tooltip to the right, as on the original. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-full ml-[22px] rounded-md border border-border bg-surface px-2 py-1 text-xs whitespace-nowrap opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
      >
        {label}
      </span>
    </button>
  )
}
