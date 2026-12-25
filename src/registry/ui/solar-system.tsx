"use client";

import { useEffect, useRef, type ReactNode } from "react";

// The Sun and its eight planets, built from about a hundred thousand grains of light. The cursor tips the
// view and scatters the grains it passes. Anything inside it sits on top.
export function SolarSystem({ className = "h-96", children }: { className?: string; children?: ReactNode }) {
  const sceneRef = useRef<HTMLDivElement>(null);

  useEffect(() => mountSystem(sceneRef.current!), []);

  return (
    <div className={`relative isolate w-full overflow-hidden bg-[#040409] ${className}`}>
      <div ref={sceneRef} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10" />
      {children}
    </div>
  );
}

type Colour = [red: number, green: number, blue: number];
type Planet = {
  orbit: number;
  size: number;
  start: number; // where on its orbit it begins
  tilt: number;
  grains: number;
  // The colour at a point of the globe; y runs from pole to pole.
  paint: (x: number, y: number, z: number) => Colour;
};

const { sin, cos, sqrt, abs, min, max, PI } = Math;
const mix = (a: Colour, b: Colour, t: number): Colour => {
  const f = min(1, max(0, t));
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
};
// Soft patches over a globe, from about -1 to 1.
const patches = (x: number, y: number, z: number) =>
  (sin(x * 3.1 + 2 * sin(y * 2.7 + 1)) + sin(y * 4.3 + 2 * sin(z * 3.3)) + sin(z * 3.7 + 2 * sin(x * 2.9 + 2))) / 2.2;

// In units of the Sun's radius. The order and the tilts are real; the sizes and distances are drawn
// closer together, or most planets would be too small to see.
const PLANETS: Planet[] = [
  // Mercury, Venus, Earth, Mars
  { orbit: 1.75, size: 0.12, start: 2.5, tilt: 0, grains: 1500, paint: (x, y, z) => mix([150, 138, 126], [214, 200, 184], patches(x * 2, y * 2, z * 2)) },
  { orbit: 2.4, size: 0.2, start: 0.7, tilt: 0.05, grains: 2600, paint: (x, y, z) => mix([224, 168, 92], [255, 232, 178], 0.5 + patches(x, y * 3, z) / 2) },
  {
    orbit: 3.15,
    size: 0.23,
    start: 2.75,
    tilt: 0.41,
    grains: 4200,
    paint: (x, y, z) => {
      if (abs(y) > 0.9) return [240, 248, 255];
      if (patches(x * 2.6 + 4, y * 2.6, z * 2.6) > 0.75) return [235, 244, 255]; // clouds
      return patches(x * 1.2, y * 1.2, z * 1.2) > 0.15 ? [96, 176, 98] : [44, 122, 255];
    },
  },
  { orbit: 3.9, size: 0.17, start: 5.35, tilt: 0.44, grains: 2400, paint: (x, y, z) => (abs(y) > 0.93 ? [250, 236, 226] : mix([176, 66, 34], [246, 136, 82], 0.5 + patches(x * 1.6, y * 1.6, z * 1.6) / 2)) },
  // Jupiter, with its bands and its red spot
  {
    orbit: 6.1,
    size: 0.66,
    start: 0.52,
    tilt: 0.05,
    grains: 20000,
    paint: (x, y, z) => {
      if (((y + 0.36) / 0.13) ** 2 + ((x - 0.1) / 0.26) ** 2 < 1 && z > 0) return [226, 88, 54];
      const wave = 0.03 * sin(x * 9 + z * 7);
      return mix([164, 104, 66], [250, 226, 190], 0.5 + 0.5 * sin((y + wave) * 17) + 0.25 * sin(y * 41));
    },
  },
  // Saturn, Uranus, Neptune
  { orbit: 7.9, size: 0.5, start: 3.42, tilt: 0.47, grains: 12000, paint: (_, y) => mix([196, 150, 92], [252, 226, 168], 0.5 + 0.4 * sin(y * 14)) },
  { orbit: 9.5, size: 0.34, start: 5.6, tilt: 1.7, grains: 4200, paint: (_, y) => mix([116, 208, 220], [190, 244, 246], 0.5 + y / 2) },
  { orbit: 10.8, size: 0.33, start: 4.25, tilt: 0.49, grains: 4200, paint: (x, y, z) => mix([38, 82, 226], [104, 160, 255], 0.5 + patches(x, y * 3, z) / 2) },
];
const SATURN = 5;

// What a grain belongs to.
const STAR = 0,
  GLOBE = 1,
  RING = 2,
  LANE = 3,
  FLARE = 4,
  DISC = 5;

const VERT = `precision highp float;
attribute vec3 aPlace;
attribute vec3 aColour;
attribute vec4 aKind; // what it belongs to, which body (0 is the Sun), its size, and a random number
uniform vec4 uBodies[9]; // where each body is, and its radius
uniform float uTilts[9];
uniform mat3 uTurn;
uniform vec2 uLens;
uniform vec2 uRes;
uniform float uTime;
uniform float uDots; // device pixels to a page pixel
uniform vec3 uCursor; // in device pixels from the middle, and how much it is felt
varying vec4 vColour;
varying float vDisc;

vec3 lean(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(c * p.x - s * p.y, s * p.x + c * p.y, p.z); }
vec3 spin(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x); }

void main() {
  float kind = aKind.x, size = aKind.z, random = aKind.w;
  int which = int(aKind.y + .5);
  vec4 body = vec4(0.);
  float tilt = 0.;
  for (int i = 0; i < 9; i++) if (i == which) { body = uBodies[i]; tilt = uTilts[i]; }
  vec3 eye = vec3(0., 0., DISTANCE) * uTurn; // the camera, in the system's own space
  vec3 world = aPlace;
  float bright = 1.;

  if (kind < .5) { // a star, far away
    bright = .35 + .65 * pow(.5 + .5 * sin(uTime * (.4 + random * 1.6) + random * 40.), 2.);
  } else if (kind < 1.5) { // on a globe
    vec3 n = lean(spin(aPlace, uTime * (which == 0 ? .05 : .35)), tilt);
    world = body.xyz + n * body.w;
    float seen = dot(n, normalize(eye - world));
    bright = smoothstep(0., .12, seen);
    if (which == 0) {
      // The Sun boils: patches of it brighten and dim, and its rim is a deeper colour.
      bright *= .5 + .35 * sin(aPlace.x * 9. + uTime * .5 + 3. * sin(aPlace.y * 7. - uTime * .3)) + .5 * seen;
    } else {
      // Lit by the Sun, and a little from our side, so that near planets do not turn into black balls.
      bright *= .1 + .95 * smoothstep(-.12, .9, dot(n, -normalize(body.xyz))) + .42 * seen * seen;
    }
  } else if (kind < 2.5) { // in Saturn's rings
    vec3 flat_ = lean(spin(aPlace, uTime * .5 / pow(length(aPlace), 1.5)), tilt);
    world = body.xyz + flat_ * body.w;
    // The planet's shadow falls across them.
    vec3 away = normalize(body.xyz);
    float behind = dot(flat_, away);
    bright = behind > 0. && length(flat_ - away * behind) < 1. ? .06 : .8;
  } else if (kind < 3.5) { // on an orbit: distance, height and angle
    float turn = aPlace.z;
    if (which > 0) {
      // Brightest just behind the planet, like a wake.
      float back = mod(atan(body.z, body.x) - turn, 6.28319);
      bright = .16 + .95 * exp(-back * 1.5);
    } else {
      turn += uTime * SPEED / pow(aPlace.x, 1.5);
    }
    world = vec3(cos(turn) * aPlace.x, aPlace.y, sin(turn) * aPlace.x);
  } else if (kind < 4.5) { // thrown off by the Sun
    float age = fract(random + uTime * (.03 + .05 * fract(random * 7.)));
    vec3 n = spin(aPlace, uTime * .05 + age * .5);
    world = n * (1. + age * (.18 + .5 * fract(random * 13.)));
    bright = (1. - age) * smoothstep(0., .08, age) * .7;
  } else {
    world = body.xyz;
  }

  vec3 at = uTurn * world;
  float depth = DISTANCE - at.z;
  // Stars do not come closer, so they keep one size.
  float dots = kind < .5 ? size * uDots : size * uLens.y * uRes.y * .5 / max(depth, .1);
  if (kind > .5) bright *= smoothstep(1.5, 5., depth);

  vec2 spot = at.xy * uLens / depth + vec2(0., SINK);
  vec2 away = spot * uRes * .5 - uCursor.xy;
  float reach = 95. * uDots, close = max(0., 1. - length(away) / reach) * uCursor.z;
  close *= close;
  // The Sun is bright already, and a hole in it would show.
  if (which == 0 && kind > .5 && kind < 1.5) close *= .22;
  vec3 colour = aColour;
  if (kind < 4.5) {
    spot += normalize(away + .001) * close * (.35 + random) * 30. * uDots / (uRes * .5);
    colour = mix(colour, vec3(1.), close * .7);
    bright *= 1. + close * 1.6;
    // Too small for a pixel: one pixel, but dimmer.
    bright *= min(1., dots * dots);
    dots = max(dots, 1.);
  }
  gl_Position = vec4(spot * depth, (depth * 100.5 - 100.) / 99.5, depth);
  gl_PointSize = dots;
  vColour = vec4(colour * bright, 1.);
  vDisc = kind > 4.5 ? 1. : 0.;
}`
  .replaceAll("DISTANCE", "19.")
  .replaceAll("SPEED", ".55")
  .replaceAll("SINK", "-.2")
  .replaceAll("flat_", "level");

const FRAG = `precision mediump float;
varying vec4 vColour;
varying float vDisc;
void main() {
  float r = length(gl_PointCoord - .5) * 2.;
  if (r > 1.) discard;
  // Discs are solid: they hide what is behind a planet. Grains are soft.
  gl_FragColor = vec4(vColour.rgb * (vDisc > .5 ? 1. : 1. - r * r * .8), 1.);
}`;

const COVER = `attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`;
// The light around the Sun, and a faint cloud of dust across the sky.
const GLOW = `precision highp float;
uniform vec2 uRes;
uniform vec3 uSun; // where it is in pixels, and its radius
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
void main() {
  float r = length(gl_FragCoord.xy - uSun.xy) / uSun.z;
  vec3 c = vec3(.016, .016, .036);
  c += vec3(1., .42, .1) * .42 * exp(-max(r - 1., 0.) * 1.5);
  c += vec3(.75, .2, .06) * .15 * exp(-r * .33);
  vec2 p = (gl_FragCoord.xy - .5 * uRes) / uRes.y;
  float dust = p.y - .5 * p.x - .12 + .06 * sin(p.x * 5. + 1.) + .03 * sin(p.x * 11.);
  c += vec3(.05, .06, .15) * exp(-dust * dust * 14.);
  gl_FragColor = vec4(c + (hash(gl_FragCoord.xy) - .5) / 128., 1.);
}`;

// Every grain once: ten numbers each. They never change; the shader moves them.
function makeGrains() {
  const grains: number[] = [];
  let seed = 11;
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const add = (x: number, y: number, z: number, [r, g, b]: Colour, strength: number, kind: number, body: number, size: number) =>
    grains.push(x, y, z, (r / 255) * strength, (g / 255) * strength, (b / 255) * strength, kind, body, size, random());
  // Evenly over a globe, in a spiral from pole to pole.
  const around = (count: number, each: (x: number, y: number, z: number) => void) => {
    for (let i = 0; i < count; i++) {
      const y = 1 - (2 * (i + 0.5)) / count,
        side = sqrt(1 - y * y),
        turn = i * 2.39996 + random() * 0.03;
      each(cos(turn) * side, y, sin(turn) * side);
    }
  };

  // The discs come first: they are drawn on their own.
  add(0, 0, 0, [214, 84, 14], 1, DISC, 0, 1.97);
  PLANETS.forEach(({ size, paint }, i) => add(0, 0, 0, paint(0.3, 0.2, 0.9), 0.13, DISC, i + 1, size * 1.96));

  around(3600, (x, y, z) => {
    const size = 1.1 + random() ** 5 * 2.2;
    add(x * 60, y * 60, z * 60, mix([170, 196, 255], [255, 226, 196], random()), 0.6 + random() * 0.6, STAR, 0, size);
  });
  around(26000, (x, y, z) => add(x, y, z, mix([255, 96, 16], [255, 214, 120], 0.5 + patches(x * 3, y * 3, z * 3) / 1.6), 0.36, GLOBE, 0, 0.045));
  around(9000, (x, y, z) => add(x, y, z, mix([255, 88, 20], [255, 190, 90], random()), 0.6, FLARE, 0, 0.02));

  PLANETS.forEach(({ orbit, size, grains: count, paint }, i) => {
    around(count, (x, y, z) => add(x, y, z, paint(x, y, z), 0.36 + random() * 0.16, GLOBE, i + 1, size * sqrt(12.6 / count) * 1.9));
    const lane = Math.round(orbit * 420);
    for (let k = 0; k < lane; k++) {
      const drift = (random() - 0.5) * (random() - 0.5) * 0.16;
      add(orbit + drift, (random() - 0.5) * 0.03, ((k + random()) / lane) * 2 * PI, mix(paint(0.3, 0.2, 0.9), [255, 255, 255], 0.25), 0.8, LANE, i + 1, 0.018);
    }
  });
  // Saturn's rings, with the dark gap that splits them.
  for (let i = 0; i < 15000; i++) {
    const r = 1.3 + 1.05 * random(),
      turn = random() * 2 * PI;
    if (abs(r - 1.98) < 0.045) continue;
    const shade = 0.45 + 0.3 * sin(r * 37) * sin(r * 11);
    add(cos(turn) * r, 0, sin(turn) * r, [246, 214, 160], r > 1.98 ? shade * 0.36 : shade * 0.5, RING, SATURN + 1, 0.017);
  }
  // The asteroid belt, between Mars and Jupiter.
  for (let i = 0; i < 8000; i++) {
    const across = (random() + random() + random()) / 3;
    add(4.35 + across * 0.95, (random() - 0.5) * 0.16, random() * 2 * PI, mix([150, 120, 96], [226, 206, 184], random()), 0.25 + random() ** 3, LANE, 0, 0.014 + random() ** 6 * 0.03);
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
      throw new Error(gl.getProgramInfoLog(program) ?? "SolarSystem: shader failed");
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
  const discs = PLANETS.length + 1;

  const [bodies, tilts, turn, lens, res, clock, dots, cursor] = ["uBodies", "uTilts", "uTurn", "uLens", "uRes", "uTime", "uDots", "uCursor"].map(dust.at);
  const [glowRes, sun] = ["uRes", "uSun"].map(glow.at);
  gl.useProgram(dust.program);
  gl.uniform1fv(tilts, [0, ...PLANETS.map(({ tilt }) => tilt)]);
  gl.blendFunc(gl.ONE, gl.ONE);
  gl.enableVertexAttribArray(0);

  return (time: number, ratio: number, yaw: number, pitch: number, x: number, y: number, felt: number) => {
    const { width, height } = gl.canvas;
    const aspect = width / height;
    // Tall pages come closer, so the Sun does not get lost.
    const tall = min(aspect * (aspect < 1 ? 3.6 : 2.2), 4.6);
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
    gl.uniform3f(sun, width / 2, height * 0.4, (tall * height) / 2 / 19);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.useProgram(dust.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, grains);
    [3, 3, 4].forEach((size, i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, 40, [0, 12, 24][i]);
    });
    // Inner planets go round faster, as they do in space.
    gl.uniform4fv(bodies, [
      0, 0, 0, 1,
      ...PLANETS.flatMap(({ orbit, size, start }) => {
        const angle = start + (time * 0.55) / orbit ** 1.5;
        return [cos(angle) * orbit, 0, sin(angle) * orbit, size];
      }),
    ]);
    // Turned about the pole, tipped towards us, then rolled a little.
    const [cy, sy, cp, sp, cr, sr] = [cos(yaw), sin(yaw), cos(pitch), sin(pitch), cos(-0.1), sin(-0.1)];
    const across = [cy, 0, -sy],
      up = [-sp * sy, cp, -sp * cy],
      near = [cp * sy, sp, cp * cy];
    gl.uniformMatrix3fv(turn, false, [0, 1, 2].flatMap((i) => [cr * across[i] - sr * up[i], sr * across[i] + cr * up[i], near[i]]));
    gl.uniform2f(lens, tall / aspect, tall);
    gl.uniform2f(res, width, height);
    gl.uniform1f(clock, time);
    gl.uniform1f(dots, ratio);
    gl.uniform3f(cursor, x * ratio, y * ratio, felt);

    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.drawArrays(gl.POINTS, 0, discs);
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.drawArrays(gl.POINTS, discs, data.length / 10 - discs);
    gl.depthMask(true);
  };
}

function mountSystem(main: HTMLDivElement) {
  // Made here, not in the markup: a context that was given back cannot be used again.
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false });
  if (!gl) return; // the dark background stays
  main.appendChild(canvas);

  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let paint: ReturnType<typeof makePainter> | null = makePainter(gl);
  let time = 0,
    last = 0,
    raf = 0,
    ratio = 1,
    visible = false;
  // Where the cursor is, in pixels from the middle, and where it is going.
  const spot = { x: 0, y: 0, felt: 0, toX: 0, toY: 0, toFelt: 0 };
  // How far the view has tipped towards it.
  const view = { x: 0, y: 0 };

  function draw() {
    if (!canvas.width || !canvas.height) return;
    paint?.(time, ratio, view.x * 0.16, 0.34 + view.y * 0.1, spot.x, spot.y, spot.felt);
  }
  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    const step = last ? min(0.1, (now - last) / 1000) : 0;
    last = now;
    time += step;
    const follow = 1 - Math.exp(-step * 9),
      slow = 1 - Math.exp(-step * 1.8);
    spot.x += (spot.toX - spot.x) * follow;
    spot.y += (spot.toY - spot.y) * follow;
    spot.felt += (spot.toFelt - spot.felt) * (1 - Math.exp(-step * 5));
    view.x += ((spot.toFelt * spot.toX * 2) / main.clientWidth - view.x) * slow;
    view.y += ((spot.toFelt * spot.toY * 2) / main.clientHeight - view.y) * slow;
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
    ratio = min(devicePixelRatio || 1, 2, sqrt(3200000 / (W * H || 1)));
    canvas.width = Math.round(W * ratio);
    canvas.height = Math.round(H * ratio);
    draw();
  }

  // Listens on the window, so the grains also answer under links and text.
  function move(event: PointerEvent) {
    if (event.pointerType === "touch") return;
    const rect = main.getBoundingClientRect();
    spot.toX = event.clientX - rect.left - rect.width / 2;
    spot.toY = rect.height / 2 - (event.clientY - rect.top);
    // The first time, it starts where the cursor is.
    if (spot.felt < 0.01) {
      spot.x = spot.toX;
      spot.y = spot.toY;
    }
    spot.toFelt = abs(spot.toX) < rect.width / 2 && abs(spot.toY) < rect.height / 2 ? 1 : 0;
  }
  function leave() {
    spot.toFelt = 0;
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
