"use client";

import { useEffect, useRef, type ReactNode } from "react";

// A desert at dusk: travellers on a high dune, their car on the ridge, one of them on the way between the two,
// and birds passing over. Move the cursor over the sand to stir up dust, which the wind carries off.
// Anything inside sits on top.
export function DuneDusk({ className = "h-96", children }: { className?: string; children?: ReactNode }) {
  const sceneRef = useRef<HTMLDivElement>(null);

  useEffect(() => mountDunes(sceneRef.current!), []);

  return (
    <div className={`relative isolate w-full overflow-hidden bg-[linear-gradient(#c4a4b1,#ebc3c0_45%,#f2c6b3_75%)] ${className}`}>
      <div ref={sceneRef} aria-hidden="true" className="@container-size pointer-events-none absolute inset-0 -z-10">
        {/* eslint-disable-next-line @next/next/no-img-element -- plain img keeps it framework-free */}
        <img src="/demo/dune-dusk/land.webp" alt="" className="absolute bottom-0 left-1/2 w-[max(100%,110.23cqh)] max-w-none -translate-x-1/2" />
      </div>
      {children}
    </div>
  );
}

const { cos, floor, hypot, max, min, PI, round, sin, sqrt } = Math;

// The scene is measured from its bottom left corner. One unit is the height it has on a 16:9 screen.
const WIDE = 16 / 9;
const GROUND = 734 / 2160; // the height of the picture of the land
const STEPS = 1024;
const PUFFS = 10; // of dust at a time
const DUST = 3.2; // seconds until one has blown away

// Where the high dune in the picture meets the sky, and the crest of the nearest one.
const CRESTS = [
  [[0, 0.195], [0.12, 0.2], [0.3, 0.222], [0.45, 0.25], [0.58, 0.281], [0.7, 0.291], [0.8, 0.281], [0.92, 0.251], [1.05, 0.229], [1.2, 0.221], [1.35, 0.222], [1.48, 0.236], [1.6, 0.243], [1.7, 0.236], [WIDE, 0.224]],
  [[0, 0.072], [0.18, 0.09], [0.36, 0.122], [0.46, 0.134], [0.6, 0.129], [0.8, 0.108], [1, 0.09], [1.3, 0.076], [1.5, 0.074], [WIDE, 0.06]],
];

// A smooth line through the points that never swings past them.
function smoothLine(points: number[][]) {
  const slope = points.slice(1).map(([x, y], i) => (y - points[i][1]) / (x - points[i][0]));
  const lean = points.map((_, i) => {
    const a = slope[i - 1] ?? slope[i],
      b = slope[i] ?? a;
    return a * b > 0 ? (2 * a * b) / (a + b) : 0;
  });
  let i = 0;
  return Array.from({ length: STEPS }, (_, step) => {
    const x = (step / (STEPS - 1)) * WIDE;
    while (i < points.length - 2 && x > points[i + 1][0]) i++;
    const [[x0, y0], [x1, y1]] = [points[i], points[i + 1]];
    const w = x1 - x0,
      t = (x - x0) / w;
    return y0 + (y1 - y0) * t * t * (3 - 2 * t) + w * t * (1 - t) * (lean[i] * (1 - t) - lean[i + 1] * t);
  });
}
const crests = new Float32Array(CRESTS.flatMap(smoothLine));
const ridge = (x: number) => crests[max(0, min(STEPS - 1, round((x / WIDE) * (STEPS - 1))))];

const VERT = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uUnit; // pixels to a unit
uniform float uTime;
uniform highp sampler2D uCrests;
uniform sampler2D uLand;
uniform sampler2D uWalker; // a sheet of 24 x 3 pictures: walking left, walking right, standing
uniform vec3 uWalk; // where the walker is, and which picture of the sheet
uniform vec4 uPuffs[${PUFFS}]; // dust the cursor stirred up: where, how old from 0 to 1, how much
out vec4 colour;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
float fbm(vec2 p) {
  float sum = 0., part = .5;
  for (int i = 0; i < 4; i++) { sum += part * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7; part *= .5; }
  return sum;
}
float crest(int dune, float x) {
  float at = clamp(x / ${WIDE}, 0., 1.) * ${STEPS - 1}.;
  int i = int(at);
  return mix(texelFetch(uCrests, ivec2(i, dune), 0).r, texelFetch(uCrests, ivec2(min(i + 1, ${STEPS - 1}), dune), 0).r, fract(at));
}
// Fine sand smoking off a crest, "size" times as large as on the far one.
float smoke(vec2 p, int dune, float size) {
  float h = (p.y - crest(dune, p.x)) / size, x = p.x / size;
  if (h < -.01 || h > .06) return 0.;
  float gust = smoothstep(.45, .8, noise(vec2(x * 2.2 - uTime * .16, float(dune) * 9. + 4.)));
  return gust * smoothstep(.25, .75, fbm(vec2(x * 15. - uTime * 1.5, h * 95. - uTime * .22))) * exp(-abs(h) / .0055);
}

void main() {
  vec2 p = vec2((gl_FragCoord.x - .5 * uRes.x) / uUnit + ${WIDE / 2}, gl_FragCoord.y / uUnit);
  float up = clamp((p.y - .22) / (uRes.y / uUnit - .22), 0., 1.);
  // From peach at the horizon through rose to a grey violet. The sun is just out of view on the right.
  vec3 c = mix(vec3(.953, .777, .695), vec3(.93, .765, .745), smoothstep(0., .34, up));
  c = mix(c, vec3(.755, .635, .69), smoothstep(.26, 1.08, up));
  c += vec3(.045, .03, -.005) * exp(-length((p - vec2(1.95, .27)) * vec2(1., 1.8)) * 2.);
  // A few threads of high cloud, combed by the wind.
  vec2 veil = vec2(p.x * .8 - uTime * .0025, p.y * 5.2 - p.x * .9);
  veil += .55 * vec2(fbm(veil * 1.1), fbm(veil * 1.1 + 7.));
  float thread = fbm(veil * vec2(1.6, 5.) + 2.) * smoothstep(.4, .78, fbm(veil * .9 + 3.));
  c += vec3(.13, .08, .06) * smoothstep(.12, .6, thread) * smoothstep(.05, .4, up);

  vec2 inLand = vec2(p.x / ${WIDE}, p.y / ${GROUND});
  if (inLand.y < 1.) {
    vec4 land = texture(uLand, inLand);
    float light = dot(land.rgb, vec3(.33)), sunny = smoothstep(.32, .6, light);
    // Sand on the move, low over the slopes the sun is on.
    float gust = smoothstep(.42, .75, noise(vec2(p.x * 1.9 - uTime * .13, p.y * 5. + 3.)));
    float snake = noise(vec2(p.x * 7. - uTime * .55, p.y * 95. + p.x * 13.)) * noise(vec2(p.x * 19. - uTime * 1.3, p.y * 240. + p.x * 21.));
    land.rgb += vec3(.95, .7, .58) * smoothstep(.3, .7, snake) * gust * sunny * .085 * land.a;
    // The long shadow of the walker.
    float x = uWalk.x, along = (x - p.x) / .166;
    if (along > -.02 && along < 1.) {
      float middle = crest(0, p.x) - .0015 - .0157 * pow(max(along, 0.), 1.5);
      float thick = .0016 + .0012 * along;
      land.rgb = mix(land.rgb, min(land.rgb, vec3(.27, .3, .35)), .8 * (1. - along * .75) * smoothstep(-.02, .01, along) * smoothstep(thick * 1.6, thick * .5, abs(p.y - middle)));
    }
    c = c * (1. - land.a) + land.rgb;

    // The walker, darker where the ridge lies in the shade.
    vec2 cell = (p - vec2(x, crest(0, x) - .0004)) * 2160. / vec2(72., 80.) + vec2(.5, .05);
    if (cell == clamp(cell, .02, .98)) {
      vec4 one = texture(uWalker, (vec2(uWalk.y, 2. - uWalk.z) + cell) / vec2(24., 3.));
      float here = dot(textureLod(uLand, vec2(x / ${WIDE}, (crest(0, x) - .004) / ${GROUND}), 3.).rgb, vec3(.33));
      c = c * (1. - one.a) + one.rgb * mix(.62, 1., smoothstep(.3, .55, here));
    }
  }
  c = mix(c, vec3(.97, .77, .67), min(.6, smoke(p, 0, 1.) * .55));
  c = mix(c, vec3(.93, .69, .58), min(.6, smoke(p, 1, 2.1) * .5 * smoothstep(.45, .75, p.x)));

  // Dust from the cursor: it rises, spreads and thins out.
  float dust = 0.;
  for (int i = 0; i < ${PUFFS}; i++) {
    vec4 puff = uPuffs[i];
    if (puff.w <= 0.) continue;
    vec2 o = (p - puff.xy - vec2(.17, .028) * puff.z) / (vec2(.05, .013) + vec2(.11, .035) * puff.z);
    float near = dot(o, o);
    if (near < 5.) dust += puff.w * exp(-near * 1.6) * smoothstep(0., .12, puff.z) * (1. - puff.z) * (1. - puff.z);
  }
  if (dust > .003) {
    float wisps = fbm(vec2(p.x * 24. - uTime * 1.5, p.y * 70. - uTime * .4) + 1.8 * noise(p * 30. - uTime * .5));
    // Only as bright as the slope it hangs over.
    float around = dot(textureLod(uLand, min(inLand, .98), 5.).rgb, vec3(.33));
    vec3 lit = mix(vec3(.4, .42, .47), vec3(.93, .69, .57), smoothstep(.3, .6, around));
    c = mix(c, lit, min(.5, dust * smoothstep(.3, .75, wisps) * 1.1));
  }
  // Fine grain, which also hides bands in the sky.
  colour = vec4(c + (hash(gl_FragCoord.xy + fract(uTime) * 61.) - .5) * .016, 1.);
}`;

function makePainter(gl: WebGL2RenderingContext, land: HTMLImageElement, walker: HTMLImageElement) {
  const program = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERT],
    [gl.FRAGMENT_SHADER, FRAG],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost())
    throw new Error(gl.getProgramInfoLog(program) || "DuneDusk: shader failed");
  gl.useProgram(program);
  gl.bindVertexArray(gl.createVertexArray());
  const at = (name: string) => gl.getUniformLocation(program, name);
  const [res, unit, clock, walkAt, puffsAt] = ["uRes", "uUnit", "uTime", "uWalk", "uPuffs"].map(at);

  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  ["uLand", "uWalker", "uCrests"].forEach((name, i) => {
    gl.uniform1i(at(name), i);
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, [gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, gl.NEAREST][i]);
    if (i < 2) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i ? walker : land);
    if (i === 0) gl.generateMipmap(gl.TEXTURE_2D);
  });
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, STEPS, CRESTS.length, 0, gl.RED, gl.FLOAT, crests);

  return (time: number, pixels: number, puffs: Float32Array, walk: number[]) => {
    const { width, height } = gl.canvas;
    gl.viewport(0, 0, width, height);
    gl.uniform2f(res, width, height);
    gl.uniform1f(unit, pixels);
    gl.uniform1f(clock, time);
    gl.uniform3fv(walkAt, walk);
    gl.uniform4fv(puffsAt, puffs);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

// One of them walks from the car to the others, stays a while, and walks back.
// Gives where they are, and the column and row of their picture.
function walkAt(time: number) {
  const t = (time + 6) % 66;
  const back = t > 33 ? 1 : 0,
    part = (t % 33) / 20;
  if (part >= 1) return [back ? 1.195 : 0.795, back, 2]; // stands, looking the way they came
  const x = back ? 0.795 + 0.4 * part : 1.195 - 0.4 * part;
  // As many steps as it takes for the feet not to slide. It starts and ends with the feet together.
  return [x, floor(((part * 15.5 + 0.25) % 1) * 24), back];
}

type Vec = [x: number, y: number, z: number];

// The flock: how far each bird is behind the first, above it and further away. No two gaps are the same.
const FLOCK: Vec[] = [[0, 0, 0], [0.047, 0.011, 0.1], [0.061, -0.019, -0.05], [0.112, 0.03, 0.22], [0.128, -0.008, 0.12], [0.171, 0.017, 0.3], [0.236, -0.027, 0.05]];

// One bird with a wingspan of 1, in 3D, seen from a little below. "heading" is 0 to the right and a quarter turn
// away from us, "bank" tips it into a turn, and the two angles lift the arm and the hand of its wings.
function drawBird(c: CanvasRenderingContext2D, heading: number, bank: number, arm: number, hand: number) {
  const ahead: Vec = [cos(heading), 0, sin(heading)];
  const side: Vec = [-sin(heading) * cos(bank), sin(bank), cos(heading) * cos(bank)];
  const up: Vec = [sin(heading) * sin(bank), cos(bank), -cos(heading) * sin(bank)];
  const place = ([f, s, u]: Vec) => [0, 1, 2].map((i) => ahead[i] * f + side[i] * s + up[i] * u);
  const shape = (points: Vec[], light: number) => {
    // Dark against the sky, with the last sun on what is turned to it.
    c.fillStyle = `rgb(${round(38 + 150 * light)} ${round(38 + 78 * light)} ${round(46 + 48 * light)})`;
    c.beginPath();
    for (const point of points) {
      const [x, y, z] = place(point);
      c.lineTo(x, y * 0.88 - z * 0.47);
    }
    c.closePath();
    c.fill();
  };
  // The far wing first, so that the body hides its root.
  for (const w of side[2] > 0 ? [1, -1] : [-1, 1]) {
    const wrist = [0.03 + 0.19 * cos(arm), 0.19 * sin(arm)];
    // How much of the low sun, on the right and behind, the arm and the hand of this wing catch from below.
    const glow = (angle: number) => {
      const [x, y, z] = place([0, w * sin(angle), -cos(angle)]);
      return max(0, 0.9 * x + 0.18 * y + 0.3 * z) ** 1.5 * 0.8;
    };
    const out = (share: number, f: number): Vec => [f, w * (wrist[0] + 0.29 * share * cos(hand)), wrist[1] + 0.29 * share * sin(hand)];
    shape([[0.075, w * 0.02, 0.01], [0.115, w * wrist[0], wrist[1]], [-0.035, w * wrist[0], wrist[1]], [-0.062, w * 0.1, 0.09 * sin(arm)], [-0.065, w * 0.02, 0]], glow(arm));
    // The hand ends in single feathers.
    shape([[0.115, w * wrist[0], wrist[1]], out(0.45, 0.082), out(0.8, 0.022), out(1, -0.04), out(0.88, -0.03), out(0.93, -0.066), out(0.78, -0.046), out(0.8, -0.08), out(0.62, -0.054), out(0.3, -0.05), [-0.035, w * wrist[0], wrist[1]]], glow(hand));
    if (w === (side[2] > 0 ? 1 : -1)) {
      // Bill, head, back and tail, then the belly.
      const sun = max(0, 0.9 * ahead[0]) * 0.25;
      shape([[0.235, 0, 0.005], [0.2, 0, 0.024], [0.16, 0, 0.027], [0.09, 0, 0.034], [-0.05, 0, 0.026], [-0.2, 0, 0.008], [-0.2, 0, -0.004], [-0.06, 0, -0.03], [0.07, 0, -0.04], [0.16, 0, -0.018], [0.2, 0, -0.01]], sun);
      shape([[-0.08, 0.018, 0], [-0.215, 0.05, 0], [-0.2, 0, 0], [-0.215, -0.05, 0], [-0.08, -0.018, 0]], sun * 0.5);
    }
  }
}

function mountDunes(main: HTMLDivElement) {
  // Made here, not in the markup: a context that was given back cannot be used again.
  const [canvas, birds] = Array.from({ length: 2 }, () => document.createElement("canvas"));
  canvas.style.cssText = birds.style.cssText = "position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity 0.8s";
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
  const sky = birds.getContext("2d");
  if (!gl || !sky) return; // the picture stays
  main.append(canvas, birds);

  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const land = main.querySelector("img")!,
    walker = new Image();
  walker.src = "/demo/dune-dusk/walk.webp";
  let paint: ReturnType<typeof makePainter> | null = null;
  let time = 20,
    last = 0,
    raf = 0,
    unit = 1, // CSS pixels to a unit
    visible = false;
  // Dust from the cursor, the oldest replaced first: across, up, how old from 0 to 1, how much.
  const puffs = new Float32Array(PUFFS * 4);
  let next = 0,
    from: { x: number; y: number } | null = null; // where the cursor was at the last puff

  function drawBirds() {
    const c = sky!,
      dots = (birds.width / main.clientWidth) * unit;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, birds.width, birds.height);
    const left = birds.width / 2 - (WIDE / 2) * dots;
    // Each beats its wings in its own time. "effort" is 0 when it glides.
    const bird = (i: number, x: number, y: number, span: number, heading: number, bank: number, effort: number) => {
      const beat = time * (15.5 + 1.6 * sin(i * 5.3)) + i * 2.4,
        stroke = beat + 0.4 * sin(beat); // down with force, up with ease
      const arm = 0.16 + effort * 0.5 * cos(stroke),
        hand = 0.04 + effort * 0.85 * cos(stroke - 0.95); // the hand trails behind the arm
      // Every beat lifts the body a little.
      const lift = -effort * 0.05 * cos(stroke - 0.5) * span;
      c.setTransform(dots * span, 0, 0, -dots * span, left + x * dots, birds.height - (y + lift) * dots);
      drawBird(c, heading, bank, arm, hand);
    };
    const glide = (t: number) => min(1, max(0, 0.75 + 1.5 * sin(t)));
    // A flock crosses the sky at the pace of real birds, and is gone for a while before the next one.
    const since = (time + 14) % 38;
    FLOCK.forEach(([behind, above, away], i) => {
      const x = -0.12 + 0.105 * since - behind + 0.012 * sin(time * 0.43 + i * 1.7);
      // They follow the path of the first one, each a moment later.
      const y = 0.385 + 0.07 * x + 0.02 * sin(x * 3.1 + 1) + above + 0.007 * sin(time * 0.61 + i * 2.3);
      c.globalAlpha = 0.9 - away * 0.9;
      bird(i, x, y, 0.036 * (1 - 0.18 * x) * (1 - away * 0.7), 0.38 + 0.1 * sin(time * 0.3 + i), 0.12 * sin(time * 0.5 + i * 1.3), glide(time * 0.75 - i * 0.55));
    });
    // Two others circle far off on the warm air, and hardly move their wings.
    for (const i of [0, 1]) {
      const a = -time * (0.42 + i * 0.05) + i * 2.6;
      c.globalAlpha = 0.7;
      bird(i + 20, 1.3 + i * 0.05 + 0.085 * cos(a), 0.4 + i * 0.035 + 0.02 * sin(a), 0.027 - 0.004 * sin(a), a - PI / 2, 0.45, 0.22 * glide(time * 0.4 + i * 3) - 0.1);
    }
    c.globalAlpha = 1;
  }

  function draw() {
    if (!paint || !canvas.width || !canvas.height) return;
    paint(time, (canvas.width / main.clientWidth) * unit, puffs, walkAt(time));
    drawBirds();
  }
  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    const step = last ? min(0.1, (now - last) / 1000) : 0;
    time += step;
    for (let i = 0; i < PUFFS; i++) {
      puffs[i * 4 + 2] += step / DUST;
      if (puffs[i * 4 + 2] >= 1) puffs[i * 4 + 3] = 0;
    }
    last = now;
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
    unit = max(W / WIDE, H * 0.62);
    // shortcut: caps the pixels so an integrated GPU keeps up; raise it if the sand looks soft.
    const ratio = min(devicePixelRatio || 1, 2, sqrt(3200000 / max(1, W * H)));
    canvas.width = floor(W * ratio);
    canvas.height = floor(H * ratio);
    const sharp = min(devicePixelRatio || 1, 2);
    birds.width = floor(W * sharp);
    birds.height = floor(H * sharp);
    draw();
  }

  // Listens on the window, so the sand also answers under links and text.
  function move(event: PointerEvent) {
    const rect = main.getBoundingClientRect();
    if (!visible || !rect.width || calm.matches) return;
    // The scene may be shown scaled, so go by its share of the box.
    const zoom = main.clientWidth / rect.width;
    const x = ((event.clientX - rect.left - rect.width / 2) * zoom) / unit + WIDE / 2,
      y = ((rect.bottom - event.clientY) * zoom) / unit;
    const inside = event.clientX >= rect.left && event.clientX <= rect.right && y >= 0;
    if (!inside || y > ridge(x) - 0.004) {
      from = null;
      return;
    }
    from ??= { x, y };
    const far = hypot(x - from.x, y - from.y);
    if (far < 0.035) return;
    from = { x, y };
    puffs.set([x, y, 0, min(1, 0.45 + far * 5)], next * 4);
    next = (next + 1) % PUFFS;
  }
  function leave() {
    from = null;
  }

  const events = new AbortController();
  const { signal } = events;
  // The picture of the land is there from the start. Everything that moves comes once both pictures are in.
  Promise.all([land.decode(), walker.decode()]).then(
    () => {
      if (signal.aborted || gl.isContextLost()) return;
      paint = makePainter(gl, land, walker);
      draw();
      canvas.style.opacity = birds.style.opacity = "1";
    },
    () => {}, // a picture is missing: what is there stays
  );
  const options = { passive: true, signal };
  window.addEventListener("pointermove", move, options);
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
      paint = makePainter(gl, land, walker);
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
    birds.remove();
  };
}
