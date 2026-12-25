"use client";

import { useEffect, useRef, type ReactNode } from "react";

// A tree of tiny lights in the middle of a wide disc of glowing rings, and one small person looking at it.
// The rings are rows of dots: close by you see each dot, far off they run together into lines.
// Touch the tree with the cursor and it blossoms from that spot, and petals rain down. Anything inside it sits on top.
export function TreeOfLight({ className = "h-96", children }: { className?: string; children?: ReactNode }) {
  const sceneRef = useRef<HTMLDivElement>(null);

  useEffect(() => mountTree(sceneRef.current!), []);

  return (
    <div className={`relative isolate w-full overflow-hidden bg-[#070709] ${className}`}>
      <div ref={sceneRef} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10" />
      {children}
    </div>
  );
}

type Vec = [x: number, y: number, z: number];
type Colour = [red: number, green: number, blue: number];

const { sin, cos, sqrt, exp, hypot, max, min, round, PI } = Math;

function randomFrom(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// The tree stands at the origin and the bright white ring has radius 1. Row after row of dots lies around it.
const ROWS = 720;
const PITCH = 0.0036;
// Where the eye is: how far from the tree, and how high.
const AWAY = 2.05;
const HIGH = 0.21;

// What the shaders share: the view. Places on the screen are in heights of the scene from its middle.
const SHARED = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uZoom;
uniform vec3 uBloom; // where the cursor touched the tree, and how far the blossom has spread, from 0 to 1
const float AWAY = ${AWAY}, HIGH = ${HIGH};
float horizon() { return -.14 + uZoom * HIGH / AWAY; }
vec2 project(vec3 at) { return vec2(at.x, at.y - HIGH) * uZoom / (AWAY - at.z) + vec2(0., horizon()); }
`;

const COVER = `#version 300 es
in vec4 aPlace;
void main() { gl_Position = vec4(aPlace.xy, 0., 1.); }`;

// The disc, the person and the shadow.
const DISC = `${SHARED}
uniform sampler2D uRows;
out vec4 colour;
const float PITCH = ${PITCH}, TAU = 6.2831853;
float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float limb(vec2 p, vec2 a, vec2 b, float wide) {
  vec2 d = b - a;
  return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0., 1.)) - wide;
}
void main() {
  vec2 p = (gl_FragCoord.xy - .5 * uRes) / uRes.y;
  vec3 c = vec3(.027, .027, .034);
  float below = max(horizon() - p.y, 1e-4);
  float far = uZoom * HIGH / below;
  vec2 spot = vec2(p.x * far / uZoom, AWAY - far); // where this pixel meets the floor

  float r = length(spot);
  vec2 out_ = spot / max(r, 1e-4), along = vec2(-out_.y, out_.x);
  // How much of the floor one pixel covers, outwards and along the row.
  vec2 dx = vec2(far / uZoom, 0.) / uRes.y, dy = vec2(p.x / uZoom, -1.) * far * far / (uZoom * HIGH) / uRes.y;
  float footR = length(vec2(dot(dx, out_), dot(dy, out_)));
  float footT = length(vec2(dot(dx, along), dot(dy, along)));

  if (p.y < horizon() && r < ${(ROWS * PITCH).toFixed(3)}) {
    float row = floor(r / PITCH), middle = (row + .5) * PITCH;
    float dots = floor(TAU * middle / .0062);
    float turn = atan(spot.y, spot.x) / TAU + uTime * (.0035 + .002 * hash(row)) / (.35 + middle);
    float cellR = PITCH / footR, cellT = TAU * middle / dots / footT; // in pixels
    float dotWide = max(.00075 * uZoom * uRes.y / far, .62);
    float offR = (r - middle) / footR / dotWide, offT = (fract(turn * dots + hash(row + 9.)) - .5) * cellT / dotWide;
    // Where the dots are too small to tell apart, their average stands in for them.
    float lineT = mix(min(1., 1.77 * dotWide / cellT), exp(-offT * offT), smoothstep(2., 4., cellT / dotWide));
    float lineR = mix(min(1., 1.77 * dotWide / cellR), exp(-offR * offR), smoothstep(2., 4., cellR / dotWide));
    vec4 fine = texelFetch(uRows, ivec2(int(row), 0), 0);
    vec4 mean = textureLod(uRows, vec2(r / (PITCH * ${ROWS}.), .5), max(0., log2(1. / cellR)));
    vec4 ice = mix(mean, fine, smoothstep(1., 2.2, cellR));
    // Some stretches of a row are brighter, so that you see it turn.
    float stretch = .84 + .16 * sin(turn * TAU * floor(2. + 4. * hash(row + 3.)) + hash(row + 5.) * TAU);
    vec3 glow = ice.rgb * stretch * (ice.a * .74 + (1.25 - .7 * ice.a) * lineT * lineR);
    glow *= smoothstep(${(ROWS * PITCH).toFixed(3)}, 1.15, r);
    // Waves of light run out from the tree while it blossoms.
    glow *= 1. + 1.4 * uBloom.z * pow(.5 + .5 * sin(r * 13. - uTime * 3.), 5.) * exp(-r * .8);

    // The person blocks the light of the tree.
    vec2 stand = vec2(-.263, 1.);
    vec2 ray = normalize(stand);
    float behind = dot(spot, ray) - length(stand), side = abs(dot(spot, vec2(-ray.y, ray.x)));
    float shade = smoothstep(.0, .004, behind) * (1. - smoothstep(.6, 1.2, behind));
    shade *= 1. - smoothstep(.7, 1.25, side / (.0045 + .034 * behind + .5 * footT));
    glow *= 1. - .93 * shade;
    c += glow * smoothstep(.0, .035, below);
  }

  vec2 at = (p - project(vec3(-.263, 0., 1.))) / (.021 * uZoom / (AWAY - 1.)); // the person is 1 high
  if (abs(at.x) < 1. && abs(at.y - .5) < 1.) {
    float body = length(at - vec2(.02, .9)) - .085;
    body = min(body, limb(at, vec2(.01, .72), vec2(0., .48), .12));
    body = min(body, limb(at, vec2(-.03, .45), vec2(-.08, .03), .055));
    body = min(body, limb(at, vec2(.04, .45), vec2(.08, .03), .055));
    float pixel = (AWAY - 1.) / (.021 * uZoom * uRes.y);
    c = mix(c, vec3(.02, .022, .03), clamp(.5 - body / pixel, 0., 1.));
  }
  colour = vec4(c + (hash(dot(gl_FragCoord.xy, vec2(.1031, .717))) - .5) / 255., 1.);
}`;

// Every light, grain of bark and puff of haze in the tree.
const GRAIN = `${SHARED}
in vec4 aPlace; // where it is, and a random number
in vec4 aLook; // its colour, and its kind plus its size
out vec3 vColour;
out float vWide; // in pixels
out float vKind;
out float vFade;
void main() {
  float kind = floor(aLook.w), random = aPlace.w, other = fract(random * 57.), third = fract(random * 911.);
  vec3 at = aPlace.xyz;
  vFade = 1.;
  if (kind == 3.) { // a leaf on its way down
    float fall = fract(random + uTime * (.02 + .02 * other));
    at.y *= 1. - fall;
    at.xz += vec2(sin(fall * 14. + random * 40.), cos(fall * 11. + random * 70.)) * .03 * fall + at.xz * fall * .25;
    vFade = smoothstep(0., .1, fall) * smoothstep(1., .92, fall);
    if (third > .12) vFade *= uBloom.z; // most fall only while it blossoms
  }
  // The crown moves in the air and the tree turns with the rings.
  float air = smoothstep(.1, .5, at.y + length(at.xz) * .4);
  at += air * .009 * vec3(sin(uTime * .8 + at.y * 9. + at.z * 5.), sin(uTime * 1.1 + at.x * 12.), cos(uTime * .7 + at.x * 8.));
  float turn = uTime * .03;
  at.xz = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * at.xz;

  vec2 seen = project(at);
  // Blossom spreads from where the cursor touched, with a ragged edge.
  float blossom = kind == 1. ? 0. : smoothstep(0., .08, uBloom.z * .85 - distance(seen, uBloom.xy) / uZoom - .08 * other);
  vWide = fract(aLook.w) * .1 * (kind == 2. ? 1. : 1. + .7 * blossom) * uZoom * uRes.y / (AWAY - at.z);
  if (vWide < 1.3) { vFade *= max(.3, vWide * vWide / 1.69); vWide = 1.3; }
  float twinkle = .72 + .28 * sin(uTime * (.7 + 2. * other) + random * 90.);
  // The colours of the inner rings: red, amber and a warm white.
  vec3 petal = third < .4 ? vec3(1., .24, .12) : third < .8 ? vec3(1., .6, .24) : vec3(1., .92, .8);
  vColour = kind == 1. ? aLook.rgb : kind == 2. ? mix(aLook.rgb, vec3(.62, .17, .06), blossom) : mix(aLook.rgb, petal, blossom * .9) * mix(twinkle, 1., blossom * .6);
  vKind = kind;
  gl_PointSize = ceil(vWide) + 1.;
  gl_Position = vec4(seen * 2. * vec2(uRes.y / uRes.x, 1.), 0., 1.);
}`;

const DOT = `#version 300 es
precision highp float;
in vec3 vColour;
in float vWide;
in float vKind;
in float vFade;
out vec4 colour;
void main() {
  float r = length(gl_PointCoord - .5) * (ceil(vWide) + 1.);
  float inside = clamp(vWide * .5 - r + .5, 0., 1.);
  if (vKind == 2.) { inside = max(0., 1. - 2. * r / vWide); inside *= inside * .07; }
  colour = vec4(vColour, 1.) * inside * vFade;
}`;

// The colour of every row from the tree outwards. The alpha says how far its dots run together.
function makeRows() {
  const random = randomFrom(47);
  const pick = <T,>(...from: T[]) => from[Math.floor(random() * from.length)];
  const rows = new Uint8Array(ROWS * 4);
  let lit = 0; // how long this group of rows goes on
  let group = 0;
  for (let i = 0; i < ROWS; i++) {
    const r = (i + 0.5) * PITCH + (random() - 0.5) * 0.035; // so that the bands run into each other
    if (--lit < 0) {
      lit = 1 + random() * 7;
      group = random();
    }
    let colour: Colour = [16, 24, 38],
      light = 1,
      solid = 1;
    if (r < 0.165) light = 0.6;
    else if (r < 0.33) [colour, light] = [pick<Colour>([244, 244, 248], [244, 244, 248], [150, 166, 196]), 0.6 + 0.4 * random()];
    else if (r < 0.55) [colour, light] = [pick<Colour>([226, 168, 118], [214, 146, 92], [255, 226, 186], [232, 128, 44], [196, 104, 62]), 0.7 + 0.3 * random()];
    else if (r < 0.78) [colour, light] = [random() < 0.1 ? [244, 104, 44] : [226, 42, 24], (0.72 + 0.28 * random()) * (1 - max(0, r - 0.68) * 3)];
    else if (r < 0.88) [colour, light, solid] = [pick<Colour>([52, 98, 176], [214, 178, 128], [190, 44, 40], [200, 212, 236]), group < 0.55 ? 0.05 : 0.7 * random(), 0.5];
    else if (r < 0.955) [colour, light, solid] = [pick<Colour>([44, 92, 178], [44, 92, 178], [128, 164, 222]), 0.35 + 0.6 * random(), 0.7];
    else if (r < 1.05) [colour, light] = [pick<Colour>([250, 250, 252], [250, 250, 252], [176, 200, 240]), 0.75 + 0.25 * random()];
    else if (r < 1.2) [colour, light, solid] = [pick<Colour>([40, 88, 190], [40, 88, 190], [92, 140, 224], [122, 92, 190]), (0.45 + 0.55 * random()) * (1 - (r - 1.05) * 2.5), 0.55 - (r - 1.05) * 3];
    else {
      // Out here most rows are dark, and the lit ones come in groups.
      colour = random() < 0.06 ? pick<Colour>([196, 60, 50], [206, 172, 120]) : pick<Colour>([74, 116, 226], [96, 134, 236], [150, 176, 240]);
      light = group < 0.45 ? 0.05 : random() < 0.5 ? 0.12 : 0.55 + 0.45 * random();
      solid = 0.03;
    }
    colour.forEach((part, k) => (rows[i * 4 + k] = part * light));
    rows[i * 4 + 3] = 255 * max(0, solid);
  }
  return rows;
}

const BARK = 1,
  HAZE = 2,
  FALLING = 3;

// Eight numbers for each grain of the tree. They never change; the shader moves them.
function makeTree() {
  const random = randomFrom(12);
  const spread = () => random() + random() + random() - 1.5;
  const pick = <T,>(...from: T[]) => from[Math.floor(random() * from.length)];
  const haze: number[] = [],
    bark: number[] = [],
    lights: number[] = [];
  // Sizes are widths on the floor's scale.
  const add = (list: number[], kind: number, [x, y, z]: Vec, colour: Colour, size: number) =>
    list.push(x, y, z, random(), ...colour.map((part) => part / 255), kind + min(0.99, size * 10));

  const white = (): Colour => pick<Colour>([255, 255, 255], [214, 226, 255], [176, 198, 255]);
  const bright = (): Colour => pick<Colour>([255, 112, 52], [255, 112, 52], [255, 176, 96], [96, 142, 255], [96, 142, 255], [240, 244, 255], [255, 228, 170], [120, 214, 190]);
  const leaf = (at: Vec) => {
    const low = 1 - min(1, max(0, (at[1] - 0.17) / 0.2)); // colourful at the bottom, white higher up
    if (random() > 0.5 + 0.5 * low) return; // and thinner
    if (random() < 0.16) add(lights, FALLING, at, white(), 0.002 + 0.003 * random());
    add(lights, 0, at, random() < 0.08 + 0.75 * low ? bright() : white(), 0.0016 + 0.0034 * random() ** 3 + 0.0012 * low);
  };
  // How low the crown hangs, and how high it goes, this far out.
  const inCrown = ([x, y, z]: Vec) => {
    const out = hypot(x, z) / 0.56;
    return out < 1 && y > 0.13 + 0.12 * out * (1 - out) * 2 && y < 0.17 + 0.56 * sqrt(1 - out * out);
  };

  // A branch: bark along it, then smaller branches, and leaves on the last ones.
  function grow(from: Vec, way: Vec, long: number, thick: number, depth: number) {
    const steps = round(long * (depth > 3 ? 420 : 200));
    let at = from;
    for (let i = 0; i < steps; i++) {
      way = way.map((part) => part + spread() * 0.09) as Vec;
      const length = hypot(...way);
      way = way.map((part) => part / length) as Vec;
      if (depth > 1) way[1] = max(way[1], 0.12); // only the last twigs may hang
      at = at.map((part, k) => part + (way[k] * long) / steps) as Vec;
      const near = (wide: number): Vec => [at[0] + spread() * wide, at[1] + spread() * wide, at[2] + spread() * wide];
      if (depth > 2) for (let n = 0; n < 3; n++) add(bark, BARK, near(thick * 0.5), [12, 18, 22], thick);
      if (depth > 2 && random() < 0.5) add(lights, 0, near(thick), random() < 0.5 ? bright() : [70, 110, 130], 0.0018);
      if (depth < 3) {
        const spot = near(depth ? 0.012 : 0.035);
        if (random() < 0.5 && inCrown(spot)) leaf(spot);
      }
    }
    if (depth) for (let n = 0; n < 3; n++) grow(at, way.map((part) => part + spread() * 0.95) as Vec, long * (0.62 + 0.25 * random()), thick * 0.6, depth - 1);
  }
  for (let n = 0; n < 13; n++) {
    const angle = n * 2.4,
      lift = 0.22 + 1.5 * ((n * 0.618) % 1);
    grow([cos(angle) * 0.012, 0.085 + 0.03 * random(), sin(angle) * 0.012], [cos(angle), lift, sin(angle)], 0.2, 0.011, 4);
  }

  // Loose leaves all through the crown, more of them towards its edge.
  for (let n = 0; n < 4200; n++) {
    const out = sqrt(random()),
      angle = random() * PI * 2,
      high = random() ** 0.6;
    const at: Vec = [cos(angle) * out * 0.55, 0.16 + 0.56 * high * sqrt(1 - out * out), sin(angle) * out * 0.55];
    if (sin(at[0] * 23 + 2 * sin(at[1] * 19)) + sin(at[2] * 21 + at[1] * 17) > -0.7 + random()) leaf(at);
  }

  // The thick underside of the crown.
  for (let n = 0; n < 5200; n++) {
    const out = sqrt(random()),
      angle = random() * PI * 2;
    const lump = 0.02 * sin(angle * 5 + out * 7) + 0.012 * sin(angle * 11);
    const at: Vec = [cos(angle) * out * 0.54, 0.135 + 0.24 * out * (1 - out) + lump * out + random() ** 2 * 0.09, sin(angle) * out * 0.54];
    leaf(at);
    if (n % 3 === 0) add(haze, HAZE, at, [26, 78, 76], 0.05 + 0.04 * random());
  }

  // The trunk, which widens into roots.
  for (let n = 0; n < 9000; n++) {
    const y = 0.13 * random() ** 1.5,
      angle = random() * PI * 2;
    const root = 1 + 0.35 * sin(angle * 5 + y * 30) * exp(-y / 0.03);
    const wide = (0.025 + 0.05 * exp(-y / 0.016) + 0.02 * max(0, (y - 0.08) / 0.05)) * root;
    const at: Vec = [cos(angle) * wide, y, sin(angle) * wide];
    add(bark, BARK, at, [13 + 10 * random(), 20 + 14 * random(), 26 + 14 * random()], 0.007);
    if (n % 9 === 0) add(lights, 0, at, random() < 0.45 ? [255, 104, 48] : pick<Colour>([110, 150, 220], [90, 150, 160], [230, 238, 255]), 0.0015 + 0.0025 * random() ** 2);
  }
  // Fallen lights around the roots.
  for (let n = 0; n < 700; n++) {
    const out = 0.05 + 0.12 * sqrt(random()),
      angle = random() * PI * 2;
    add(lights, 0, [cos(angle) * out, 0.002, sin(angle) * out], random() < 0.2 ? bright() : pick<Colour>([90, 120, 180], [200, 214, 245]), 0.0014 + 0.002 * random() ** 3);
  }
  return new Float32Array([haze, bark, lights].flat());
}

// The tree keeps its share of the width, but stays large on a phone and fits a low, wide scene.
const zoomOf = (width: number, height: number) => min(1.6, max(0.62, (0.62 * width) / height));

function makePainter(gl: WebGL2RenderingContext) {
  const makePass = (vertex: string, fragment: string, data: Float32Array, stride: number, mode: number) => {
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
    gl.bindAttribLocation(program, 1, "aLook");
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost())
      throw new Error(gl.getProgramInfoLog(program) ?? "TreeOfLight: shader failed");
    const array = gl.createVertexArray();
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    for (let i = 0; i < stride / 4; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 4, gl.FLOAT, false, stride * 4, i * 16);
    }
    const [res, clock, zoom, bloom] = ["uRes", "uTime", "uZoom", "uBloom"].map((name) => gl.getUniformLocation(program, name));
    return { program, array, res, clock, zoom, bloom, mode, count: data.length / stride };
  };
  const passes = [
    // One triangle that covers the screen, then the tree.
    makePass(COVER, DISC, new Float32Array([-1, -1, 0, 0, 3, -1, 0, 0, -1, 3, 0, 0]), 4, gl.TRIANGLES),
    makePass(GRAIN, DOT, makeTree(), 8, gl.POINTS),
  ];

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, ROWS, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, makeRows());
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  return (time: number, bloom: number[]) => {
    const { width, height } = gl.canvas;
    gl.viewport(0, 0, width, height);
    for (const pass of passes) {
      gl.useProgram(pass.program);
      gl.bindVertexArray(pass.array);
      gl.uniform2f(pass.res, width, height);
      gl.uniform1f(pass.clock, time);
      gl.uniform1f(pass.zoom, zoomOf(width, height));
      gl.uniform3fv(pass.bloom, bloom);
      gl.drawArrays(pass.mode, 0, pass.count);
    }
  };
}

function mountTree(main: HTMLDivElement) {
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
  const bloom = [0, 0, 0]; // as the shaders take it
  let touched = false;

  function draw() {
    if (canvas.width && canvas.height) paint?.(time, bloom);
  }
  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    const step = last ? min(0.1, (now - last) / 1000) : 0;
    last = now;
    time += step;
    // It opens faster than it closes.
    bloom[2] = min(1, max(0, bloom[2] + step * (touched ? 0.8 : -0.4)));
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
    canvas.width = round(W * ratio);
    canvas.height = round(H * ratio);
    draw();
  }

  // Listens on the window, so the tree also answers under links and text.
  function move(event: PointerEvent) {
    if (event.pointerType === "touch") return;
    const rect = main.getBoundingClientRect();
    if (!rect.height) return;
    const scale = zoomOf(rect.width, rect.height) / AWAY;
    // In heights of the scene from its middle, and then how high up the tree that is.
    const x = (event.clientX - rect.left - rect.width / 2) / rect.height,
      y = 0.5 - (event.clientY - rect.top) / rect.height;
    const high = (y + 0.14) / scale;
    touched = high > 0 && hypot(x / scale / 0.62, max(0, high - 0.2) / 0.6) < 1;
    if (touched && !bloom[2]) bloom.splice(0, 2, x, y);
  }
  function leave() {
    touched = false;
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
