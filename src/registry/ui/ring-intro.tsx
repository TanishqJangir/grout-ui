"use client";

import "@fontsource/instrument-serif/latin-400.css";
import { useEffect, useRef, useState, type CSSProperties } from "react";

const SCRAMBLE = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+=";

// Three digits that roll to their place. The number glides to `value` instead of jumping there.
function Odometer({ value }: { value: number }) {
  const [shown, setShown] = useState(0);
  const at = useRef(0);

  useEffect(() => {
    const from = at.current;
    const began = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const t = Math.min(Math.max(now - began, 0) / 650, 1);
      at.current = from + (value - from) * (1 - (1 - t) ** 4);
      setShown(Math.round(at.current));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return (
    <span className="ring-intro-odometer">
      {[...String(shown).padStart(3, "0")].map((digit, i) => (
        <span key={i} className="ring-intro-column">
          <span style={{ transform: `translateY(${Number(digit) * -10}%)` }}>
            {[..."0123456789"].map((n) => (
              <span key={n}>{n}</span>
            ))}
          </span>
        </span>
      ))}
    </span>
  );
}

// Letters flicker through random ones before they settle, left to right.
function Scramble({ text }: { text: string }) {
  const [shown, setShown] = useState("");

  useEffect(() => {
    const began = performance.now() + 350;
    let frame = 0;
    const step = (now: number) => {
      const settled = Math.floor((now - began) / 45);
      const noise = () => SCRAMBLE[Math.floor(Math.random() * SCRAMBLE.length)];
      if (settled >= 0)
        setShown([...text].map((c, i) => (c === " " || i < settled ? c : i < settled + 6 ? noise() : "")).join(""));
      if (settled < text.length) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [text]);

  // The no-break space holds the line's height while it is empty.
  return shown || "\u00a0";
}

// How fast the ring turns while the mouse is on a portrait, next to its usual speed.
const SLOW = 0.25;

// An opening for a page: portraits are dealt one by one into a small tilted ring while a counter
// follows their loading to 100%. Then the camera dives inside, the name shrinks into its corner,
// and the ring keeps turning around you.
// It has no background of its own and fills its parent, which needs a height.
export function RingIntro({
  images,
  name,
  className = "",
}: {
  images: string[];
  name: string;
  className?: string;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const mouseRef = useRef<{ x: number; y: number } | null>(null);
  const [loaded, setLoaded] = useState(0);
  const [late, setLate] = useState(false);
  const [dealt, setDealt] = useState(false);

  const done = late || loaded >= images.length;
  // The cards start once half the pictures are in, and the camera waits for all of them.
  const ready = done || loaded * 2 >= images.length;
  const open = dealt && done;

  useEffect(() => {
    let alive = true;
    let count = 0;
    // One that fails to load counts too, and after 8 seconds the rest are not waited for.
    const timer = setTimeout(() => setLate(true), 8000);
    for (const picture of rootRef.current?.querySelectorAll<HTMLImageElement>("[data-count]") ?? [])
      picture
        .decode()
        .catch(() => {})
        .then(() => alive && setLoaded(++count));
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, []);

  // The ring turns at half speed while the cards are dealt, and picks up during the dive.
  // After that it slows down under the mouse, on the portraits but not between them.
  useEffect(() => {
    const spin = ringRef.current?.getAnimations()[0];
    if (!open) return spin?.updatePlaybackRate(0.5);
    let pace = 0.5;
    let goal = 1;
    let frame = 0;
    const step = () => {
      pace += (goal - pace) * 0.08;
      if (Math.abs(goal - pace) < 0.01) pace = goal;
      spin?.updatePlaybackRate(pace);
      frame = pace === goal ? 0 : requestAnimationFrame(step);
    };
    step();
    // On a timer and not on mouse events, as portraits also pass under a mouse that holds still.
    const watch = setInterval(() => {
      const mouse = mouseRef.current;
      const card = mouse && document.elementFromPoint(mouse.x, mouse.y)?.closest(".ring-intro-card");
      goal = card && ringRef.current?.contains(card) ? SLOW : 1;
      if (pace !== goal && !frame) frame = requestAnimationFrame(step);
    }, 100);
    return () => {
      cancelAnimationFrame(frame);
      clearInterval(watch);
    };
  }, [open]);

  // Rest the scene while it is off screen.
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) =>
      rootRef.current?.toggleAttribute("data-away", !entry.isIntersecting),
    );
    observer.observe(rootRef.current!);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={rootRef}
      data-ready={ready || undefined}
      data-open={open || undefined}
      className={`ring-intro ${className}`}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        // A CSS transition does the smoothing, so nothing runs while the mouse is still.
        const { currentTarget: root, clientX, clientY } = e;
        mouseRef.current = { x: clientX, y: clientY };
        const box = root.getBoundingClientRect();
        root.style.setProperty("--mx", (((clientX - box.left) / box.width) * 2 - 1).toFixed(3));
        root.style.setProperty("--my", (((clientY - box.top) / box.height) * 2 - 1).toFixed(3));
      }}
      onPointerLeave={() => {
        mouseRef.current = null;
      }}
    >
      <style>{CSS}</style>
      <div className="ring-intro-scene" style={{ "--letters": name.length } as CSSProperties}>
        <div aria-hidden className="ring-intro-view">
          <div className="ring-intro-stage">
            <div className="ring-intro-dive">
              <div className="ring-intro-tilt">
                <div
                  ref={ringRef}
                  className="ring-intro-ring"
                  onAnimationEnd={(e) => {
                    const last = e.target === e.currentTarget.lastElementChild;
                    if (last && e.animationName === "ring-intro-deal") setDealt(true);
                  }}
                >
                  {images.map((src, i) => (
                    <div
                      key={i}
                      className="ring-intro-card"
                      style={
                        {
                          // From the front (-180deg) round by the right.
                          "--angle": `${(i * 360) / images.length - 180}deg`,
                          "--i": i,
                        } as CSSProperties
                      }
                    >
                      {/* The second face is for the start, which sees the ring from outside. */}
                      {["ring-intro-face", "ring-intro-face ring-intro-back"].map((face, side) => (
                        <div key={face} className={face}>
                          {/* eslint-disable-next-line @next/next/no-img-element -- plain img keeps it framework-free */}
                          <img src={src} alt="" data-count={side === 0 || undefined} />
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <p className="ring-intro-name">
          <span className="sr-only">{name}</span>
          {[...name].map((letter, i) => (
            <span key={i} aria-hidden className="ring-intro-slot">
              <span style={{ "--i": i } as CSSProperties}>{letter}</span>
            </span>
          ))}
        </p>

        <div aria-hidden className="ring-intro-counter font-mono">
          <p className="ring-intro-label">
            <Scramble text="Loading portraits" />
          </p>
          <div className="ring-intro-count">
            <span className="ring-intro-mask">
              <Odometer value={done ? 100 : (loaded / images.length) * 100} />
            </span>
            <span className="ring-intro-percent">%</span>
          </div>
        </div>
      </div>
    </div>
  );
}

const CSS = `
.ring-intro {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  container-type: size;
}
.ring-intro-scene {
  /* Size of the ring while the cards are dealt. */
  --start: 0.32;
  /* Every length in the ring comes from this. */
  --u: clamp(12rem, 29cqw, 62cqh);
  --radius: calc(var(--u) * 2.1);
  position: absolute;
  inset: 0;
}
@container (orientation: portrait) {
  .ring-intro-scene {
    --u: max(24rem, 46cqw);
    /* Smaller still in a narrow box, so the whole ring fits across it. */
    --start: min(0.22, tan(atan2(100cqw, 2300px)));
  }
  /* Portraits fade out at the sides, where a narrow box would cut them off. */
  .ring-intro-view {
    mask-image: linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent);
  }
}

.ring-intro-view {
  position: absolute;
  inset: 0;
}

/* Cards are dealt into a small tilted ring, then the ring grows past the camera.
   Base styles are the end state, keyframes only say "from". The second part waits for data-open. */
.ring-intro-stage {
  position: absolute;
  top: 52%;
  left: 50%;
  animation: ring-intro-dip 1.75s both;
}
.ring-intro-dive,
.ring-intro-tilt,
.ring-intro-ring,
.ring-intro-card {
  transform-style: preserve-3d;
}
/* The camera sits inside the ring, so cards swell as they come round to the edges. */
.ring-intro-dive {
  /* perspective() here, not the property, so the whole dive runs on the compositor. */
  transform: perspective(calc(var(--u) * 0.5));
  animation: ring-intro-dive 1.75s cubic-bezier(0.5, 0, 0.1, 1) both;
}
.ring-intro-tilt {
  transform: rotateX(calc(var(--my, 0) * -1.5deg)) rotateY(calc(var(--mx, 0) * 4deg));
  transition: transform 1.4s cubic-bezier(0.2, 0.7, 0.2, 1);
}
.ring-intro-ring {
  animation: ring-intro-spin 20s linear infinite;
}
.ring-intro-card {
  --delay: calc(0.5s + var(--i) * 0.12s);
  --w: calc(var(--u) * 0.7);
  --h: calc(var(--u) * 1.24);
  position: absolute;
  width: var(--w);
  height: var(--h);
  margin: calc(var(--h) / -2) 0 0 calc(var(--w) / -2);
  transform: rotateY(var(--angle)) translateZ(calc(var(--radius) * -1));
  /* Exactly a cubic ease-out. */
  animation: ring-intro-deal 0.82s var(--delay) cubic-bezier(0.333, 1, 0.667, 1) both;
}
.ring-intro-face {
  position: absolute;
  inset: 0;
  overflow: hidden;
  border-radius: calc(var(--u) * 0.05);
  backface-visibility: hidden;
  /* On the faces: opacity on the card would flatten its 3D. */
  animation:
    ring-intro-fade-in 0.33s var(--delay) linear both,
    ring-intro-grow 1.75s cubic-bezier(0.5, 0, 0.1, 1) both;
}
.ring-intro-back {
  transform: rotateY(180deg);
}
.ring-intro-face img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* Big at first, then it shrinks into its corner as the camera moves. */
.ring-intro-name {
  --left: clamp(1rem, 4cqw, 3.5rem);
  /* Long names get smaller letters, so they fit on one line. */
  --size: min(clamp(4rem, 9cqw, 9.375rem), (100cqw - 2 * var(--left)) / (var(--letters) * 0.42));
  /* tan(atan2()) divides one length by another: the size in the corner by the big one. */
  --shrunk: tan(atan2(1.5rem, var(--size)));
  position: absolute;
  top: 3.2cqh;
  left: var(--left);
  font: 400 var(--size) / 1.2 "Instrument Serif", Georgia, serif;
  letter-spacing: -0.03em;
  white-space: pre;
  transform-origin: 0 0;
  transition: scale 1.3s cubic-bezier(0.65, 0, 0.35, 1);
  pointer-events: none;
}
.ring-intro[data-open] .ring-intro-name {
  scale: var(--shrunk);
}
/* Each letter swings up out of its own slot. Only the top and bottom clip, as the letters sit tight. */
.ring-intro-slot {
  display: inline-block;
  clip-path: inset(0 -0.2em);
}
.ring-intro-slot > span {
  display: inline-block;
  transform-origin: 0 100%;
  animation: ring-intro-climb 1s calc(0.1s + var(--i) * 0.08s) cubic-bezier(0.22, 1, 0.36, 1) both;
}

.ring-intro-counter {
  position: absolute;
  right: 5cqw;
  bottom: clamp(1.25rem, 4cqw, 3rem);
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  font-weight: 500;
  pointer-events: none;
  transition: opacity 0.9s cubic-bezier(0.22, 1, 0.36, 1);
}
.ring-intro[data-open] .ring-intro-counter {
  opacity: 0;
}
.ring-intro-label {
  margin-bottom: 0.25rem;
  font-size: 0.75rem;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  white-space: pre;
  opacity: 0.6;
}
.ring-intro-count {
  display: flex;
  align-items: flex-end;
  font-size: clamp(4.5rem, 12cqw, 11.25rem);
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}
.ring-intro-mask {
  overflow: hidden;
}
/* Comes up from below, and leaves through the top. */
.ring-intro-odometer {
  display: flex;
  animation: ring-intro-rise 0.9s 0.2s cubic-bezier(0.22, 1, 0.36, 1) both;
  transition: translate 0.5s cubic-bezier(0.6, 0, 0.8, 0.4);
}
.ring-intro[data-open] .ring-intro-odometer {
  translate: 0 -100%;
}
.ring-intro-column {
  height: 1.1em;
  margin-right: -0.09em;
  overflow: hidden;
}
.ring-intro-column:last-child {
  margin-right: 0;
}
.ring-intro-column > span {
  display: flex;
  flex-direction: column;
  transition: transform 0.7s cubic-bezier(0.22, 1, 0.36, 1);
}
.ring-intro-percent {
  margin: 0 0 0.75em 0.6em;
  font-size: 0.22em;
}

@keyframes ring-intro-spin {
  to {
    transform: rotateY(360deg);
  }
}
@keyframes ring-intro-fade-in {
  from {
    opacity: 0;
  }
}
@keyframes ring-intro-rise {
  from {
    transform: translateY(100%);
  }
}
@keyframes ring-intro-climb {
  from {
    transform: translateY(105%) rotate(8deg);
  }
}
@keyframes ring-intro-deal {
  from {
    /* A hair inside the card before it, so it comes out from behind. */
    transform: rotateY(-180deg) translateZ(calc(var(--radius) * (var(--i) * 0.0033 - 1)));
  }
}
@keyframes ring-intro-grow {
  from {
    scale: 0.885;
  }
}
/* The ring sinks a little as the camera flies in, then comes back up. */
@keyframes ring-intro-dip {
  from {
    animation-timing-function: cubic-bezier(0.5, 0, 0.5, 1);
  }
  35% {
    transform: translateY(5cqh);
    animation-timing-function: cubic-bezier(0.4, 0, 0.1, 1);
  }
}
@keyframes ring-intro-dive {
  from {
    transform: perspective(calc(var(--u) * 4.35 * var(--start))) rotateZ(-20deg) rotateX(-22deg)
      scale3d(var(--start), var(--start), var(--start));
  }
  to {
    transform: perspective(calc(var(--u) * 0.5)) rotateZ(0deg) rotateX(0deg) scale3d(1, 1, 1);
  }
}

/* The name and the counter start at once; the cards wait for their pictures. */
.ring-intro:not([data-ready]) :is(.ring-intro-ring, .ring-intro-card),
.ring-intro:not([data-open]) :is(.ring-intro-stage, .ring-intro-dive),
.ring-intro[data-away] * {
  animation-play-state: paused;
}
.ring-intro:not([data-open]) .ring-intro-face {
  animation-play-state: running, paused;
}
.ring-intro:not([data-ready]) .ring-intro-face {
  animation-play-state: paused;
}

@media (prefers-reduced-motion: reduce) {
  .ring-intro * {
    animation: none !important;
    transition: none !important;
  }
  .ring-intro-counter {
    display: none;
  }
  .ring-intro .ring-intro-name {
    scale: var(--shrunk);
  }
  .ring-intro-tilt {
    transform: none;
  }
}
`;
