'use client'

import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react'

type Pt = [number, number]
type XY = { x: number; y: number }
type Lut = { total: number; ls: Float64Array; xs: Float64Array; ys: Float64Array }
type Sample = { l: number; x: number; y: number; k: number }

// ---------- Geometry ----------

// Desktop path, authored in a 1440×1560 box.
const PROC_W = 1440
const PROC_PATH =
  'M760 0 C760 170 1120 150 1120 330 C1120 470 420 450 420 610 C420 720 560 770 650 742 C760 708 770 600 696 596 C620 592 610 700 690 760 C780 828 1040 760 1040 880 C1040 1020 420 980 420 1120 C420 1260 1060 1180 1060 1330 C1060 1450 560 1370 560 1462 C560 1520 720 1500 720 1560'

// The closing curl under the steps, relative to (width, tailTop + y·S).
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

/* Room under the steps for the closing curl. */
.story-tail { height: calc(max(19vw, 106px) + 64px); }

@media (max-width: 1023px), (hover: none) and (pointer: coarse) {
  .proc-halo { animation: none; }
}
@media (prefers-reduced-motion: reduce) {
  .story *, .story *::before, .story *::after { animation: none !important; transition: none !important; }
}
`

const accentText =
  'bg-[linear-gradient(to_bottom_right_in_oklab,#ff8a73,#cd1c18,#6a0d0e)] bg-clip-text text-transparent'

// ---------- Component ----------

/** One continuous line drawn by scroll through the process steps, then curling off the page. */
export function ProcessLine({ children }: { children?: ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const pathRef = useRef<SVGPathElement>(null)
  const tipRef = useRef<SVGGElement>(null)

  useLayoutEffect(() => {
    const root = rootRef.current!
    const svg = svgRef.current!
    const path = pathRef.current!
    const tip = tipRef.current!
    const proc = root.querySelector<HTMLElement>('.proc')!
    const tail = root.querySelector<HTMLElement>('.story-tail')!
    const steps = Array.from(proc.querySelectorAll<HTMLElement>('.proc-step'))
    // Draws with scroll on every device; only reduced motion gets the static line.
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let total = 1
    let ratio = 1
    let y = 0
    let target = 0
    let raf = 0
    let lut: Lut = buildLut('M0 0')
    let table: Sample[] = []
    let trig: number[] = []

    const measure = () => {
      const w = root.offsetWidth
      const h = root.offsetHeight
      const r = root.getBoundingClientRect()
      const procTop = proc.getBoundingClientRect().top - r.top
      const procEnd = procTop + proc.offsetHeight
      const tailTop = tail.getBoundingClientRect().top - r.top
      const lg = window.matchMedia('(min-width: 1101px)').matches
      const center = (el: Element) => {
        const b = el.getBoundingClientRect()
        return { x: b.left + b.width / 2 - r.left, y: b.top + b.height / 2 - r.top }
      }
      const icons = steps.map((s) => center(s.querySelector('.proc-ic')!))
      const S = window.matchMedia('(min-width: 1024px)').matches ? w : Math.max(w, 560)
      root.style.setProperty('--line-top', `${procTop.toFixed(1)}px`)
      let d: string
      if (!lg && window.matchMedia(MOBILE_Q).matches) {
        d = touchPath(procTop + 40, icons, 0.75 * w, tailTop + 0.186 * S, w)
      } else {
        d = lg ? desktopPath(w, procTop, procTop - 12) : stackPath(icons, w, procEnd, procTop - 12)
        if (Math.abs(tailTop - procEnd) > 0.5) d += ` L${w / 2} ${tailTop.toFixed(1)}`
        d += catmull(CURL.map(([px, py]): Pt => [px * w, tailTop + py * S]))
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
      // Scroll maps to the furthest y reached; past the curl's midpoint, progress keeps moving at 0.35px per px.
      let maxY = 0
      table.forEach((s, i) => {
        maxY = Math.max(maxY, s.y)
        s.k = i <= mid ? maxY : table[mid].k + (s.l - table[mid].l) * 0.35
      })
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
      <div className="story-tail" aria-hidden="true" />
      <svg ref={svgRef} className="story-svg" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <radialGradient id="story-halo">
            <stop offset="0" style={{ stopColor: 'var(--story-accent)', stopOpacity: 0.35 }} />
            <stop offset="1" style={{ stopColor: 'var(--story-accent)', stopOpacity: 0 }} />
          </radialGradient>
        </defs>
        <path ref={pathRef} className="story-line" />
        <g ref={tipRef} className="proc-tip">
          <circle className="proc-halo" r={15.4} fill="url(#story-halo)" />
          <circle r={7} className="pa" />
        </g>
      </svg>
    </div>
  )
}
