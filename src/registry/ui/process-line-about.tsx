'use client'

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from 'react'
import type { Anchor, Geo, Lanyard } from './lanyard-3d'

export type AboutSocial = { label: string; href: string; d: string; fill?: boolean }
export type AboutTool = { name: string; color: string; d: string }

type Pt = [number, number]
type XY = { x: number; y: number }
type Lut = { total: number; ls: Float64Array; xs: Float64Array; ys: Float64Array }
type Sample = { l: number; x: number; y: number; k: number }

// ---------- Geometry ----------

// Desktop path, authored in a 1440×1560 box.
const PROC_W = 1440
const PROC_PATH =
  'M760 0 C760 170 1120 150 1120 330 C1120 470 420 450 420 610 C420 720 560 770 650 742 C760 708 770 600 696 596 C620 592 610 700 690 760 C780 828 1040 760 1040 880 C1040 1020 420 980 420 1120 C420 1260 1060 1180 1060 1330 C1060 1450 560 1370 560 1462 C560 1520 720 1500 720 1560'

// The loop the line draws above the About section, relative to (width, aboutTop + y·S).
const CURL: Pt[] = [
  [0.5, 0],
  [0.5, 0.05],
  [0.47, 0.09],
  [0.385, 0.147],
  [0.28, 0.152],
  [0.215, 0.085],
  [0.25, 0.028],
  [0.315, 0.045],
  [0.385, 0.147],
  [0.5, 0.186],
  [0.68, 0.19],
  [0.85, 0.192],
  [1.04, 0.158],
]

const MOBILE_Q = '(max-width: 1023px), (hover: none) and (pointer: coarse)'
const isMobile = () => window.matchMedia(MOBILE_Q).matches
const isStill = () => isMobile() || window.matchMedia('(prefers-reduced-motion: reduce)').matches

const GEO_LG: Geo = { ring: 20, strapW: 34, strap: 100, clip: 48, cardW: 260, cardH: 364, radius: 16, slotW: 36, slotH: 9, slotTop: 14 }
const GEO_SM: Geo = { ring: 16, strapW: 28, strap: 66, clip: 40, cardW: 210, cardH: 294, radius: 14, slotW: 30, slotH: 8, slotTop: 12 }
const hangSize = (g: Geo) => g.ring + g.strap + g.clip + g.cardH

type Story = { anchor: Anchor | null; out: boolean; lineW: number }

// Catmull-Rom through p as cubic segments (the pen is already at p[0]).
function catmull(p: Pt[]) {
  const at = (i: number) => p[Math.max(0, Math.min(p.length - 1, i))]
  let d = ''
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    const c1 = [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6]
    const c2 = [c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6]
    d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${c[0].toFixed(1)} ${c[1].toFixed(1)}`
  }
  return d
}

// Flattens an absolute M/L/C path into a running-length lookup table.
function buildLut(d: string): Lut {
  const tok = d.match(/[MLC]|-?\d*\.?\d+(?:e-?\d+)?/g) ?? []
  const xs: number[] = []
  const ys: number[] = []
  const ls: number[] = []
  let i = 0
  let cmd = 'M'
  let x = 0
  let y = 0
  let len = 0
  const push = (px: number, py: number) => {
    if (xs.length) len += Math.hypot(px - xs[xs.length - 1], py - ys[ys.length - 1])
    xs.push(px)
    ys.push(py)
    ls.push(len)
  }
  const num = () => Number(tok[i++])
  while (i < tok.length) {
    if (/[MLC]/.test(tok[i])) cmd = tok[i++]
    if (cmd === 'M') {
      x = num()
      y = num()
      if (!xs.length) push(x, y)
      cmd = 'L'
    } else if (cmd === 'L') {
      x = num()
      y = num()
      push(x, y)
    } else {
      const [x1, y1, x2, y2, x3, y3] = [num(), num(), num(), num(), num(), num()]
      for (let n = 1; n <= 48; n++) {
        const t = n / 48
        const u = 1 - t
        push(
          u * u * u * x + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3,
          u * u * u * y + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3,
        )
      }
      x = x3
      y = y3
    }
  }
  return { total: len, ls: Float64Array.from(ls), xs: Float64Array.from(xs), ys: Float64Array.from(ys) }
}

function pointAt({ ls, xs, ys }: Lut, t: number) {
  if (t <= 0) return { x: xs[0], y: ys[0] }
  let lo = 0
  let hi = ls.length - 1
  if (t >= ls[hi]) return { x: xs[hi], y: ys[hi] }
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1
    if (ls[m] <= t) lo = m
    else hi = m
  }
  const f = (t - ls[lo]) / (ls[hi] - ls[lo] || 1)
  return { x: xs[lo] + (xs[hi] - xs[lo]) * f, y: ys[lo] + (ys[hi] - ys[lo]) * f }
}

// Desktop: the authored path scaled to the width, offset to the list top.
function desktopPath(w: number, top: number, start: number) {
  const s = w / PROC_W
  return PROC_PATH.replace(
    /(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g,
    (_, a, b) => `${(Number(a) * s).toFixed(1)} ${(Number(b) * s + top).toFixed(1)}`,
  ).replace(/^M(-?[\d.]+) (-?[\d.]+)/, (_, a) => `M${a} ${start.toFixed(1)}`)
}

// 1024–1100px with a fine pointer: a vertical list, the line wiggles through each icon.
function stackPath(ic: XY[], w: number, end: number, start: number) {
  const x0 = ic[0].x
  let d = `M${x0} ${start} C${x0} ${start + 30} ${x0} ${ic[0].y - 40} ${x0} ${ic[0].y}`
  for (let i = 1; i < ic.length; i++) {
    const a = ic[i - 1]
    const b = ic[i]
    const dy = b.y - a.y
    const n = i % 2 ? 26 : -26
    if (i === 2) {
      const m = a.y + dy / 2
      const x = a.x
      d += ` C${a.x} ${a.y + 0.2 * dy} ${x + 6} ${m - 34} ${x + 18} ${m - 14} C${x + 34} ${m + 14} ${x + 6} ${m + 34} ${x - 6} ${m + 14} C${x - 18} ${m - 6} ${x + 2} ${m - 30} ${x + 18} ${m - 8} C${x + 30} ${m + 10} ${b.x} ${b.y - 0.25 * dy} ${b.x} ${b.y}`
    } else d += ` C${a.x + n} ${a.y + 0.35 * dy} ${b.x + n} ${b.y - 0.35 * dy} ${b.x} ${b.y}`
  }
  const l = ic[ic.length - 1]
  return d + ` C${l.x} ${l.y + (end - l.y) * 0.6} ${w / 2} ${end - (end - l.y) * 0.5} ${w / 2} ${end}`
}

// Touch and small screens: enters from the left edge, snakes through the icons, then swings out.
function touchPath(top: number, ic: XY[], loopX: number, loopY: number, w: number) {
  const n = ic.length
  const x0 = ic[0].x - 12
  const first: Pt = [x0, top + 44]
  const pts: Pt[] = [first, ...ic.map((p, i): Pt => [p.x - 8 + (16 * i) / Math.max(1, n - 1), p.y])]
  let d = `M-40 ${top.toFixed(1)} C${(0.6 * x0).toFixed(1)} ${top.toFixed(1)} ${x0.toFixed(1)} ${(top + 8).toFixed(1)} ${first[0].toFixed(1)} ${first[1].toFixed(1)}`
  d += catmull(pts)
  const [lx, ly] = pts[pts.length - 1]
  d += ` C${(lx + 4).toFixed(1)} ${(ly + (loopY - ly) * 0.75).toFixed(1)} ${(lx + (loopX - lx) * 0.35).toFixed(1)} ${loopY.toFixed(1)} ${loopX.toFixed(1)} ${loopY.toFixed(1)}`
  return (
    d +
    ` C${(loopX + (w - loopX) * 0.5).toFixed(1)} ${loopY.toFixed(1)} ${(w - 12).toFixed(1)} ${(loopY - 10).toFixed(1)} ${(w + 48).toFixed(1)} ${(loopY - 30).toFixed(1)}`
  )
}

// ---------- Icons (120×120; accent parts take their colour from the CSS) ----------

const INK = '#0a0a0a'
const PAPER = '#fafafa'
const line = { stroke: INK, strokeWidth: 2, strokeLinejoin: 'round', strokeLinecap: 'round' } as const

function IdeaIcon() {
  return (
    <svg viewBox="0 0 120 120">
      <circle className="pi-glow pa" cx="60" cy="50" r="38" opacity="0" />
      <g className="pi-rays psa" strokeWidth="4" strokeLinecap="round">
        <path d="M60 6v10M24 20l7 7M96 20l-7 7M12 50h10M98 50h10" />
      </g>
      <path
        d="M60 24c-15 0-26 11-26 26 0 9 4 15 9 20 3 3 5 7 5 11v4h24v-4c0-4 2-8 5-11 5-5 9-11 9-20 0-15-11-26-26-26Z"
        fill={PAPER}
        {...line}
      />
      <path d="M53 72c0-8 3-14 7-18 4 4 7 10 7 18" fill="none" {...line} />
      <rect className="pa" x="47" y="85" width="26" height="9" rx="2" {...line} />
      <rect className="pa" x="50" y="94" width="20" height="8" rx="3" {...line} />
      <path d="M48 36c3-4 7-6 11-6" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" opacity=".5" />
    </svg>
  )
}

function UxIcon() {
  return (
    <svg viewBox="0 0 120 120">
      <path className="pi-link psa" d="M32 34h22" fill="none" strokeWidth="3" strokeLinecap="round" />
      <path
        className="pi-link pi-link-2 psa"
        d="M76 46c10 6 14 16 12 28"
        fill="none"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        className="psa"
        d="M50 29l6 5-6 5M83 70l5 6 4-7"
        fill="none"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle className="pa" cx="20" cy="34" r="12" {...line} />
      <rect x="56" y="22" width="30" height="24" rx="6" fill={PAPER} {...line} />
      <path d="M62 31h18M62 37h11" stroke={INK} strokeWidth="2" strokeLinecap="round" />
      <circle cx="88" cy="88" r="12" fill={PAPER} {...line} />
      <path d="M83 88l4 4 6-7" fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <g className="pi-cursor">
        <path className="pa" d="M30 70l18 7-7 3-3 7-8-17Z" {...line} />
      </g>
    </svg>
  )
}

const HANDLES = [
  [13.5, 27.5],
  [97.5, 27.5],
  [13.5, 69.5],
  [97.5, 69.5],
]

function UiIcon() {
  return (
    <svg viewBox="0 0 120 120">
      <g transform="rotate(-8 60 52)">
        <rect x="18" y="32" width="84" height="42" fill={PAPER} {...line} />
        <text x="60" y="63" textAnchor="middle" className="pi-ui-text pdeep">
          UI
        </text>
        {HANDLES.map(([x, y]) => (
          <rect key={`${x}-${y}`} className="pi-handle pa" x={x} y={y} width="9" height="9" {...line} />
        ))}
      </g>
      <g className="pi-click psa">
        <path d="M74 84l3 3M86 82l-1 4M68 92l4 0" strokeWidth="2.5" strokeLinecap="round" />
      </g>
      <g className="pi-cursor">
        <path className="pa" d="M78 88l16 6-6 3-3 6-7-15Z" {...line} />
      </g>
    </svg>
  )
}

function DevIcon() {
  return (
    <svg viewBox="0 0 120 120">
      <g className="pi-swing">
        <rect className="pa" x="54" y="20" width="12" height="10" rx="3" {...line} />
        <path className="pssoft" d="M60 0V21" strokeWidth="3" />
        <path d="M60 30v10c0 6-4 9-9 9s-8-4-7-8" fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round" />
        <path
          className="psa"
          d="M60 30v10c0 6-4 9-9 9s-8-4-7-8"
          fill="none"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path className="pssoft" d="M60 50L33 67M60 50L87 67" strokeWidth="2" />
        <circle cx="60" cy="50" r="3" fill={PAPER} {...line} />
        <rect x="24" y="66" width="72" height="38" rx="4" className="pssoft" fill={INK} strokeWidth="2" />
        <text x="60" y="92" textAnchor="middle" className="pi-code-text pa">
          &lt;/&gt;
        </text>
      </g>
    </svg>
  )
}

function SeoIcon() {
  return (
    <svg viewBox="0 0 120 120">
      <path d="M52 14l32 12v24c0 22-14 36-32 44-18-8-32-22-32-44V26l32-12Z" fill={PAPER} {...line} />
      <path className="pa" d="M52 22l24 9v19c0 17-10 28-24 35V22Z" opacity=".55" />
      <path
        className="pi-check psdeep"
        d="M38 52l10 10 18-20"
        fill="none"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle className="pa-soft" cx="84" cy="80" r="17" stroke={INK} strokeWidth="6" />
      <circle className="psa" cx="84" cy="80" r="17" fill="none" strokeWidth="3" />
      <path d="M96 93l12 12" stroke={INK} strokeWidth="9" strokeLinecap="round" />
      <path className="psa" d="M96 93l12 12" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M77 74c2-3 5-4 8-4" fill="none" stroke={PAPER} strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

function LaunchIcon() {
  return (
    <svg viewBox="0 0 120 120">
      <g className="pi-puffs pfsoft" opacity=".75">
        <circle cx="46" cy="104" r="7" />
        <circle cx="60" cy="110" r="8" />
        <circle cx="74" cy="104" r="6" />
        <circle cx="38" cy="112" r="4" />
        <circle cx="82" cy="112" r="4" />
      </g>
      <g className="pi-rocket">
        <path className="pa" d="M60 88c-4 6-5 10-4 14 2-2 3-3 4-3s2 1 4 3c1-4 0-8-4-14Z" {...line} />
        <path d="M46 62l-12 14 4 10 12-8M74 62l12 14-4 10-12-8" fill={PAPER} {...line} />
        <path
          d="M60 8c13 12 18 30 16 52-1 10-4 20-6 26H50c-2-6-5-16-6-26-2-22 3-40 16-52Z"
          fill={PAPER}
          {...line}
        />
        <path d="M51 20c4-5 6-7 9-10 3 3 5 5 9 10" fill="none" stroke={INK} strokeWidth="2" />
        <circle className="pa" cx="60" cy="44" r="9" {...line} />
        <path d="M60 64v18" stroke={INK} strokeWidth="2" strokeLinecap="round" />
      </g>
    </svg>
  )
}

// x, y place each icon on the authored desktop path (in its 1440×1560 box).
const STEPS = [
  { t: 'Idea', d: 'We understand your goals.', Icon: IdeaIcon, x: 1120, y: 330, side: 'right' },
  { t: 'UX', d: 'We design the experience.', Icon: UxIcon, x: 420, y: 610, side: 'left' },
  { t: 'UI', d: 'We design the interface.', Icon: UiIcon, x: 1040, y: 880, side: 'right' },
  { t: 'Development', d: 'We build the product.', Icon: DevIcon, x: 420, y: 1120, side: 'left' },
  { t: 'SEO & Security', d: 'Found on Google, fast and safe.', Icon: SeoIcon, x: 1060, y: 1330, side: 'right' },
  { t: 'Launch', d: 'Live, and we stay with you.', Icon: LaunchIcon, x: 560, y: 1462, side: 'left' },
]

// ---------- Styles ----------

const CSS = `
.story {
  --story-accent: light-dark(#cd1c18, #f15a45);
  --story-deep: light-dark(#9b1313, #ff8a73);
  --story-soft: light-dark(#a1a1aa, #fafafa);
  --story-grid: color-mix(in oklab, var(--foreground) 6%, transparent);
  --story-ease: cubic-bezier(0.22, 1, 0.36, 1);
  position: relative;
  overflow-x: clip;
}
.story-svg {
  z-index: 1;
  pointer-events: none;
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  clip-path: inset(var(--line-top, 0) -400px -400px -400px);
}
.story-line { fill: none; stroke: var(--story-accent); stroke-linecap: round; stroke-linejoin: round; }
.story .pa { fill: var(--story-accent); }
.story .psa { stroke: var(--story-accent); }
.story .pa-soft { fill: color-mix(in oklab, var(--story-accent) 25%, transparent); }
.story .pdeep { fill: var(--story-deep); }
.story .psdeep { stroke: var(--story-deep); }
.story .pfsoft { fill: var(--story-soft); }
.story .pssoft { stroke: var(--story-soft); }

.proc {
  --pad: 20px;
  --ic: 96px;
  position: relative;
  padding: 80px 0 150px;
  overflow-x: clip;
  container-type: inline-size;
}
.proc::before {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    linear-gradient(var(--story-grid) 1px, transparent 0) 0 0 / 80px 80px,
    linear-gradient(90deg, var(--story-grid) 1px, transparent 0) 0 0 / 80px 80px;
  mask-image: linear-gradient(transparent, #000 10%, #000 90%, transparent);
}
@media (min-width: 640px) { .proc { --pad: 32px; } }
.proc-head { z-index: 3; position: relative; }
.proc-static {
  z-index: 1;
  pointer-events: none;
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: none;
}
.proc-static path { fill: none; stroke: var(--story-accent); stroke-width: 10px; stroke-linecap: round; }
.proc-tip { opacity: 0; }
.proc-halo {
  animation: proc-pulse 2.4s ease-in-out infinite;
  transform-box: fill-box;
  transform-origin: center;
}
@keyframes proc-pulse { 50% { transform: scale(1.12); } }
.proc-list {
  z-index: 2;
  position: relative;
  max-width: 1280px;
  margin: 16px auto 0;
  padding: 0 var(--pad);
  display: flex;
  flex-direction: column;
  gap: 56px;
  list-style: none;
}
.story:not([data-line]) .proc-list::before {
  content: "";
  position: absolute;
  top: -24px;
  bottom: -150px;
  left: calc(var(--pad) + var(--ic) / 2 - 4px);
  width: 8px;
  border-radius: 4px;
  background: var(--story-accent);
}
.proc-step { display: grid; grid-template-columns: var(--ic) minmax(0, 1fr); align-items: center; gap: 20px; }
.proc-ic { position: relative; display: block; width: var(--ic); aspect-ratio: 1; }
.proc-ic svg { display: block; width: 100%; height: 100%; overflow: visible; }
.proc-txt { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; }
.proc-num {
  font-weight: 600;
  font-size: 13px;
  line-height: 1;
  color: var(--story-accent);
  font-variant-numeric: tabular-nums;
}
.proc-title {
  margin: 0;
  font-size: 24px;
  font-weight: 800;
  line-height: 1.1;
  letter-spacing: -0.035em;
  color: var(--foreground);
}
.proc-desc { margin: 0; font-size: 15px; line-height: 1.45; color: var(--muted-foreground); }
.pi-ui-text { font-size: 26px; font-weight: 700; letter-spacing: -0.02em; }
.pi-code-text { font-size: 20px; font-weight: 700; }

@media (min-width: 1101px) {
  .proc { aspect-ratio: 1440 / 1560; padding: 0; }
  .story:not([data-line]) .proc-static { display: block; }
  .story:not([data-line]) .proc-list::before { display: none; }
  .proc-head, .proc-list { position: absolute; max-width: none; margin: 0; }
  .proc-head { top: 7%; left: max(32px, 50% - 608px); width: calc(52.8% - max(32px, 50% - 608px) - 56px); }
  .proc-list { inset: 0; padding: 0; display: block; }
  .proc-step { position: absolute; top: var(--y); left: var(--x); width: 0; height: 0; display: block; }
  .proc-ic { position: absolute; width: 7.64cqw; top: -3.82cqw; left: -3.82cqw; }
  .proc-txt { position: absolute; top: 0; width: 17.5cqw; min-width: 170px; translate: 0 -50%; }
  .proc-step:first-child .proc-txt { width: 14.5cqw; min-width: 150px; }
  .proc-step[data-side="right"] .proc-txt { left: 5.4cqw; }
  .proc-step[data-side="left"] .proc-txt { right: 5.4cqw; text-align: right; align-items: flex-end; }
  .proc-title { font-size: clamp(22px, 1.95cqw, 30px); }
  .proc-desc { font-size: 16px; }
}

.proc-ic { transition: opacity 0.3s var(--story-ease), transform 0.45s cubic-bezier(0.16, 1, 0.3, 1); }
.proc-txt > * { transition: opacity 0.5s var(--story-ease), transform 0.5s var(--story-ease); }
.proc-txt > :first-child { transition-delay: 0.3s; }
.proc-txt > :nth-child(2) { transition-delay: 0.36s; }
.proc-txt > :nth-child(3) { transition-delay: 0.42s; }
.proc[data-anim] .proc-step:not([data-on]) .proc-ic { opacity: 0; transform: scale(0.6); }
.proc[data-anim] .proc-step:not([data-on]) .proc-txt > * { opacity: 0; transform: translateY(14px); }
.proc[data-anim] .proc-step[data-on] .pi-glow { animation: pi-glow 1.1s var(--story-ease) 0.3s; }
.proc[data-anim] .proc-step[data-on] .pi-rays {
  transform-origin: 60px 50px;
  animation: pi-rays 0.6s cubic-bezier(0.16, 1, 0.3, 1) 0.3s backwards;
}
.proc[data-anim] .proc-step[data-on] .pi-link { stroke-dasharray: 44; animation: pi-draw 0.5s var(--story-ease) 0.3s backwards; }
.proc[data-anim] .proc-step[data-on] .pi-link-2 { animation-delay: 0.5s; }
.proc[data-anim] .proc-step[data-on] .proc-ic-2 .pi-cursor {
  animation: pi-cursor-in 0.6s cubic-bezier(0.16, 1, 0.3, 1) 0.6s backwards;
}
.proc[data-anim] .proc-step[data-on] .proc-ic-3 .pi-cursor {
  animation: pi-click 0.8s cubic-bezier(0.16, 1, 0.3, 1) 0.3s backwards;
}
.proc[data-anim] .proc-step[data-on] .pi-click { animation: pi-flash 0.5s var(--story-ease) 0.75s backwards; }
.proc[data-anim] .proc-step[data-on] .pi-handle {
  transform-box: fill-box;
  transform-origin: 50%;
  animation: pi-pop 0.4s cubic-bezier(0.16, 1, 0.3, 1) 0.7s backwards;
}
.proc[data-anim] .proc-step[data-on] .pi-swing { transform-origin: 60px 0; animation: pi-swing 1.2s ease-out 0.3s; }
.proc[data-anim] .proc-step[data-on] .pi-check { stroke-dasharray: 46; animation: pi-check 0.55s var(--story-ease) 0.35s backwards; }
.proc[data-anim] .proc-step[data-on] .pi-rocket { animation: pi-lift 0.9s cubic-bezier(0.16, 1, 0.3, 1) 0.3s backwards; }
.proc[data-anim] .proc-step[data-on] .pi-puffs {
  transform-origin: 60px 108px;
  animation: pi-puffs 0.9s var(--story-ease) 0.3s backwards;
}
@keyframes pi-glow { 0% { opacity: 0; } 35% { opacity: 0.45; } to { opacity: 0; } }
@keyframes pi-rays { 0% { opacity: 0; transform: scale(0.6); } }
@keyframes pi-draw { 0% { stroke-dashoffset: 44px; } to { stroke-dashoffset: 0; } }
@keyframes pi-cursor-in { 0% { opacity: 0; transform: translate(-12px, 14px); } }
@keyframes pi-click {
  0% { opacity: 0; transform: translate(14px, 20px); }
  50% { opacity: 1; transform: translate(0); }
  62% { transform: scale(0.85); }
  80% { transform: scale(1); }
}
@keyframes pi-flash { 0% { opacity: 0; } 50% { opacity: 1; } }
@keyframes pi-pop { 0% { transform: scale(0); } }
@keyframes pi-swing {
  0% { transform: rotate(-14deg); }
  35% { transform: rotate(10deg); }
  62% { transform: rotate(-5deg); }
  84% { transform: rotate(2deg); }
  to { transform: rotate(0); }
}
@keyframes pi-check { 0% { stroke-dashoffset: 46px; } to { stroke-dashoffset: 0; } }
@keyframes pi-lift { 0% { transform: translateY(14px); } 55% { transform: translateY(-6px); } to { transform: none; } }
@keyframes pi-puffs { 0% { opacity: 0; transform: scale(0.4); } }

/* ---------- About ---------- */
.fd { position: relative; padding: 0 0 88px; }
.fd-grid { z-index: 2; position: relative; display: flex; flex-direction: column; }
.fd-hang { order: -1; height: 640px; }
@media (min-width: 1024px) {
  .fd { padding: calc(19vw + 64px) 0 112px; }
  .fd-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: start; gap: 48px; }
  .fd-hang { order: 0; }
}
.fd-text { display: flex; flex-direction: column; align-items: flex-start; gap: 22px; container-type: inline-size; }
.fd-line2 { white-space: nowrap; }
.fd-title {
  margin: 0;
  font-weight: 800;
  line-height: 1.08;
  letter-spacing: -0.035em;
  color: var(--foreground);
  font-size: min(clamp(30px, 3.6vw, 56px), calc(100cqi / var(--fd-k, 11.5)));
}
.fd-canvas { position: absolute !important; inset: 0; z-index: 4; opacity: 0; transition: opacity 0.4s var(--story-ease); }
.fd-canvas, .fd-canvas canvas { pointer-events: none !important; }
.fd[data-3d] .fd-canvas { opacity: 1; }
.fd[data-3d] .fd-fb { opacity: 0; }
.fd-fb {
  position: absolute;
  top: var(--ay, 19vw);
  left: var(--ax, 75%);
  z-index: 3;
  width: 0;
  height: 0;
  transition: opacity 0.4s var(--story-ease);
}
.fd-fb-ring {
  position: absolute;
  top: -40px;
  left: -40px;
  width: 80px;
  height: 80px;
  overflow: visible;
  opacity: 0;
  transition: opacity 0.3s var(--story-ease);
}
.fd-fb-ring-in { transform: rotate(var(--angle, 0deg)); }
.fd-fb-ring-line, .fd-fb-ring-path { stroke: var(--story-accent); stroke-width: var(--lw); }
.fd-fb-ring-path { fill: none; stroke-linejoin: round; display: none; }
.fd-fb[data-out] .fd-fb-ring { opacity: 1; }
.fd-fb-hang { position: absolute; top: var(--ring); left: 0; opacity: 0; transform-origin: 0 0; }
.fd-fb[data-out] .fd-fb-hang { opacity: 1; animation: fd-drop 0.9s cubic-bezier(0.16, 1, 0.3, 1) both; }
@keyframes fd-drop {
  0% { opacity: 0; transform: translateY(-40px) scaleY(0.4) rotate(9deg); }
  45% { opacity: 1; transform: rotate(-5deg); }
  75% { transform: rotate(2deg); }
  to { opacity: 1; transform: none; }
}
.fd-fb-swing { position: absolute; top: 0; left: 0; transform-origin: 0 0; }
.fd-fb-strap {
  position: absolute;
  top: 0;
  left: calc(var(--strap-w) / -2);
  width: var(--strap-w);
  height: var(--strap);
  border-radius: 6px 6px 0 0;
  background: #0a0a0a var(--mark) 50% / 56% no-repeat;
  box-shadow: inset 0 0 0 1px #ffffff0a, inset 0 7px 6px -4px #ffffff1f;
}
.fd-fb-strap::after {
  content: "";
  position: absolute;
  top: 16px;
  left: 3px;
  right: 3px;
  border-top: 2px dashed #f0f0f0b3;
}
.fd-fb-clasp {
  position: absolute;
  z-index: 1;
  top: calc(var(--strap) - 4px);
  left: calc(var(--strap-w) / -2 - 2px);
  width: calc(var(--strap-w) + 4px);
  height: calc(var(--clip) + var(--slot-top) + 6px);
  overflow: visible;
}
.fd-fb-card {
  position: absolute;
  top: calc(var(--strap) + var(--clip));
  left: calc(var(--card-w) / -2);
  width: var(--card-w);
  height: var(--card-h);
  border-radius: var(--radius);
  box-shadow: 0 30px 60px -28px #0a0a0a73;
}
.fd-fb-card > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; border-radius: var(--radius); }
.fd-fb-slot {
  position: absolute;
  top: calc(var(--slot-top) - var(--slot-h) / 2);
  left: calc(50% - var(--slot-w) / 2);
  width: var(--slot-w);
  height: var(--slot-h);
  border-radius: 9999px;
  background: var(--background);
  box-shadow: inset 0 1px 2px #00000059;
}

/* Rotating name (typewriter) */
.rw { position: relative; isolation: isolate; display: inline-block; white-space: nowrap; text-align: start; transition: width 0.16s var(--story-ease); }
.rw-inner { display: inline-block; }
.rw-text {
  color: transparent;
  background-image: linear-gradient(to bottom right in oklab, #ff8a73, #cd1c18, #6a0d0e);
  -webkit-background-clip: text;
  background-clip: text;
}
.rw-text::after { content: "\\200b"; }
.rw-ch::before { content: attr(data-c); }
.rw-typed { animation: rw-in 0.22s var(--story-ease) both; }
.rw-hl {
  position: absolute;
  inset: 0.12em -0.06em 0.02em;
  z-index: -1;
  clip-path: inset(0 100% 0 0);
  transition: clip-path 0.18s var(--story-ease);
  background: linear-gradient(90deg, transparent, color-mix(in oklab, var(--story-accent) 22%, transparent));
}
.rw[data-lit] .rw-hl { clip-path: inset(0); transition-duration: 0.6s; }
.rw-slot { display: inline-grid; vertical-align: bottom; white-space: nowrap; }
.rw-slot > * { grid-area: 1 / 1; justify-self: start; }
.rw-ghost { visibility: hidden; }
.rw-ghost::before { content: attr(data-c); }
.rw-ghost::after { content: ""; display: inline-block; width: calc(2px + 0.04em); }
@keyframes rw-in { 0% { opacity: 0.15; } }

/* Tools marquee */
.fd-tools { position: relative; z-index: 2; margin-top: 56px; }
.fd-tool {
  display: grid;
  place-items: center;
  flex: none;
  width: 72px;
  height: 72px;
  border-radius: 18px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--muted-foreground);
  transition: color 0.3s var(--story-ease);
}
.fd-tool svg { width: 30px; height: 30px; fill: currentColor; }
.fd-tool:hover { color: var(--c); }
.fd-marquee { overflow: hidden; mask-image: linear-gradient(90deg, transparent, #000 10% 90%, transparent); }
.fd-marquee-track { display: flex; width: max-content; animation: fd-marquee 60s linear infinite; }
.fd-marquee:hover .fd-marquee-track,
.fd-marquee:focus-within .fd-marquee-track,
.fd-marquee[data-off] .fd-marquee-track { animation-play-state: paused; }
@keyframes fd-marquee { to { transform: translate(-50%); } }

/* Touch and small screens: lighter motion. */
@media (max-width: 1023px), (hover: none) and (pointer: coarse) {
  .proc-halo { animation: none; }
  .fd-fb[data-out] .fd-fb-hang { animation-duration: 0.35s; }
  .fd-fb-ring-line { display: none; }
  .fd-fb-ring-path { display: inline; }
}
@media (prefers-reduced-motion: reduce) {
  .story *, .story *::before, .story *::after { animation: none !important; transition: none !important; }
  .fd-marquee { mask-image: none; }
  .fd-marquee-track { width: auto; justify-content: center; }
  .fd-tool-set { flex-wrap: wrap; justify-content: center; padding: 0; }
  .fd-tools [data-dup] { display: none; }
}
`

const accentText =
  'bg-[linear-gradient(to_bottom_right_in_oklab,#ff8a73,#cd1c18,#6a0d0e)] bg-clip-text text-transparent'

// ---------- Process + line ----------

/**
 * One continuous line drawn by scroll through the process steps, then looping
 * down through a ring that drops the About section's badge.
 */
export function ProcessLineAbout({
  name,
  words,
  role,
  bio,
  photo,
  mark,
  socials,
  tools,
  bookHref = '#',
  workHref = '#',
  children,
}: {
  name: string
  words: string[]
  role: string
  bio: string
  photo: string
  mark: string
  socials: AboutSocial[]
  tools: AboutTool[]
  bookHref?: string
  workHref?: string
  children?: ReactNode
}) {
  const rootRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const pathRef = useRef<SVGPathElement>(null)
  const tipRef = useRef<SVGGElement>(null)
  const [story, setStory] = useState<Story>({ anchor: null, out: true, lineW: 8 })

  useLayoutEffect(() => {
    const root = rootRef.current!
    const svg = svgRef.current!
    const path = pathRef.current!
    const tip = tipRef.current!
    const proc = root.querySelector<HTMLElement>('.proc')!
    const about = root.querySelector<HTMLElement>('.fd')!
    const steps = Array.from(proc.querySelectorAll<HTMLElement>('.proc-step'))
    // Draws with scroll on every device; only reduced motion gets the static line.
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let total = 1
    let ratio = 1
    let y = 0
    let target = 0
    let raf = 0
    let outAt = Infinity
    let out = true
    let lut: Lut = buildLut('M0 0')
    let table: Sample[] = []
    let trig: number[] = []

    const measure = () => {
      const w = root.offsetWidth
      const h = root.offsetHeight
      const r = root.getBoundingClientRect()
      const procTop = proc.getBoundingClientRect().top - r.top
      const procEnd = procTop + proc.offsetHeight
      const fdTop = about.getBoundingClientRect().top - r.top
      const lg = window.matchMedia('(min-width: 1101px)').matches
      const center = (el: Element) => {
        const b = el.getBoundingClientRect()
        return { x: b.left + b.width / 2 - r.left, y: b.top + b.height / 2 - r.top }
      }
      const icons = steps.map((s) => center(s.querySelector('.proc-ic')!))
      const hang = about.querySelector('.fd-hang')
      const S = window.matchMedia('(min-width: 1024px)').matches ? w : Math.max(w, 560)
      root.style.setProperty('--line-top', `${procTop.toFixed(1)}px`)
      let d: string
      if (!lg && isMobile()) {
        d = touchPath(procTop + 40, icons, hang ? center(hang).x : w / 2, fdTop + 0.186 * S, w)
      } else {
        d = lg ? desktopPath(w, procTop, procTop - 12) : stackPath(icons, w, procEnd, procTop - 12)
        if (Math.abs(fdTop - procEnd) > 0.5) d += ` L${w / 2} ${fdTop.toFixed(1)}`
        d += catmull(CURL.map(([px, py]): Pt => [px * w, fdTop + py * S]))
      }
      const lineW = lg ? (10 * w) / PROC_W : 8
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`)
      path.setAttribute('d', d)
      path.style.strokeWidth = `${lineW}`

      lut = buildLut(d)
      total = lut.total
      ratio = path.getTotalLength() / (total || 1)
      const n = Math.max(800, Math.round(total / 3))
      table = []
      for (let i = 0; i <= n; i++) {
        const l = (total * i) / n
        const p = pointAt(lut, l)
        table.push({ l, x: p.x, y: p.y, k: 0 })
      }
      const pe = table.findIndex((s) => s.y >= procEnd - 0.5)
      // Each step lights up when the drawn length reaches the nearest point to its icon.
      trig = icons.map((ic) => {
        let best = 0
        let bd = Infinity
        for (let i = 0; i <= pe; i++) {
          const dd = (table[i].x - ic.x) ** 2 + (table[i].y - ic.y) ** 2
          if (dd < bd) {
            bd = dd
            best = table[i].l
          }
        }
        return best
      })
      let left = Math.max(0, pe)
      for (let i = left; i <= n; i++) if (table[i].x < table[left].x) left = i
      let mid = left
      while (mid < n && table[mid].x < w / 2) mid++
      // The badge drops once the line crosses its column after the loop.
      const hx = hang ? center(hang).x : 0.75 * w
      let cross = left
      while (cross < n && table[cross].x < hx) cross++
      outAt = table[cross].l
      // Scroll maps to the furthest y reached; past the loop's midpoint, progress keeps moving at 0.35px per px.
      let maxY = 0
      table.forEach((s, i) => {
        maxY = Math.max(maxY, s.y)
        s.k = i <= mid ? maxY : table[mid].k + (s.l - table[mid].l) * 0.35
      })

      const z = table[cross]
      const a0 = table[Math.max(0, cross - 3)]
      const a1 = table[Math.min(n, cross + 3)]
      const pts = table.filter((s) => s.l >= z.l - 44 && s.l <= z.l + 14).map((s): Pt => [s.x, s.y - fdTop])
      setStory((p) =>
        p.anchor &&
        p.lineW === lineW &&
        Math.abs(p.anchor.x - z.x) < 0.5 &&
        Math.abs(p.anchor.y - (z.y - fdTop)) < 0.5
          ? p
          : {
              ...p,
              lineW,
              anchor: {
                x: z.x,
                y: z.y - fdTop,
                angle: Math.atan2(a1.y - a0.y, a1.x - a0.x),
                pts,
                sx: z.x,
                sy: z.y,
              },
            },
      )
      if (!still) path.style.strokeDasharray = `${total * ratio} ${total * ratio}`
    }

    // The tip follows a point 62% down the screen, and finishes once the page
    // can scroll no further, in case nothing comes after the section.
    const aim = () => {
      const end = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2
      const top = root.getBoundingClientRect().top
      // Near the top of the page the tip would already be past the start before
      // any scroll. Start empty instead, and draw at double speed until caught up.
      const head = Math.max(0, 0.62 * window.innerHeight - (top + window.scrollY) - table[0].k)
      const t = 0.62 * window.innerHeight - top - Math.max(0, head - window.scrollY)
      if (end) {
        target = total
        return
      }
      if (t <= table[0].k) {
        target = 0
        return
      }
      let lo = 0
      let hi = table.length - 1
      while (lo < hi) {
        const m = (lo + hi + 1) >> 1
        if (table[m].k <= t) lo = m
        else hi = m - 1
      }
      target = table[lo].l
    }

    const draw = () => {
      path.style.strokeDashoffset = `${(total - y) * ratio}`
      const p = pointAt(lut, Math.max(0.01, y))
      tip.style.transform = `translate(${p.x}px, ${p.y}px)`
      tip.style.opacity = y > 1 && y < total - 2 ? '1' : '0'
      trig.forEach((l, i) => {
        if (y >= l - 4 && !('on' in steps[i].dataset)) steps[i].dataset.on = ''
      })
      const o = y >= outAt
      if (o !== out) {
        out = o
        setStory((s) => ({ ...s, out: o }))
      }
    }

    const tick = () => {
      raf = 0
      y += (target - y) * 0.12
      if (Math.abs(target - y) < 0.5) y = target
      draw()
      if (y !== target) raf = requestAnimationFrame(tick)
    }
    const onScroll = () => {
      aim()
      if (!raf) raf = requestAnimationFrame(tick)
    }

    const ro = new ResizeObserver(() => {
      measure()
      if (!still) {
        aim()
        y = Math.min(y, total)
        draw()
      }
    })
    measure()
    root.dataset.line = ''
    ro.observe(root)
    if (still) {
      steps.forEach((s) => (s.dataset.on = ''))
      tip.style.opacity = '0'
    } else {
      aim()
      y = target
      draw()
      window.addEventListener('scroll', onScroll, { passive: true })
    }
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  return (
    <div ref={rootRef} className="story w-full">
      <style>{CSS}</style>
      <section aria-labelledby="process-title" className="proc" data-anim="">
        <div className="proc-head mx-auto max-w-7xl px-5 sm:px-8 min-[1101px]:px-0">
          <div className="mb-12 flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
            {children ?? (
              <>
                <h2
                  id="process-title"
                  className="max-w-[16ch] text-[clamp(2rem,4.5vw,3.25rem)] leading-[0.95] font-extrabold tracking-[-0.035em] text-balance text-foreground"
                >
                  {'From idea to launch, '}
                  <span className={`-mb-[0.2em] inline-block pb-[0.2em] ${accentText}`}>step by step.</span>
                </h2>
                <p className="max-w-[42ch] text-[15px] leading-relaxed text-muted-foreground sm:text-[17px]">
                  One team from the first call to launch day. Clear steps, no surprises.
                </p>
              </>
            )}
          </div>
        </div>
        <svg className="proc-static" viewBox="0 0 1440 1560" preserveAspectRatio="none" aria-hidden="true">
          <path d={PROC_PATH} />
        </svg>
        <ol className="proc-list">
          {STEPS.map(({ t, d, Icon, x, y, side }, i) => (
            <li
              key={t}
              className="proc-step"
              data-side={side}
              style={{ '--x': `${(x / 1440) * 100}%`, '--y': `${(y / 1560) * 100}%` } as CSSProperties}
            >
              <span className={`proc-ic proc-ic-${i + 1}`} aria-hidden="true">
                <Icon />
              </span>
              <div className="proc-txt">
                <span className="proc-num">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="proc-title">{t}</h3>
                <p className="proc-desc">{d}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
      <About
        story={story}
        person={{ name, words, role, bio, photo, mark }}
        socials={socials}
        tools={tools}
        bookHref={bookHref}
        workHref={workHref}
      />
      <svg ref={svgRef} className="story-svg" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <radialGradient id="story-halo">
            <stop offset="0" style={{ stopColor: 'var(--story-accent)', stopOpacity: 0.35 }} />
            <stop offset="1" style={{ stopColor: 'var(--story-accent)', stopOpacity: 0 }} />
          </radialGradient>
        </defs>
        <path ref={pathRef} id="story-line-path" className="story-line" />
        <g ref={tipRef} className="proc-tip">
          <circle className="proc-halo" r={15.4} fill="url(#story-halo)" />
          <circle r={7} className="pa" />
        </g>
      </svg>
    </div>
  )
}

// ---------- About ----------

const LG_Q = '(min-width: 1024px)'
const subscribeLg = (cb: () => void) => {
  const m = window.matchMedia(LG_Q)
  m.addEventListener('change', cb)
  return () => m.removeEventListener('change', cb)
}

// Resolves any CSS colour (light-dark(), color-mix()...) to rgb for three.js.
function cssRgb(c: string) {
  const ctx = document.createElement('canvas').getContext('2d')!
  ctx.fillStyle = c
  ctx.fillRect(0, 0, 1, 1)
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
  return `rgb(${r}, ${g}, ${b})`
}
// The accent is a light-dark() pair, which a canvas cannot parse; a styled
// element resolves it for the current theme.
function accentRgb(el: Element) {
  const probe = document.createElement('span')
  probe.style.color = 'var(--story-accent)'
  el.appendChild(probe)
  const c = getComputedStyle(probe).color
  probe.remove()
  return cssRgb(c)
}

const arrow = <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 12h14m-7-7 7 7-7 7" />

function About({
  story,
  person,
  socials,
  tools,
  bookHref,
  workHref,
}: {
  story: Story
  person: { name: string; words: string[]; role: string; bio: string; photo: string; mark: string }
  socials: AboutSocial[]
  tools: AboutTool[]
  bookHref: string
  workHref: string
}) {
  const secRef = useRef<HTMLElement>(null)
  const hangRef = useRef<HTMLDivElement>(null)
  const hostRef = useRef<HTMLDivElement>(null)
  const marqueeRef = useRef<HTMLDivElement>(null)
  const lanyard = useRef<Lanyard | null>(null)
  const live = useRef({ out: true, inView: false })
  const { anchor, out, lineW } = story
  const lg = useSyncExternalStore(subscribeLg, () => window.matchMedia(LG_Q).matches, () => false)
  const geo = lg ? GEO_LG : GEO_SM
  const [gl, setGl] = useState(false)
  const [near, setNear] = useState(false)
  const [size, setSize] = useState('')
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const use3d = gl && near && !failed && !!anchor

  useEffect(() => {
    const sec = secRef.current!
    const mq = marqueeRef.current!
    // The WebGL probe waits for idle time. Reduced motion keeps the still badge;
    // phones and tablets get the 3D one too, so it can be dragged by touch.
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
      lanyard.current?.setActive(e.isIntersecting)
    })
    const mqIo = new IntersectionObserver(([e]) => mq.toggleAttribute('data-off', !e.isIntersecting))
    const ro = new ResizeObserver(() => setSize(`${sec.offsetWidth}x${sec.offsetHeight}`))
    nearIo.observe(sec)
    viewIo.observe(sec)
    mqIo.observe(mq)
    ro.observe(sec)
    // The 3D line segment through the ring follows the theme's red.
    const theme = new MutationObserver(() => lanyard.current?.setColor(accentRgb(sec)))
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] })
    return () => {
      if (hasIdle) window.cancelIdleCallback(idle)
      else window.clearTimeout(idle)
      ;[nearIo, viewIo, mqIo, ro, theme].forEach((o) => o.disconnect())
    }
  }, [])

  // Reserve room under the line for the badge to hang.
  useEffect(() => {
    const hang = hangRef.current
    const sec = secRef.current
    if (!hang || !sec || !anchor) return
    const top = hang.getBoundingClientRect().top - sec.getBoundingClientRect().top
    hang.style.height = `${Math.max(0, anchor.y + hangSize(geo) + 32 - top)}px`
  }, [anchor, geo])

  useEffect(() => {
    live.current.out = out
    lanyard.current?.setOut(out)
  }, [out])

  useEffect(() => {
    if (!use3d || !anchor) return
    let alive = true
    const sec = secRef.current!
    const host = hostRef.current!
    import('./lanyard-3d')
      .then(({ createLanyard }) =>
        createLanyard(host, {
          geo,
          anchor,
          lineW,
          out: live.current.out,
          photo: person.photo,
          mark: person.mark,
          color: accentRgb(sec),
          onReady: () => alive && setReady(true),
          onFail: () => alive && setFailed(true),
        }),
      )
      .then((l) => {
        if (!alive) return l.dispose()
        lanyard.current = l
        l.setActive(live.current.inView)
      })
      .catch(() => alive && setFailed(true))
    return () => {
      alive = false
      lanyard.current?.dispose()
      lanyard.current = null
      setReady(false)
    }
  }, [use3d, anchor, geo, lineW, size, person.photo, person.mark])

  const vars = {
    '--lw': `${lineW}px`,
    '--ax': anchor ? `${anchor.x}px` : undefined,
    '--ay': anchor ? `${anchor.y}px` : undefined,
    '--angle': anchor ? `${anchor.angle}rad` : undefined,
    '--ring': `${geo.ring}px`,
    '--strap-w': `${geo.strapW}px`,
    '--strap': `${geo.strap}px`,
    '--clip': `${geo.clip}px`,
    '--card-w': `${geo.cardW}px`,
    '--card-h': `${geo.cardH}px`,
    '--radius': `${geo.radius}px`,
    '--slot-w': `${geo.slotW}px`,
    '--slot-h': `${geo.slotH}px`,
    '--slot-top': `${geo.slotTop}px`,
    '--mark': `url("${person.mark}")`,
  } as CSSProperties

  return (
    <section
      ref={secRef}
      aria-labelledby="founder-title"
      className="fd"
      data-3d={use3d && ready ? '' : undefined}
      style={vars}
    >
      <div className="fd-grid mx-auto max-w-7xl px-5 sm:px-8">
        <div className="fd-text">
          <p className="inline-flex h-8 items-center gap-2 self-start rounded-full border border-border bg-surface px-3 text-[13px] font-medium text-emerald-600 dark:text-emerald-400">
            <span aria-hidden="true" className="relative flex size-2">
              <span className="absolute inline-flex size-full rounded-full bg-emerald-400 opacity-60 motion-safe:animate-ping" />
              <span className="relative inline-flex size-2 rounded-full bg-emerald-500 dark:bg-emerald-400" />
            </span>
            Available for new projects
          </p>
          <h2 id="founder-title" className="fd-title">
            <span className="sr-only">{`Hello, I'm ${person.name}`}</span>
            <span aria-hidden="true">
              Hello,
              <br />
              <span className="fd-line2">
                {"I'm "}
                <RotatingWord words={person.words} />
              </span>
            </span>
          </h2>
          <p className="text-[22px] leading-[1.25] font-bold tracking-[-0.02em] text-muted-foreground md:text-[28px]">
            {person.role}
          </p>
          <p className="max-w-[48ch] text-[15px] leading-relaxed text-muted-foreground sm:text-[17px]">{person.bio}</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <a
              href={bookHref}
              className="group/wbtn relative inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-[15px] font-medium whitespace-nowrap text-primary-foreground shadow-[inset_0_1px_0_rgb(255_255_255/0.18),0_0_0_1px_rgb(0_0_0/0.75),0_6px_16px_-8px_rgb(0_0_0/0.35)] transition-[filter,transform] duration-200 ease-out hover:brightness-[1.12] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#cd1c18] active:scale-[0.985] dark:hover:brightness-[0.96]"
            >
              Book a free call
              <svg
                className="size-[18px] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:group-hover/wbtn:-rotate-45"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                {arrow}
              </svg>
            </a>
            <a
              href={workHref}
              className="group/more relative inline-flex min-h-12 items-center gap-2 px-2 text-[15px] leading-none font-semibold text-foreground"
            >
              See my work
              <svg
                className="size-[18px] transition-transform duration-300 ease-out group-hover/more:translate-x-1"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                {arrow}
              </svg>
              <span
                aria-hidden="true"
                className="absolute inset-x-2 bottom-3 h-px origin-left scale-x-0 bg-foreground transition-transform duration-300 ease-out group-hover/more:scale-x-100"
              />
            </a>
          </div>
          <ul className="flex flex-wrap gap-2.5" aria-label={`${person.name} on social media`}>
            {socials.map((s) => (
              <li key={s.label}>
                <a
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  className="flex size-11 items-center justify-center rounded-full border border-border bg-surface text-foreground transition-all duration-300 hover:-translate-y-[3px] hover:border-[#cd1c18] hover:bg-[#cd1c18] hover:text-white motion-reduce:hover:translate-y-0"
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    {...(s.fill
                      ? { fill: 'currentColor' }
                      : {
                          fill: 'none',
                          stroke: 'currentColor',
                          strokeWidth: 1.8,
                          strokeLinecap: 'round',
                          strokeLinejoin: 'round',
                        })}
                  >
                    <path d={s.d} />
                  </svg>
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div ref={hangRef} className="fd-hang" aria-hidden="true" />
      </div>

      <div className="fd-fb" data-out={out || undefined}>
        <Ring at={anchor ? [anchor.sx, anchor.sy] : null} />
        <div className="fd-fb-hang">
          <div className="fd-fb-swing">
            <span className="fd-fb-strap" aria-hidden="true" />
            <Clasp />
            <div className="fd-fb-card">
              {/* eslint-disable-next-line @next/next/no-img-element -- also the 3D texture source */}
              <img src={person.photo} alt={`Portrait of ${person.name}`} loading="lazy" decoding="async" />
              <span className="fd-fb-slot" aria-hidden="true" />
            </div>
          </div>
        </div>
      </div>
      <div ref={hostRef} className="fd-canvas" aria-hidden="true" />

      <div className="fd-tools mx-auto max-w-7xl px-5 sm:px-8">
        <p className="mb-5 text-[11px] font-medium tracking-[0.12em] text-muted-foreground uppercase">Tools I use</p>
        <div ref={marqueeRef} className="fd-marquee">
          {/* Duration follows the tool count, so adding tools keeps the same scroll speed. */}
          <div className="fd-marquee-track" style={{ animationDuration: `${tools.length * 7.5}s` }}>
            {[false, true].map((dup) => (
              <ul
                key={String(dup)}
                className="fd-tool-set flex gap-4 pe-4"
                data-dup={dup || undefined}
                aria-hidden={dup || undefined}
              >
                {tools.map((t) => (
                  <li key={t.name} className="fd-tool" style={{ '--c': t.color } as CSSProperties}>
                    <svg viewBox="0 0 24 24" role="img" aria-label={t.name}>
                      <path d={t.d} />
                    </svg>
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
      </div>
    </section>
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

// 2D ring the line threads through: back half, the line, then the front half on top.
function Ring({ at }: { at: [number, number] | null }) {
  return (
    <svg className="fd-fb-ring" viewBox="-40 -40 80 80" aria-hidden="true">
      <defs>
        {metal('fd-metal-r')}
        <clipPath id="fd-ring-clip">
          <circle r="12" />
        </clipPath>
      </defs>
      <g className="fd-fb-ring-in">
        <path d="M0 -20 A7 20 0 0 0 0 20" fill="none" stroke="#8d9399" strokeWidth="3.4" />
        <line className="fd-fb-ring-line" x1="-40" y1="0" x2="40" y2="0" />
      </g>
      {at && (
        <g clipPath="url(#fd-ring-clip)">
          <use
            className="fd-fb-ring-path"
            href="#story-line-path"
            transform={`translate(${(-at[0]).toFixed(2)} ${(-at[1]).toFixed(2)})`}
          />
        </g>
      )}
      <g className="fd-fb-ring-in">
        <path d="M0 -20 A7 20 0 0 1 0 20" fill="none" stroke="url(#fd-metal-r)" strokeWidth="3.6" strokeLinecap="round" />
      </g>
    </svg>
  )
}

function Clasp() {
  return (
    <svg className="fd-fb-clasp" viewBox="-20 0 40 66" aria-hidden="true">
      <defs>{metal('fd-metal-c')}</defs>
      <path
        d="M-15 4 H15 C15 15 8 20 0 20 C-8 20 -15 15 -15 4 Z"
        fill="none"
        stroke="url(#fd-metal-c)"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      <ellipse cx="0" cy="22.5" rx="2.4" ry="3.6" fill="none" stroke="url(#fd-metal-c)" strokeWidth="2" />
      <rect x="-3.6" y="25.5" width="7.2" height="7" rx="2" fill="url(#fd-metal-c)" />
      <rect x="-2.4" y="32" width="4.8" height="2.6" rx="1" fill="#9aa0a6" />
      <path
        d="M0 34.5 C-7 36 -8.5 48 -5 56 C-3 61 2 63 4.5 59 C6.5 55 5.5 49 3.4 46"
        fill="none"
        stroke="url(#fd-metal-c)"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path d="M0 34.5 C5 36 6 41 3.4 46" fill="none" stroke="url(#fd-metal-c)" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M-4.6 41 l-2.6 -1.6" stroke="#9aa0a6" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

type Ch = { c: string; typed: boolean }
const chars = (s: string, typed = false): Ch[] => [...s].map((c) => ({ c, typed }))

// Typewriter that cycles the words: holds the first word 4s, and resets to it
// whenever it comes back into view.
function RotatingWord({ words }: { words: string[] }) {
  const rwRef = useRef<HTMLSpanElement>(null)
  const textRef = useRef<HTMLSpanElement>(null)
  const [text, setText] = useState(() => chars(words[0]))
  const [lit, setLit] = useState(true)

  useEffect(() => {
    const rw = rwRef.current!
    const inner = textRef.current!.parentElement!
    const ro = new ResizeObserver(() => {
      rw.style.width = `${inner.offsetWidth}px`
    })
    ro.observe(inner)
    if (isStill()) return () => ro.disconnect()
    let dead = false
    let timer = 0
    let visible = false
    let reset = true
    const wait = (ms: number) =>
      new Promise<void>((r) => {
        timer = window.setTimeout(r, ms)
      })
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      if (!visible) reset = true
    })
    io.observe(rw)
    ;(async () => {
      let n = 0
      while (!dead) {
        while (!visible || document.hidden) {
          await wait(200)
          if (dead) return
        }
        if (reset) {
          reset = false
          n = 0
          setText(chars(words[0]))
          setLit(true)
          await wait(4000)
          continue
        }
        const cur = words[n]
        const next = words[(n + 1) % words.length]
        setLit(false)
        for (let i = [...cur].length - 1; i >= 0 && !dead && !reset; i--) {
          await wait(45)
          setText((t) => t.slice(0, i))
        }
        if (reset) continue
        await wait(260)
        const typed = chars(next, true)
        for (let i = 1; i <= typed.length && !dead && !reset; i++) {
          await wait(70)
          setText(typed.slice(0, i))
        }
        if (reset) continue
        setLit(true)
        n = (n + 1) % words.length
        await wait(n === 0 ? 4000 : 2000)
      }
    })()
    return () => {
      dead = true
      window.clearTimeout(timer)
      io.disconnect()
      ro.disconnect()
    }
  }, [words])

  return (
    <span className="rw-slot">
      {words.map((w) => (
        <span key={w} className="rw-ghost" data-c={w} />
      ))}
      <span ref={rwRef} className="rw" data-lit={lit || undefined}>
        <span className="rw-hl" />
        <span className="rw-inner">
          <span ref={textRef} className="rw-text">
            {text.map((ch, i) => (
              <span key={`${i}${ch.c}`} className={ch.typed ? 'rw-ch rw-typed' : 'rw-ch'} data-c={ch.c} />
            ))}
          </span>
        </span>
      </span>
    </span>
  )
}
