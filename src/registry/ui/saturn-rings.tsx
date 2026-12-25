"use client";

import { useEffect, useRef, type ReactNode } from "react";

// Saturn's rings without the planet: a wide disc of ice grains around an open middle, seen from above at a slant.
// Grains near the cursor light up in bright white, and fade softly behind it. Anything inside it sits on top.
export function SaturnRings({ className = "h-96", children }: { className?: string; children?: ReactNode }) {
  const sceneRef = useRef<HTMLDivElement>(null);

  useEffect(() => mountRings(sceneRef.current!), []);

  return (
    <div className={`relative isolate w-full overflow-hidden bg-[#040405] ${className}`}>
      <div ref={sceneRef} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10" />
      {children}
    </div>
  );
}

const { sin, cos, sqrt, exp, hypot, max, min, round, ceil, PI } = Math;

function randomFrom(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// Everything is counted in radii of the opening: a flat oval, this much as high as it is wide.
const FLAT = 0.42;
// Each ring further out opens wider than the last, as if we stood close to its near side.
const OPEN = 0.6;
// How far the whole disc leans.
const ROLL = 0.3;
const OUTER = 3.3;
const LANES = 190;
// The cursor's trail: how many marks, how far apart in heights of the scene, and how long one lasts in seconds.
const TRAIL = 40;
const GAP = 0.035;
const LIFE = 1.3;

// What the shaders share: the view.
const SHARED = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec3 uPlace; // the middle of the opening, in heights of the scene from its middle, and its radius
const float FLAT = ${FLAT}, OPEN = ${OPEN};
const mat2 LEAN = mat2(${cos(ROLL)}, ${sin(ROLL)}, ${-sin(ROLL)}, ${cos(ROLL)});
float high(float r) { return FLAT + OPEN * (r - 1.); }
// Dark at the bottom left, where the text goes.
float open(vec2 p) { return .08 + .92 * smoothstep(-.62, .02, p.y + p.x * .32); }
`;

const COVER = `#version 300 es
in vec4 aPlace;
void main() { gl_Position = vec4(aPlace.xy, 0., 1.); }`;

// The haze under the grains, the lit edge of the opening, and the wall inside it.
const SHEET = `${SHARED}
out vec4 colour;
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
// How far a place is outside an oval, in pixels. Less than nothing inside.
float outside(vec2 q) {
  float e = length(vec2(q.x, q.y / FLAT));
  return (e - 1.) * e / length(vec2(q.x, q.y / FLAT / FLAT)) * uPlace.z * uRes.y;
}
void main() {
  vec2 p = (gl_FragCoord.xy - .5 * uRes) / uRes.y, q = transpose(LEAN) * (p - uPlace.xy) / uPlace.z;
  float pixel = uRes.y / 800., rim = outside(q), low = outside(q + vec2(0., .11));
  float tip = exp(-1.2 * max(0., q.x + 1.)); // the turn is the brightest
  float near = smoothstep(.06, -.1, q.y), v = 0.;
  if (rim > 0.) {
    // Which ring is this?
    float from = 1., to = 9.;
    for (int i = 0; i < 12; i++) {
      float r = .5 * (from + to);
      if (length(vec2(q.x / r, q.y / high(r))) > 1.) from = r; else to = r;
    }
    v = (.17 * exp(-(from - 1.) * 2.4) + .05 * exp(-(from - 1.) * .9)) * mix(.6, 1., near);
    v += .3 * exp(-rim / pixel / 9.) * (.45 + .55 * tip);
  } else if (low > 0. && q.y > -.11) {
    float ribs = .5 + .5 * sin(q.x * 450.);
    v = .055 + .02 * ribs + .4 * exp(-low * low / pixel / pixel) * smoothstep(-1., -.9, q.x);
  }
  v += (.62 + .38 * tip) * exp(-rim * rim / pixel / pixel / 1.3);
  v = v * open(p) + .035 * exp(-3. * dot(p + vec2(.32 * uRes.x / uRes.y, 0.), p + vec2(.32 * uRes.x / uRes.y, 0.)));
  colour = vec4(vec3(.012, .012, .014) + vec3(.98, .98, 1.) * v + (hash(gl_FragCoord.xy) - .5) / 90., 1.);
}`;

const GRAIN = `${SHARED}
uniform float uGlow; // 0 for the grains, 1 for the bright white dots over them
uniform vec3 uTrail[${TRAIL}]; // where the cursor was, and how strong its light is there
uniform float uBrush;
in vec4 aPlace; // ring and turn (for a star: its place in the sky), what it is, a random number
out vec4 vColour;
out vec2 vAlong; // which way a grain is stretched
out float vWide;
void main() {
  float r = aPlace.x, kind = aPlace.z, random = aPlace.w;
  float other = fract(random * 57.), third = fract(random * 911.);
  vec2 place;
  float wide, power;
  vAlong = vec2(0.);
  if (kind > 2.5) {
    // A shooting star now and then: a row of dots, brightest at its head.
    float beat = uTime / 6.5, turn = fract(sin(floor(beat) * 78.23) * 437.5), run = fract(beat) * 5.;
    vec2 way = vec2(-.42, -.13 - .1 * turn);
    place = vec2(uRes.x / uRes.y * (-.12 - .2 * turn), .44 - .1 * turn) + way * (run - .32 * aPlace.y * min(run, 1.));
    wide = .0024 * (1. - .7 * aPlace.y);
    power = run < 1. ? sin(run * 3.1416) * pow(1. - aPlace.y, 2.) * .8 : 0.;
  } else if (kind > 1.5) {
    place = (aPlace.xy - .5) * vec2(uRes.x / uRes.y, 1.);
    wide = .0014 + .0026 * pow(other, 9.);
    power = (.12 + .7 * third) * (.6 + .4 * sin(uTime * (.6 + 1.7 * other) + random * 90.));
  } else {
    float turn = aPlace.y - uTime * .035 / r, side = sin(turn);
    float far = (r - 1.) / ${(OUTER - 1).toFixed(2)};
    float ring = r + (third - .5) * .004 * (1. + 2. * far); // a little out of line
    place = vec2(ring * cos(turn), -high(ring) * side);
    if (kind > .5) {
      // Loose ice that glints over the far edge.
      place.y += .09 * third * third;
      wide = .0013;
      power = (.1 + .8 * other * other) * smoothstep(.12, -.1, side) * exp(-(r - 1.) * 1.2) * 1.4;
    } else {
      vAlong = normalize(vec2(-r * side, -high(r) * cos(turn)));
      float bands = .84 + .14 * sin(r * 12. + 1.) + .12 * sin(r * 31.) + .08 * sin(r * 85.);
      power = (.15 + .8 * pow(third, 1.8)) * bands * (.8 + .7 * exp(-(r - 1.) * 4.5));
      power *= .4 + .6 * smoothstep(-.3, .4, side);
      power *= .5 + .5 * smoothstep(0., .3, abs(side)); // they crowd at the turn
      power *= smoothstep(1., .45, far);
      if (fract(random * 313.) < .02 + .4 * far) power = 0.;
      wide = .0018 + .0013 * far + .0006 * other;
    }
    place = LEAN * place * uPlace.z + uPlace.xy;
    vAlong = LEAN * vAlong;
    power *= open(place);
  }

  if (uGlow > .5) {
    // Marks melt into one another, so the trail has no steps.
    float glow = 0.;
    bool seen = power > .01 && abs(place.x) < .52 * uRes.x / uRes.y;
    for (int i = 0; seen && i < ${TRAIL}; i++) {
      vec2 away = (place - uTrail[i].xy) / uBrush;
      glow += uTrail[i].z * exp(-2.2 * dot(away, away));
    }
    glow = smoothstep(.0, 1., 1. - exp(-1.3 * glow)) * min(1., power * 3.);
    vColour = vec4(glow);
    vAlong = vec2(0.);
    wide = wide * (kind > 1.5 ? 1.8 : 1.35);
    if (glow < .02) place = vec2(9.);
  } else {
    // No alpha: these add their light to what is there.
    vColour = vec4(vec3(.98, .98, 1.) * power, 0.);
  }
  vWide = wide * uRes.y;
  if (vWide < 1.4) { vColour *= vWide * vWide / 1.96; vWide = 1.4; }
  gl_PointSize = ceil(vWide) + 1.;
  gl_Position = vec4(place * 2. * vec2(uRes.y / uRes.x, 1.), 0., 1.);
}`;

const DOT = `#version 300 es
precision highp float;
in vec4 vColour;
in vec2 vAlong;
in float vWide;
out vec4 colour;
void main() {
  vec2 p = (gl_PointCoord - .5) * vec2(1., -1.) * (ceil(vWide) + 1.);
  float across = dot(p, vec2(-vAlong.y, vAlong.x));
  float r = sqrt(dot(p, p) + 1.6 * across * across); // thinner across than along
  colour = vColour * clamp(vWide * .5 - r + .5, 0., 1.);
}`;

// Four numbers for each grain and star. They never change; the shader moves them.
function makeGrains() {
  const random = randomFrom(90);
  const grains: number[] = [];
  for (let lane = 0; lane < LANES; lane++) {
    const r = 1.003 + (OUTER - 1) * (lane / LANES) ** 1.15;
    const count = ceil((2 * PI * r) / (0.0125 + 0.003 * (r - 1)));
    const start = random();
    for (let i = 0; i < count; i++) grains.push(r, ((i + start + random() * 0.4) / count) * 2 * PI, 0, random());
  }
  for (let i = 0; i < 14000; i++) grains.push(1 + 1.8 * random() ** 2, random() * 2 * PI, 1, random());
  for (let i = 0; i < 1500; i++) grains.push(random(), random(), 2, random());
  for (let i = 0; i < 160; i++) grains.push(0, i / 160, 3, 0);
  return new Float32Array(grains);
}

function makePainter(gl: WebGL2RenderingContext) {
  const makePass = (vertex: string, fragment: string, data: Float32Array, mode: number) => {
    const program = gl.createProgram()!;
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.bindAttribLocation(program, 0, "aPlace");
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost())
      throw new Error(gl.getProgramInfoLog(program) ?? "SaturnRings: shader failed");
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const [res, clock, place, trail, brush, glow] = ["uRes", "uTime", "uPlace", "uTrail", "uBrush", "uGlow"].map((name) =>
      gl.getUniformLocation(program, name),
    );
    return { program, buffer, mode, count: data.length / 4, res, clock, place, trail, brush, glow };
  };
  // One triangle that covers the screen, then the grains.
  const sheet = makePass(COVER, SHEET, new Float32Array([-1, -1, 0, 0, 3, -1, 0, 0, -1, 3, 0, 0]), gl.TRIANGLES);
  const grains = makePass(GRAIN, DOT, makeGrains(), gl.POINTS);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.enableVertexAttribArray(0);

  return (time: number, marks: Float32Array) => {
    const { width, height } = gl.canvas;
    const wide = width / height;
    gl.viewport(0, 0, width, height);
    for (const pass of [sheet, grains]) {
      gl.useProgram(pass.program);
      gl.bindBuffer(gl.ARRAY_BUFFER, pass.buffer);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
      gl.uniform2f(pass.res, width, height);
      gl.uniform1f(pass.clock, time);
      // To the right on a wide page, at the top on a tall one.
      if (wide > 1) gl.uniform3f(pass.place, wide * 0.15, 0.13, min(0.5, wide * 0.27));
      else gl.uniform3f(pass.place, wide * 0.1, 0.2, wide * 0.52);
      gl.uniform3fv(pass.trail, marks);
      gl.uniform1f(pass.brush, min(0.2, wide * 0.26));
      gl.uniform1f(pass.glow, 0);
      gl.drawArrays(pass.mode, 0, pass.count);
    }
    if (!marks.some((part, i) => i % 3 === 2 && part > 0)) return;
    gl.uniform1f(grains.glow, 1);
    gl.drawArrays(grains.mode, 0, grains.count);
  };
}

function mountRings(main: HTMLDivElement) {
  // Made here, not in the markup: a context that was given back cannot be used again.
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
  if (!gl) return; // the dark background stays
  main.appendChild(canvas);

  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let paint: ReturnType<typeof makePainter> | null = makePainter(gl);
  let time = 30,
    last = 0,
    raf = 0,
    visible = false;
  // In heights of the scene from its middle. The brush follows softly, and `power` fades it in and out.
  const cursor = { x: 0, y: 0, toX: 0, toY: 0, on: false, power: 0 };
  let trail: { x: number; y: number; power: number; age: number }[] = [];
  const marks = new Float32Array(TRAIL * 3);

  function follow(step: number) {
    const pace = 1 - exp(-step * 14);
    const fromX = cursor.x,
      fromY = cursor.y;
    cursor.x += (cursor.toX - cursor.x) * pace;
    cursor.y += (cursor.toY - cursor.y) * pace;
    cursor.power += ((cursor.on ? 1 : 0) - cursor.power) * (1 - exp(-step * (cursor.on ? 9 : 4)));
    if (cursor.power < 0.004) cursor.power = 0;

    for (const mark of trail) mark.age += step / LIFE;
    trail = trail.filter((mark) => mark.age < 1);
    // Marks at even gaps along the way since the last one, however quick the cursor is.
    const from = trail.at(-1) ?? { x: fromX, y: fromY };
    const far = hypot(cursor.x - from.x, cursor.y - from.y);
    if (cursor.power)
      for (let gone = GAP; gone <= far; gone += GAP) {
        const part = gone / far;
        trail.push({ x: from.x + (cursor.x - from.x) * part, y: from.y + (cursor.y - from.y) * part, power: cursor.power, age: 0 });
      }
    trail = trail.slice(1 - TRAIL);

    marks.fill(0);
    marks.set([cursor.x, cursor.y, cursor.power * 1.6]);
    trail.forEach((mark, i) => {
      // Swells quickly, then fades for the rest of its life. Those about to be dropped have faded too.
      const swell = min(1, mark.age * 9);
      const room = min(1, (i + TRAIL - trail.length) / 10);
      marks.set([mark.x, mark.y, mark.power * swell * (1 - mark.age) ** 2 * room * 0.7], (i + 1) * 3);
    });
  }
  function draw() {
    if (canvas.width && canvas.height) paint?.(time, marks);
  }
  function loop(now: number) {
    const step = last ? min(0.1, (now - last) / 1000) : 0;
    last = now;
    if (!calm.matches) time += step;
    follow(step);
    draw();
    // With reduced motion only the light moves, and only until it has faded.
    raf = !calm.matches || cursor.on || cursor.power || trail.length ? requestAnimationFrame(loop) : 0;
  }
  function play() {
    if (!visible || raf) return;
    last = 0;
    raf = requestAnimationFrame(loop);
  }
  function size() {
    const W = main.clientWidth,
      H = main.clientHeight;
    const ratio = min(devicePixelRatio || 1, 2, sqrt(3200000 / max(1, W * H)));
    canvas.width = round(W * ratio);
    canvas.height = round(H * ratio);
    draw();
  }

  // Listens on the window, so the grains also answer under links and text.
  function move(event: PointerEvent) {
    const rect = main.getBoundingClientRect();
    const x = event.clientX - rect.left,
      y = event.clientY - rect.top;
    if (x < 0 || y < 0 || x > rect.width || y > rect.height || !rect.height) return leave();
    cursor.toX = (x - rect.width / 2) / rect.height;
    cursor.toY = 0.5 - y / rect.height;
    if (!cursor.on && cursor.power < 0.05) {
      cursor.x = cursor.toX;
      cursor.y = cursor.toY;
      trail = [];
    }
    cursor.on = true;
    play();
  }
  function leave() {
    cursor.on = false;
  }

  const events = new AbortController();
  const { signal } = events;
  const options = { passive: true, signal };
  window.addEventListener("pointermove", move, options);
  window.addEventListener("pointerdown", move, options);
  window.addEventListener("pointerup", (event) => event.pointerType !== "mouse" && leave(), options);
  window.addEventListener("pointercancel", leave, options);
  document.documentElement.addEventListener("pointerleave", leave, options);
  calm.addEventListener("change", play, options);
  canvas.addEventListener(
    "webglcontextlost",
    (event) => {
      event.preventDefault();
      paint = null;
    },
    { signal },
  );
  canvas.addEventListener(
    "webglcontextrestored",
    () => {
      paint = makePainter(gl);
      draw();
    },
    { signal },
  );
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) return play();
    cancelAnimationFrame(raf);
    raf = 0;
  });
  seen.observe(main);
  const resized = new ResizeObserver(size);
  resized.observe(main);

  return () => {
    cancelAnimationFrame(raf);
    events.abort();
    seen.disconnect();
    resized.disconnect();
    // Browsers allow only a few contexts at once: hand this one back.
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    canvas.remove();
  };
}
