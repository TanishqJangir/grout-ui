"use client";

import { useEffect, useRef, type ReactNode } from "react";

// Saturn and its rings, made of slowly turning grains over a star field. Grains near the cursor
// glow towards white. Anything inside it sits on top.
export function Saturn({ className = "h-96", children }: { className?: string; children?: ReactNode }) {
  const sceneRef = useRef<HTMLDivElement>(null);

  useEffect(() => mountSaturn(sceneRef.current!), []);

  return (
    <div className={`relative isolate w-full overflow-hidden bg-[#050507] ${className}`}>
      <div ref={sceneRef} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10" />
      {children}
    </div>
  );
}

const { sin, cos, sqrt, exp, hypot, max, min, PI } = Math;
const TAU = 2 * PI;
const clamp = (t: number) => min(1, max(0, t));
const smooth = (a: number, b: number, t: number) => {
  const f = clamp((t - a) / (b - a));
  return f * f * (3 - 2 * f);
};

// The grains at rest. Under the cursor they turn white.
const SAND = [240, 220, 190];

// The planet has radius 1 and its pole points along y. All directions are in that frame.
const OPENING = 0.36; // how far above the rings we look from, in radians
const ROLL = -0.36; // tilt of the whole planet on the page
const VIEW = [0, sin(OPENING), cos(OPENING)];
const SUN = [-0.68, 0.42, 0.6];

const INNER = 1.26;
const OUTER = 2.28;

// How much ice there is at a distance from the planet: the real C, B and A rings, and their two gaps.
function density(r: number) {
  if (r < INNER || r > OUTER) return 0;
  const c = 0.28 * smooth(INNER, 1.32, r);
  const b = 0.72 * smooth(1.5, 1.56, r);
  const cassini = 1 - 0.96 * smooth(1.93, 1.95, r) * (1 - smooth(2.01, 2.03, r));
  const a = 1 - 0.38 * smooth(1.97, 2.03, r);
  const encke = 1 - 0.85 * exp(-(((r - 2.2) / 0.008) ** 2));
  const ringlets = 0.84 + 0.1 * sin(r * 61) + 0.1 * sin(r * 143 + 1);
  return (c + b) * cassini * a * encke * ringlets * (1 - smooth(2.25, OUTER, r));
}

// How much ice lies between a point of the planet and something in the direction d.
function iceTowards(x: number, y: number, z: number, d: number[]) {
  if (y >= 0) return 0;
  const t = -y / d[1];
  return density(hypot(x + d[0] * t, z + d[2] * t));
}

// Grains that turn together: a ring, or one latitude of the planet.
type Lane = {
  radius: number;
  height: number;
  speed: number;
  globe: boolean;
  // Angle on the lane as cosine and sine, then brightness.
  grains: Float32Array;
};

function mountSaturn(main: HTMLDivElement) {
  const layer = () => {
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
    main.appendChild(canvas);
    return canvas;
  };
  const back = layer();
  const dust = layer();
  const front = layer();
  const sky = back.getContext("2d")!;
  const rings = dust.getContext("2d")!;
  const fx = front.getContext("2d")!;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  let W = 0,
    H = 0,
    R = 0,
    cx = 0,
    cy = 0,
    ratio = 1;
  let frame: ImageData, pixels: Uint32Array, light: Float32Array, glow: Float32Array;
  let lanes: Lane[] = [];
  let glints: { x: number; y: number; r: number; freq: number; phase: number }[] = [];
  let shot: { start: number; x: number; y: number; len: number; slope: number } | null = null;
  let time = 0,
    nextShot = 2,
    last = 0,
    raf = 0,
    timer = 0,
    visible = true;
  // The light follows the cursor softly. `power` fades it in and out.
  const cursor = { x: 0, y: 0, toX: 0, toY: 0, on: false, power: 0 };

  let seed = 307;
  const rnd = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  function dot(g: CanvasRenderingContext2D, x: number, y: number, r: number) {
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
  }

  function halo(g: CanvasRenderingContext2D, x: number, y: number, r: number, rgb: string, alpha: number) {
    const fill = g.createRadialGradient(x, y, 0, x, y, r);
    for (const [at, share] of [[0, 1], [0.35, 0.45], [0.7, 0.1], [1, 0]])
      fill.addColorStop(at, `rgba(${rgb},${alpha * share})`);
    g.fillStyle = fill;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }

  function makeLane(radius: number, height: number, speed: number, globe: boolean, spacing: number) {
    const count = Math.ceil((TAU * radius * R) / spacing);
    const grains = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const angle = ((i + rnd()) / count) * TAU;
      grains[i * 3] = cos(angle);
      grains[i * 3 + 1] = sin(angle);
      grains[i * 3 + 2] = 0.35 + 1.3 * rnd() ** 2;
    }
    lanes.push({ radius, height, speed, globe, grains });
  }

  function build() {
    W = main.clientWidth;
    H = main.clientHeight;
    if (!W || !H) return;
    const portrait = H > W;
    R = portrait ? min(W * 0.25, H * 0.2) : min(H * 0.31, W * 0.17);
    cx = W * (portrait ? 0.52 : 0.665);
    cy = H * (portrait ? 0.33 : 0.45);
    ratio = min(window.devicePixelRatio || 1, 2, sqrt(1800000 / (W * H)));
    for (const canvas of [back, dust, front]) {
      canvas.width = Math.round(W * ratio);
      canvas.height = Math.round(H * ratio);
    }
    sky.setTransform(ratio, 0, 0, ratio, 0, 0);
    fx.setTransform(ratio, 0, 0, ratio, 0, 0);
    frame = rings.createImageData(dust.width, dust.height);
    pixels = new Uint32Array(frame.data.buffer);
    light = new Float32Array(pixels.length);
    glow = new Float32Array(pixels.length);

    // Stars. Some are left to the front layer, to twinkle.
    seed = 307;
    glints = [];
    halo(sky, cx - R * 0.4, cy - R * 0.2, R * 3.6, "150,132,112", 0.13);
    halo(sky, W * 0.1, H * 0.9, W * 0.5, "84,92,120", 0.09);
    sky.fillStyle = "#ffffff";
    for (let i = 0; i < (W * H) / 900; i++) {
      const x = rnd() * W,
        y = rnd() * H,
        r = 0.3 + rnd() ** 6 * 0.9;
      if (rnd() < 0.1) {
        if (hypot(x - cx, y - cy) > R * 1.02)
          glints.push({ x, y, r: 0.5 + rnd() * 0.7, freq: 0.6 + rnd() * 1.4, phase: rnd() * TAU });
        continue;
      }
      sky.globalAlpha = 0.08 + rnd() * 0.5;
      dot(sky, x, y, r);
    }
    sky.globalAlpha = 1;

    // The body under the grains, lit from the sun's side. It also hides the stars behind it.
    const sunUp = SUN[1] * cos(OPENING) - SUN[2] * sin(OPENING);
    const sunX = SUN[0] * cos(ROLL) - sunUp * sin(ROLL);
    const sunY = -(SUN[0] * sin(ROLL) + sunUp * cos(ROLL));
    const body = sky.createRadialGradient(cx + sunX * R * 0.7, cy + sunY * R * 0.7, 0, cx, cy, R * 1.25);
    body.addColorStop(0, "#4a4238");
    body.addColorStop(0.45, "#28241f");
    body.addColorStop(0.85, "#0b0a0a");
    body.addColorStop(1, "#060607");
    sky.fillStyle = body;
    dot(sky, cx, cy, R);

    lanes = [];
    const ringLanes = Math.round(((OUTER - INNER) * R) / 1.9);
    for (let i = 0; i < ringLanes; i++) {
      const radius = INNER + ((OUTER - INNER) * (i + rnd())) / ringLanes;
      // Inner rings go round faster, as they do in space.
      makeLane(radius, 0, 0.1 / radius ** 1.5, false, 2.5);
    }
    const globeLanes = Math.round((PI * R) / 2.6);
    for (let i = 0; i < globeLanes; i++) {
      const latitude = ((i + 0.5) / globeLanes - 0.5) * PI;
      makeLane(cos(latitude), sin(latitude), 0.05, true, 2.6);
    }
    last = 0;
    play();
  }

  function paintGrains() {
    light.fill(0);
    glow.fill(0);
    const w = dust.width,
      h = dust.height;
    const cosRoll = cos(ROLL),
      sinRoll = sin(ROLL);
    const reach = min(230, max(90, R * 0.75));
    const energy = 330 * ratio * ratio;
    for (const { radius, height, speed, globe, grains } of lanes) {
      const turn = time * speed,
        cosTurn = cos(turn),
        sinTurn = sin(turn);
      const bands = 0.66 + 0.24 * sin(height * 15) + 0.16 * sin(height * 37 + 2);
      const tone = globe ? bands : density(radius);
      if (tone < 0.01) continue;
      for (let k = 0; k < grains.length; k += 3) {
        const x = radius * (grains[k] * cosTurn - grains[k + 1] * sinTurn);
        const z = radius * (grains[k] * sinTurn + grains[k + 1] * cosTurn);
        const depth = height * VIEW[1] + z * VIEW[2];
        const up = height * VIEW[2] - z * VIEW[1];
        const facing = x * SUN[0] + height * SUN[1] + z * SUN[2];
        let power = grains[k + 2] * tone;
        if (globe) {
          if (depth < 0) continue;
          // Day and night, the shadow of the rings, then the rings in front.
          power *= 0.01 + 0.95 * smooth(-0.1, 1.05, facing);
          power *= 1 - 0.85 * iceTowards(x, height, z, SUN);
          power *= 1 - 0.8 * iceTowards(x, height, z, VIEW);
        } else {
          if (depth < 0 && x * x + up * up < 1) continue;
          // The planet's shadow across the far side of the rings.
          if (facing < 0) power *= 0.05 + 0.95 * smooth(0.96, 1.03, sqrt(max(0, radius * radius - facing * facing)));
          power *= 0.82 + 0.18 * (depth / radius);
        }
        const px = cx + R * (x * cosRoll - up * sinRoll);
        const py = cy - R * (x * sinRoll + up * cosRoll);
        const bx = px * ratio,
          by = py * ratio;
        const ix = bx | 0,
          iy = by | 0;
        if (bx < 0 || by < 0 || ix >= w - 1 || iy >= h - 1) continue;

        let shine = 0;
        if (cursor.power > 0.01) {
          const dx = px - cursor.x,
            dy = py - cursor.y;
          const near = 1 - (dx * dx + dy * dy) / (reach * reach);
          if (near > 0) shine = near * near * cursor.power;
        }
        const e = energy * power * (1 + 0.9 * shine);
        const fx1 = bx - ix,
          fy1 = by - iy,
          at = iy * w + ix;
        const a = e * (1 - fx1) * (1 - fy1),
          b = e * fx1 * (1 - fy1),
          c = e * (1 - fx1) * fy1,
          d = e * fx1 * fy1;
        light[at] += a;
        light[at + 1] += b;
        light[at + w] += c;
        light[at + w + 1] += d;
        if (shine) {
          glow[at] += a * shine;
          glow[at + 1] += b * shine;
          glow[at + w] += c * shine;
          glow[at + w + 1] += d * shine;
        }
      }
    }
    const [red, green, blue] = SAND;
    for (let i = 0; i < light.length; i++) {
      const v = light[i];
      if (v < 0.5) {
        pixels[i] = 0;
        continue;
      }
      const white = min(1, (glow[i] / v) * 1.3);
      pixels[i] =
        (min(255, v) << 24) |
        ((blue + (255 - blue) * white) << 16) |
        ((green + (255 - green) * white) << 8) |
        (red + (255 - red) * white);
    }
    rings.putImageData(frame, 0, 0);
  }

  function paintSky() {
    fx.clearRect(0, 0, W, H);
    fx.fillStyle = "#ffffff";
    for (const g of glints) {
      const f = 0.5 + 0.5 * sin(time * g.freq + g.phase);
      fx.globalAlpha = 0.12 + 0.8 * f * f * f;
      dot(fx, g.x, g.y, g.r * (0.7 + 0.4 * f));
    }
    // A shooting star now and then, over the open side of the sky.
    if (!shot && time > nextShot)
      shot = {
        start: time,
        x: W * (0.24 + rnd() * 0.16),
        y: H * (0.06 + rnd() * 0.16),
        len: W * (0.14 + rnd() * 0.1),
        slope: 0.3 + rnd() * 0.25,
      };
    if (shot) {
      const p = (time - shot.start) / 1.1;
      if (p >= 1) {
        shot = null;
        nextShot = time + 5 + rnd() * 5;
      } else {
        const x = shot.x - shot.len * p,
          y = shot.y + shot.len * p * shot.slope;
        const tail = min(0.4, p) * shot.len;
        const streak = fx.createLinearGradient(x, y, x + tail, y - tail * shot.slope);
        streak.addColorStop(0, "#ffffff");
        streak.addColorStop(1, "#ffffff00");
        fx.globalAlpha = sin(p * PI) * 0.8;
        fx.strokeStyle = streak;
        fx.lineWidth = 1.2;
        fx.beginPath();
        fx.moveTo(x, y);
        fx.lineTo(x + tail, y - tail * shot.slope);
        fx.stroke();
      }
    }
    fx.globalAlpha = 1;
  }

  function draw(now: number) {
    raf = 0;
    const dt = last ? min(75, now - last) / 1000 : 0.016;
    last = now;
    const target = cursor.on ? 1 : 0;
    if (calm.matches) {
      cursor.power = target;
      cursor.x = cursor.toX;
      cursor.y = cursor.toY;
    } else {
      time += dt;
      cursor.power += (target - cursor.power) * (1 - exp(-dt * 5));
      const follow = 1 - exp(-dt * 12);
      cursor.x += (cursor.toX - cursor.x) * follow;
      cursor.y += (cursor.toY - cursor.y) * follow;
    }
    paintGrains();
    paintSky();
    if (!calm.matches) play();
  }

  function play() {
    if (visible && W && H && !raf) raf = requestAnimationFrame(draw);
  }

  // Listens on the window, so the light also works under links and text.
  function move(event: PointerEvent) {
    const rect = main.getBoundingClientRect();
    const x = event.clientX - rect.left,
      y = event.clientY - rect.top;
    if (x < 0 || y < 0 || x > rect.width || y > rect.height) return leave();
    cursor.toX = x;
    cursor.toY = y;
    if (cursor.power < 0.05) {
      cursor.x = x;
      cursor.y = y;
    }
    cursor.on = true;
    play();
  }
  function leave() {
    if (!cursor.on) return;
    cursor.on = false;
    play();
  }
  function up(event: PointerEvent) {
    if (event.pointerType !== "mouse") leave();
  }

  const events = new AbortController();
  const options = { passive: true, signal: events.signal };
  window.addEventListener("pointermove", move, options);
  window.addEventListener("pointerdown", move, options);
  window.addEventListener("pointerup", up, options);
  window.addEventListener("pointercancel", leave, options);
  document.documentElement.addEventListener("pointerleave", leave, options);
  calm.addEventListener("change", play, options);

  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    last = 0;
    play();
    if (!visible) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  });
  seen.observe(main);
  const resized = new ResizeObserver(() => {
    if (main.clientWidth === W && main.clientHeight === H) return;
    window.clearTimeout(timer);
    timer = window.setTimeout(build, 70);
  });
  resized.observe(main);
  build();

  return () => {
    visible = false;
    events.abort();
    seen.disconnect();
    resized.disconnect();
    window.clearTimeout(timer);
    cancelAnimationFrame(raf);
    for (const canvas of [back, dust, front]) canvas.remove();
  };
}
