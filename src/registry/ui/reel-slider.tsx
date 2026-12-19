"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";

export type Reel = {
  title: string;
  image: string;
  // The part of the picture to keep in frame, as a CSS object-position.
  focus?: string;
};

// How fast a move settles, per second. About half a second from card to card.
const PACE = 9;
// Movement, in pixels, that turns a press into a drag.
const SLOP = 5;
// Seconds of the release speed a flick carries on for, and the most cards that can add.
const THROW = 0.15;
const MOST = 0.6;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
// Cards from the front one to card `i`, the short way round the loop.
const offsetOf = (i: number, at: number, count: number) => {
  const d = (((i - at) % count) + count) % count;
  return d > count / 2 ? d - count : d;
};

// Everything about a card follows from its distance `d` to the front: slid out, set back,
// turned to face the middle, blurred and faded. One number moves the whole reel.
function pose(d: number, count: number): CSSProperties {
  const far = Math.abs(d);
  const back = 1.6 * (1 - Math.exp(-0.83 * far));
  const turn = Math.sign(d) * -40 * (1 - Math.exp(-0.9 * far));
  // Gone by the third card out, or by the far side of a short loop, where it changes ends.
  const edge = clamp((Math.min(3, count / 2) - far) * 2, 0, 1);
  const opacity = (far < 1 ? 1 - 0.1 * far : 0.9 - 0.45 * (far - 1)) * edge;
  return {
    transform: `translate3d(calc(var(--w) * var(--gap) * ${d.toFixed(4)}), 0, calc(var(--w) * ${(-back).toFixed(4)})) rotateY(${turn.toFixed(3)}deg)`,
    filter: `blur(calc(var(--w) * ${(0.007 * far).toFixed(5)}))`,
    opacity: Math.max(opacity, 0).toFixed(3),
    visibility: opacity > 0 ? "visible" : "hidden",
    zIndex: Math.round(100 - far * 20),
  };
}

const dotOpacity = (d: number) => (0.3 + 0.7 * clamp(1 - Math.abs(d), 0, 1)).toFixed(3);

// A looping coverflow of tall portrait cards: the front one faces you, its neighbours
// slide out, turn toward it and soften. It fills its parent, which needs a height.
export function ReelSlider({
  reels,
  label = "Portrait reels",
  className = "",
}: {
  reels: Reel[];
  label?: string;
  className?: string;
}) {
  const rootRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const dotsRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const count = reels.length;

  // Motion runs outside React: the loop writes styles directly, and only while moving.
  useEffect(() => {
    const root = rootRef.current;
    const list = listRef.current;
    const dots = dotsRef.current;
    if (!root || !list || !dots || !count) return;
    const cards = [...list.children] as HTMLElement[];
    const marks = [...dots.children] as HTMLElement[];
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    // In cards, and unbounded: the loop only shows in offsetOf.
    let at = 0;
    let goal = 0;
    let speed = 0;
    let frame = 0;
    let before = 0;
    let drag: {
      id: number;
      x: number;
      from: number;
      perPx: number;
      moved: boolean;
      card: number;
      // Recent [time, at] samples, for the release speed.
      trail: [number, number][];
    } | null = null;

    const draw = () => {
      cards.forEach((card, i) => {
        const d = offsetOf(i, at, count);
        Object.assign(card.style, pose(d, count));
        marks[i].style.opacity = dotOpacity(d);
      });
    };

    const tick = (now: number) => {
      // A long gap (a hidden tab) should not make it jump.
      const dt = Math.min((now - (before || now)) / 1000, 0.05);
      before = now;
      // A critically damped spring: it keeps the speed it is given and settles without a bounce.
      const x = at - goal;
      const pull = speed + PACE * x;
      const fade = Math.exp(-PACE * dt);
      at = goal + (x + pull * dt) * fade;
      speed = (speed - PACE * pull * dt) * fade;
      const settled = reduced.matches || (Math.abs(at - goal) < 0.0005 && Math.abs(speed) < 0.005);
      if (settled) {
        at = goal;
        speed = 0;
      }
      draw();
      frame = settled ? 0 : requestAnimationFrame(tick);
    };

    const go = (to: number) => {
      goal = to;
      setActive(((to % count) + count) % count);
      if (frame) return;
      before = 0;
      frame = requestAnimationFrame(tick);
    };

    const onDown = (e: PointerEvent) => {
      const target = e.target as Element;
      if (e.button !== 0 || drag || target.closest("button")) return;
      // Pressing catches the reel, mid-move included.
      cancelAnimationFrame(frame);
      frame = speed = 0;
      const gap = Number(getComputedStyle(list).getPropertyValue("--gap"));
      drag = {
        id: e.pointerId,
        x: e.clientX,
        from: at,
        perPx: 1 / (list.offsetWidth * gap),
        moved: false,
        card: cards.findIndex((card) => card.contains(target)),
        trail: [[e.timeStamp, at]],
      };
    };

    const onMove = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      if (!drag.moved) {
        if (Math.abs(dx) < SLOP) return;
        drag.moved = true;
        // Start from here, so the reel does not jump by the slop.
        drag.x = e.clientX;
        // Keeps the drag going outside the box.
        root.setPointerCapture(e.pointerId);
        return;
      }
      at = drag.from - dx * drag.perPx;
      drag.trail.push([e.timeStamp, at]);
      draw();
    };

    const onUp = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      const { moved, card, trail } = drag;
      drag = null;
      if (!moved) {
        // A tap on a neighbour brings it to the front; anywhere else, finish the move it caught.
        const tapped = e.type === "pointerup" && card >= 0;
        go(tapped ? Math.round(at + offsetOf(card, at, count)) : goal);
        return;
      }
      // Where it was 80ms ago; holding still before letting go throws nothing.
      const [time, then] = trail.findLast(([t]) => e.timeStamp - t >= 80) ?? trail[0];
      const flick = ((at - then) / Math.max(e.timeStamp - time, 8)) * 1000;
      speed = clamp(flick, -8, 8);
      go(Math.round(at + clamp(flick * THROW, -MOST, MOST)));
    };

    const onClick = (e: MouseEvent) => {
      const by = (e.target as Element).closest<HTMLElement>("[data-by]")?.dataset.by;
      if (by) go(goal + Number(by));
    };

    const onKey = (e: KeyboardEvent) => {
      const by = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      // With a modifier it is the browser's: alt + left goes back a page.
      if (!by || drag || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      go(goal + by);
    };

    root.addEventListener("pointerdown", onDown);
    root.addEventListener("pointermove", onMove);
    // On the window: a press that has not moved is not captured, and may end outside.
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    root.addEventListener("click", onClick);
    root.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(frame);
      root.removeEventListener("pointerdown", onDown);
      root.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      root.removeEventListener("click", onClick);
      root.removeEventListener("keydown", onKey);
    };
  }, [count]);

  return (
    <section
      ref={rootRef}
      tabIndex={0}
      aria-roledescription="carousel"
      aria-label={label}
      className={cn(
        "relative size-full cursor-grab touch-pan-y overflow-hidden bg-[#0d0e11] bg-[radial-gradient(75%_65%_at_50%_42%,#2a2d34,#16181c_55%,#0d0e11)] font-sans text-white outline-none select-none [container-type:size] active:cursor-grabbing",
        "after:pointer-events-none after:absolute after:inset-1 after:z-10 after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-white/60",
        className,
      )}
    >
      {/* Every length comes from --w, the front card's width. Narrow boxes give the front card
          more of the width and tuck the neighbours in, so they still show at the sides. */}
      <div className="absolute inset-0 grid place-items-center [--gap:0.5] [--w:min(40cqh,30cqw,440px)] @max-2xl:[--gap:0.42] @max-2xl:[--w:min(40cqh,64cqw)]">
        <div className="relative aspect-7/12 w-(--w)">
          <ul ref={listRef} className="absolute inset-0 [perspective:calc(var(--w)*6)]">
            {reels.map((reel, i) => (
              <li
                key={i}
                aria-hidden={i !== active}
                className="absolute inset-0 overflow-hidden rounded-[calc(var(--w)*0.056)] bg-[#1c1e23] shadow-[0_calc(var(--w)*0.08)_calc(var(--w)*0.2)_rgb(0_0_0/0.45)] will-change-transform"
                style={pose(offsetOf(i, 0, count), count)}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- plain img keeps it framework-free */}
                <img
                  src={reel.image}
                  alt=""
                  draggable={false}
                  decoding="async"
                  className="size-full object-cover"
                  style={{ objectPosition: reel.focus }}
                />
                <p className="absolute inset-x-0 bottom-0 truncate bg-linear-to-t from-black/70 to-transparent px-[8%] pt-[18%] pb-[max(18px,calc(var(--w)*0.06))] text-center text-[max(13px,calc(var(--w)*0.048))] leading-[1.3] font-medium">
                  {reel.title}
                </p>
              </li>
            ))}
          </ul>
          <div
            ref={dotsRef}
            aria-hidden
            className="pointer-events-none absolute top-full left-1/2 mt-5 flex -translate-x-1/2 gap-1.5 @max-2xl:mt-2.5 rounded-full bg-[#26282e] px-2.5 py-1.5"
          >
            {reels.map((_, i) => (
              <span
                key={i}
                className="size-1.5 rounded-full bg-white"
                style={{ opacity: dotOpacity(offsetOf(i, 0, count)) }}
              />
            ))}
          </div>
        </div>
        {[-1, 1].map((by) => (
          <button
            key={by}
            type="button"
            data-by={by}
            aria-label={by < 0 ? "Previous portrait" : "Next portrait"}
            className={cn(
              "absolute top-1/2 grid size-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-white/10 text-white/80 transition-colors duration-200 hover:bg-white/20 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70",
              // Beside the reel, or under it where the cards need the width.
              "@max-2xl:top-[calc(50%+var(--w)*6/7+60px)]",
              by < 0
                ? "left-[max(16px,calc(50%-var(--w)*1.6-44px))] @max-2xl:left-[calc(50%-52px)]"
                : "right-[max(16px,calc(50%-var(--w)*1.6-44px))] @max-2xl:right-[calc(50%-52px)]",
            )}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="size-5" aria-hidden>
              <path d={by < 0 ? "m15 6-6 6 6 6" : "m9 6 6 6-6 6"} />
            </svg>
          </button>
        ))}
      </div>
      <p aria-live="polite" className="sr-only">
        {count > 0 && `${reels[active]?.title}, ${active + 1} of ${count}`}
      </p>
    </section>
  );
}
