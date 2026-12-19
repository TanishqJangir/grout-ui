"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

const PETALS = Array.from({ length: 14 }, (_, i) => ({
  left: `${(i * 37) % 100}%`,
  width: `${6 + (i % 4) * 2}px`,
  animationDuration: `${22 + ((i * 5) % 17)}s`,
  // Negative, so the petals are already spread out on the first frame.
  animationDelay: `${-i * 4.3}s`,
}));

// The counter's columns: each strip rolls from its first digit to its last, ending on 100.
const DIGITS = ["01", "01234567890", "0123456789012345678901234567890"];

function Petals({ front = false }: { front?: boolean }) {
  return (
    <div className={`sky-layer ${front ? "sky-petals-front" : "sky-petals-back"}`}>
      {PETALS.filter((_, i) => i % 2 === Number(front)).map((petal) => (
        <span key={petal.left} className="sky-petal" style={petal} />
      ))}
    </div>
  );
}

// A sunset sky with a ring of portraits. It opens on a blank page: each card slides out from
// behind the first and round to its slot, then the camera dives into the ring. Fixed behind the page.
// Children stand between the sky and the ring.
export function Sky({
  portraits,
  sky,
  clouds,
  children,
}: {
  portraits: string[];
  sky: string;
  clouds: string;
  children?: ReactNode;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  // The intro waits for the images, but never longer than 4 seconds.
  useEffect(() => {
    const images = [...(rootRef.current?.querySelectorAll("img") ?? [])];
    const start = () => setReady(true);
    const timer = setTimeout(start, 4000);
    Promise.allSettled(images.map((image) => image.decode())).then(start);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    // CSS transitions do the smoothing, so nothing runs while the mouse is still.
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const root = rootRef.current;
      root?.style.setProperty("--mx", ((e.clientX / window.innerWidth) * 2 - 1).toFixed(3));
      root?.style.setProperty("--my", ((e.clientY / window.innerHeight) * 2 - 1).toFixed(3));
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  return (
    <div
      ref={rootRef}
      aria-hidden
      data-ready={ready || undefined}
      className="sky-root"
      style={{ "--count": portraits.length } as CSSProperties}
    >
      <style>{CSS}</style>
      <div className="sky-layer sky-sky">
        {/* eslint-disable-next-line @next/next/no-img-element -- plain img keeps it framework-free */}
        <img src={sky} alt="" />
      </div>
      <Petals />
      <div className="sky-veil" />
      {children}
      <div className="sky-stage">
        <div className="sky-dive">
          <div className="sky-tilt">
            <div className="sky-ring">
              {portraits.map((src, i) => (
                <div
                  key={src}
                  className="sky-card"
                  style={
                    {
                      // From the front (-180deg) round by the right.
                      "--angle": `${(i * 360) / portraits.length - 180}deg`,
                      "--i": i,
                    } as CSSProperties
                  }
                >
                  {/* The second face is for the intro, which sees the ring from outside. */}
                  {["sky-face", "sky-face sky-back"].map((face) => (
                    <div key={face} className={face}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- plain img keeps it framework-free */}
                      <img src={src} alt="" />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <Petals front />
      <div className="sky-clouds">
        <div className="sky-clouds-sway">
          {/* eslint-disable-next-line @next/next/no-img-element -- plain img keeps it framework-free */}
          <img src={clouds} alt="" />
        </div>
      </div>
      <div className="sky-counter">
        <p className="sky-label">Loading portraits</p>
        <div className="sky-digits">
          {DIGITS.map((strip, i) => (
            <span key={strip} className="sky-column">
              <span
                className="sky-strip"
                style={{ "--last": strip.length - 1, "--wait": i ? "0.1s" : "1s", "--time": i ? `${1 + i * 0.1}s` : "0.3s" } as CSSProperties}
              >
                {[...strip].map((digit, j) => (
                  <span key={j}>{digit}</span>
                ))}
              </span>
            </span>
          ))}
          <span className="sky-percent">%</span>
        </div>
      </div>
    </div>
  );
}

const CSS = `
.sky-root {
  /* Size of the ring while the cards are dealt. */
  --start: 0.32;
  /* When the first card shows, and when the last one has landed. */
  --deal: 0.7s;
  --dive: calc(var(--deal) + (var(--count) - 1) * 0.12s + 0.82s);
  --mx: 0;
  --my: 0;
  /* Every length in the ring comes from this. */
  --u: clamp(20rem, 29vw, 62vh);
  --radius: calc(var(--u) * 2);
  position: fixed;
  inset: 0;
  z-index: -10;
  overflow: hidden;
  pointer-events: none;
  background: #a9b9ec;
}

.sky-layer {
  position: absolute;
  inset: -4%;
}

.sky-sky,
.sky-petals-back,
.sky-petals-front,
.sky-tilt,
.sky-clouds {
  transition: transform 1.4s cubic-bezier(0.2, 0.7, 0.2, 1);
}

/* The nearer the layer, the further it moves against the pointer. */
.sky-sky {
  transform: translate(calc(var(--mx) * -8px), calc(var(--my) * -5px));
}
.sky-petals-back {
  transform: translate(calc(var(--mx) * -16px), calc(var(--my) * -10px));
}
.sky-petals-front {
  transform: translate(calc(var(--mx) * -34px), calc(var(--my) * -20px));
  animation: sky-fade-in 0.8s calc(var(--dive) - 0.3s) both;
}

/* The intro: cards are dealt into a small tilted ring on a blank page, the sky shows through,
   and the ring grows past the camera. Base styles are the end state, keyframes only say "from". */
.sky-veil {
  position: absolute;
  inset: 0;
  background: #f3f3f1;
  opacity: 0;
  animation: sky-fade-out 0.5s calc(var(--dive) - 0.35s) ease-in-out both;
}

.sky-sky img,
.sky-face img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.sky-clouds img {
  display: block;
  width: 100%;
  max-width: none;
  height: auto;
}

/* The camera sits inside the ring, so cards swell as they come round to the edges. */
.sky-stage {
  position: absolute;
  top: 42%;
  left: 50%;
  animation: sky-dip 1.75s var(--dive) both;
}
.sky-dive,
.sky-tilt,
.sky-ring,
.sky-card {
  transform-style: preserve-3d;
}
.sky-dive {
  /* perspective() here, not the property, so the whole dive runs on the compositor. */
  transform: perspective(calc(var(--u) * 0.5));
  animation: sky-dive 1.75s var(--dive) cubic-bezier(0.5, 0, 0.1, 1) both;
}
.sky-tilt {
  transform: rotateX(calc(var(--my) * -1.5deg)) rotateY(calc(var(--mx) * 4deg));
}
.sky-ring {
  /* Turns at half speed while the cards are dealt, then picks up during the dive. */
  animation:
    sky-spin-up calc(var(--dive) + 1.8s) both,
    sky-spin 20s calc(var(--dive) + 1.8s) linear infinite;
}
.sky-card {
  --delay: calc(var(--deal) + var(--i) * 0.12s);
  --w: calc(var(--u) * 0.7);
  --h: calc(var(--u) * 1.24);
  position: absolute;
  width: var(--w);
  height: var(--h);
  margin: calc(var(--h) / -2) 0 0 calc(var(--w) / -2);
  transform: rotateY(var(--angle)) translateZ(calc(var(--radius) * -1));
  /* Exactly a cubic ease-out. */
  animation: sky-deal 0.82s var(--delay) cubic-bezier(0.333, 1, 0.667, 1) both;
}
.sky-face {
  position: absolute;
  inset: 0;
  overflow: hidden;
  border-radius: calc(var(--u) * 0.05);
  backface-visibility: hidden;
  /* On the faces: opacity on the card would flatten its 3D. */
  animation:
    sky-fade-in 0.33s var(--delay) linear both,
    sky-grow 1.75s var(--dive) cubic-bezier(0.5, 0, 0.1, 1) both;
}
.sky-back {
  transform: rotateY(180deg);
}

.sky-counter {
  position: absolute;
  right: clamp(1.25rem, 5vw, 4.75rem);
  bottom: clamp(1.25rem, 4vw, 3rem);
  color: #111;
  font-family: var(--font-geist-mono), monospace;
  text-align: right;
  opacity: 0;
  animation: sky-fade-out 0.4s calc(var(--dive) - 0.1s) ease-in-out both;
}
.sky-label {
  font-size: 0.6875rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  opacity: 0.6;
}
.sky-digits {
  display: flex;
  align-items: flex-end;
  justify-content: flex-end;
  font-size: clamp(5rem, 11vw, 10.5rem);
  line-height: 1;
  letter-spacing: -0.04em;
}
.sky-column {
  height: 1em;
  overflow: hidden;
}
.sky-strip {
  display: flex;
  flex-direction: column;
  transform: translateY(calc(var(--last) * -1em));
  animation: sky-roll var(--time) var(--wait) cubic-bezier(0.5, 0, 0.2, 1) both;
}
.sky-percent {
  margin: 0 0 0.35em 0.5em;
  font-size: 0.25em;
}

.sky-clouds {
  position: absolute;
  bottom: 0;
  left: 50%;
  width: max(116vw, 60rem);
  transform: translate(calc(-50% + var(--mx) * -26px), calc(30% + var(--my) * -12px));
}
.sky-clouds-sway {
  animation:
    sky-rise 1.8s calc(var(--dive) - 0.3s) cubic-bezier(0.2, 0.7, 0.2, 1) both,
    sky-sway 26s ease-in-out infinite alternate;
}

@media (orientation: portrait) {
  .sky-root {
    --u: max(24rem, 46vw);
    --start: 0.22;
  }
  .sky-clouds {
    width: max(150vw, 84rem);
  }
}

.sky-petal {
  position: absolute;
  top: 0;
  aspect-ratio: 3 / 2;
  border-radius: 80% 0;
  background: #ef3b2d;
  animation: sky-drift linear infinite;
}
.sky-petal:nth-child(even) {
  background: #ffc81a;
}

@keyframes sky-spin-up {
  from {
    transform: rotateY(0deg);
    animation-timing-function: linear;
  }
  /* 64% is the start of the dive; the curve leaves at 9deg/s and arrives at 18deg/s. */
  64% {
    transform: rotateY(28.8deg);
    animation-timing-function: cubic-bezier(0.333, 0.222, 0.667, 0.556);
  }
  to {
    transform: rotateY(53.1deg);
  }
}
@keyframes sky-spin {
  from {
    transform: rotateY(53.1deg);
  }
  to {
    transform: rotateY(413.1deg);
  }
}
@keyframes sky-fade-in {
  from {
    opacity: 0;
  }
}
@keyframes sky-fade-out {
  from {
    opacity: 1;
  }
}
@keyframes sky-roll {
  from {
    transform: none;
  }
}
@keyframes sky-deal {
  from {
    /* A hair inside the card before it, so it comes out from behind. */
    transform: rotateY(-180deg) translateZ(calc(var(--radius) * (var(--i) * 0.0033 - 1)));
  }
}
@keyframes sky-grow {
  from {
    scale: 0.885;
  }
}
/* The ring starts centred and sinks a little as the camera flies in. */
@keyframes sky-dip {
  from {
    transform: translateY(8vh);
    animation-timing-function: cubic-bezier(0.5, 0, 0.5, 1);
  }
  35% {
    transform: translateY(13vh);
    animation-timing-function: cubic-bezier(0.4, 0, 0.1, 1);
  }
  to {
    transform: none;
  }
}
@keyframes sky-dive {
  from {
    transform: perspective(calc(var(--u) * 4.35 * var(--start))) rotateZ(-20deg) rotateX(-22deg)
      scale3d(var(--start), var(--start), var(--start));
  }
  to {
    transform: perspective(calc(var(--u) * 0.5)) rotateZ(0deg) rotateX(0deg) scale3d(1, 1, 1);
  }
}
@keyframes sky-rise {
  from {
    opacity: 0;
    transform: translateY(60%);
  }
}
/* translate, so it adds to the entrance's transform. */
@keyframes sky-sway {
  from {
    translate: -1.2% 0;
  }
  to {
    translate: 1.2% 1.5%;
  }
}
@keyframes sky-drift {
  from {
    transform: translate(-12vw, -10vh) rotate(0deg) rotateX(0deg);
  }
  50% {
    transform: translate(6vw, 50vh) rotate(200deg) rotateX(260deg);
  }
  to {
    transform: translate(16vw, 112vh) rotate(420deg) rotateX(540deg);
  }
}

.sky-root:not([data-ready]) * {
  animation-play-state: paused;
}

@media (prefers-reduced-motion: reduce) {
  .sky-root * {
    animation: none;
    transition: none;
  }
  .sky-sky,
  .sky-tilt {
    transform: none;
  }
  .sky-clouds {
    transform: translate(-50%, 30%);
  }
  .sky-petals-back,
  .sky-petals-front {
    display: none;
  }
}
`;
