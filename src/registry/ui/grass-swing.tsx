"use client";

import { useEffect, useRef, type ReactNode } from "react";

// A thick rope of grass hanging across a blue sky, with small white flowers along its top. The blades
// open around the cursor and close again behind it. Anything inside it sits on top.
export function GrassSwing({ className = "h-96", children }: { className?: string; children?: ReactNode }) {
  const sceneRef = useRef<HTMLDivElement>(null);

  useEffect(() => mountGrass(sceneRef.current!), []);

  return (
    <div
      className={`relative isolate w-full overflow-hidden bg-[linear-gradient(150deg,#0656de,#2a8cf3_30%,#62c8ff_60%,#d6f2ff)] ${className}`}
    >
      <div ref={sceneRef} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10" />
      {children}
    </div>
  );
}

const { exp, max, min, round, random, PI } = Math;

const BLADES = 42000;
// The shape the rope was drawn for. Narrower scenes get a shallower, thinner rope with fewer blades.
const SHAPE = 1.715;

// Where each flower grows: how far across, how far round from the top in degrees, how tall.
const FLOWERS = [
  [0.04, 40, 0.1], [0.055, 5, 0.7], [0.07, 0, 1], [0.09, 30, 0.1], [0.1, 10, 0.3], [0.106, 5, 0.8], [0.115, 15, 0.4], [0.14, 15, 0.2],
  [0.329, 55, 0.1], [0.33, 10, 0.5], [0.335, 5, 0.8], [0.34, 0, 1], [0.334, 48, 0.2], [0.343, 20, 0.3], [0.352, 10, 0.4], [0.372, 12, 0.2],
  [0.386, 30, 0.1], [0.41, 5, 0.3], [0.568, 5, 0.7], [0.571, 38, 0.1], [0.601, 35, 0.1], [0.618, 5, 0.4], [0.625, 0, 0.8], [0.644, 8, 0.3],
  [0.651, 5, 0.3], [0.672, 38, 0.1], [0.842, 18, 0.1], [0.845, 10, 0.6], [0.85, 5, 0.6], [0.857, 50, 0.1], [0.865, 8, 0.5], [0.868, 45, 0.1],
  [0.875, 0, 1], [0.88, 0, 1], [0.89, 5, 0.9], [0.89, 42, 0.1], [0.932, 45, 0.1], [0.98, 20, 0.4], [0.983, 45, 0.1], [0.985, 10, 0.5], [0.99, 0, 0.9],
];

// Lengths are in heights of the scene, from its middle: x to the right, y up, z towards us.
const SHARED = `#version 300 es
precision highp float;
uniform float uAspect;
uniform float uTime;
uniform float uStem; // 1 for flowers, 0 for grass
uniform vec3 uTouch; // where the grass opens, and how far
float squeeze() { return clamp(uAspect / ${SHAPE}, .32, 1.); }
vec2 rope(float u) { return vec2(u * uAspect * .5, squeeze() * u * (.0326 + u * (.274 + u * .0648)) - .251); }
// The rope comes a little closer to us on the right.
float size(float u) { return mix(.6, 1., squeeze()) * (1. + .25 * smoothstep(.2, 1., u)); }
vec2 upFrom(float u) {
  vec2 along = normalize(rope(u + .01) - rope(u - .01));
  return vec2(-along.y, along.x);
}
vec4 place(vec3 at) { return vec4(at.x * 2. / uAspect, at.y * 2., -at.z, 1.); }
`;

const STALK = `
layout(location = 0) in vec4 aStalk; // along the rope, round it, two random numbers
// A point on a blade or stem, t from its root to its tip.
vec3 stalk(float t, out vec3 dir, out float open, out vec2 away) {
  // The grass runs on past both sides, further on a narrow scene, so the ends never show.
  float u = aStalk.x * mix(1. + .14 / uAspect, 1., uStem);
  float s = size(u);
  vec3 out3 = vec3(upFrom(u) * cos(aStalk.y), sin(aStalk.y));
  vec3 root = vec3(rope(u), 0.) + out3 * .075 * s;
  vec3 stray = vec3(aStalk.w, fract(aStalk.w * 17.), fract(aStalk.w * 43.)) - .5;
  dir = out3 + vec3(0., .45, 0.) + stray * mix(.55, .3, uStem);
  dir.x += .04 * sin(uTime * 1.3 + root.x * 9. + aStalk.w * 3.);
  away = root.xy - uTouch.xy;
  float d = max(length(away), .0001);
  open = uTouch.z * (1. - smoothstep(.04, .085, d / s));
  dir = normalize(dir);
  // Pushed away from the cursor, but still a little its own way, so the edge of the rope stays furry.
  dir = normalize(mix(dir, normalize(vec3(away / d * smoothstep(0., .03, d), .3) + dir * .6), open));
  float tall = mix(.036 + .036 * aStalk.z, .055 + .045 * aStalk.z, uStem) * (1. + .55 * open * (1. - uStem));
  return root + s * tall * (dir * t + vec3(stray.x * .3, -.12, 0.) * t * t * (1. - uStem));
}
`;

const SKY = `${SHARED}
out vec2 vAt;
void main() {
  vAt = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.;
  gl_Position = vec4(vAt * 2. - 1., 1., 1.);
}`;
const SKY_COLOUR = `${SHARED}
in vec2 vAt;
out vec4 colour;
void main() {
  float t = .62 * (1. - vAt.y) + .38 * vAt.x;
  vec3 c = mix(vec3(.024, .337, .87), vec3(.165, .55, .953), smoothstep(0., .3, t));
  c = mix(c, vec3(.385, .785, 1.), smoothstep(.25, .62, t));
  colour = vec4(mix(c, vec3(.84, .95, 1.), smoothstep(.6, 1., t)), 1.);
}`;

// The dark inside of the rope, so no sky shows between the blades.
const CORE = `${SHARED}
void main() {
  float u = float(gl_VertexID >> 1) / 32. - 1.375;
  float edge = float(gl_VertexID & 1) * 2. - 1.;
  gl_Position = place(vec3(rope(u) + upFrom(u) * edge * .075 * size(u), 0.));
}`;
const CORE_COLOUR = `${SHARED}
out vec4 colour;
void main() { colour = vec4(.015, .15, .01, 1.); }`;

const BLADE = `${SHARED}${STALK}
out vec3 vColour;
void main() {
  float t = float(gl_VertexID >> 1) / 2.;
  float edge = float(gl_VertexID & 1) * 2. - 1.;
  vec3 dir;
  float open;
  vec2 away;
  vec3 at = stalk(t, dir, open, away);
  float wide = mix(.0025 * (1. - t * t), .0013, uStem) * size(aStalk.x);
  at.xy += normalize(vec2(-dir.y, dir.x) + .0001) * edge * wide;
  gl_Position = place(at);

  // Sun from above: bright on top, darkest low on the belly, a little light again at the very bottom.
  float c = cos(aStalk.y);
  float light = .3 + .7 * smoothstep(-.6, .4, c) + .3 * smoothstep(-.7, -1., c);
  light *= .78 + .4 * fract(aStalk.w * 91.);
  light += .22 * step(.8, fract(aStalk.w * 57.)) * (1. - light); // a few blades catch the light, even in the shade
  const vec3 DEEP = vec3(.015, .17, .008);
  const vec3 TIP = vec3(.34, .64, .13);
  const vec3 SHADE = vec3(.2, .6, .14);
  vec3 grass = mix(DEEP, mix(SHADE, TIP * 1.08, smoothstep(.3, .8, light)) * light, pow(t, .8));
  // Where the grass lies open it is dark in the middle and bright at the rim, more so below.
  float far = length(at.xy - uTouch.xy) / (.105 * size(aStalk.x));
  float rim = smoothstep(0., .95, far) * mix(1., .6, smoothstep(-.03, .06, away.y));
  grass = mix(grass, mix(DEEP, TIP * (.7 + .25 * aStalk.z), rim * (.45 + .55 * t)), open);
  vColour = mix(grass, vec3(.13, .42, .1), uStem);
}`;

// Six petals of two triangles each, then a round middle.
const BLOOM = `${SHARED}${STALK}
out vec3 vColour;
void main() {
  vec3 dir;
  float open;
  vec2 away;
  vec3 at = stalk(1., dir, open, away);
  const vec2 PETAL[6] = vec2[6](vec2(0.), vec2(.6, .27), vec2(1., 0.), vec2(0.), vec2(1., 0.), vec2(.6, -.27));
  int corner = gl_VertexID % 6;
  float turn = float(gl_VertexID / 6) * ${PI / 3} + aStalk.w * 6.;
  vec2 p = PETAL[corner];
  vColour = mix(vec3(.8, .82, .66), vec3(1., .995, .96), p.x);
  if (gl_VertexID >= 36) {
    int i = gl_VertexID - 36;
    turn = float(i / 3 + (i % 3 == 2 ? 1 : 0)) * ${PI / 3};
    p = vec2(i % 3 == 0 ? 0. : .2, 0.);
    vColour = vec3(.87, .7, .3);
  }
  p = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * p;
  // Each looks its own way, so some are seen from the side.
  p.x *= .72 + .28 * fract(aStalk.w * 29.);
  at.xy += p * (.0085 + .0035 * fract(aStalk.w * 57.)) * size(aStalk.x);
  at.z += gl_VertexID < 36 ? .02 : .021;
  gl_Position = place(at);
}`;
const PLAIN = `${SHARED}
in vec3 vColour;
out vec4 colour;
void main() { colour = vec4(vColour, 1.); }`;

function plantGrass() {
  const blades = new Float32Array(BLADES * 4);
  for (let i = 0; i < BLADES; i++) {
    // From just behind the top edge, over the front, to just behind the bottom edge.
    blades.set([random() * 2 - 1, (random() * 220 - 20) * (PI / 180), random(), random()], i * 4);
  }
  return blades;
}

function makePainter(gl: WebGL2RenderingContext) {
  const makeProgram = (vertex: string, fragment: string) => {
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
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost())
      throw new Error(gl.getProgramInfoLog(program) ?? "GrassSwing: shader failed");
    const [aspect, clock, stem, touch] = ["uAspect", "uTime", "uStem", "uTouch"].map((name) => gl.getUniformLocation(program, name));
    return { program, aspect, clock, stem, touch };
  };
  const plant = (stalks: Float32Array) => {
    const shape = gl.createVertexArray();
    gl.bindVertexArray(shape);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, stalks, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(0, 1);
    return shape;
  };

  const skyPass = makeProgram(SKY, SKY_COLOUR),
    corePass = makeProgram(CORE, CORE_COLOUR),
    bladePass = makeProgram(BLADE, PLAIN),
    bloomPass = makeProgram(BLOOM, PLAIN);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  const bare = gl.createVertexArray();
  const grass = plant(plantGrass());
  const flowers = plant(new Float32Array(FLOWERS.flatMap(([across, angle, tall], i) => [across * 2 - 1, (angle * PI) / 180, tall, (i * 0.618) % 1])));

  return (time: number, touch: { x: number; y: number; open: number }) => {
    const { width, height } = gl.canvas;
    const aspect = width / height;
    const use = (pass: ReturnType<typeof makeProgram>, shape: WebGLVertexArrayObject, stem = 0) => {
      gl.useProgram(pass.program);
      gl.uniform1f(pass.aspect, aspect);
      gl.uniform1f(pass.clock, time);
      gl.uniform1f(pass.stem, stem);
      gl.uniform3f(pass.touch, touch.x, touch.y, touch.open);
      gl.bindVertexArray(shape);
    };
    gl.viewport(0, 0, width, height);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    use(bladePass, grass);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 6, round(BLADES * min(1, aspect / SHAPE)));
    use(bladePass, flowers, 1);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 6, FLOWERS.length);
    use(bloomPass, flowers, 1);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 54, FLOWERS.length);
    // From front to back, so nothing is painted where grass already covers it.
    use(corePass, bare);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 178);
    use(skyPass, bare);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

function mountGrass(main: HTMLDivElement) {
  // Made here, not in the markup: a context that was given back cannot be used again.
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: true });
  if (!gl) return; // the plain sky stays
  main.appendChild(canvas);

  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let paint: ReturnType<typeof makePainter> | null = makePainter(gl);
  let time = 0,
    last = 0,
    raf = 0,
    visible = false;
  let cursor: { x: number; y: number } | null = null; // in heights of the scene from its middle
  const touch = { x: 0, y: 0, open: 0 };

  function follow(step: number) {
    if (cursor) {
      // Once the grass has closed, it opens where the cursor is instead of sliding over from the old place.
      const pull = touch.open < 0.02 ? 1 : 1 - exp(-7 * step);
      touch.x += (cursor.x - touch.x) * pull;
      touch.y += (cursor.y - touch.y) * pull;
    }
    touch.open += ((cursor ? 1 : 0) - touch.open) * (1 - exp((cursor ? -6 : -3) * step));
  }
  function draw() {
    if (canvas.width && canvas.height) paint?.(time, touch);
  }
  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    const step = last ? min(0.1, (now - last) / 1000) : 0;
    last = now;
    time += step;
    follow(step);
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
    const ratio = min(devicePixelRatio || 1, 2, Math.sqrt(1600000 / max(1, W * H)));
    canvas.width = round(W * ratio);
    canvas.height = round(H * ratio);
    draw();
  }

  // Listens on the window, so the grass also answers under links and text.
  function move(event: PointerEvent) {
    const rect = main.getBoundingClientRect();
    const x = event.clientX - rect.left,
      y = event.clientY - rect.top;
    const inside = x >= 0 && y >= 0 && x <= rect.width && y <= rect.height && rect.height;
    cursor = inside ? { x: (x - rect.width / 2) / rect.height, y: 0.5 - y / rect.height } : null;
  }
  function leave(event: PointerEvent) {
    if (event.type !== "pointerup" || event.pointerType !== "mouse") cursor = null;
  }

  const events = new AbortController();
  const { signal } = events;
  const options = { passive: true, signal };
  window.addEventListener("pointermove", move, options);
  window.addEventListener("pointerdown", move, options);
  window.addEventListener("pointerup", leave, options);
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
