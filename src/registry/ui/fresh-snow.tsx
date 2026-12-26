"use client";

import { useEffect, useRef, type ComponentProps, type ReactNode } from "react";

// A plain dark page where snow falls and gathers: on the ground, and on top of each SnowCatcher inside.
// The cursor sweeps the ground clear, and rolls the snow on a SnowCatcher into balls. Two stacked balls make a small
// snowman, three a tall one, and a fourth brings it down.
export function FreshSnow({ className = "min-h-dvh", children }: { className?: string; children?: ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLCanvasElement>(null);
  const frontRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => mountSnow(rootRef.current!, backRef.current!, frontRef.current!), []);

  return (
    <div
      ref={rootRef}
      style={{ backgroundColor: "#15171c", touchAction: "pan-y" }}
      className={`relative isolate w-full overflow-clip ${className}`}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        {/* Sticky, so that on a long page the canvas never needs more pixels than the window. */}
        <canvas ref={backRef} className="sticky top-0 block h-full max-h-dvh w-full" />
      </div>
      {children}
      {/* The snow that lies on things is in front of them. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10">
        <canvas ref={frontRef} className="sticky top-0 block h-full max-h-dvh w-full" />
      </div>
    </div>
  );
}

// A box that snow gathers on, inside FreshSnow. Snow falls past every other box.
// Nothing in it can be selected, so playing with the snow never marks its text.
export function SnowCatcher({ className = "", ...props }: ComponentProps<"div">) {
  return <div {...props} className={`select-none ${className}`} data-snow-catcher="" />;
}

const CELL = 3; // px between two heights of a layer
const REACH = 15; // px around the cursor that move snow
const BIGGEST = 44; // px, the radius at which a snowball falls apart under its own weight
const STICKS = 11; // px of snow, as an area, that a ball takes up for each px it rolls
const SCOOP = 22; // px around the cursor that one handful takes
const GRAVITY = 1400;

// Snow lying on something: its height above every CELL px of the top edge.
type Layer = { x: number; y: number; width: number; round: number; deep: number; snow: Float32Array; bank: boolean; dx: number; dy: number };
// Snow in the air or rolling: crumbs and balls.
type Lump = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  turn: number;
  still: number; // seconds at rest
  even: number; // 0 for a rough handful, 1 once it has rolled round
  let: boolean; // just let go: the cursor leaves it alone until it has moved off
  brittle: boolean; // bursts at the next touch
  lies: Layer | null; // what it rests on, to move with it
  on: Lump | null; // the ball under it in a stack
  top: Lump | null; // the ball on it
  slip: number; // how far off centre it was put, which it makes up for
  lean: number; // of the whole stack, kept on its lowest ball
  sway: number;
  man: number; // 0 to 1, as the snowman appears
  tall: number; // how many balls it was dressed for
  look: number;
};

const MOST_BALLS = 14; // then the oldest sinks back in
const SCARVES = ["#e2a63b", "#c8503f", "#3f8f86", "#8a5aa8"];

const area = (r: number) => Math.PI * r * r;
const radius = (a: number) => Math.sqrt(a / Math.PI);

function mountSnow(root: HTMLElement, back: HTMLCanvasElement, front: HTMLCanvasElement) {
  const sky = back.getContext("2d")!;
  const pen = front.getContext("2d")!;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let W = 0,
    H = 0,
    raf = 0,
    last = 0,
    time = 0,
    visible = false;
  const layers = new Map<Element, Layer>();
  let lumps: Lump[] = [];
  let flakes: { x: number; y: number; near: number; phase: number }[] = [];
  const hand = { x: 0, y: 0, vx: 0, vy: 0, at: 0, side: 1, known: false };
  let held: Lump | null = null;
  let broke = false; // the ball fell apart in the hand, which does nothing more until it lets go
  // Where a handful is being packed from, and how far along it is, from 0 to 1.
  let packing: { lump: Lump; x: number; y: number; done: number } | null = null;
  let sinking: Lump | null = null; // the oldest ball, when there are too many
  const grain = pen.createPattern(makeGrain(), "repeat")!;

  // --- Layers

  // How far a rounded corner drops the edge below the top of its element.
  function drop(layer: Layer, i: number) {
    const inside = Math.min(i * CELL, layer.width - i * CELL);
    const left = Math.max(0, layer.round - inside);
    return layer.round - Math.sqrt(Math.max(0, layer.round ** 2 - left ** 2));
  }
  const baseAt = (layer: Layer, i: number) => layer.y + drop(layer, i);
  const cellAt = (layer: Layer, x: number) => Math.round((x - layer.x) / CELL);
  // The depth it grows to: uneven, and thin at the ends.
  function fullDepth(layer: Layer, i: number) {
    const x = i * CELL;
    const uneven = 0.76 + 0.14 * Math.sin(x * 0.013 + layer.width) + 0.1 * Math.sin(x * 0.031 + 2);
    if (layer.bank) return layer.deep * uneven;
    const end = Math.min(1, Math.min(x, layer.width - x) / 30);
    return layer.deep * uneven * Math.sqrt(1 - (1 - end) ** 2);
  }

  function place(el: Element, view: DOMRect) {
    const bank = el === root;
    const box = el.getBoundingClientRect();
    if (box.width < 12) return;
    const count = Math.floor(box.width / CELL) + 1;
    let layer = layers.get(el);
    if (!layer || layer.snow.length !== count) {
      const old = layer?.snow;
      // The same object after a resize, as balls refer to it.
      const fresh = { width: box.width, round: 0, deep: 0, snow: new Float32Array(count), bank };
      layer = layer ? Object.assign(layer, fresh) : { ...fresh, x: NaN, y: NaN, dx: 0, dy: 0 };
      layer.round = bank ? 0 : Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, box.height / 2, box.width / 2);
      layer.deep = bank ? Math.min(120, H * 0.16) : 36;
      const start = calm.matches ? 1 : bank ? 0.7 : 0.2;
      layer.snow.forEach((_, i, snow) => {
        snow[i] = old ? old[Math.floor((i * old.length) / count)] : fullDepth(layer!, i) * start;
      });
      layers.set(el, layer);
    }
    const x = box.left - view.left,
      y = (bank ? box.bottom : box.top) - view.top;
    layer.dx = x - layer.x || 0;
    layer.dy = y - layer.y || 0;
    layer.x = x;
    layer.y = y;
  }
  function measure() {
    const view = front.getBoundingClientRect();
    const marked = new Set<Element>([root, ...root.querySelectorAll("[data-snow-catcher]")]);
    for (const [el, layer] of layers) {
      if (marked.has(el)) continue;
      layer.dx = layer.dy = 0;
      layers.delete(el);
    }
    for (const el of marked) place(el, view);
  }

  // Adds snow as a soft heap.
  function heap(layer: Layer, x: number, amount: number, wide: number) {
    const mid = cellAt(layer, x);
    const span = Math.ceil((wide * 2) / CELL);
    let total = 0;
    const share = (i: number) => Math.exp(-(((i - mid) * CELL) ** 2) / (wide * wide));
    const from = Math.max(0, mid - span),
      to = Math.min(layer.snow.length - 1, mid + span);
    for (let i = from; i <= to; i++) total += share(i);
    if (total) for (let i = from; i <= to; i++) layer.snow[i] += (amount / CELL / total) * share(i);
  }

  function settle(layer: Layer, step: number) {
    const { snow } = layer;
    const end = snow.length - 1;
    for (let i = 0; i <= end; i++) {
      const missing = fullDepth(layer, i) - snow[i];
      // About a third of a pixel a second on a bare box, and less as it fills.
      snow[i] += missing * step * 0.012;
    }
    // Snow slides down wherever it is steeper than it can stand.
    // It holds together better at the ends of a card, which keeps them round.
    const ends = layer.bank ? 0 : (layer.round + 12) / CELL;
    for (let pass = 0; pass < 6; pass++) {
      for (let i = 0; i < end; i++) {
        const slope = snow[i] - drop(layer, i) - snow[i + 1] + drop(layer, i + 1);
        const over = Math.abs(slope) - CELL * (i < ends || i > end - ends ? 2.5 : 0.8);
        if (over <= 0) continue;
        const [high, low] = slope > 0 ? [i, i + 1] : [i + 1, i];
        const slide = Math.min(over * 0.25, snow[high]);
        snow[high] -= slide;
        snow[low] += slide;
      }
    }
    // Sharp peaks and creases wear down.
    let flow = 0;
    for (let i = 1; i < end - 1; i++) {
      const bend = snow[i - 1] - 3 * snow[i] + 3 * snow[i + 1] - snow[i + 2];
      const next = i < ends || i > end - ends ? 0 : Math.max(-snow[i + 1], Math.min(snow[i], bend * -0.1));
      snow[i] += flow - next;
      flow = next;
    }
    snow[end - 1] += flow;
    if (layer.bank) return;
    // What is pushed past an end falls off.
    for (const i of [0, end]) {
      const extra = snow[i] - 7;
      if (extra <= 0) continue;
      snow[i] -= extra;
      const out = i ? 1 : -1;
      toss(layer.x + i * CELL + out * 3, baseAt(layer, i) - 4, out * (20 + Math.random() * 50), 0, Math.min(2.8, radius(extra * CELL)));
    }
  }

  // --- Lumps

  function toss(x: number, y: number, vx: number, vy: number, r: number) {
    const lump: Lump = {
      ...{ x, y, vx, vy, r, turn: Math.random() * 6, still: 0, even: 0, let: false, brittle: false },
      ...{ lies: null, on: null, top: null, slip: 0, lean: 0, sway: 0, man: 0, tall: 0, look: Math.floor(Math.random() * 8) },
    };
    if (lumps.length < 160 || r > 3) lumps.push(lump);
    return lump;
  }

  function burst(lump: Lump, layer?: Layer) {
    part(lump);
    if (packing?.lump === lump) packing = null;
    if (layer) heap(layer, lump.x, area(lump.r) * 0.7, lump.r * 1.4);
    for (let n = 0; n < 14; n++) {
      const way = Math.random() * 2 - 1;
      const up = Math.random();
      toss(lump.x + way * lump.r, lump.y + (0.5 - up) * lump.r, lump.vx * 0.35 + way * 200, -60 - up * 220, 1 + Math.random() * Math.min(1.9, lump.r * 0.12));
    }
    lump.r = 0;
  }

  // Adds snow to a ball. At its limit it cracks and falls to powder, also in the hand.
  function grow(lump: Lump, amount: number, layer: Layer) {
    lump.r = radius(area(lump.r) + amount);
    if (lump.r < BIGGEST) return;
    if (lump === held) {
      held = null;
      broke = true;
    }
    burst(lump, layer);
  }

  // --- Stacks

  // Takes a ball out of its stack. What stood on it falls.
  function part(lump: Lump) {
    if (lump.top) lump.top.on = null;
    if (lump.on) lump.on.top = null;
    lump.on = lump.top = null;
    lump.lean = lump.sway = lump.man = lump.tall = 0;
  }
  function lowest(lump: Lump) {
    while (lump.on) lump = lump.on;
    return lump;
  }
  function stackOf(low: Lump) {
    const stack = [low];
    for (let next = low.top; next; next = next.top) stack.push(next);
    return stack;
  }
  // The higher a ball stood, the further it is flung. All of them burst where they land.
  function topple(low: Lump, side: number) {
    stackOf(low).forEach((lump, i) => {
      part(lump);
      if (lump === held) return; // it stays in the hand
      lump.vx = side * (30 + 85 * i);
      lump.vy = -35 * i;
      lump.brittle = true;
    });
  }
  function stand(step: number) {
    for (const low of lumps) {
      if (low.on || !low.top) continue;
      const stack = stackOf(low);
      const tooHigh = stack.length > 3;
      if (tooHigh && !low.sway) low.sway = Math.random() < 0.5 ? -0.12 : 0.12;
      // Up to three balls swing back upright. Four tip further and further.
      // Carried by its lowest ball, a stack hangs back, and a hard pull leaves the rest behind.
      const drag = low === held ? low.vx * -0.0007 : 0;
      low.sway += (tooHigh ? low.lean * 34 : (drag - low.lean) * 90) * step;
      if (!tooHigh) low.sway *= Math.exp(-4 * step);
      low.lean += low.sway * step;
      const tall = Math.min(3, stack.length);
      low.man = tall === low.tall ? Math.min(1, low.man + step * 2.5) : 0;
      low.tall = tall;
      for (let i = 1; i < stack.length; i++) {
        const [under, lump] = [stack[i - 1], stack[i]];
        const tilt = low.lean * (0.4 + i * 0.35);
        const gap = (under.r + lump.r) * 0.84;
        lump.slip *= Math.exp(-7 * step);
        lump.x = under.x + Math.sin(tilt) * gap + lump.slip;
        lump.y = under.y - Math.cos(tilt) * gap;
        lump.vx = lump.vy = 0;
      }
      if (Math.abs(low.lean) > 0.42) topple(low, Math.sign(low.lean));
    }
  }

  // Snow under the cursor is cut away, and what lay above it comes down.
  // With `look`, it only measures.
  function cut(layer: Layer, x: number, y: number, reach: number, look = false) {
    let taken = 0;
    const from = Math.max(0, cellAt(layer, x - reach)),
      to = Math.min(layer.snow.length - 1, cellAt(layer, x + reach));
    for (let i = from; i <= to; i++) {
      const half = Math.sqrt(Math.max(0, reach ** 2 - (layer.x + i * CELL - x) ** 2));
      const base = baseAt(layer, i);
      const depth = Math.min(base - 1, y + half) - Math.max(base - layer.snow[i], y - half);
      if (depth <= 0) continue;
      if (!look) layer.snow[i] -= depth;
      taken += depth * CELL;
    }
    return taken;
  }

  function plough(x: number, y: number) {
    for (const layer of layers.values()) {
      let taken = cut(layer, x, y, REACH);
      if (taken < 1) continue;
      if (Math.random() < 0.25) toss(x, y - 6, hand.vx * 0.25 + (Math.random() - 0.5) * 120, -120 - Math.random() * 160, 1.2 + Math.random() * 1.6);
      if (layer.bank) continue; // on the ground it is only swept away
      const ahead = x + hand.side * (REACH + 6);
      // Part of it rolls up into a ball in front of the cursor, the rest piles up there.
      const ball = lumps.find((l) => l !== held && !l.on && !l.top && !l.let && l.r > 3 && Math.hypot(l.x - x, l.y - y) < REACH + l.r + 14);
      const share = Math.min(taken * 0.4, 6 * STICKS);
      if (ball) {
        grow(ball, share, layer);
        taken -= share;
      } else if (!ball && share > 12 && !lumps.some((l) => l.r > 3 && Math.abs(l.x - x) < 110)) {
        // It starts as a crumb in the heap, and works its way up as it grows.
        toss(ahead, y, hand.vx * 0.3, 0, 3.1);
        taken = Math.max(0, taken - area(3.1));
      }
      const i = cellAt(layer, ahead);
      if (i >= 0 && i < layer.snow.length) heap(layer, ahead, taken, 15);
      else toss(ahead, y - 4, hand.vx * 0.3, -40, Math.min(12, radius(taken)));
    }
  }

  function roll(lump: Lump, way: number) {
    lump.turn += way / Math.max(lump.r, 2);
    lump.even = Math.min(1, lump.even + Math.abs(way) / 110);
  }

  // A handful does not appear whole: the hollow widens bit by bit, and the lump swells with what comes out.
  // It goes on after a quick press, so that one gives a whole ball too.
  function pack(step: number) {
    if (!packing) return;
    const { lump } = packing;
    packing.done = Math.min(1, packing.done + step / 0.55 + (Math.hypot(hand.vx, hand.vy) * step) / 220);
    const { x, y, done } = packing;
    for (const layer of layers.values()) {
      if (layer.bank) continue;
      const taken = cut(layer, x, y, SCOOP * done);
      const room = Math.max(0, area(16) - area(lump.r));
      lump.r = radius(area(lump.r) + Math.min(room, taken));
      if (taken > room) for (const side of [-1, 1]) heap(layer, x + side * SCOOP, (taken - room) / 2, 9);
      // Grains jump from the hollow to the lump.
      if (taken && Math.random() < 0.5) {
        const from = x + (Math.random() - 0.5) * SCOOP * 1.6;
        toss(from, y - 4, (lump.x - from) * 5, (lump.y - y) * 3 - 90, 0.8 + Math.random());
      }
    }
    roll(lump, 40 * step);
    if (done === 1) packing = null;
  }

  function moveLump(lump: Lump, step: number) {
    if (lump === held) {
      const dx = (hand.x - lump.x) * Math.min(1, step * 25);
      lump.vx = dx / (step || 1);
      lump.x += dx;
      let y = hand.y;
      for (const layer of layers.values()) {
        const i = cellAt(layer, lump.x);
        if (i < 0 || i >= layer.snow.length) continue;
        // It rolls along the top of a box and does not sink into it, unless you reach well below.
        const lowest = baseAt(layer, i) - lump.r * 0.92;
        if (y > lowest && (layer.bank || hand.y < lowest + lump.r + 34)) y = lowest;
      }
      lump.y += (y - lump.y) * Math.min(1, step * 25);
      // Drawn through snow, it turns, grows and gets rounder.
      if (Math.abs(dx) < 0.3 || lump.top) return;
      for (const layer of layers.values()) {
        if (layer.bank) continue;
        const taken = cut(layer, lump.x, lump.y, lump.r);
        if (!taken) continue;
        roll(lump, dx);
        // Only so much sticks for each px it rolls. The rest is pushed ahead or falls in behind it.
        const stuck = Math.min(taken * 0.6, Math.abs(dx) * STICKS);
        for (const side of [-1, 1]) heap(layer, lump.x + side * lump.r * 1.4, (taken - stuck) / 2, 12);
        grow(lump, stuck, layer);
        if (!lump.r) return;
      }
      return;
    }
    if (lump.on) return; // stand() places it
    if (lump.lies) {
      lump.x += lump.lies.dx;
      lump.y += lump.lies.dy;
      lump.lies = null;
    }
    const before = lump.y + lump.r;
    lump.vy += GRAVITY * step;
    lump.x += lump.vx * step;
    lump.y += lump.vy * step;
    roll(lump, lump.vx * step);
    if (lump.x < lump.r || lump.x > W - lump.r) {
      lump.x = Math.max(lump.r, Math.min(W - lump.r, lump.x));
      lump.vx *= -0.4;
    }
    for (const layer of layers.values()) {
      const i = cellAt(layer, lump.x);
      if (i < 0 || i >= layer.snow.length) continue;
      const top = baseAt(layer, i) - layer.snow[i];
      // Only from above: a ball that comes from below passes in front.
      if (lump.vy < 0 || lump.y + lump.r < top || before > baseAt(layer, i) + 6 + lump.r) continue;
      if (lump.r < 3) {
        heap(layer, lump.x, area(lump.r), 5);
        lump.r = 0;
      } else if (lump.brittle || lump.vy > 640 - lump.r * 3) {
        // A fall of some 130 px breaks a small ball, and 90 px a big one. A whole snowman breaks with it.
        for (const above of stackOf(lump)) above.brittle = true;
        burst(lump, layer);
      } else {
        const right = Math.min(layer.snow.length - 1, i + 2),
          left = Math.max(0, i - 2);
        const slope = baseAt(layer, right) - layer.snow[right] - baseAt(layer, left) + layer.snow[left];
        // Out of the snow it climbs, and does not jump.
        const sunk = lump.y - top + lump.r * 0.86;
        lump.y -= sunk > 3 ? Math.max(3, sunk * Math.min(1, step * 14)) : sunk;
        lump.vy = 0;
        lump.lies = layer;
        // Snow is sticky: a ball stays where it is put, unless the slope is steep.
        if (lump.top || (Math.abs(lump.vx) < 22 && Math.abs(slope) < 8)) lump.vx = 0;
        else lump.vx = (lump.vx + slope * 180 * step) * Math.exp(-3.2 * step);
        const pace = Math.abs(lump.vx);
        if (pace > 40 && !layer.bank) {
          // A rolling ball picks up snow.
          for (let c = left; c <= right; c++) {
            const lift = Math.min(Math.max(0, layer.snow[c] - 1.5), pace * step * 0.12);
            layer.snow[c] -= lift;
            grow(lump, lift * CELL, layer);
            if (!lump.r) return;
          }
        }
        lump.still = pace < 25 && !lump.top ? lump.still + step : 0;
        if (lump.still > 1 && sinking === lump) {
          const less = Math.max(0, lump.r - step * 14);
          heap(layer, lump.x, area(lump.r) - area(less), Math.max(6, lump.r));
          lump.r = less < 2.5 ? 0 : less;
        }
      }
      break;
    }
  }

  function meet() {
    const balls = lumps.filter((lump) => lump.r > 3);
    const loose = balls.filter((lump) => lump !== held && !lump.on && !lump.top);
    sinking = loose.length > MOST_BALLS ? loose.reduce((a, b) => (b.still > a.still ? b : a)) : null;
    balls.forEach((a, i) => {
      for (const b of balls.slice(i + 1)) {
        const dx = b.x - a.x;
        // A held ball touches nothing, so that it can be put exactly where you want.
        if (!a.r || !b.r || (held && (lowest(a) === held || lowest(b) === held)) || Math.hypot(dx, b.y - a.y) > a.r + b.r || lowest(a) === lowest(b)) continue;
        const [up, low] = a.y < b.y ? [a, b] : [b, a];
        const side = Math.sign(dx) || 1;
        const hard = Math.hypot(a.vx - b.vx, a.vy - b.vy);
        const stacked = [a, b].find((ball) => ball.on || ball.top);
        const free = stacked === a ? b : a;
        if (hard > 650) {
          // A ball thrown at a stack knocks it over.
          const way = Math.sign(free.vx) || side;
          if (stacked) topple(lowest(stacked), way);
          burst(free);
        } else if (!up.on && !low.top && (low.lies || low.on) && up.y < low.y - low.r * 0.45 && Math.abs(dx) < low.r * 0.85) {
          up.on = low;
          low.top = up;
          up.slip = up.x - low.x;
          up.lies = null;
          up.lean = up.sway = up.man = up.tall = 0;
          const base = lowest(low);
          base.sway += (up.slip / low.r) * 0.9;
        } else if (Math.min(a.r, b.r) < 6 && !stacked) {
          const [big, small] = b.r > a.r ? [b, a] : [a, b];
          big.r = radius(area(a.r) + area(b.r));
          small.r = 0;
        } else {
          const apart = Math.max(0, a.r + b.r - Math.abs(dx)) * 0.3 * side;
          const [still, moving] = [a.on || a.top, b.on || b.top];
          if (!still) a.x -= apart;
          if (!moving) b.x += apart;
          [a.vx, b.vx] = [still ? 0 : b.vx * 0.6 - side * 12, moving ? 0 : a.vx * 0.6 + side * 12];
        }
      }
    });
  }

  function pushLumps() {
    const fast = Math.hypot(hand.vx, hand.vy) > 110;
    for (const lump of lumps) {
      const dx = lump.x - hand.x;
      const far = Math.hypot(dx, lump.y - hand.y) || 1;
      if (far > lump.r + 8) lump.let = false;
      // Slowly, the cursor can go up to a ball and take it.
      if (lump === held || lump.r < 3 || lump.let || !fast || far > lump.r + 6) continue;
      if (lump.on || lump.top) {
        // A stack only rocks, once each time the cursor passes.
        lowest(lump).sway += hand.vx * 0.0011;
        lump.let = true;
        continue;
      }
      lump.x = hand.x + (dx / far) * (lump.r + 6);
      lump.vx = hand.vx * 0.8;
      lump.vy = Math.min(lump.vy, hand.vy * 0.5);
      lump.still = 0;
    }
  }

  // --- Drawing

  function drawLayer(layer: Layer) {
    const { snow } = layer;
    const end = snow.length - 1;
    const top = (i: number, down = 0) => Math.min(baseAt(layer, i) + 1, baseAt(layer, i) - snow[i] + down);
    const trace = (down: number) => {
      pen.beginPath();
      pen.moveTo(layer.x, baseAt(layer, 0) + 1);
      for (let i = 0; i <= end; i++) pen.lineTo(layer.x + i * CELL, top(i, down));
      for (let i = end; i >= 0; i -= layer.round ? 1 : end) pen.lineTo(layer.x + i * CELL, baseAt(layer, i) + 1);
      pen.closePath();
    };
    const shade = pen.createLinearGradient(0, layer.y - layer.deep * 1.3, 0, layer.y + 2);
    shade.addColorStop(0, "#ffffff");
    shade.addColorStop(0.35, "#f1f1f6");
    shade.addColorStop(1, layer.bank ? "#9ba8d0" : "#cdd5ea");
    trace(0);
    pen.fillStyle = shade;
    pen.fill();
    // The grain lies still on what the snow lies on.
    pen.save();
    pen.clip();
    pen.translate(layer.x, layer.y);
    pen.fillStyle = grain;
    pen.fillRect(0, -H, layer.width, H + layer.round + 1);
    pen.restore();
    // Two soft folds under the surface give it body.
    pen.fillStyle = "rgb(104 118 176 / 0.13)";
    for (const down of layer.bank ? [14, 38] : [7]) {
      trace(down);
      pen.fill();
    }
  }

  function drawLump(lump: Lump) {
    const { y, r, turn, even } = lump;
    // Close to its limit, a ball cracks, and trembles in the hand.
    const strain = Math.max(0, (r / BIGGEST - 0.8) / 0.2);
    const x = lump.x + (lump === held ? Math.sin(time * 90) * strain * 1.6 : 0);
    if (r < 3) {
      pen.fillStyle = "#f4f3f8";
      pen.beginPath();
      pen.arc(x, y, r, 0, 7);
      pen.fill();
      return;
    }
    const rough = 0.01 + 0.065 * (1 - even) ** 1.5;
    pen.save();
    pen.translate(x, y);
    pen.rotate(turn);
    pen.beginPath();
    for (let n = 0; n < 36; n++) {
      const a = (n / 36) * Math.PI * 2;
      const bump = r * (1 + rough * (Math.sin(3 * a + 1) + 0.7 * Math.sin(5 * a) + 0.4 * Math.sin(9 * a + 2)));
      pen.lineTo(Math.cos(a) * bump, Math.sin(a) * bump);
    }
    pen.closePath();
    // The light stays up and to the left while the ball turns.
    pen.rotate(-turn);
    const shade = pen.createRadialGradient(-r * 0.35, -r * 0.45, r * 0.1, 0, 0, r * 1.15);
    shade.addColorStop(0, "#ffffff");
    shade.addColorStop(0.55, "#eeeff6");
    shade.addColorStop(1, "#a9b4d6");
    pen.fillStyle = shade;
    pen.fill();
    pen.rotate(turn);
    pen.fillStyle = grain;
    pen.fill();
    if (strain) {
      pen.strokeStyle = `rgb(84 98 150 / ${(0.75 * strain).toFixed(2)})`;
      pen.lineWidth = 0.6 + strain;
      pen.beginPath();
      for (const a of [0.3, 1.7, 2.9, 4.4, 5.5]) {
        pen.moveTo(Math.cos(a) * r * 0.97, Math.sin(a) * r * 0.97);
        for (const [out, off] of [[0.78, 0.12], [0.6, -0.1], [0.42, 0.16]])
          if (1 - out < strain) pen.lineTo(Math.cos(a + off) * r * out, Math.sin(a + off) * r * out);
      }
      pen.stroke();
    }
    pen.restore();
  }

  // The tall one has fir-twig arms, a scarf, and a hat: an acorn cup or a knitted one.
  // The small one, of two balls, has ear muffs, bare twigs and a sprig on its head.
  function dress(low: Lump) {
    const stack = stackOf(low);
    const small = stack.length === 2;
    const [belly, head] = small ? stack : stack.slice(1);
    if (!head) return;
    const grown = 1 - (1 - low.man) ** 3;
    const scarf = SCARVES[low.look % 4];
    pen.lineCap = pen.lineJoin = "round";
    const line = (colour: string, width: number, ...points: number[]) => {
      pen.strokeStyle = colour;
      pen.lineWidth = width;
      pen.beginPath();
      for (let i = 0; i < points.length; i += 2) pen.lineTo(points[i], points[i + 1]);
      pen.stroke();
    };
    const dot = (colour: string, x: number, y: number, size: number) => {
      pen.fillStyle = colour;
      pen.beginPath();
      pen.arc(x, y, size, 0, 7);
      pen.fill();
    };

    pen.save();
    pen.translate(belly.x, belly.y);
    pen.rotate(low.lean);
    const b = belly.r;
    for (const side of [-1, 1]) {
      const reach = side * b * grown;
      const x = side * b * 0.85;
      line("#4b3a33", Math.max(1.3, b * 0.1), x, -b * 0.1, x + reach * 0.95, -b * 0.75);
      for (const along of small ? [] : [0.45, 0.7]) {
        const [tx, ty] = [x + reach * 0.95 * along, -b * (0.1 + 0.65 * along)];
        line("#3f6b55", Math.max(1, b * 0.07), tx + reach * 0.32, ty + b * 0.02, tx, ty, tx + reach * 0.02, ty - b * 0.32 * grown);
      }
    }
    for (const down of small ? [0] : [-0.15, 0.3]) dot("#5a4037", 0, b * down, b * 0.09 * grown);
    pen.restore();

    pen.save();
    pen.translate(head.x, head.y);
    pen.rotate(low.lean * 1.3);
    const h = head.r;
    pen.globalAlpha = grown;
    if (small) {
      // Round eyes, rosy cheeks and a surprised little mouth.
      for (const side of [-1, 1]) {
        dot("#2a2530", side * h * 0.34, -h * 0.05, h * 0.13);
        dot("#fff", side * h * 0.34 - h * 0.04, -h * 0.1, h * 0.045);
        dot("rgb(236 130 130 / 0.45)", side * h * 0.58, h * 0.24, h * 0.15);
      }
      dot("#2a2530", 0, h * 0.36, h * 0.09);
      dot("#c93a45", 0, h * 0.13, h * 0.1);
      pen.strokeStyle = scarf;
      pen.lineWidth = h * 0.13;
      pen.beginPath();
      pen.arc(0, 0, h * 1.02, Math.PI * 1.06, Math.PI * 1.94);
      pen.stroke();
      for (const side of [-1, 1]) dot(scarf, side * h * 0.98, h * 0.02, h * 0.3 * grown);
      line("#4b3a33", h * 0.09, 0, -h * 0.98, h * 0.05, -h * (1 + 0.55 * grown));
      for (const side of [-1, 1]) line("#3f6b55", h * 0.13, h * 0.03, -h * 1.2, side * h * 0.3 * grown, -h * (1.2 + 0.24 * grown));
      pen.restore();
      return;
    }
    line(scarf, h * 0.36, -h * 0.72, h * 0.74, 0, h * 0.95, h * 0.72, h * 0.74);
    line(scarf, h * 0.32, h * 0.42, h * 0.9, h * 0.55, h * (0.95 + 0.7 * grown));
    for (const side of [-1, 1]) dot("#2a2530", side * h * 0.33, -h * 0.12, h * 0.1);
    dot("#c93a45", 0, h * 0.12, h * 0.15);
    dot("#f3a5a6", -h * 0.05, h * 0.07, h * 0.045);
    line("#2a2530", Math.max(0.9, h * 0.06), -h * 0.24, h * 0.36, 0, h * 0.45, h * 0.24, h * 0.36);
    // The hat comes down from above.
    pen.translate(0, -h * (0.62 + 1.4 * (1 - grown)));
    pen.beginPath();
    if (low.look < 4) {
      pen.fillStyle = "#8a5f3d";
      pen.ellipse(0, 0, h * 0.92, h * 0.62, 0, Math.PI, 0);
      pen.fill();
      line("#6d4830", h * 0.2, -h * 0.86, 0, h * 0.86, 0);
      line("#6d4830", h * 0.15, 0, -h * 0.58, h * 0.1, -h * 0.9);
    } else {
      pen.fillStyle = scarf;
      pen.ellipse(0, 0, h * 0.8, h * 0.85, 0, Math.PI, 0);
      pen.fill();
      line("#f1e9df", h * 0.28, -h * 0.76, 0, h * 0.76, 0);
      dot("#f1e9df", 0, -h * 0.92, h * 0.24);
    }
    pen.restore();
  }

  function draw() {
    sky.clearRect(0, 0, W, H);
    sky.fillStyle = "#fff";
    for (const flake of flakes) {
      sky.globalAlpha = 0.3 + flake.near * 0.6;
      sky.beginPath();
      sky.arc(flake.x + Math.sin(time * 0.8 + flake.phase) * 9, flake.y, 0.8 + flake.near * 1.2, 0, 7);
      sky.fill();
    }
    pen.clearRect(0, 0, W, H);
    for (const layer of layers.values()) drawLayer(layer);
    for (const lump of lumps) {
      if (lump.on) continue;
      stackOf(lump).forEach(drawLump);
      if (lump.man) dress(lump);
    }
  }

  // --- Running

  function fall(step: number) {
    const wind = 2 + 6 * Math.sin(time * 0.17);
    for (const flake of flakes) {
      const before = flake.y;
      flake.y += (15 + flake.near * 22) * step;
      flake.x = (flake.x + wind * (0.4 + flake.near) * step + W) % W;
      let landed = flake.y > H + 4;
      for (const layer of layers.values()) {
        const i = cellAt(layer, flake.x);
        if (i < 0 || i >= layer.snow.length) continue;
        const top = baseAt(layer, i) - layer.snow[i];
        if (before > top || flake.y < top) continue;
        heap(layer, flake.x, 8, 7);
        landed = true;
      }
      if (landed) {
        flake.y = -4;
        flake.x = Math.random() * W;
      }
    }
  }
  const gapTo = (lump: Lump) => Math.hypot(lump.x - hand.x, lump.y - hand.y) - lump.r;
  // The ball a press would take.
  const inReach = () => lumps.filter((lump) => lump.r > 3 && gapTo(lump) < 14).sort((a, b) => gapTo(a) - gapTo(b))[0] ?? null;
  const canPack = () => [...layers.values()].some((layer) => !layer.bank && cut(layer, hand.x, hand.y, SCOOP, true) > 60);
  // An open hand wherever there is snow to take, and a closed one while you hold some.
  function showHand() {
    const over = hand.known && (inReach() || canPack());
    const cursor = held ? "grabbing" : over ? "grab" : "";
    if (root.style.cursor !== cursor) root.style.cursor = cursor;
  }

  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    const step = last ? Math.min(0.04, (now - last) / 1000) : 0;
    last = now;
    time += step;
    measure();
    fall(step);
    for (const layer of layers.values()) settle(layer, step);
    // A copy, as a ball that bursts adds crumbs.
    pack(step);
    for (const lump of [...lumps]) moveLump(lump, step);
    meet();
    stand(step);
    lumps = lumps.filter((lump) => lump.r > 0 && lump.y < H + 200);
    showHand();
    draw();
  }
  function play() {
    cancelAnimationFrame(raf);
    last = 0;
    if (visible && !calm.matches) raf = requestAnimationFrame(loop);
    else {
      measure();
      draw();
    }
  }
  function size() {
    W = front.clientWidth;
    H = front.clientHeight;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    for (const pane of [sky, pen]) {
      pane.canvas.width = Math.round(W * ratio);
      pane.canvas.height = Math.round(H * ratio);
      pane.scale(ratio, ratio);
    }
    const count = Math.round(Math.min(180, (W * H) / 14000));
    flakes = Array.from({ length: count }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      near: Math.random() ** 1.5,
      phase: Math.random() * 6.3,
    }));
    measure();
    draw();
  }

  // Listens on the window, so the snow also answers over links and text.
  function move(event: PointerEvent) {
    if (!visible || calm.matches) return;
    const view = front.getBoundingClientRect();
    const x = event.clientX - view.left,
      y = event.clientY - view.top;
    const gap = (event.timeStamp - hand.at) / 1000;
    const dx = x - hand.x,
      dy = y - hand.y;
    const jumped = !hand.known || gap > 0.25 || event.type === "pointerdown";
    const clamp = (v: number) => Math.max(-1100, Math.min(1100, v));
    hand.vx = jumped ? 0 : hand.vx * 0.5 + clamp(dx / Math.max(gap, 0.004)) * 0.5;
    hand.vy = jumped ? 0 : hand.vy * 0.5 + clamp(dy / Math.max(gap, 0.004)) * 0.5;
    if (Math.abs(dx) > 1) hand.side = Math.sign(dx);
    // A fast cursor skips pixels, so the way between two events is ploughed too.
    // Slowly, it only comes closer to take some.
    const slow = Math.hypot(hand.vx, hand.vy) < 110;
    const steps = held || broke || slow || !hand.known || event.type === "pointerdown" ? 0 : Math.min(200, Math.ceil(Math.hypot(dx, dy) / 6));
    const from = { x: hand.x, y: hand.y };
    for (let n = 1; n <= steps; n++) {
      hand.x = from.x + (dx * n) / steps;
      hand.y = from.y + (dy * n) / steps;
      plough(hand.x, hand.y);
      pushLumps();
    }
    Object.assign(hand, { x, y, at: event.timeStamp, known: true });
  }
  function grab(event: PointerEvent) {
    move(event);
    if (!visible || calm.matches || event.button) return;
    const { x, y } = hand;
    packing = null;
    held = inReach();
    if (held) {
      // What stands on it comes along.
      if (held.on) held.on.top = null;
      held.on = null;
      held.lies = null;
      held.brittle = false;
      return;
    }
    if (!canPack()) return;
    held = toss(x, y, 0, 0, 3.1);
    packing = { lump: held, x, y, done: 0 };
  }
  function release(event: PointerEvent) {
    broke = false;
    if (held) {
      // Set down, unless it was let go at speed.
      const moving = event.timeStamp - hand.at < 90 && Math.hypot(hand.vx, hand.vy) > 160;
      held.vx = moving ? hand.vx : 0;
      held.vy = moving ? hand.vy : 0;
      held.still = 0;
      held.let = true;
      held = null;
    }
    // The next finger starts somewhere else.
    if (event.pointerType === "touch") hand.known = false;
  }

  const events = new AbortController();
  const options = { passive: true, signal: events.signal };
  window.addEventListener("pointermove", move, options);
  window.addEventListener("pointerdown", grab, options);
  window.addEventListener("pointerup", release, options);
  window.addEventListener("pointercancel", release, options);
  document.documentElement.addEventListener("pointerleave", () => (hand.known = false), options);
  // A finger that carries a ball does not scroll the page.
  root.addEventListener("touchmove", (event) => held && event.preventDefault(), { passive: false, signal: events.signal });
  // Carrying a ball over text must not select it.
  document.addEventListener("selectstart", (event) => held && event.preventDefault(), { signal: events.signal });
  calm.addEventListener("change", play, options);
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    play();
  });
  seen.observe(root);
  const resized = new ResizeObserver(size);
  resized.observe(front);

  return () => {
    cancelAnimationFrame(raf);
    events.abort();
    seen.disconnect();
    resized.disconnect();
    root.style.cursor = "";
  };
}

// Fine speckles, mostly shade and a little sparkle, that make it look like snow and not like plastic.
function makeGrain() {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 160;
  const pen = tile.getContext("2d")!;
  for (let n = 0; n < 2600; n++) {
    const light = Math.random() < 0.35;
    pen.fillStyle = light ? "rgb(255 255 255 / 0.55)" : `rgb(92 106 158 / ${(0.05 + Math.random() * 0.13).toFixed(2)})`;
    const size = light ? 0.8 : 0.6 + Math.random() * 1.3;
    pen.fillRect(Math.random() * 160, Math.random() * 160, size, size);
  }
  return tile;
}
