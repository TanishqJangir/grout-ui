"use client";

import { useEffect, useRef, type ReactNode } from "react";

// The planets drift in a line over the rim of an enormous Sun, all drawn in dots that grow with the light.
// A planet under the cursor bursts into its grains and gathers again. Anything inside sits on top.
export function PlanetParade({ className = "h-96", children }: { className?: string; children?: ReactNode }) {
  const sceneRef = useRef<HTMLDivElement>(null);

  useEffect(() => mountParade(sceneRef.current!), []);

  return (
    <div className={`relative isolate w-full overflow-hidden bg-[#07050a] ${className}`}>
      <div ref={sceneRef} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10" />
      {children}
    </div>
  );
}

type Colour = [red: number, green: number, blue: number];
type Planet = {
  size: number;
  tilt: number;
  grains: number;
  // The colour at a point of the globe; y runs from pole to pole.
  paint: (x: number, y: number, z: number) => Colour;
};

const { sin, cos, sqrt, abs, min, max, hypot, PI } = Math;
const mix = (a: Colour, b: Colour, t: number): Colour => {
  const f = min(1, max(0, t));
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
};
// Soft patches over a globe, from about -1 to 1.
const patches = (x: number, y: number, z: number) =>
  (sin(x * 3.1 + 2 * sin(y * 2.7 + 1)) + sin(y * 4.3 + 2 * sin(z * 3.3)) + sin(z * 3.7 + 2 * sin(x * 2.9 + 2))) / 2.2;

// All lengths are in heights of the scene. The Sun's rim is a circle far larger than the page, and the
// planets keep to a wider one around it.
const SUN = 1.62;
const TOP = -0.27; // where the rim is highest, from the middle of the page
const PATH = SUN + 0.35;

// In their order from the Sun, not to scale.
const PLANETS: Planet[] = [
  { size: 0.026, tilt: 0, grains: 2400, paint: (x, y, z) => mix([140, 128, 122], [232, 218, 204], 0.5 + patches(x * 2, y * 2, z * 2) / 2) },
  { size: 0.044, tilt: 0.05, grains: 5000, paint: (x, y, z) => mix([232, 150, 60], [255, 236, 180], 0.5 + patches(x, y * 3, z) / 2) },
  {
    size: 0.05,
    tilt: 0.41,
    grains: 9000,
    paint: (x, y, z) => {
      if (abs(y) > 0.88 || patches(x * 2.6 + 4, y * 3.4, z * 2.6) > 0.8) return [255, 255, 255]; // ice and clouds
      return patches(x * 1.3, y * 1.3, z * 1.3) > 0.1 ? [92, 214, 122] : [28, 116, 255];
    },
  },
  { size: 0.036, tilt: 0.44, grains: 4200, paint: (x, y, z) => (abs(y) > 0.92 ? [255, 240, 232] : mix([190, 52, 24], [255, 138, 80], 0.5 + patches(x * 1.6, y * 1.6, z * 1.6) / 2)) },
  {
    size: 0.125,
    tilt: 0.05,
    grains: 20000,
    paint: (x, y, z) => {
      const wave = 0.03 * sin(x * 9 + z * 7);
      const bands = mix([198, 92, 48], [255, 232, 200], 0.5 + 0.55 * sin((y + wave) * 17) + 0.25 * sin(y * 41));
      const spot = z > 0 ? hypot((y + 0.36) / 0.13, (x - 0.1) / 0.27) : 9; // the red spot, soft at its edge
      return mix([224, 74, 40], bands, (spot - 0.6) * 2);
    },
  },
  { size: 0.088, tilt: 0.36, grains: 11000, paint: (_, y) => mix([214, 150, 78], [255, 232, 170], 0.5 + 0.45 * sin(y * 15)) },
  { size: 0.06, tilt: 1.5, grains: 6500, paint: (_, y) => mix([72, 206, 214], [196, 255, 250], 0.5 + 0.5 * sin(y * 5)) },
  { size: 0.057, tilt: 0.49, grains: 6500, paint: (x, y, z) => mix([36, 62, 240], [96, 168, 255], 0.5 + patches(x, y * 3, z) / 2) },
];
const SATURN = 5;
const RINGS = 2.25; // how far they reach, in radii of the planet

// What a grain belongs to.
const STAR = 0,
  GLOBE = 1,
  RING = 2,
  SURFACE = 3,
  EMBER = 4,
  LOOP = 5,
  DISC = 6;

const VERT = `precision highp float;
attribute vec3 aPlace;
attribute vec3 aColour;
attribute vec4 aKind; // what it belongs to, which planet, its size, and a random number
uniform vec4 uBodies[8]; // where each planet is, its radius, and how far it has burst
uniform float uTilts[8];
uniform vec2 uRes;
uniform float uTime;
varying vec3 vColour;
varying float vWide; // across, in pixels
varying float vFade;

vec3 lean(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(c * p.x - s * p.y, s * p.x + c * p.y, p.z); }
vec3 spin(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x); }
// A point on a circle around the Sun, by its angle from the top.
vec2 around(float far, float angle) { return vec2(sin(angle) * far, cos(angle) * far + ${(TOP - SUN).toFixed(3)}); }
float boil(vec2 p) {
  return sin(p.x * 23. + uTime * .21 + 2.2 * sin(p.y * 17. - uTime * .16)) + sin(p.y * 29. - uTime * .19 + 2.2 * sin(p.x * 19. + uTime * .13))
    + .6 * sin(p.x * 61. - p.y * 47. + uTime * .5);
}

void main() {
  float kind = aKind.x, size = aKind.z, random = aKind.w, light = 1.;
  int which = int(aKind.y + .5);
  vec4 body = vec4(0.);
  float tilt = 0.;
  for (int i = 0; i < 8; i++) if (i == which) { body = uBodies[i]; tilt = uTilts[i]; }
  vec3 at = aPlace, colour = aColour;

  if (kind < .5) { // a star
    at.x *= uRes.x / uRes.y;
    light = .3 + .7 * pow(.5 + .5 * sin(uTime * (.4 + random * 1.4) + random * 40.), 2.);
  } else if (kind < 2.5) { // on a planet, or in its rings
    float burst = body.w;
    bool ring = kind > 1.5;
    vec3 n = lean(spin(aPlace, ring ? uTime * .5 / pow(length(aPlace), 1.5) : uTime * .22), tilt);
    if (ring) n = vec3(n.x, n.y * .94 + n.z * .34, n.z * .94 - n.y * .34);
    // Bursting, the grains fly out, each its own way, and wheel around.
    vec3 fly = n * (1. + burst * (.12 + 1.5 * random * random));
    fly = lean(fly, burst * (.5 + random) * .9);
    fly.xy += burst * .16 * vec2(sin(random * 91. + uTime), cos(random * 57. + uTime * .8));
    at = vec3(body.xy + fly.xy * body.z, fly.z * body.z);
    // The Sun is below, and a little on our side.
    vec3 sun = normalize(vec3((vec2(0., ${(TOP - SUN).toFixed(3)}) - body.xy) * .55, .62));
    if (ring) {
      light = .62;
    } else {
      light = .1 + 1.05 * pow(max(dot(n, sun), 0.), .85);
      light = mix(light * smoothstep(0., .16, n.z), .75, burst);
    }
    size *= body.z * uRes.y;
  } else if (kind < 3.5) { // on the face of the Sun: angle, and how far in from the rim
    float angle = mod(aPlace.x + uTime * .0035 + .8, 1.6) - .8;
    float far = ${SUN.toFixed(3)} * cos(aPlace.y);
    at = vec3(around(far, angle), .2);
    // Taken from where it is now, less the turning, so that no seam shows where the rows join.
    float heat = boil(vec2(angle - uTime * .0035, aPlace.y) * 2.1) * .27;
    light = clamp(.46 + heat, .08, 1.) + .5 * exp(-aPlace.y * 13.);
    colour = mix(vec3(.86, .1, .03), vec3(1., .5, .08), smoothstep(.05, .5, light));
    colour = mix(colour, vec3(1., .9, .62), smoothstep(.55, 1.15, light));
    size *= uRes.y;
  } else if (kind < 4.5) { // an ember, rising from the rim
    float age = fract(random + uTime * (.02 + .05 * fract(random * 7.)));
    float height = age * (.03 + .2 * aPlace.y * aPlace.y);
    at = vec3(around(${SUN.toFixed(3)} + height, aPlace.x + .02 * sin(age * 5. + random * 30.)), .3);
    light = (1. - age) * smoothstep(0., .06, age);
    size *= uRes.y;
  } else if (kind < 5.5) { // in a loop of fire: along it, across it, and which loop
    // An arch with both feet on the rim, made of many strands.
    float loop = aPlace.z, along = fract(aPlace.x + uTime * (.03 + .008 * loop));
    float strand = (1. + aPlace.y * 7.) * (.85 + .15 * sin(uTime * .23 + loop * 2.));
    float angle = mix(-.4, .36, fract(loop * .381 + .1)) - cos(along * 3.14159) * (.03 + .035 * fract(loop * .7)) * strand;
    float height = sin(along * 3.14159) * (.05 + .075 * fract(loop * .53)) * strand;
    height += .004 * sin(along * 26. + random * 6. + uTime);
    at = vec3(around(${SUN.toFixed(3)} + height - .004, angle), .3);
    light = (.3 + .9 * random) * (.45 + .55 * smoothstep(1., 0., along));
    size *= uRes.y;
  } else { // the dark side that hides what is behind a planet
    at = vec3(body.xy, 0.);
    size = body.z * 1.97 * uRes.y * (1. - smoothstep(0., .35, body.w));
  }

  // Dots grow with the light, as in a printed picture.
  vWide = size * (kind > 5.5 ? 1. : sqrt(clamp(light, 0., 1.4)));
  vColour = colour * (.72 + .28 * min(light, 1.));
  vFade = kind < .5 ? light : 1.;
  // Too small for a pixel: one pixel, but dimmer.
  if (vWide < 1.) { vFade *= vWide * vWide; vWide = 1.; }
  gl_PointSize = ceil(vWide) + 1.;
  gl_Position = vec4(at.xy * vec2(2. * uRes.y / uRes.x, 2.), -at.z, 1.);
}`;

const FRAG = `precision mediump float;
varying vec3 vColour;
varying float vWide;
varying float vFade;
void main() {
  float r = length(gl_PointCoord - .5) * (ceil(vWide) + 1.);
  float inside = clamp(vWide * .5 - r + .5, 0., 1.);
  if (inside <= 0.) discard;
  gl_FragColor = vec4(vColour, 1.) * inside * vFade;
}`;

const COVER = `attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`;
// The Sun's own light, behind the dots.
const GLOW = `precision highp float;
uniform vec2 uRes;
uniform float uTime;
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
void main() {
  vec2 p = (gl_FragCoord.xy - .5 * uRes) / uRes.y - vec2(0., ${(TOP - SUN).toFixed(3)});
  float far = length(p) - ${SUN.toFixed(3)}, angle = atan(p.x, p.y);
  vec3 c = mix(vec3(.04, .022, .05), vec3(.012, .012, .03), smoothstep(0., .75, far));
  if (far > 0.) {
    // Long faint rays that shift slowly.
    float rays = .75 + .25 * sin(angle * 34. + uTime * .11 + 2. * sin(angle * 13. - uTime * .07));
    c += vec3(1., .3, .08) * .62 * exp(-far * 26.) + vec3(.95, .2, .1) * .3 * rays * exp(-far * 7.5) + vec3(.5, .08, .2) * .2 * exp(-far * 2.8);
  } else {
    c = mix(vec3(.62, .12, .02), vec3(.17, .02, .015), smoothstep(0., .16, -far));
  }
  gl_FragColor = vec4(c + (hash(gl_FragCoord.xy) - .5) / 128., 1.);
}`;

// Every grain once: ten numbers each. They never change; the shader moves them.
function makeGrains() {
  const grains: number[] = [];
  let seed = 23;
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const add = (x: number, y: number, z: number, [r, g, b]: Colour, kind: number, body: number, size: number) =>
    grains.push(x, y, z, r / 255, g / 255, b / 255, kind, body, size, random());

  // The dark discs come first: they are drawn on their own.
  PLANETS.forEach(({ paint }, i) => add(0, 0, 0, paint(0.3, 0.2, 0.9).map((part) => part * 0.05 + 4) as Colour, DISC, i, 0));

  for (let i = 0; i < 1100; i++)
    add(random() - 0.5, random() * 0.86 - 0.36, -0.9, mix([176, 190, 255], [255, 214, 190], random()), STAR, 0, 0.9 + random() ** 7 * 2.4);

  // The face of the Sun, in even rows that crowd towards the rim, as they do on a ball.
  const step = 0.0066;
  for (let row = 0; row * step < 0.66 * SUN; row++) {
    const deep = (row * step) / SUN,
      count = Math.round((1.6 * SUN * cos(deep)) / step);
    for (let i = 0; i < count; i++) add(((i + (row % 2) / 2) / count) * 1.6, deep, 0, [255, 255, 255], SURFACE, 0, step * 1.02);
  }
  for (let i = 0; i < 5000; i++) add((random() - 0.5) * 1.4, random(), 0, mix([255, 70, 24], [255, 206, 120], random()), EMBER, 0, 0.0016 + random() ** 4 * 0.003);
  for (let i = 0; i < 7000; i++) {
    const across = (random() + random() + random() - 1.5) * 0.05;
    add(random(), across, i % 5, mix([255, 60, 30], [255, 190, 96], random()), LOOP, 0, 0.0014 + random() ** 3 * 0.0022);
  }

  PLANETS.forEach(({ grains: count, paint }, i) => {
    // Evenly over a globe, in a spiral from pole to pole.
    for (let k = 0; k < count; k++) {
      const y = 1 - (2 * (k + 0.5)) / count,
        side = sqrt(1 - y * y),
        turn = k * 2.39996323;
      const x = cos(turn) * side,
        z = sin(turn) * side;
      add(x, y, z, paint(x, y, z), GLOBE, i, sqrt((4 * PI) / count) * 1.08);
    }
  });
  // Saturn's rings, in rows, with the dark gap that splits them.
  for (let r = 1.28; r < RINGS; r += 0.034) {
    if (abs(r - 1.95) < 0.04) continue;
    const count = Math.round((2 * PI * r) / 0.036),
      shade = 0.62 + 0.38 * sin(r * 23) * sin(r * 7);
    for (let i = 0; i < count; i++) {
      const turn = ((i + random() * 0.3) / count) * 2 * PI;
      add(cos(turn) * r, 0, sin(turn) * r, mix([150, 92, 62], [255, 226, 176], shade), RING, SATURN, 0.026 + 0.012 * shade);
    }
  }
  return new Float32Array(grains);
}

function makePainter(gl: WebGLRenderingContext) {
  const makeProgram = (vertex: string, fragment: string, names: string[]) => {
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
    names.forEach((name, i) => gl.bindAttribLocation(program, i, name));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost())
      throw new Error(gl.getProgramInfoLog(program) ?? "PlanetParade: shader failed");
    return { program, at: (name: string) => gl.getUniformLocation(program, name) };
  };
  const dust = makeProgram(VERT, FRAG, ["aPlace", "aColour", "aKind"]);
  const glow = makeProgram(COVER, GLOW, ["p"]);
  const makeBuffer = (data: Float32Array) => {
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return buffer;
  };
  const data = makeGrains();
  const grains = makeBuffer(data);
  // One triangle that covers the screen.
  const cover = makeBuffer(new Float32Array([-1, -1, 3, -1, -1, 3]));
  const discs = PLANETS.length;

  const [bodies, tilts, res, clock] = ["uBodies", "uTilts", "uRes", "uTime"].map(dust.at);
  const [glowRes, glowClock] = ["uRes", "uTime"].map(glow.at);
  gl.useProgram(dust.program);
  gl.uniform1fv(tilts, PLANETS.map(({ tilt }) => tilt));
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.enableVertexAttribArray(0);

  return (time: number, places: Float32Array) => {
    const { width, height } = gl.canvas;
    gl.viewport(0, 0, width, height);
    gl.clear(gl.DEPTH_BUFFER_BIT);

    gl.useProgram(glow.program);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.bindBuffer(gl.ARRAY_BUFFER, cover);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.disableVertexAttribArray(1);
    gl.disableVertexAttribArray(2);
    gl.uniform2f(glowRes, width, height);
    gl.uniform1f(glowClock, time);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.useProgram(dust.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, grains);
    [3, 3, 4].forEach((size, i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, 40, [0, 12, 24][i]);
    });
    gl.uniform4fv(bodies, places);
    gl.uniform2f(res, width, height);
    gl.uniform1f(clock, time);

    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.drawArrays(gl.POINTS, 0, discs);
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.drawArrays(gl.POINTS, discs, data.length / 10 - discs);
    gl.depthMask(true);
  };
}

function mountParade(main: HTMLDivElement) {
  // Made here, not in the markup: a context that was given back cannot be used again.
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false });
  if (!gl) return; // the dark background stays
  main.appendChild(canvas);

  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let paint: ReturnType<typeof makePainter> | null = makePainter(gl);
  let time = 30,
    last = 0,
    raf = 0,
    visible = false;
  // Each planet: x, y, radius, and how far it has burst.
  const places = new Float32Array(PLANETS.length * 4);
  // Where the cursor is, in heights of the scene from its middle. Far off until it is known.
  const cursor = { x: 9, y: 9 };

  // Puts the planets on their path, one after the other, and brings back at one end what left at the other.
  function place(step: number) {
    const aspect = canvas.width / canvas.height;
    const wide = PLANETS.map(({ size }, i) => (i === SATURN ? size * RINGS : size));
    const taken = wide.reduce((sum, half) => sum + half * 2, 0);
    const length = max(taken + 0.72, aspect * 1.1 + 0.5);
    const gap = (length - taken) / PLANETS.length;
    let along = 0;
    PLANETS.forEach(({ size }, i) => {
      along += gap / 2 + wide[i];
      const angle = (((along + time * 0.011) % length) - length / 2) / PATH;
      along += wide[i] + gap / 2;
      const x = sin(angle) * PATH,
        y = cos(angle) * PATH + TOP - SUN + 0.012 * sin(time * 0.3 + i * 2);
      const near = hypot(cursor.x - x, cursor.y - y) < size + 0.035 ? 1 : 0;
      // Quick to burst, slow to gather.
      const burst = places[i * 4 + 3];
      places.set([x, y, size, burst + (near - burst) * (1 - Math.exp(-step * (near ? 3.2 : 1.5)))], i * 4);
    });
  }
  function draw() {
    if (!canvas.width || !canvas.height) return;
    paint?.(time, places);
  }
  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    const step = last ? min(0.1, (now - last) / 1000) : 0;
    last = now;
    time += step;
    place(step);
    draw();
  }
  function play() {
    cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
    if (visible && !calm.matches) raf = requestAnimationFrame(loop);
    else draw();
  }
  function size() {
    const W = main.clientWidth,
      H = main.clientHeight;
    const ratio = min(devicePixelRatio || 1, 2, sqrt(3200000 / (W * H || 1)));
    canvas.width = Math.round(W * ratio);
    canvas.height = Math.round(H * ratio);
    if (W && H) place(0);
    draw();
  }

  // Listens on the window, so the planets also answer under links and text.
  function move(event: PointerEvent) {
    if (event.pointerType === "touch") return;
    const rect = main.getBoundingClientRect();
    if (!rect.height) return;
    cursor.x = (event.clientX - rect.left - rect.width / 2) / rect.height;
    cursor.y = 0.5 - (event.clientY - rect.top) / rect.height;
  }
  function leave() {
    cursor.x = 9;
  }

  const events = new AbortController();
  const { signal } = events;
  const options = { passive: true, signal };
  window.addEventListener("pointermove", move, options);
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
    play();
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
