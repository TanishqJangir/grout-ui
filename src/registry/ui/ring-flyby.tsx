"use client";

import { useEffect, useRef, type ReactNode } from "react";

// A stretch of Saturn's rings, seen from just above them: a road of ice that sweeps off into the dark.
// Far off it is smooth bands, close by it is single grains, and the grains part around the cursor.
// Anything inside it sits on top.
export function RingFlyby({ className = "h-96", children }: { className?: string; children?: ReactNode }) {
  const sceneRef = useRef<HTMLDivElement>(null);

  useEffect(() => mountRing(sceneRef.current!), []);

  return (
    <div className={`relative isolate w-full overflow-hidden bg-[#040406] ${className}`}>
      <div ref={sceneRef} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10" />
      {children}
    </div>
  );
}

type Vec = [x: number, y: number, z: number];

const { sin, cos, sqrt, exp, hypot, max, min, round } = Math;
const smooth = (a: number, b: number, t: number) => {
  const f = min(1, max(0, (t - a) / (b - a)));
  return f * f * (3 - 2 * f);
};

function randomFrom(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// The planet has radius 1 and sits at the origin, out of the picture. The rings lie flat on y = 0.
const INNER = 1.24;
const OUTER = 2.28;
// We hover over the rings and look along them.
const HEIGHT = 0.2;
const RADIUS = 1.93;
const TURN = 0.2; // towards the planet
const DIP = 0.17; // down towards the rings
const ROLL = 0.2;
const ZOOM = 0.95;

// What both shaders share: the view and the rings from planet to edge.
const SHARED = `#version 300 es
precision highp float;
uniform mat3 uView; // right, up and ahead
uniform vec3 uEye;
uniform vec2 uRes;
uniform float uTime;
uniform vec4 uMoon; // where the cursor is on the rings, how wide it reaches, and how strongly
uniform sampler2D uRings;
vec2 across(float r) { return vec2((r - ${INNER}) / ${(OUTER - INNER).toFixed(2)}, .5); }
float near(vec2 p) { vec2 d = (p - uMoon.xy) / uMoon.z; return uMoon.w * exp(-dot(d, d)); }
`;

const COVER = `#version 300 es
in vec2 aPlace;
void main() { gl_Position = vec4(aPlace, 0., 1.); }`;

// The sky, and the rings as smooth bands.
const SHEET = `${SHARED}
out vec4 colour;
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
void main() {
  vec2 p = (gl_FragCoord.xy - .5 * uRes) / uRes.y;
  vec3 ray = uView * vec3(p, ${ZOOM});
  vec3 c = vec3(.012, .012, .017) + vec3(.05, .036, .026) * exp(-3.5 * abs(p.y - p.x * .3 - .12));

  // At most one star in each square of the sky.
  vec2 at = p * 46., cell = floor(at);
  float pick = hash(cell);
  vec2 star = at - cell - .25 - .5 * vec2(hash(cell + 7.), hash(cell + 19.));
  float wide = max(.02 + .05 * pow(hash(cell + 31.), 5.), 60. / uRes.y);
  float shine = step(.72, pick) * (.25 + .75 * hash(cell + 43.)) * (.75 + .25 * sin(uTime * (.5 + pick) + pick * 90.));
  vec3 sky = c + vec3(.95, .94, 1.) * shine * smoothstep(wide, wide * .3, length(star));

  float far = -uEye.y / min(ray.y, -1e-4); // where the ray meets the rings
  vec2 spot = uEye.xz + ray.xz * far;
  float r = length(spot);
  vec4 ice = texture(uRings, across(r)); // before any branch, so that its blur is right
  if (ray.y < 0. && r > ${INNER} && r < ${OUTER}) {
    // Close by, the bands thin out and leave the picture to the grains.
    float solid = mix(.62, 1., smoothstep(.25, .9, far)) * (1. - .92 * near(spot));
    sky = mix(sky, c, ice.a * solid);
    sky += ice.rgb * ice.a * solid * .86;
  }
  colour = vec4(sky + (hash(gl_FragCoord.xy) - .5) / 200., 1.);
}`;

const GRAIN = `${SHARED}
in vec4 aPlace; // how far from the planet, where in its turn, how much of the ring it runs along, a random number
out vec3 vColour;
out float vWide; // across, in pixels
out float vSoft; // how much of that is blur
out float vFade;
void main() {
  float r = aPlace.x, reach = aPlace.z, random = aPlace.w;
  float other = fract(random * 57.), third = fract(random * 911.);
  // Inner grains go round faster, as they do in space. Each runs only along the stretch in view.
  float turn = fract(aPlace.y - uTime * .034 / pow(r, 1.5) / reach);
  float angle = turn * reach - .08;
  vec3 at = vec3(sin(angle) * r, (other - .5) * .012, cos(angle) * r);
  vec4 ice = textureLod(uRings, across(r), 0.);

  // Out of the cursor's way, and up.
  float push = near(at.xz);
  vec2 away = at.xz - uMoon.xy;
  at.xz += away / (length(away) + .001) * uMoon.z * .75 * push;
  at.y += uMoon.z * push * (.1 + .75 * third * third);

  vec3 seen = (at - uEye) * uView;
  float scale = ${ZOOM} * uRes.y / max(seen.z, .001);
  float size = (.0007 + .0022 * pow(other, 7.)) * scale;
  // Out of focus close to the eye.
  float blur = max(0., 1. / max(seen.z, .001) - 3.) * .0016 * uRes.y;
  vWide = size + blur;
  vSoft = blur / vWide;
  vFade = size * size / (vWide * vWide) * smoothstep(0., .05, turn) * smoothstep(1., .9, turn) * smoothstep(.04, .12, seen.z);
  vFade = min(1., vFade * 1.6);
  if (vWide < 1.2) { vFade *= vWide * vWide / 1.44; vWide = 1.2; }
  vColour = mix(ice.rgb, vec3(1., .97, .92), .25 + .45 * push) * (.45 + .95 * third) * (1. + push);
  gl_PointSize = min(ceil(vWide) + 1., 60.);
  gl_Position = vec4(seen.xy * 2. * ${ZOOM} * vec2(uRes.y / uRes.x, 1.), 0., seen.z);
  // Fewer grains where there is less ice.
  if (seen.z < .04 || fract(random * 313.) > ice.a) gl_Position = vec4(2., 2., 2., 1.);
}`;

const DOT = `#version 300 es
precision highp float;
in vec3 vColour;
in float vWide;
in float vSoft;
in float vFade;
out vec4 colour;
void main() {
  float r = length(gl_PointCoord - .5) * (ceil(vWide) + 1.), edge = max(1., vSoft * vWide * .4);
  float inside = clamp((vWide * .5 - r) / edge + .5, 0., 1.) * vFade;
  colour = vec4(vColour, 1.) * inside;
}`;

// The rings from the planet outwards, as one row of colour, with the amount of ice as its alpha:
// the real C, B and A rings, and the two gaps.
const ROW = 2048;
function makeRow() {
  const random = randomFrom(71);
  // Noise along the row: how many bumps, and how high.
  const noise = ([[14, 0.5], [47, 0.6], [130, 0.6], [370, 0.5], [900, 0.35]] as const).map(([bumps, high]) => {
    const values = Array.from({ length: bumps + 2 }, () => (random() * 2 - 1) * high);
    return (t: number) => {
      const i = Math.floor(t * bumps);
      return values[i] + (values[i + 1] - values[i]) * smooth(0, 1, t * bumps - i);
    };
  });
  const row = new Uint8Array(ROW * 4);
  for (let i = 0; i < ROW; i++) {
    const t = i / ROW,
      r = INNER + (OUTER - INNER) * t;
    const rough = noise.reduce((sum, bump) => sum + bump(t), 0);
    const inB = smooth(1.5, 1.55, r) * (1 - smooth(1.94, 1.955, r)),
      inA = smooth(2.02, 2.035, r) * (1 - smooth(2.262, 2.272, r)),
      inC = smooth(INNER, 1.3, r) * (1 - smooth(1.5, 1.55, r));
    const encke = 1 - 0.95 * exp(-(((r - 2.212) / 0.006) ** 2));
    const gap = 0.05 * smooth(1.955, 1.97, r) * (1 - smooth(2.262, 2.272, r)); // the Cassini gap is not quite empty
    const ice = inB * (0.8 + 0.24 * rough) + inA * encke * (0.62 + 0.13 * rough) + inC * (0.2 + 0.14 * rough) + gap;
    // Cream and tan in the wide B ring, greyer to both sides.
    const warm = min(1, max(0, 0.5 + 0.45 * rough));
    const shade = 0.62 + 0.38 * warm;
    [
      [250, 214, 165],
      [222, 206, 186],
    ].reduce((b, a) => b.map((part, k) => part * inB + a[k] * (1 - inB))).forEach((part, k) => (row[i * 4 + k] = part * shade));
    row[i * 4 + 3] = 255 * min(1, max(0, ice));
  }
  return row;
}

// Four numbers for each grain. They never change; the shader moves them.
function makeGrains() {
  const random = randomFrom(23);
  const grains: number[] = [];
  const add = (count: number, from: number, to: number, reach: number) => {
    for (let i = 0; i < count; i++) grains.push(sqrt(from * from + (to * to - from * from) * random()), random(), reach, random());
  };
  add(140000, INNER, OUTER, 2.2);
  // More of them close by, where they are seen one by one.
  add(150000, 1.5, OUTER, 0.6);
  return new Float32Array(grains);
}

// Right, up and ahead of the eye, one after the other. It sways a little.
function look(time: number) {
  const turn = TURN + 0.02 * sin(time * 0.09),
    dip = DIP + 0.008 * sin(time * 0.13),
    roll = ROLL + 0.015 * sin(time * 0.07 + 1);
  const ahead: Vec = [cos(turn) * cos(dip), -sin(dip), -sin(turn) * cos(dip)];
  const side: Vec = [sin(turn), 0, cos(turn)];
  const top: Vec = [cos(turn) * sin(dip), cos(dip), -sin(turn) * sin(dip)];
  // Turned the other way round, so that the rings bend off to the right and the sky on the left stays open.
  const right = side.map((part, i) => -part * cos(roll) - top[i] * sin(roll));
  const up = top.map((part, i) => part * cos(roll) - side[i] * sin(roll));
  return [...right, ...up, ...ahead];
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
    gl.bindAttribLocation(program, 0, "aPlace");
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost())
      throw new Error(gl.getProgramInfoLog(program) ?? "RingFlyby: shader failed");
    const [view, eye, res, clock, moon] = ["uView", "uEye", "uRes", "uTime", "uMoon"].map((name) => gl.getUniformLocation(program, name));
    return { program, view, eye, res, clock, moon };
  };
  const makeBuffer = (data: Float32Array) => {
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return buffer;
  };
  const data = makeGrains();
  const passes = [
    // One triangle that covers the screen, then the grains.
    { ...makeProgram(COVER, SHEET), buffer: makeBuffer(new Float32Array([-1, -1, 3, -1, -1, 3])), parts: 2, mode: gl.TRIANGLES, count: 3 },
    { ...makeProgram(GRAIN, DOT), buffer: makeBuffer(data), parts: 4, mode: gl.POINTS, count: data.length / 4 },
  ];

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, ROW, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, makeRow());
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.enableVertexAttribArray(0);

  return (time: number, view: number[], moon: number[]) => {
    const { width, height } = gl.canvas;
    gl.viewport(0, 0, width, height);
    for (const pass of passes) {
      gl.useProgram(pass.program);
      gl.bindBuffer(gl.ARRAY_BUFFER, pass.buffer);
      gl.vertexAttribPointer(0, pass.parts, gl.FLOAT, false, 0, 0);
      gl.uniformMatrix3fv(pass.view, false, view);
      gl.uniform3f(pass.eye, 0, HEIGHT, RADIUS);
      gl.uniform2f(pass.res, width, height);
      gl.uniform1f(pass.clock, time);
      gl.uniform4fv(pass.moon, moon);
      gl.drawArrays(pass.mode, 0, pass.count);
    }
  };
}

function mountRing(main: HTMLDivElement) {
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
  // In heights of the scene from its middle. It is followed softly.
  const cursor = { x: 0, y: 0, toX: 0, toY: 0, on: false };
  const moon = [0, 0, 1, 0];

  // Finds the point of the rings under the cursor.
  function follow(step: number, view: number[]) {
    const pace = 1 - exp(-step * 9);
    cursor.x += (cursor.toX - cursor.x) * pace;
    cursor.y += (cursor.toY - cursor.y) * pace;
    const [x, y, z] = [0, 1, 2].map((i) => view[i] * cursor.x + view[3 + i] * cursor.y + view[6 + i] * ZOOM);
    const far = y < -0.02 ? -HEIGHT / y : 0;
    const r = hypot(x * far, RADIUS + z * far);
    const over = cursor.on && far > 0 && r > INNER && r < OUTER;
    if (far) moon.splice(0, 3, x * far, RADIUS + z * far, far * 0.12);
    moon[3] += ((over ? 1 : 0) - moon[3]) * (1 - exp(-step * (over ? 5 : 2.5)));
  }
  function draw(step = 0) {
    if (!canvas.width || !canvas.height) return;
    const view = look(time);
    follow(step, view);
    paint?.(time, view, moon);
  }
  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    const step = last ? min(0.1, (now - last) / 1000) : 0;
    last = now;
    time += step;
    draw(step);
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
    canvas.width = round(W * ratio);
    canvas.height = round(H * ratio);
    draw();
  }

  // Listens on the window, so the grains also answer under links and text.
  function move(event: PointerEvent) {
    if (event.pointerType === "touch") return;
    const rect = main.getBoundingClientRect();
    if (!rect.height) return;
    cursor.toX = (event.clientX - rect.left - rect.width / 2) / rect.height;
    cursor.toY = 0.5 - (event.clientY - rect.top) / rect.height;
    if (moon[3] < 0.05) {
      cursor.x = cursor.toX;
      cursor.y = cursor.toY;
    }
    cursor.on = true;
  }
  function leave() {
    cursor.on = false;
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
