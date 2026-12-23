"use client";

import { useEffect, useRef, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import styles from "./deal-wheel.module.css";

export type WheelCard = {
  image: string;
  title: string;
  note: string;
  // The colour of the ring around the card under the cursor.
  tint: string;
};

// Seconds the deal and the lift take.
const DEAL = 2.6;
const LIFT = 1.9;
// How far from the top a card is still drawn, in degrees.
const EDGE = 105;
const CARD_SCALE = 128 / 270;

const clamp = (n: number) => Math.min(Math.max(n, 0), 1);
const span = (n: number, from: number, to: number) => clamp((n - from) / (to - from));
const wrap = (deg: number) => ((((deg + 180) % 360) + 360) % 360) - 180;

// cubic-bezier(.5, 0, .15, 1): finds the curve's point at time x by halving.
function liftEase(x: number) {
  const at = (t: number, a: number, b: number) =>
    3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
  let low = 0;
  let high = 1;
  for (let i = 0; i < 18; i++) {
    const mid = (low + high) / 2;
    if (at(mid, 0.5, 0.15) < x) low = mid;
    else high = mid;
  }
  return at(low, 0, 1);
}

// Cards fan out from the top to both sides at once, turning face up on the way, as their pictures
// load. Then the fan lifts into a big tilted wheel that drifts on its own and can be dragged, flicked or stepped through.
// Fills its parent, which needs a size, and may draw outside it.
export function DealWheel({
  cards,
  label = "Cards",
  back,
  radius = 1010,
  drift = 7,
  tip = 12,
  skip = false,
  onDeal,
  onLift,
  onPick,
}: {
  cards: WheelCard[];
  label?: string;
  back?: ReactNode;
  radius?: number;
  drift?: number;
  tip?: number;
  skip?: boolean;
  onDeal?: (progress: number) => void;
  onLift?: () => void;
  onPick?: (index: number) => void;
}) {
  const viewRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  // Read by the loop, so a changed prop never restarts it.
  const live = useRef({ radius, drift, tip, skip, onDeal, onLift });
  useEffect(() => {
    live.current = { radius, drift, tip, skip, onDeal, onLift };
  });
  // Where the wheel is heading, in degrees. Set by the keyboard as well as by the loop.
  const target = useRef(0);
  const angles = useRef<number[]>([]);

  useEffect(() => {
    const view = viewRef.current!;
    const stage = stageRef.current!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

    // The deal follows the pictures. One that fails counts too, and after 8 seconds none are waited for.
    let alive = true;
    let loaded = 0;
    let late = false;
    const timer = setTimeout(() => (late = true), 8000);
    const pictures = [...view.querySelectorAll("img")];
    for (const picture of pictures)
      picture
        .decode()
        .catch(() => {})
        .then(() => alive && loaded++);

    let width = 0;
    let height = 0;
    const resize = new ResizeObserver(() => {
      width = view.clientWidth;
      height = view.clientHeight;
    });
    resize.observe(view);

    let deal = 0;
    let lift = 0;
    let lifting = false;
    let spin = target.current;
    let velocity = 0;
    let slow = 1;
    let size = 1;
    let shownRadius = live.current.radius;
    let shownTip = live.current.tip;
    const homes: number[] = [];
    let stop = 0;

    function draw(dt: number) {
      const now = live.current;
      const done = still || now.skip;
      const list = stage.children as HTMLCollectionOf<HTMLElement>;

      if (deal < 1) {
        const ready = late || pictures.length === 0 ? 1 : loaded / pictures.length;
        // Slows down as it catches up with the pictures, so a slow network never makes it stutter.
        const room = clamp((ready * 1.1 - deal) * 10);
        deal = done ? 1 : Math.min(deal + (dt / DEAL) * room, 1);
        now.onDeal?.(deal);
      } else if (!lifting) {
        lifting = true;
        now.onLift?.();
      } else if (lift < 1) lift = done ? 1 : Math.min(lift + dt / LIFT, 1);
      const up = liftEase(lift);

      const ease = 1 - Math.exp(-dt * 6);
      shownRadius += (now.radius - shownRadius) * ease;
      shownTip += (now.tip - shownTip) * ease;

      const busy = view.matches(":has(a:hover, a:focus-visible)");
      slow += ((busy ? 0.12 : 1) - slow) * ease;
      if (!drag) {
        if (!still) target.current -= now.drift * up * slow * dt;
        target.current += velocity * dt;
        velocity *= Math.exp(-dt * 3.2);
      }
      spin += (target.current - spin) * (still ? 1 : 1 - Math.exp(-dt * 9));

      // Both ends of the lift keep the top card in the same place, whatever the radius.
      const from = shownRadius * (580 / 1010);
      const r = from + (shownRadius - from) * up;
      const pivot = r - 80 - 116 * up;
      const grow = CARD_SCALE * (1 + 0.35 * up);
      size = Math.max(0.4, Math.min(height / 760, width / 1250)) * (1 + 0.14 * up);
      stage.style.transform = `translateY(${60 - 10 * up}px) rotateX(${shownTip * up}deg) scale(${size})`;

      let top = 0;
      for (let i = 0; i < list.length; i++) {
        const home = wrap((i * 360) / list.length);
        homes[i] = homes[i] === undefined ? home : homes[i] + wrap(home - homes[i]) * ease;
        const angle = wrap(homes[i] - 28 * up + spin);
        angles.current[i] = angle;
        const away = Math.abs(angle);
        if (away < Math.abs(angles.current[top])) top = i;
        const card = list[i];
        const order = Math.min(away, 100) / 100;
        const p = 1 - (1 - span(deal, order * 0.6, order * 0.6 + 0.4)) ** 3;
        const hidden = away >= EDGE || p === 0;
        const shown = hidden ? "hidden" : "visible";
        if (card.style.visibility !== shown) card.style.visibility = shown;
        if (hidden) continue;
        card.style.transform =
          `translate3d(0,${pivot.toFixed(2)}px,${(-away / 2).toFixed(2)}px) ` +
          `rotateZ(${(angle * p).toFixed(3)}deg) ` +
          `translate3d(0,${(-r * p + (1 - p) * 140).toFixed(2)}px,0) ` +
          `rotateY(${((1 - p) * 180).toFixed(2)}deg) scale(${(grow * (0.7 + 0.3 * p)).toFixed(4)})`;
      }
      // The Tab key's one stop is the card on top, as the first one may have turned out of view.
      if (top !== stop && !stage.contains(document.activeElement)) {
        for (const card of list) card.tabIndex = card === list[top] ? 0 : -1;
        stop = top;
      }
    }

    // Starts once a good part of it is on screen, and rests while none of it is.
    let started = false;
    let frame = 0;
    let before = 0;
    const step = (now: number) => {
      draw(Math.min((now - before) / 1000, 0.05));
      before = now;
      frame = requestAnimationFrame(step);
    };
    const seen = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      started ||= entry.intersectionRatio >= 0.3;
      if (!entry.isIntersecting || !started) return;
      before = performance.now();
      frame = requestAnimationFrame(step);
    }, { threshold: [0, 0.3] });
    seen.observe(view);

    // A pixel under the pointer is a pixel on the rim.
    const degrees = (px: number) => (px / (shownRadius * size)) * (180 / Math.PI);
    let drag: { x: number; at: number; moved: number } | null = null;
    let dragged = false;

    function down(e: PointerEvent) {
      if (e.button !== 0) return;
      drag = { x: e.clientX, at: e.timeStamp, moved: 0 };
      dragged = false;
      velocity = 0;
    }
    function move(e: PointerEvent) {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      const dt = Math.max(e.timeStamp - drag.at, 1) / 1000;
      drag = { x: e.clientX, at: e.timeStamp, moved: drag.moved + Math.abs(dx) };
      // Captured late, so a plain click still lands on its card.
      if (!dragged && drag.moved > 6) {
        dragged = true;
        view.setPointerCapture(e.pointerId);
      }
      target.current += degrees(dx);
      velocity += (degrees(dx) / dt - velocity) * 0.4;
    }
    function release(e: PointerEvent) {
      if (!drag) return;
      // Held still before letting go: no flick.
      if (e.timeStamp - drag.at > 80) velocity = 0;
      velocity = Math.max(-240, Math.min(240, velocity));
      drag = null;
    }
    function click(e: MouseEvent) {
      if (dragged) e.preventDefault();
      dragged = false;
    }
    // Sideways scrolling turns the wheel, up and down still scrolls the page.
    function scroll(e: WheelEvent) {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      target.current -= degrees(e.deltaX);
    }
    view.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    view.addEventListener("click", click, true);
    view.addEventListener("wheel", scroll, { passive: false });

    return () => {
      alive = false;
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      resize.disconnect();
      seen.disconnect();
      view.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
      view.removeEventListener("click", click, true);
      view.removeEventListener("wheel", scroll);
    };
  }, []);

  // One stop for the Tab key. The arrows walk along the cards from there.
  function onKeyDown(e: KeyboardEvent) {
    const by = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    const list = [...stageRef.current!.children] as HTMLElement[];
    const at = list.indexOf(document.activeElement as HTMLElement);
    if (!by || at < 0) return;
    e.preventDefault();
    const next = (at + by + list.length) % list.length;
    list[at].tabIndex = -1;
    list[next].tabIndex = 0;
    // Hidden cards cannot take focus, and the next one may be past the edge.
    list[next].style.visibility = "visible";
    list[next].focus({ preventScroll: true });
  }

  return (
    <div ref={viewRef} role="group" aria-label={label} className={styles.view} onKeyDown={onKeyDown}>
      <div ref={stageRef} className={styles.stage}>
        {cards.map((card, i) => (
          <button
            key={card.image}
            type="button"
            onClick={() => onPick?.(i)}
            tabIndex={i === 0 ? 0 : -1}
            aria-label={`${card.title}, ${card.note}`}
            className={styles.card}
            style={{ "--tint": card.tint, visibility: "hidden" } as CSSProperties}
            onFocus={(e) => {
              // Turned to the top for the keyboard only: a click must not move the card away.
              if (e.currentTarget.matches(":focus-visible")) target.current -= angles.current[i] ?? 0;
            }}
          >
            <span className={styles.front}>
              {/* eslint-disable-next-line @next/next/no-img-element -- decoded before it is dealt */}
              <img src={card.image} alt="" width={396} height={704} />
              <span className={styles.plate}>
                <small>{card.note}</small>
                <b>{card.title}</b>
              </span>
            </span>
            <span aria-hidden className={styles.back}>
              {back}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
