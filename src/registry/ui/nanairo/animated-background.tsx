"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import styles from "./animated-background.module.css";

// Ordered so warm and cool portraits alternate around the ring.
const PORTRAITS = [
  "blue/kilua1",
  "orange/ace1",
  "green/greenery1",
  "red/mikasa1",
  "purple/robin1",
  "orange/sanji1",
  "blue/myst1",
  "white/luffy3",
  "red/madara1",
  "orange/girl-amber1",
  "blue/hells-paradise1",
  "orange/naruto1",
  "pink/shanks1",
  "green/zoro2",
  "red/luffy1",
];

const PETALS = Array.from({ length: 14 }, (_, i) => ({
  left: `${(i * 37) % 100}%`,
  width: `${6 + (i % 4) * 2}px`,
  animationDuration: `${22 + ((i * 5) % 17)}s`,
  // Negative, so the petals are already spread out on the first frame.
  animationDelay: `${-i * 4.3}s`,
}));

const SCRAMBLE = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+=";

// The cards, the sky and the clouds.
const TOTAL = PORTRAITS.length + 2;

// How fast the ring turns while the mouse is on a portrait, next to its usual speed.
const SLOW = 0.25;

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
    <span className={styles.odometer}>
      {[...String(shown).padStart(3, "0")].map((digit, i) => (
        <span key={i} className={styles.column}>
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

function Petals({ front = false }: { front?: boolean }) {
  return (
    <div className={cn(styles.layer, front ? styles.petalsFront : styles.petalsBack)}>
      {PETALS.filter((_, i) => i % 2 === Number(front)).map((petal) => (
        <span key={petal.left} className={styles.petal} style={petal} />
      ))}
    </div>
  );
}

// Decorative sunset sky with a ring of portraits. It opens on a blank page: each card slides out
// from behind the first and round to its slot while a counter follows the loading, then the camera dives
// into the ring. Fills its positioned parent. The page can wait for data-open (the dive starts) and
// data-landed (the intro is over).
export function AnimatedBackground() {
  const rootRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const mouseRef = useRef<{ x: number; y: number } | null>(null);
  const [loaded, setLoaded] = useState(0);
  const [late, setLate] = useState(false);
  const [dealt, setDealt] = useState(false);
  const [landed, setLanded] = useState(false);

  const done = late || loaded >= TOTAL;
  // The cards start once half the pictures are in, and the camera waits for all of them.
  const ready = done || loaded * 2 >= TOTAL;
  const open = done && dealt;

  useEffect(() => {
    let alive = true;
    let count = 0;
    // One that fails to load counts too, and after 8 seconds the rest are not waited for.
    const timer = setTimeout(() => setLate(true), 8000);
    for (const picture of rootRef.current!.querySelectorAll<HTMLImageElement>("[data-count]"))
      picture
        .decode()
        .catch(() => {})
        .then(() => alive && setLoaded(++count));
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, []);

  // A refresh would put the old scroll position back, with the intro out of sight.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const before = history.scrollRestoration;
    history.scrollRestoration = "manual";
    window.scrollTo({ top: 0, behavior: "instant" });
    return () => {
      history.scrollRestoration = before;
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
    const timer = setTimeout(() => setLanded(true), 2100);
    // On a timer and not on mouse events, as portraits also pass under a mouse that holds still.
    // All elements at that point, as the headline lies over the lower half of the ring.
    const watch = setInterval(() => {
      const mouse = mouseRef.current;
      const under = mouse ? document.elementsFromPoint(mouse.x, mouse.y) : [];
      goal = under.some((el) => el.closest(`.${styles.card}`)) ? SLOW : 1;
      if (pace !== goal && !frame) frame = requestAnimationFrame(step);
    }, 100);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      clearInterval(watch);
    };
  }, [open]);

  // Rest the scene once it has scrolled off screen.
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) =>
      rootRef.current?.toggleAttribute("data-away", !entry.isIntersecting),
    );
    observer.observe(rootRef.current!);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    // CSS transitions do the smoothing, so nothing runs while the mouse is still.
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mouseRef.current = { x: e.clientX, y: e.clientY };
      const root = rootRef.current;
      root?.style.setProperty("--mx", ((e.clientX / window.innerWidth) * 2 - 1).toFixed(3));
      root?.style.setProperty("--my", ((e.clientY / window.innerHeight) * 2 - 1).toFixed(3));
    };
    const onLeave = () => {
      mouseRef.current = null;
    };
    const page = document.documentElement;
    window.addEventListener("pointermove", onMove, { passive: true });
    page.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      page.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div
      ref={rootRef}
      aria-hidden
      data-ready={ready || undefined}
      data-open={open || undefined}
      data-landed={landed || undefined}
      className={styles.root}
    >
      <div className={cn(styles.layer, styles.sky)}>
        <Image src="/demo/nanairo/sky.webp" alt="" fill preload data-count sizes="110vw" className="object-cover" />
      </div>
      <Petals />
      <div className={styles.veil} />
      <div className={styles.view}>
        <div className={styles.stage}>
          <div className={styles.dive}>
            <div className={styles.tilt}>
              <div
                ref={ringRef}
                className={styles.ring}
                onAnimationEnd={(e) => {
                  // The last card itself, not the faces inside it.
                  if (e.target === e.currentTarget.lastElementChild) setDealt(true);
                }}
              >
                {PORTRAITS.map((name, i) => (
                  <div
                    key={name}
                    className={styles.card}
                    style={
                      {
                        // From the front (-180deg) round by the right.
                        "--angle": `${(i * 360) / PORTRAITS.length - 180}deg`,
                        "--i": i,
                      } as CSSProperties
                    }
                  >
                    {/* The second face is for the intro, which sees the ring from outside. */}
                    {[styles.face, cn(styles.face, styles.back)].map((face, side) => (
                      <div key={face} className={face}>
                        <Image
                          src={`/demo/nanairo/${name}.webp`}
                          alt=""
                          fill
                          loading="eager"
                          data-count={side === 0 || undefined}
                          sizes="(min-width: 768px) 30vw, 15rem"
                          className="object-cover"
                        />
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
      <Petals front />
      <div className={styles.clouds}>
        <div className={styles.cloudsSway}>
          <Image
            src="/demo/nanairo/clouds.webp"
            alt=""
            width={2200}
            height={820}
            loading="eager"
            data-count
            sizes="(orientation: portrait) max(150vw, 84rem), max(116vw, 60rem)"
            className="h-auto w-full max-w-none"
          />
        </div>
      </div>
      <div className={styles.counter}>
        <p className={styles.label}>
          <Scramble text="Loading portraits" />
        </p>
        <div className={styles.count}>
          <span className={styles.mask}>
            <Odometer value={done ? 100 : (loaded / TOTAL) * 100} />
          </span>
          <span className={styles.percent}>%</span>
        </div>
      </div>
    </div>
  );
}
