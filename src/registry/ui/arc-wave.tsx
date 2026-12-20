"use client";

import { useEffect, useMemo, useRef, type CSSProperties } from "react";
import { cn } from "@/lib/utils";

export type ArcWavePerson = {
  id: string;
  name: string;
  role: string;
  image: string;
};

// Places round the drum. Fewer people repeat to fill it; more of them wait behind the
// camera for their turn, so the drum keeps its curve however many there are.
const PLACES = 20;
const STEP = 360 / PLACES;
// Centre to centre along the drum, in card widths.
const PITCH = 1.0414;
// The drum's radius, in card widths.
const RADIUS = (PITCH * PLACES) / (2 * Math.PI);
const DEG = 180 / Math.PI;

// Degrees and seconds. Positive turns the drum to the right.
const DRIFT_EASE = 0.22;
const TOP_SPEED = 140;
// Time constant of the wheel and the keys: they travel speed × GLIDE before they stop.
const GLIDE = 0.41;
// A throw this slow is over: the card under the mouse lights up.
const CATCH = 8;
const SHADE_EASE = 0.15;
// Movement, in pixels, that turns a press into a drag.
const SLOP = 4;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
// The same place on a loop `around` degrees long, measured from its middle.
const wrap = (deg: number, around: number) => ((((deg + around / 2) % around) + around) % around) - around / 2;
// Cards dim as they turn away from the middle.
const shadeAt = (deg: number) => Math.max(0, 1 - 0.0085 * Math.abs(deg));
// Beyond this a card is beside or behind the camera.
const inView = (deg: number) => Math.abs(deg) < 75;
// Cards further off than this are waiting for a place, and their images are not loaded yet.
const onDrum = (deg: number) => Math.abs(deg) <= 180;
// Out from the drum's axis to its inner wall, `deg` round from the far side, facing in.
// Posed card by card: a turning parent would sit behind a close camera, and Chrome then
// ignores the pointer on everything inside it.
const pose = (deg: number) =>
  `translateZ(var(--r)) rotateY(${(-deg).toFixed(4)}deg) translateZ(calc(var(--r) * -1))`;

// People on the inside of a slowly turning drum, seen from just behind its axis, so
// the cards grow and lean in towards the edges. It fills its parent, which needs a height.
export function ArcWave({
  people,
  speed: idleSpeed = 2.7,
  glide = 0.41,
  maxSpeed = 140,
  label = "Our team",
  className = "",
}: {
  people: ArcWavePerson[];
  speed?: number;
  glide?: number;
  maxSpeed?: number;
  label?: string;
  className?: string;
}) {
  const rootRef = useRef<HTMLElement>(null);
  const drumRef = useRef<HTMLUListElement>(null);
  const cards = useMemo(
    () =>
      people.length
        ? Array.from({ length: Math.ceil(PLACES / people.length) }, () => people).flat()
        : [],
    [people],
  );
  const count = cards.length;
  const around = count * STEP;

  // Read by the loop, so that changing one does not send the drum back to its start.
  const motion = useRef({ idleSpeed, glide, maxSpeed });
  useEffect(() => {
    motion.current = { idleSpeed, glide, maxSpeed };
  }, [idleSpeed, glide, maxSpeed]);

  // Motion runs outside React: the loop writes styles directly.
  useEffect(() => {
    const root = rootRef.current;
    const drum = drumRef.current;
    if (!root || !drum || !count) return;
    const items = [...drum.children] as HTMLElement[];
    const images = items.map((item) => item.querySelector("img")!);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    let turn = 0;
    let speed = 0;
    // Let go of and still spinning, which lasts as long as `glide` says.
    let thrown = false;
    let drift = reduced.matches ? 0 : -motion.current.idleSpeed;
    let hovered: HTMLElement | null = null;
    let focused = false;
    let shown: HTMLElement | null = null;
    // Where the mouse rests, to find the card under it once a throw has settled.
    let mouse: { x: number; y: number } | null = null;
    let drag: {
      id: number;
      x: number;
      from: number;
      moved: boolean;
      card: HTMLElement | null;
      // Recent [time, turn] samples, for the release speed.
      trail: [number, number][];
    } | null = null;
    const shades = items.map((_, i) => shadeAt(wrap(i * STEP, around)));
    let degPerPx = 0;
    let frame = 0;
    let before = 0;

    const cardOf = (target: Element | null) =>
      root.contains(target) ? (target!.closest<HTMLElement>("[data-card]") ?? null) : null;
    const cardAt = (x: number, y: number) => cardOf(document.elementFromPoint(x, y));

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      // A long gap (a hidden tab) should not make it jump.
      const dt = Math.min((now - (before || now)) / 1000, 0.05);
      before = now;

      if (!drag) {
        const stopped = hovered || focused || reduced.matches;
        drift += ((stopped ? 0 : -motion.current.idleSpeed) - drift) * (1 - Math.exp(-dt / DRIFT_EASE));
        const coast = thrown ? motion.current.glide : GLIDE;
        const fade = Math.exp(-dt / coast);
        turn += speed * coast * (1 - fade) + drift * dt;
        speed *= fade;
        if (thrown && Math.abs(speed) < CATCH) {
          thrown = false;
          if (mouse) hovered = cardAt(mouse.x, mouse.y);
        }
        if (speed && Math.abs(speed) < 1) {
          speed = 0;
          if (mouse) hovered = cardAt(mouse.x, mouse.y);
        }
      }

      const middle = items[((Math.round(-turn / STEP) % count) + count) % count];
      const active = drag || thrown ? null : (hovered ?? (focused ? middle : null));
      if (active !== shown) {
        shown?.removeAttribute("data-active");
        active?.setAttribute("data-active", "");
        shown = active;
      }
      const ease = reduced.matches ? 1 : 1 - Math.exp(-dt / SHADE_EASE);
      items.forEach((item, i) => {
        const angle = wrap(i * STEP + turn, around);
        shades[i] += ((item === active ? 1 : shadeAt(angle)) - shades[i]) * ease;
        item.style.display = onDrum(angle) ? "" : "none";
        if (!onDrum(angle)) return;
        if (images[i].loading === "lazy") images[i].loading = "eager";
        item.style.transform = pose(angle);
        item.style.visibility = inView(angle) ? "visible" : "hidden";
        item.style.opacity = shades[i].toFixed(3);
      });
    };

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 || drag) return;
      // Pressing catches the drum at once, mid-throw included.
      speed = drift = 0;
      thrown = false;
      const card = cardOf(e.target as Element);
      drag = { id: e.pointerId, x: e.clientX, from: turn, moved: false, card: card === hovered ? null : card, trail: [[e.timeStamp, turn]] };
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "mouse") mouse = { x: e.clientX, y: e.clientY };
      if (!drag) {
        if (e.pointerType === "mouse") hovered = cardOf(e.target as Element);
        return;
      }
      if (e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      if (!drag.moved) {
        if (Math.abs(dx) < SLOP) return;
        drag.moved = true;
        // Keeps the drag going outside the box.
        root.setPointerCapture(e.pointerId);
      }
      turn = drag.from + dx * degPerPx;
      drag.trail.push([e.timeStamp, turn]);
    };

    const onUp = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      const { moved, trail, card } = drag;
      drag = null;
      // A tap picks a card, and a second tap lets it go; a swipe picks nothing.
      if (e.pointerType === "mouse") hovered = cardAt(e.clientX, e.clientY);
      else hovered = moved || e.type === "pointercancel" ? null : card;
      if (reduced.matches) return;
      // Where it was 90ms ago; holding still before letting go leaves it where it is.
      const [time, then] = trail.findLast(([t]) => e.timeStamp - t >= 90) ?? trail[0];
      const { glide, maxSpeed } = motion.current;
      if (glide <= 0) return;
      speed = clamp(((turn - then) / Math.max(e.timeStamp - time, 8)) * 1000, -maxSpeed, maxSpeed);
      thrown = Math.abs(speed) >= CATCH;
    };

    const onLeave = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mouse = null;
      if (!drag) hovered = null;
    };

    const onWheel = (e: WheelEvent) => {
      // Ctrl + wheel is the browser's zoom.
      if (e.ctrlKey || drag) return;
      const sideways = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      // A sideways swipe would go back a page. An up or down one still scrolls the page.
      if (sideways) e.preventDefault();
      const px = (sideways ? e.deltaX : e.deltaY) * (e.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 : 1);
      if (reduced.matches) turn -= px * degPerPx;
      else {
        // A fast throw is not braked by the wheel's own limit.
        const limit = Math.max(TOP_SPEED, Math.abs(speed));
        speed = clamp(speed - (px * degPerPx) / (thrown ? motion.current.glide : GLIDE), -limit, limit);
      }
    };

    const onFocus = () => (focused = root.matches(":focus-visible"));
    const onBlur = () => (focused = false);
    const onKey = (e: KeyboardEvent) => {
      const by = e.key === "ArrowRight" ? -1 : e.key === "ArrowLeft" ? 1 : 0;
      if (!by || drag) return;
      e.preventDefault();
      focused = true;
      hovered = mouse = null;
      drift = 0;
      // A key catches a throw, as a press does.
      if (thrown) speed = 0;
      thrown = false;
      // Just the speed that glides to a stop with the next card in the middle.
      const goal = (Math.round((turn + speed * GLIDE) / STEP) + by) * STEP;
      if (reduced.matches) turn = goal;
      else speed = (goal - turn) / GLIDE;
    };

    const sized = new ResizeObserver(() => {
      const radius = drum.offsetWidth * RADIUS;
      degPerPx = radius ? DEG / radius : 0;
    });
    sized.observe(drum);

    // Runs only while on screen.
    const seen = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      before = 0;
      if (entry.isIntersecting) frame = requestAnimationFrame(tick);
    });
    seen.observe(root);

    root.addEventListener("pointerdown", onDown);
    root.addEventListener("pointermove", onMove);
    // On the window: a press that has not moved is not captured, and may end outside.
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    root.addEventListener("pointerleave", onLeave);
    root.addEventListener("wheel", onWheel, { passive: false });
    root.addEventListener("focus", onFocus);
    root.addEventListener("blur", onBlur);
    root.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(frame);
      sized.disconnect();
      seen.disconnect();
      shown?.removeAttribute("data-active");
      root.removeEventListener("pointerdown", onDown);
      root.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      root.removeEventListener("pointerleave", onLeave);
      root.removeEventListener("wheel", onWheel);
      root.removeEventListener("focus", onFocus);
      root.removeEventListener("blur", onBlur);
      root.removeEventListener("keydown", onKey);
    };
  }, [count, around]);

  return (
    <section
      ref={rootRef}
      tabIndex={0}
      aria-roledescription="carousel"
      aria-label={label}
      className={cn(
        "relative size-full cursor-grab touch-pan-y overflow-hidden font-sans outline-none select-none [container-type:size] active:cursor-grabbing",
        "after:pointer-events-none after:absolute after:inset-1 after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-foreground/60",
        className,
      )}
    >
      {/* Every length comes from --w, the card width. --lens is the camera's distance to the
          front card, in radii; narrow boxes bring it closer, so the few cards in sight still bow. */}
      <div
        className="absolute inset-0 grid place-items-center [--lens:1.1245] [--r:calc(var(--w)*var(--radius))] [--w:min(48.26cqh,max(30.16cqw,min(60cqw,300px)))] @max-2xl:[--lens:0.76]"
        style={{ "--radius": RADIUS } as CSSProperties}
      >
        <ul
          ref={drumRef}
          className="relative aspect-[0.7033] w-(--w) [perspective:calc(var(--r)*var(--lens))]"
        >
          {cards.map((person, i) => {
            const angle = wrap(i * STEP, around);
            return (
              <li
                key={i}
                data-card
                // The repeats are there for the eye only.
                aria-hidden={i >= people.length || undefined}
                className="group absolute inset-0 overflow-hidden text-white"
                style={{
                  transform: pose(angle),
                  opacity: shadeAt(angle).toFixed(3),
                  visibility: inView(angle) ? "visible" : "hidden",
                  display: onDrum(angle) ? undefined : "none",
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- plain img keeps it framework-free */}
                <img
                  src={person.image}
                  alt=""
                  loading={onDrum(angle) ? "eager" : "lazy"}
                  draggable={false}
                  decoding="async"
                  className="size-full bg-muted object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/80 via-black/45 to-transparent px-[max(12px,calc(var(--w)*0.049))] pt-[25%] pb-[max(12px,calc(var(--w)*0.045))] opacity-0 transition-opacity duration-300 group-data-active:opacity-100">
                  <p className="text-[max(15px,calc(var(--w)*0.041))] leading-[1.3] font-semibold tracking-[-0.01em]">
                    {person.name}
                  </p>
                  <p className="mt-[0.2em] text-[max(12px,calc(var(--w)*0.031))] leading-[1.35] text-white/75">
                    {person.role}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
