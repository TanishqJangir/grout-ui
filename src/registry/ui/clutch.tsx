"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";

export type ClutchItem = {
  name: string;
  subtitle: string;
  image: string;
  // Any CSS colour: tints the stage, the back of the card and its bar.
  color: string;
  facts: [term: string, value: string][];
  // The segmented bar at the foot of the back.
  meter: { label: string; value: number; max: number; unit: string };
};

const SEGMENTS = 30;
const DRAG_SLOP = 6;
const pad = (n: number) => String(n).padStart(2, "0");

type Deck = {
  go: (index: number) => void;
  step: (by: number) => void;
  press: (index: number) => void;
  unflip: () => void;
}

type Drag = {
  id: number;
  x: number;
  from: number;
  moved: boolean;
  /** Recent [time, position] samples, for the release speed. */
  trail: [number, number][];
}

/** Cards this far from the front have fully faded out. */
const REACH = 4;

type Spring = {
  x: number;
  v: number;
}

/** Advances a spring by `dt` seconds in 4 ms substeps; returns true once it is at rest. */
function stepSpring(s: Spring, target: number, stiffness: number, damping: number, dt: number) {
  for (let left = dt; left > 0; left -= 0.004) {
    const h = Math.min(left, 0.004);
    s.v += (stiffness * (target - s.x) - damping * s.v) * h;
    s.x += s.v * h;
  }
  if (Math.abs(target - s.x) > 0.0005 || Math.abs(s.v) > 0.005) return false;
  s.x = target;
  s.v = 0;
  return true;
}

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

/**
 * Where a card sits at signed distance `d` from the front. Fitted to the reference frames:
 * each sideways step is 0.6 of the last, while drop, angle and scale change linearly.
 * `turned` is how far this card is flipped, `parted` how far the front card is.
 */
function cardPose(d: number, turned = 0, parted = 0) {
  const a = Math.abs(d);
  const lift = Math.sin(Math.PI * clamp(turned, 0, 1));
  const x = Math.sign(d) * (128.3 * (1 - 0.6 ** a) + 7 * parted * Math.min(a, 1));
  const y = 10.75 * a - 2.5 * lift - 50;
  const scale = (1 - 0.048 * a) * (1 + 0.05 * lift + 0.03 * clamp(turned, 0, 1));
  return {
    transform: `translate(calc(-50% + var(--spread) * ${x.toFixed(3)}%), ${y.toFixed(3)}%) rotate(${(4.9 * d).toFixed(3)}deg) scale(${scale.toFixed(4)})`,
    // Receding cards sink into the paper colour but stay opaque; only the outermost step truly fades.
    "--veil": clamp((a / REACH) ** 2, 0, 1).toFixed(3),
    opacity: clamp(REACH - a, 0, 1).toFixed(3),
    zIndex: String(1000 - Math.round(a * 100)),
    visibility: a < REACH ? "visible" : "hidden",
  } satisfies CSSProperties & { "--veil": string };
}

/** Y rotation in degrees: cards swing slightly as they trade places, plus the flip itself. */
function cardTurn(d: number, turned = 0) {
  const a = Math.abs(d);
  const swing = a < 1 ? -Math.sign(d) * 22 * Math.sin(Math.PI * a) : 0;
  return swing + 180 * turned;
}

// A fanned deck of portrait cards. Drag, flick or use the arrows to deal through
// it; press the front card to turn it over. It fills its parent, which needs a height.
export function Clutch({
  items,
  label = "Card deck",
  className = "",
}: {
  items: ClutchItem[];
  label?: string;
  className?: string;
}) {
  // Keyed by length, so adding or removing cards starts the deck afresh.
  return items.length ? (
    <Stage key={items.length} items={items} label={label} className={className} />
  ) : null;
}

function Stage({ items, label, className }: { items: ClutchItem[]; label: string; className: string }) {
  const last = items.length - 1;
  const rootRef = useRef<HTMLElement>(null);
  const deckRef = useRef<Deck>(null);
  const [active, setActive] = useState(0);
  const [flipped, setFlipped] = useState<number | null>(null);

  // Motion runs outside React: the loop writes styles directly and stops as soon as all springs rest.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const cards = [...root.querySelectorAll<HTMLElement>("[data-card]")];
    const turners = cards.map((card) => card.querySelector<HTMLElement>("[data-turn]")!);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    const position: Spring = { x: 0, v: 0 };
    const flips = cards.map((): Spring => ({ x: 0, v: 0 }));
    let target = 0;
    let front = 0;
    let open: number | null = null;
    let frame = 0;
    let before = 0;
    let drag: Drag | null = null;
    let suppressClick = false;

    const paint = () => {
      const parted = Math.max(...flips.map((flip) => flip.x));
      cards.forEach((card, i) => {
        const d = i - position.x;
        const angle = cardTurn(d, flips[i].x);
        const { "--veil": veil, ...pose } = cardPose(d, flips[i].x, parted);
        Object.assign(card.style, pose);
        card.style.setProperty("--veil", veil);
        card.style.setProperty("--facing", Math.abs(Math.cos((angle * Math.PI) / 180)).toFixed(3));
        turners[i].style.transform = `perspective(calc(var(--w) * 5.5)) rotateY(${angle.toFixed(2)}deg)`;
      });
      const nearest = Math.min(last, Math.max(0, Math.round(position.x)));
      if (nearest === front) return;
      front = nearest;
      setActive(front);
      // Keep keyboard focus on the front card rather than on one dealt to the side.
      if (document.activeElement?.closest("[data-card]")) cards[front].querySelector("button")?.focus();
    };

    const tick = (now: number) => {
      const dt = Math.min((now - before) / 1000, 0.064);
      before = now;
      let resting = drag?.moved || stepSpring(position, target, 121, 22, dt);
      flips.forEach((flip, i) => {
        resting = stepSpring(flip, open === i ? 1 : 0, 52, 10.4, dt) && resting;
      });
      paint();
      frame = resting ? 0 : requestAnimationFrame(tick);
    };

    const wake = () => {
      if (reduced.matches) {
        if (!drag?.moved) Object.assign(position, { x: target, v: 0 });
        flips.forEach((flip, i) => Object.assign(flip, { x: open === i ? 1 : 0, v: 0 }));
        paint();
      } else if (!frame) {
        before = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };

    const turn = (index: number | null) => {
      open = index;
      setFlipped(index);
      wake();
    };

    const go = (index: number) => {
      target = Math.min(last, Math.max(0, index));
      if (open !== null && open !== target) turn(null);
      wake();
    };

    deckRef.current = {
      go,
      step: (by) => go(target + by),
      press: (index) => {
        if (suppressClick) return;
        if (index !== target) go(index);
        else turn(open === index ? null : index);
      },
      unflip: () => turn(null),
    };

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 || drag || (e.target as Element).closest("[data-controls]")) return;
      drag = { id: e.pointerId, x: e.clientX, from: 0, moved: false, trail: [] };
    };

    const onMove = (e: PointerEvent) => {
      const card = (e.target as Element).closest<HTMLElement>("[data-card]");
      if (card && e.pointerType === "mouse") {
        card.style.setProperty("--mx", `${e.offsetX}px`);
        card.style.setProperty("--my", `${e.offsetY}px`);
      }
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.moved) {
        const dx = e.clientX - drag.x;
        if (Math.abs(dx) < DRAG_SLOP) return;
        // Start from the slop edge, so a fast first move still counts and a slow one does not jump.
        drag = { ...drag, moved: true, x: drag.x + Math.sign(dx) * DRAG_SLOP, from: position.x };
        drag.trail.push([e.timeStamp - 16, position.x]);
        position.v = 0;
        root.setPointerCapture(e.pointerId);
        root.dataset.dragging = "";
        if (open !== null) turn(null);
      }
      let x = drag.from - (e.clientX - drag.x) / (cards[0].offsetWidth * 0.9);
      if (x < 0) x *= 0.3;
      if (x > last) x = last + (x - last) * 0.3;
      position.x = x;
      drag.trail.push([e.timeStamp, x]);
      wake();
    };

    const onUp = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      const { moved, trail } = drag;
      drag = null;
      if (!moved) return;
      delete root.dataset.dragging;
      // Swallow only the click this release fires; later clicks, keyboard ones included, must work.
      suppressClick = true;
      setTimeout(() => (suppressClick = false));
      const recent = trail.filter(([time]) => e.timeStamp - time < 90);
      const [start, end] = [recent[0], recent[recent.length - 1]];
      position.v = recent.length > 1 ? ((end[1] - start[1]) / Math.max(end[0] - start[0], 8)) * 1000 : 0;
      go(Math.round(position.x + position.v * 0.2));
    };

    root.addEventListener("pointerdown", onDown);
    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerup", onUp);
    root.addEventListener("pointercancel", onUp);

    return () => {
      cancelAnimationFrame(frame);
      root.removeEventListener("pointerdown", onDown);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerup", onUp);
      root.removeEventListener("pointercancel", onUp);
      deckRef.current = null;
    };
  }, [last]);

  return (
    <section
      ref={rootRef}
      aria-roledescription="carousel"
      aria-label={label}
      className={cn("clutch relative size-full overflow-hidden font-sans text-foreground", className)}
      style={{ "--tone": items[active].color } as CSSProperties}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") deckRef.current?.step(1);
        else if (e.key === "ArrowLeft") deckRef.current?.step(-1);
        else if (e.key === "Home") deckRef.current?.go(0);
        else if (e.key === "End") deckRef.current?.go(last);
        else if (e.key === "Escape") deckRef.current?.unflip();
        else return;
        e.preventDefault();
      }}
    >
      <style>{CSS}</style>
      <div className="clutch-glow" aria-hidden />
      {items.map((item, i) => (
        <article
          key={item.name}
          data-card
          data-flipped={flipped === i || undefined}
          className="clutch-card"
          style={{ ...cardPose(i), "--tone": item.color } as CSSProperties}
        >
          <div className="clutch-shadow" />
          <div data-turn className="clutch-turn">
            <div className="clutch-edge" />
            <div className="clutch-edge" />
            <div className="clutch-face clutch-front" aria-hidden={flipped === i}>
              {/* eslint-disable-next-line @next/next/no-img-element -- plain img keeps it framework-free */}
              <img src={item.image} alt="" draggable={false} />
              <span className="clutch-number">no. {pad(i + 1)}</span>
              <div className="clutch-title">
                <h3>{item.name}</h3>
                <p>{item.subtitle}</p>
              </div>
              <div className="clutch-sheen" />
            </div>
            <Back item={item} number={i + 1} hidden={flipped !== i} />
          </div>
          <button
            type="button"
            className="clutch-hit"
            tabIndex={active === i ? 0 : -1}
            aria-label={
              active !== i
                ? `Bring ${item.name} to the front`
                : flipped === i
                  ? `Turn ${item.name} back to the portrait`
                  : `Turn ${item.name} over to the details`
            }
            onClick={() => deckRef.current?.press(i)}
          />
        </article>
      ))}

      <div data-controls className="clutch-controls">
        <Arrow back label="Previous card" disabled={active === 0} onClick={() => deckRef.current?.step(-1)} />
        <Caption items={items} active={active} />
        <Arrow label="Next card" disabled={active === last} onClick={() => deckRef.current?.step(1)} />
      </div>
    </section>
  );
}

function Arrow({
  back,
  label,
  disabled,
  onClick,
}: {
  back?: boolean;
  label: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button type="button" aria-label={label} disabled={disabled} onClick={onClick}>
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <path d={back ? "m15 18-6-6 6-6" : "m9 18 6-6-6-6"} />
      </svg>
    </button>
  );
}

// Blurs the old name out before the new one comes in; stays blank while flicking past several.
function Caption({ items, active }: { items: ClutchItem[]; active: number }) {
  const [shown, setShown] = useState(active);

  useEffect(() => {
    if (shown === active) return;
    const timer = setTimeout(() => setShown(active), 150);
    return () => clearTimeout(timer);
  }, [shown, active]);

  return (
    <div className="clutch-caption" data-leaving={shown !== active || undefined} aria-live="polite">
      <strong>{items[shown].name}</strong>
      <span>
        {pad(shown + 1)} / {pad(items.length)}
      </span>
    </div>
  );
}

function Back({ item, number, hidden }: { item: ClutchItem; number: number; hidden: boolean }) {
  const { name, subtitle, image, facts, meter } = item;
  return (
    <div className="clutch-face clutch-back" aria-hidden={hidden}>
      <header>
        <span>data sheet</span>
        <span>no. {pad(number)}</span>
      </header>
      <div className="clutch-title">
        <h3>{name}</h3>
        <p>{subtitle}</p>
      </div>
      <div className="clutch-plate">
        {/* eslint-disable-next-line @next/next/no-img-element -- plain img keeps it framework-free */}
        <img src={image} alt="" draggable={false} />
      </div>
      <dl>
        {facts.map(([term, value]) => (
          <div key={term}>
            <dt>{term}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <div className="clutch-meter">
        <p>
          <span>{meter.label}</span>
          <span>
            <b>{meter.value}</b> {meter.unit}
          </span>
        </p>
        <div className="clutch-bar" aria-hidden>
          {Array.from({ length: SEGMENTS }, (_, i) => (
            <i
              key={i}
              data-filled={i < Math.round((meter.value / meter.max) * SEGMENTS) || undefined}
              style={{ "--i": i } as CSSProperties}
            />
          ))}
        </div>
        <p aria-hidden>
          <span>0</span>
          <span>{meter.max / 2}</span>
          <span>{meter.max}</span>
        </p>
      </div>
      <div className="clutch-sheen" />
    </div>
  );
}

const CSS = `
/* All lengths derive from --w, the card width. */
.clutch {
  --shade: light-dark(rgb(24 24 27 / 0.24), rgb(0 0 0 / 0.5));
  container-type: size;
  touch-action: pan-y;
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
}

/* Light behind the deck in the front card's colour. */
.clutch-glow {
  position: absolute;
  inset: 0;
  background: var(--tone);
  opacity: 0.28;
  mask-image: radial-gradient(ellipse 62% 68% at 50% 42%, #000, transparent);
  transition: background-color 0.6s ease;
}

.clutch-card,
.clutch-controls {
  --w: min(41.7cqh, max(26cqw, min(52cqw, 250px)));
  position: absolute;
  left: 50%;
}

.clutch-card {
  --spread: 0.36;
  --radius: calc(var(--w) * 0.058);
  top: 42.85%;
  width: var(--w);
  aspect-ratio: 376 / 559;
  will-change: transform;
}

/* Narrow stages tuck the fan in so the outer cards stay on screen. */
@container (min-width: 560px) {
  .clutch-card {
    --spread: 0.6;
  }
}
@container (min-width: 680px) {
  .clutch-card {
    --spread: 0.85;
  }
}
@container (min-width: 820px) {
  .clutch-card {
    --spread: 1;
  }
}

/* Filled and inset, so a card turned edge-on never shows a hollow in its own shadow. */
.clutch-shadow {
  position: absolute;
  inset: 6% 8%;
  background: var(--shade);
  opacity: calc(1 - var(--veil));
  transform: scaleX(max(var(--facing, 1), 0.04));
  box-shadow: 0 calc(var(--w) * 0.05) calc(var(--w) * 0.12) calc(var(--w) * 0.065) var(--shade);
}

.clutch-turn {
  position: absolute;
  inset: 0;
  transform-style: preserve-3d;
}

.clutch-face,
.clutch-edge {
  position: absolute;
  inset: 0;
  border-radius: var(--radius);
}

.clutch-face {
  overflow: hidden;
  box-shadow: 0 calc(var(--w) * 0.005) calc(var(--w) * 0.012) rgb(0 0 0 / calc(0.16 * (1 - var(--veil))));
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}

/* Board thickness: two slabs between the faces, only ever seen edge-on. */
.clutch-edge {
  background: color-mix(in oklab, var(--tone) 45%, var(--muted-foreground));
  transform: translateZ(-0.5px);
}
.clutch-edge + .clutch-edge {
  transform: translateZ(0.5px);
}

.clutch-front {
  transform: translateZ(1.5px);
  background: color-mix(in oklab, var(--tone) 70%, #000);
}

.clutch-back {
  transform: rotateY(180deg) translateZ(1.5px);
  display: flex;
  flex-direction: column;
  padding: 6.4% 7% 6%;
  background: linear-gradient(color-mix(in oklab, var(--tone) 7%, var(--surface)), color-mix(in oklab, var(--tone) 16%, var(--surface)));
}

/* Distance veils a face in page colour; turning away from the light dims it. */
.clutch-face::before,
.clutch-face::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
}
.clutch-face::before {
  background: var(--background);
  opacity: var(--veil);
}
.clutch-face::after {
  background: #000;
  opacity: calc((1 - var(--facing, 1)) * 0.34);
}

.clutch-front img,
.clutch-plate img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.clutch-front img {
  object-position: 50% 35%;
}

.clutch-number,
.clutch-back header,
.clutch-caption span,
.clutch-meter,
.clutch-back dt {
  font-family: var(--font-geist-mono), ui-monospace, monospace;
}

.clutch-number,
.clutch-back header,
.clutch-meter {
  font-size: max(8px, calc(var(--w) * 0.034));
  line-height: 1.4;
  color: var(--muted-foreground);
}

.clutch-number {
  position: absolute;
  top: 4.5%;
  right: 6.4%;
  color: #fff;
  text-shadow: 0 0 4px rgb(0 0 0 / 0.75);
}

/* The scrim under the name keeps it readable on any photo. */
.clutch-front .clutch-title {
  position: absolute;
  inset: auto 0 0;
  padding: 34% 7% 4.6%;
  background: linear-gradient(transparent, rgb(0 0 0 / 0.5) 45%, rgb(0 0 0 / 0.78));
  color: #fff;
}
.clutch-front .clutch-title p {
  color: rgb(255 255 255 / 0.82);
}
.clutch-title h3 {
  font-size: max(14px, calc(var(--w) * 0.0665));
  font-weight: 560;
  line-height: 1.2;
  letter-spacing: -0.037em;
}
.clutch-title p {
  margin-top: 0.15em;
  font-family: ui-serif, Georgia, serif;
  font-size: max(10px, calc(var(--w) * 0.043));
  font-style: italic;
  line-height: 1.4;
  color: var(--muted-foreground);
}

/* Soft light that follows the pointer across a card. */
.clutch-sheen {
  position: absolute;
  inset: 0;
  background: radial-gradient(
    circle calc(var(--w) * 0.62) at var(--mx, 50%) var(--my, 50%),
    rgb(255 255 255 / 0.2),
    rgb(255 255 255 / 0.1) 45%,
    transparent
  );
  opacity: 0;
  transition: opacity 0.45s ease;
  pointer-events: none;
}
@media (hover: hover) {
  .clutch-card:hover .clutch-sheen {
    opacity: 1;
  }
}
.clutch[data-dragging] .clutch-sheen {
  opacity: 0;
}

.clutch-hit {
  position: absolute;
  inset: 0;
  border-radius: var(--radius);
  cursor: grab;
}
.clutch[data-dragging],
.clutch[data-dragging] .clutch-hit {
  cursor: grabbing;
}
.clutch-hit:focus-visible,
.clutch-controls button:focus-visible {
  outline: 2px solid var(--foreground);
  outline-offset: 3px;
}

/* Data sheet */
.clutch-back header,
.clutch-meter p,
.clutch-back dl div {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
}
.clutch-back .clutch-title {
  margin-top: 4%;
}
.clutch-plate {
  position: relative;
  flex: 1;
  min-height: 0;
  margin: 4% 0;
  overflow: hidden;
  border-radius: calc(var(--radius) * 0.6);
}
.clutch-back dl {
  font-size: max(10px, calc(var(--w) * 0.04));
}
.clutch-back dl div {
  padding: 1.7% 0;
  border-top: 1px solid color-mix(in oklab, var(--foreground) 12%, transparent);
}
.clutch-back dt {
  font-size: 0.85em;
  color: var(--muted-foreground);
}
.clutch-back dd {
  letter-spacing: -0.02em;
}
.clutch-meter {
  padding-top: 4%;
  border-top: 1px solid color-mix(in oklab, var(--foreground) 12%, transparent);
}
.clutch-meter b {
  font-weight: 400;
  color: var(--foreground);
}
.clutch-bar {
  display: flex;
  gap: calc(var(--w) * 0.0065);
  height: calc(var(--w) * 0.052);
  margin: 2.6% 0 1.8%;
}
.clutch-bar i {
  flex: 1;
  overflow: hidden;
  border-radius: 1px;
  background: color-mix(in oklab, var(--foreground) 12%, transparent);
}
/* Segments fill in order once the sheet faces the viewer, and empty only after it has turned away. */
.clutch-bar i[data-filled]::after {
  content: "";
  display: block;
  height: 100%;
  background: var(--tone);
  transform: scaleY(0);
  transform-origin: bottom;
  transition: transform 0s 0.35s;
}
.clutch-card[data-flipped] .clutch-bar i[data-filled]::after {
  transform: none;
  transition: transform 0.3s cubic-bezier(0.22, 1, 0.36, 1) calc(0.44s + var(--i) * 0.036s);
}

/* Navigation */
.clutch-controls {
  /* Tucked-in fans hang lower in the middle, so the caption clears them. */
  top: min(42.85% + var(--w) * 1.4, 100% - 36px);
  z-index: 2000;
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: max(calc(var(--w) * 1.173), 250px);
  transform: translate(-50%, -50%);
}
.clutch-controls button {
  position: relative;
  display: grid;
  place-items: center;
  width: max(40px, calc(var(--w) * 0.144));
  aspect-ratio: 1;
  border-radius: 50%;
  background: color-mix(in oklab, var(--foreground) 8%, transparent);
  cursor: pointer;
  transition:
    background-color 0.2s,
    opacity 0.2s,
    transform 0.2s;
}
/* Extends the touch target past the visible circle. */
.clutch-controls button::before {
  content: "";
  position: absolute;
  inset: -4px;
}
.clutch-controls button:hover {
  background: color-mix(in oklab, var(--foreground) 14%, transparent);
}
.clutch-controls button:active {
  transform: scale(0.94);
}
.clutch-controls button:disabled {
  opacity: 0.4;
  cursor: default;
}
.clutch-controls svg {
  width: 44%;
  height: 44%;
}

@container (min-width: 680px) {
  .clutch-controls {
    top: calc(42.85% + var(--w) * 1.0625);
  }
}

.clutch-caption {
  text-align: center;
  transition:
    opacity 0.24s ease,
    filter 0.24s ease;
}
.clutch-caption[data-leaving] {
  opacity: 0;
  filter: blur(6px);
  transition-duration: 0.1s;
}
.clutch-caption strong {
  display: block;
  font-size: max(17px, calc(var(--w) * 0.0725));
  font-weight: 500;
  line-height: 1.2;
  letter-spacing: -0.037em;
}
.clutch-caption span {
  display: block;
  margin-top: 0.45em;
  font-size: max(11px, calc(var(--w) * 0.049));
  line-height: 1.4;
  color: var(--muted-foreground);
}

@media (prefers-reduced-motion: reduce) {
  .clutch *,
  .clutch *::after {
    transition: none !important;
  }
}
`;
