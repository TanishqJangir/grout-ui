"use client";

import { useEffect, useRef, type ReactNode } from "react";

// A road of light that winds up through the dark to a star, with one small person on it.
// They walk to wherever the cursor is, and the road they have covered turns to gold. Anything inside it sits on top.
export function SuccessPath({ className = "h-96", children }: { className?: string; children?: ReactNode }) {
  const sceneRef = useRef<HTMLDivElement>(null);

  useEffect(() => mountPath(sceneRef.current!), []);

  return (
    <div className={`relative isolate w-full overflow-hidden bg-[#04050a] ${className}`}>
      <div ref={sceneRef} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10" />
      {children}
    </div>
  );
}

const { sqrt, exp, max, min, round } = Math;

function randomFrom(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

const LANES = 250;
const DOTS = 720; // in each lane
// Places on the screen are in heights of the scene from its middle. The road starts below the bottom edge.
const LOW = -0.64;
const topOf = (wide: number) => (wide > 1 ? 0.27 : 0.04); // on a phone it ends lower, under the text
// How far along the road the person can go, from 0 to 1, and where they wait at first.
const FIRST = 0.1;
const LAST = 0.95;
const WAIT = 0.42;

// What the shaders share: the view and the road.
const SHARED = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uTop; // how high the road ends
uniform float uWalk; // how far along it the person is
uniform float uStride;
float wide() { return uRes.x / uRes.y; }
float horizon() { return uTop + .1; }
// The middle of the road at this part of its length. It gets further from us at an even pace on the screen.
vec3 road(float t) {
  float far = pow(8., t);
  float x = wide() * (.02 + .23 * t * step(1., wide()) + .3 * sin(t * 6.2832 - .25) * pow(max(0., 1. - t), .75));
  return vec3(x, mix(${LOW}, uTop, t) - horizon(), 1.) * far;
}
vec3 across(float t) {
  vec3 way = road(t + .004) - road(t - .004);
  return normalize(vec3(way.z, 0., -way.x));
}
vec2 project(vec3 at) { return at.xy / at.z + vec2(0., horizon()); }
float arrived() { return smoothstep(.72, ${LAST}, uWalk); }
`;

const COVER = `#version 300 es
in vec4 aPlace;
void main() { gl_Position = vec4(aPlace.xy, 0., 1.); }`;

// The night, and the star at the end of the road.
const SKY = `${SHARED}
out vec4 colour;
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
void main() {
  vec2 p = (gl_FragCoord.xy - .5 * uRes) / uRes.y;
  vec2 away = p - project(road(1.)) - vec2(0., .012);
  float r = length(away), near = arrived(), breath = 1. + .06 * sin(uTime * 1.3);
  vec3 c = vec3(.014, .018, .036);
  c += vec3(.05, .1, .26) * exp(-r * 3.2);
  c += vec3(1., .62, .28) * (.16 + .2 * near) * breath * exp(-r * (11. - 4. * near));
  c += vec3(1., .86, .64) * (.7 + .5 * near) * breath * exp(-r * r * 2600. / (1. + 1.6 * near));
  // Four thin rays, longer when somebody gets there.
  vec2 ray = abs(away);
  float reach = 26. - 15. * near;
  c += vec3(1., .82, .58) * .6 * breath * (exp(-ray.y * 620. - ray.x * reach) + exp(-ray.x * 620. - ray.y * reach));
  colour = vec4(c + (hash(gl_FragCoord.xy) - .5) / 120., 1.);
}`;

// The dots of the road, the loose ones beside it, and the stars.
const GRAIN = `${SHARED}
in vec4 aPlace; // place along and across the road (for a star: in the sky), what it is, a random number
out vec3 vColour;
out float vWide;
void main() {
  float side = aPlace.y, kind = aPlace.z, random = aPlace.w;
  float other = fract(random * 57.), third = fract(random * 911.);
  vec2 place;
  float size, power;
  vec3 tint;
  if (kind > 1.5) {
    place = (aPlace.xy - .5) * vec2(wide(), 1.);
    size = .0014 + .0022 * pow(other, 8.);
    power = (.1 + .6 * third * third) * (.65 + .35 * sin(uTime * (.5 + 1.5 * other) + random * 90.));
    power *= smoothstep(-.35, .15, place.y);
    tint = vec3(.8, .88, 1.);
  } else {
    float lane = fract(sin(floor(side * 1000.) * 12.99) * 437.58);
    // The light runs up the road, each lane at its own pace.
    float t = fract(aPlace.x + uTime * (kind > .5 ? .004 : .006 + .01 * lane));
    float edge = abs(side);
    vec3 at = road(t) + across(t) * side * .34;
    float gold = smoothstep(.012, -.012, t - uWalk + .012 * sin(side * 9.));
    float crest = exp(-pow((t - uWalk) / .03, 2.)) * exp(-edge * edge * 3.);
    if (kind > .5) {
      // Loose grains lie beside the road. Next to the gold they float up like sparks.
      float lift = fract(random * 7. + uTime * (.05 + .07 * other));
      at.y += gold * lift * .22 * (.3 + third);
      at.x += gold * lift * .05 * sin(uTime + random * 60.);
      size = .0026;
      power = .75 * pow(other, 3.) * exp(-max(0., edge - .9) * 1.5) * mix(1., 2. * sin(lift * 3.1416), gold);
      tint = mix(vec3(.35, .55, 1.), vec3(1., .66, .28), gold);
    } else {
      float heart = exp(-side * side * 26.);
      float run = .72 + .28 * sin(t * (18. + 30. * lane) - uTime * (.5 + lane) + lane * 40.); // brighter stretches
      size = .0021 + .0012 * other;
      power = (.1 + .9 * pow(lane, 2.2) + .75 * heart) * (1. + .5 * gold) * run * (.55 + .45 * other) * pow(max(0., 1. - edge), .55);
      vec3 cold = mix(mix(vec3(.12, .2, .82), vec3(.24, .52, 1.), exp(-edge * 2.2)), vec3(.88, .94, 1.), heart);
      vec3 warm = mix(mix(vec3(.95, .4, .08), vec3(1., .64, .2), exp(-edge * 2.2)), vec3(1., .92, .74), heart);
      tint = mix(cold, warm, gold);
      power *= 1. + 1.6 * crest;
      // The person stands in the light of the star, so their shadow falls back towards us.
      float back = uWalk - t;
      power *= 1. - .92 * smoothstep(0., .003, back) * smoothstep(.13, .03, back) * smoothstep(.075, .03, edge);
    }
    place = project(at);
    size *= 2. / (1. + at.z);
    power *= smoothstep(1., .9, t) * smoothstep(0., .04, t);
  }
  vWide = size * uRes.y;
  // Too small to draw at its own size: draw it larger and fainter.
  if (vWide < 1.4) { power *= vWide / 1.4; vWide = 1.4; }
  vColour = tint * power;
  gl_PointSize = ceil(vWide) + 1.;
  gl_Position = vec4(place * 2. / vec2(wide(), 1.), 0., 1.);
}`;

const DOT = `#version 300 es
precision highp float;
in vec3 vColour;
in float vWide;
out vec4 colour;
void main() {
  float r = length(gl_PointCoord - .5) * (ceil(vWide) + 1.);
  // No alpha: these add their light to what is there.
  colour = vec4(vColour * clamp(vWide * .5 - r + .5, 0., 1.), 0.);
}`;

// The person: one large dot, with the body drawn inside it.
const SPOT = `${SHARED}
in vec4 aPlace;
out float vTall;
void main() {
  vec3 at = road(uWalk);
  vTall = max(.12 / at.z, .02) * uRes.y; // never too small to find
  vec2 feet = project(at) + aPlace.xy;
  gl_PointSize = vTall * 1.3;
  gl_Position = vec4((feet + vec2(0., .5 * vTall / uRes.y)) * 2. / vec2(wide(), 1.), 0., 1.);
}`;

const PERSON = `${SHARED}
in float vTall;
out vec4 colour;
float limb(vec2 p, vec2 a, vec2 b, float thick) {
  vec2 d = b - a;
  return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0., 1.)) - thick;
}
// Feet at 0, top of the head at 1.
float body(vec2 p) {
  float step_ = sin(uStride), lift = abs(cos(uStride)) * .012;
  p.y -= lift;
  float d = length((p - vec2(.004, .925)) * vec2(1.15, 1.)) - .062;
  d = min(d, limb(p, vec2(0., .88), vec2(0., .8), .028));
  d = min(d, limb(p, vec2(0., .76), vec2(0., .44), .075 + .03 * smoothstep(.7, .4, p.y)));
  d = min(d, limb(p, vec2(-.045, .42), vec2(-.05, .03 + .08 * max(0., step_)), .036));
  d = min(d, limb(p, vec2(.045, .42), vec2(.05, .03 + .08 * max(0., -step_)), .036));
  d = min(d, limb(p, vec2(-.075, .775), vec2(-.125, .45 + .03 * step_), .03));
  d = min(d, limb(p, vec2(.075, .775), vec2(.125, .45 - .03 * step_), .03));
  return d;
}
void main() {
  vec2 p = (gl_PointCoord - .5) * vec2(1.3, -1.3) + vec2(0., .5);
  float pixel = 1. / vTall, d = body(p);
  float inside = clamp(.5 - d / pixel, 0., 1.);
  // The star lights their outline.
  float rim = smoothstep(-.012 - pixel, 0., d) * smoothstep(.55, .95, p.y);
  float halo = .16 * exp(-max(d, 0.) * 14.) * smoothstep(.65, .3, length(p - vec2(0., .5)));
  colour = vec4(mix(vec3(1., .72, .4) * halo, vec3(.012, .014, .025) + vec3(1., .76, .46) * rim * .55, inside), inside);
}`;

// Four numbers for each dot. They never change; the shader moves them.
function makeGrains() {
  const random = randomFrom(31);
  const grains: number[] = [];
  for (let lane = 0; lane < LANES; lane++) {
    const side = ((lane + random()) / LANES) * 2 - 1;
    const start = random();
    for (let i = 0; i < DOTS; i++) grains.push((i + start) / DOTS, side, 0, random());
  }
  for (let i = 0; i < 9000; i++) grains.push(random(), (random() < 0.5 ? -1 : 1) * (0.7 + 1.6 * random() ** 2), 1, random());
  for (let i = 0; i < 1300; i++) grains.push(random(), random(), 2, random());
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
      throw new Error(gl.getProgramInfoLog(program) ?? "SuccessPath: shader failed");
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const [res, clock, top, walk, stride] = ["uRes", "uTime", "uTop", "uWalk", "uStride"].map((name) => gl.getUniformLocation(program, name));
    return { program, buffer, mode, count: data.length / 4, res, clock, top, walk, stride };
  };
  const passes = [
    // One triangle that covers the screen, then the dots, then the person.
    makePass(COVER, SKY, new Float32Array([-1, -1, 0, 0, 3, -1, 0, 0, -1, 3, 0, 0]), gl.TRIANGLES),
    makePass(GRAIN, DOT, makeGrains(), gl.POINTS),
    makePass(SPOT, PERSON, new Float32Array(4), gl.POINTS),
  ];
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.enableVertexAttribArray(0);

  return (time: number, walk: number, stride: number) => {
    const { width, height } = gl.canvas;
    gl.viewport(0, 0, width, height);
    for (const pass of passes) {
      gl.useProgram(pass.program);
      gl.bindBuffer(gl.ARRAY_BUFFER, pass.buffer);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
      gl.uniform2f(pass.res, width, height);
      gl.uniform1f(pass.clock, time);
      gl.uniform1f(pass.top, topOf(width / height));
      gl.uniform1f(pass.walk, walk);
      gl.uniform1f(pass.stride, stride);
      gl.drawArrays(pass.mode, 0, pass.count);
    }
  };
}

function mountPath(main: HTMLDivElement) {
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
  let walk = calm.matches ? WAIT : FIRST,
    pace = 0,
    goal = WAIT,
    stride = 0.6;

  function draw() {
    if (canvas.width && canvas.height) paint?.(time, walk, stride);
  }
  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    const step = last ? min(0.1, (now - last) / 1000) : 0;
    last = now;
    time += step;
    // Gets going and slows down softly, however the cursor jumps.
    pace += ((goal - walk) * 1.7 - pace) * (1 - exp(-step * 7));
    walk += pace * step;
    stride += min(11, Math.abs(pace) * 70) * step;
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
    const ratio = min(devicePixelRatio || 1, 2, sqrt(3200000 / max(1, W * H)));
    canvas.width = round(W * ratio);
    canvas.height = round(H * ratio);
    draw();
  }

  // Listens on the window, so the person also answers under links and text. They stay where they were led.
  function move(event: PointerEvent) {
    const rect = main.getBoundingClientRect();
    const x = event.clientX - rect.left,
      y = event.clientY - rect.top;
    if (x < 0 || y < 0 || x > rect.width || y > rect.height || !rect.height) return;
    // The road climbs evenly, so the height of the cursor says how far along it they should go.
    const along = (0.5 - y / rect.height - LOW) / (topOf(rect.width / rect.height) - LOW);
    goal = min(LAST, max(FIRST, along));
  }

  const events = new AbortController();
  const { signal } = events;
  const options = { passive: true, signal };
  window.addEventListener("pointermove", move, options);
  window.addEventListener("pointerdown", move, options);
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
