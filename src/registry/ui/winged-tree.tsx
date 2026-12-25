"use client";

import { useEffect, useRef, type ReactNode } from "react";

// A blossom tree on a floating rock, with the wings of an insect. It hangs in pale light,
// sways by itself and lets its petals fall. Anything inside it sits on top.
export function WingedTree({ className = "h-96", children }: { className?: string; children?: ReactNode }) {
  const sceneRef = useRef<HTMLDivElement>(null);

  useEffect(() => mountTree(sceneRef.current!), []);

  return (
    <div className={`relative isolate w-full overflow-hidden bg-[linear-gradient(#ece5fc,#f1ebfe_45%,#fdfcff)] ${className}`}>
      <div ref={sceneRef} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10" />
      {children}
    </div>
  );
}

type Vec = [x: number, y: number, z: number];

const { sin, cos, sqrt, exp, hypot, floor, max, min, round, PI } = Math;

function randomFrom(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// Lengths are in heights of the scene. The foot of the trunk is at the origin: x to the right, y up, z towards us.
const FOOT = -0.275; // where the foot is, from the middle of the scene
const CROWN: Vec = [0.005, 0.225, 0]; // the middle of the crown, and how far it reaches each way
const REACH: Vec = [0.345, 0.235, 0.3];
const LOOSE = 30; // petals that can be in the air at once

const SHARED = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uFit; // smaller on a narrow scene
uniform vec2 uTurn; // how far the tree is turned, and how far it hangs from its place
const vec3 CROWN = vec3(${CROWN}), REACH = vec3(${REACH});
const vec3 SUN = vec3(.62, .62, .48);
float hash(vec3 p) {
  p = fract(p * .1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f *= f * (3. - 2. * f);
  vec2 e = vec2(0, 1);
  return mix(mix(mix(hash(i), hash(i + e.yxx), f.x), mix(hash(i + e.xyx), hash(i + e.yyx), f.x), f.y),
             mix(mix(hash(i + e.xxy), hash(i + e.yxy), f.x), mix(hash(i + e.xyy), hash(i + e.yyy), f.x), f.y), f.z);
}
vec3 turned(vec3 p) {
  float c = cos(uTurn.x), s = sin(uTurn.x);
  p.xz = mat2(c, -s, s, c) * p.xz;
  // We look down on it a little.
  return vec3(p.x, p.y * .978 - p.z * .208, p.z * .978 + p.y * .208);
}
vec2 seen(vec3 p) { return p.xy * uFit * 2.4 / (2.4 - p.z) + vec2(0., ${FOOT} * mix(.8, 1., uFit) + uTurn.y); }
vec4 place(vec3 p) { return vec4(seen(p) * vec2(uRes.y / uRes.x, 1.) * 2., -p.z * .8, 1.); }
`;

const COVER = `${SHARED}
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., .999, 1.); }`;
// The pale air behind the tree, and with uVeil the light that spills over its crown.
const AIR = `${SHARED}
uniform float uVeil;
out vec4 colour;
void main() {
  vec2 p = (gl_FragCoord.xy - .5 * uRes) / uRes.y;
  vec2 o = (p - seen(vec3(.02, .25, 0.))) / uFit;
  if (uVeil > 0.) {
    vec2 q = o - vec2(.2, .1);
    colour = vec4(1., .985, .985, .42 * exp(-dot(q, q) * 34.) + .1 * exp(-dot(o, o) * 14.));
    return;
  }
  vec3 c = mix(vec3(.992, .988, 1.), vec3(.945, .918, .995), smoothstep(-.5, .02, p.y));
  c = mix(c, vec3(.922, .894, .985), smoothstep(.0, .5, p.y));
  c = mix(c, vec3(1.), .85 * exp(-dot(o, o) * 7.));
  colour = vec4(c + (hash(vec3(gl_FragCoord.xy, 1.)) - .5) / 255., 1.);
}`;

const WING = `${SHARED}
layout(location = 0) in vec4 aLine; // a point, and which way its edge lies
layout(location = 1) in vec2 aInk; // how wide and how dark
out float vInk;
void main() {
  vec2 p = aLine.xy + aLine.zw * max(aInk.x, .75 / (uRes.y * uFit));
  // The wings beat slowly: seen from the front they get narrower, and the tips rise.
  float beat = (sin(uTime * 1.1) * .5 + .5) * .16, far = abs(p.x);
  p = vec2(p.x * (1. - beat * .55), p.y + far * far * beat * .5);
  p.x += uTurn.x * -.12;
  gl_Position = place(vec3(p, 0.));
  gl_Position.z = .9;
  vInk = aInk.y * .8 * smoothstep(.06, .3, far);
}`;
const WING_INK = `${SHARED}
in float vInk;
out vec4 colour;
void main() { colour = vec4(.6, .57, .69, vInk); }`;

// Everything solid: 0 is bark, 1 the pale roots that hang down, 2 the rock.
const SOLID = `${SHARED}
layout(location = 0) in vec3 aAt;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec2 aKind; // and how open to the light it is
out vec3 vAt;
out vec3 vNormal;
out vec2 vKind;
void main() {
  vec3 p = aAt;
  if (aKind.x == 1.) {
    float down = max(0., -.07 - p.y);
    p.x += down * .12 * sin(uTime * .9 + p.x * 30. + p.y * 6.);
    p.z += down * .1 * cos(uTime * .7 + p.x * 40.);
  }
  vAt = aAt;
  vNormal = turned(aNormal);
  vKind = aKind;
  gl_Position = place(turned(p));
}`;
const MATTER = `${SHARED}
in vec3 vAt;
in vec3 vNormal;
in vec2 vKind;
out vec4 colour;
void main() {
  vec3 n = normalize(vNormal);
  float grain = noise(vAt * vec3(260., 34., 260.) + noise(vAt * 40.) * 3.), fine = noise(vAt * 330.), lump = noise(vAt * 62.);
  vec3 c;
  if (vKind.x == 0.) {
    float sun = max(0., dot(n, SUN) + (grain - .5) * .8), left = max(0., -n.x * .8 + n.z * .35);
    c = mix(vec3(.1, .06, .05), vec3(.42, .3, .23), grain * .75 + .25 * fine);
    c += vec3(.78, .56, .38) * sun * sun * (.35 + .65 * grain) + vec3(.42, .36, .4) * left * (.25 + .6 * grain);
    c *= mix(.35, 1., vKind.y);
  } else if (vKind.x == 1.) {
    float rim = 1. - abs(n.z);
    c = mix(vec3(.99, .985, 1.), vec3(.68, .64, .78), rim * .8 + .2 * (1. - grain));
  } else {
    float open = vKind.y * (.55 + .6 * lump);
    float sun = max(0., dot(n, SUN) * .8 + .25 + (fine - .5) * .5);
    c = mix(vec3(.1, .075, .09), vec3(.84, .79, .8), open * (.35 + .65 * sun));
    c += vec3(.55, .5, .5) * pow(sun, 3.) * open * .7 + vec3(.2, .19, .3) * max(0., -n.x) * open;
    // Moss grows where rain falls.
    float moss = smoothstep(.12, .5, n.y * .62 + (lump - .5) * 1.9 + (fine - .5) * .4) * smoothstep(-.12, -.07, vAt.y);
    c = mix(c, mix(vec3(.13, .12, .02), vec3(.66, .58, .13), (.25 + .75 * sun) * (.35 + .65 * fine) * (.4 + .6 * vKind.y)), moss);
  }
  colour = vec4(c, 1.);
}`;

// Petals, and with kind 1 the blades of moss.
const PETAL = `${SHARED}
layout(location = 0) in vec4 aAt; // and a random number
layout(location = 1) in vec3 aWay; // where the petal points
layout(location = 2) in vec3 aFace; // which way it looks
layout(location = 3) in vec2 aKind; // and its size
out vec3 vColour;
void main() {
  const vec2 SHAPE[8] = vec2[8](vec2(0., 0.), vec2(.3, -.24), vec2(.3, .24), vec2(.68, -.4), vec2(.68, .4), vec2(.93, -.24), vec2(.93, .24), vec2(1., 0.));
  vec2 s = SHAPE[gl_VertexID];
  float random = aAt.w, other = fract(random * 57.), kind = aKind.x;
  vec3 at = aAt.xyz, way = normalize(aWay), face = normalize(aFace - way * dot(aFace, way)), wide = cross(face, way);
  if (kind == 1.) s.y *= .35;
  // Each petal is a shallow cup.
  float cup = kind == 1. ? .3 * s.x * s.x : .34 * s.x * s.x - .5 * s.y * s.y;
  vec3 p = at + (way * s.x + wide * s.y + face * cup) * aKind.y;
  vec3 n = normalize(face - way * .6 * s.x + wide * 1.1 * s.y);

  // How deep inside the crown: 1 on its surface.
  vec3 q = (at - CROWN) / REACH;
  float out_ = length(q);
  if (kind == 0.) {
    float air = .0035 * (.4 + s.x);
    p += air * vec3(sin(uTime * 1.3 + at.x * 22. + at.y * 9.), sin(uTime * 1.7 + at.z * 25. + random * 6.) * .8, cos(uTime * 1.1 + at.y * 20.));
  }
  p = turned(p);
  n = turned(n);
  if (n.z < 0.) n = -n;
  if (kind == 1.) {
    float light = max(0., dot(n, SUN)) * .7 + .3;
    vColour = mix(vec3(.13, .12, .02), mix(vec3(.55, .5, .09), vec3(.86, .7, .22), other), light * (.25 + .75 * s.x));
  } else {
    float side = smoothstep(-.7, .75, q.x);
    float sun = .5 + .54 * dot(n, SUN);
    vec3 shade = mix(vec3(.74, .7, .84), vec3(.9, .75, .73), side);
    vec3 lit = mix(vec3(.96, .945, 1.), vec3(1., .975, .965), side);
    vColour = mix(shade, lit, smoothstep(.34, .82, sun + (other - .5) * .3));
    // Veined and warmer towards its foot, and here and there one that has begun to turn.
    vColour = mix(vColour, vec3(.8, .55, .53), .34 * (1. - smoothstep(0., .6, s.x)));
    float low = smoothstep(.1, -.75, q.y);
    vColour = mix(vColour, vec3(.93, .7, .56), step(.86, other) * (.2 + .6 * low));
    if (kind == 0.) {
      // Dark between the branches, and burnt out by the light at the top right.
      float clump = noise(at * 34.) * .7 + noise(at * 75.) * .3;
      vColour *= mix(vec3(.5, .33, .34), vec3(1.), smoothstep(.3, .95, out_ * .72 + clump * .55 - .05));
      vColour *= mix(vec3(1.), vec3(.9, .85, .92), low * .6);
      float glare = smoothstep(.25, 1.15, dot(q, normalize(vec3(.6, .8, .1))));
      vColour = mix(vColour, vec3(1., .995, 1.), glare * .62);
    }
  }
  gl_Position = place(p);
}`;
const PLAIN = `${SHARED}
in vec3 vColour;
out vec4 colour;
void main() { colour = vec4(vColour, 1.); }`;

// The right wings, drawn as curves on a sheet 742 high: start, two handles, end. Then how wide and dark.
const VEINS = [
  [690, 430, 800, 350, 1000, 293, 1085, 293, 2.4, 0.85], [1085, 293, 1140, 293, 1172, 312, 1163, 345, 3, 0.9],
  [1163, 345, 1150, 410, 1080, 480, 1015, 506, 2.8, 0.85], [1015, 506, 960, 525, 900, 525, 850, 505, 2, 0.75], [850, 505, 780, 480, 720, 455, 690, 430, 1.4, 0.5],
  [700, 430, 820, 385, 960, 350, 1000, 304, 1.1, 0.6], [700, 432, 830, 400, 1010, 365, 1048, 296, 1.1, 0.6], [700, 434, 860, 408, 1050, 372, 1101, 296, 1.1, 0.6],
  [700, 436, 880, 424, 1090, 375, 1162, 320, 1.3, 0.65], [700, 438, 860, 440, 1000, 432, 1129, 416, 1.2, 0.6], [700, 441, 800, 460, 930, 490, 1022, 503, 1.2, 0.6],
  [700, 445, 780, 475, 840, 490, 940, 519, 1, 0.5], [1106, 352, 1104, 326, 1074, 326, 1056, 350, 1.2, 0.6], [936, 341, 950, 356, 934, 374, 916, 380, 1.1, 0.6],
  [945, 383, 960, 398, 940, 418, 914, 426, 1.1, 0.6], [984, 424, 1006, 434, 996, 458, 940, 459, 1.1, 0.6], [905, 465, 920, 472, 914, 490, 894, 487, 1, 0.55],
  [1056, 350, 1046, 376, 940, 398, 700, 435, 0.9, 0.5], [916, 380, 860, 398, 780, 418, 700, 433, 0.9, 0.5], [914, 426, 850, 432, 780, 438, 700, 440, 0.9, 0.5],
  [940, 459, 860, 458, 770, 452, 700, 442, 0.9, 0.5], [894, 487, 830, 480, 760, 462, 700, 444, 0.9, 0.45], [832, 576, 790, 556, 740, 525, 695, 496, 0.8, 0.35],
  [690, 490, 780, 510, 900, 535, 945, 560, 1.2, 0.5], [945, 560, 975, 580, 965, 610, 920, 628, 1.4, 0.55], [920, 628, 880, 645, 810, 640, 770, 610, 1.2, 0.5],
  [770, 610, 730, 580, 700, 530, 690, 490, 1, 0.4], [695, 495, 780, 530, 860, 560, 958, 580, 0.9, 0.4], [695, 497, 770, 545, 850, 590, 925, 626, 0.9, 0.4],
  [695, 499, 740, 560, 790, 600, 852, 638, 0.9, 0.4], [850, 541, 866, 552, 856, 572, 832, 576, 0.9, 0.4], [800, 573, 806, 592, 790, 602, 772, 596, 0.9, 0.4],
];

function makeWings() {
  const ink: number[] = [];
  for (const [x0, y0, x1, y1, x2, y2, x3, y3, wide, dark] of VEINS) {
    const steps = 30;
    const corners = Array.from({ length: steps + 1 }, (_, i) => {
      const t = i / steps,
        u = 1 - t;
      const mix = (a: number, b: number, c: number, d: number) => u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
      const slope = (a: number, b: number, c: number, d: number) => u * u * (b - a) + 2 * u * t * (c - b) + t * t * (d - c);
      const dx = slope(x0, x1, x2, x3),
        dy = -slope(y0, y1, y2, y3),
        long = hypot(dx, dy) || 1;
      // Thin veins flare where they meet another.
      const flare = wide < 1.4 ? 1 + 3.5 * exp(-hypot(x3 - mix(x0, x1, x2, x3), y3 - mix(y0, y1, y2, y3)) / 5) : 1;
      return [(mix(x0, x1, x2, x3) - 659) / 742, (575 - mix(y0, y1, y2, y3)) / 742, -dy / long, dx / long, (wide * flare) / 1484, dark];
    });
    for (const mirror of [1, -1])
      for (let i = 0; i < steps; i++)
        for (const [step, edge] of [[0, -1], [0, 1], [1, -1], [1, -1], [0, 1], [1, 1]]) {
          const [x, y, nx, ny, w, d] = corners[i + step];
          ink.push(x * mirror, y, nx * edge * mirror, ny * edge, w, d);
        }
  }
  return new Float32Array(ink);
}

const add = (a: Vec, b: Vec, by = 1): Vec => [a[0] + b[0] * by, a[1] + b[1] * by, a[2] + b[2] * by];
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: Vec): Vec => {
  const long = hypot(...a) || 1;
  return [a[0] / long, a[1] / long, a[2] / long];
};
// A smooth line through the points, at t from 0 to 1.
function through(points: Vec[], t: number): Vec {
  const at = min(t, 0.9999) * (points.length - 1),
    i = floor(at),
    f = at - i;
  const [a, b, c, d] = [points[max(0, i - 1)], points[i], points[i + 1], points[min(points.length - 1, i + 2)]];
  return b.map((_, k) => b[k] + 0.5 * f * (c[k] - a[k] + f * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k] + f * (3 * (b[k] - c[k]) + d[k] - a[k])))) as Vec;
}

function makeTree() {
  const random = randomFrom(21);
  const spread = () => random() + random() + random() - 1.5;
  const solid: number[] = [],
    petals: number[] = [];

  function tube(points: Vec[], steps: number, sides: number, kind: number, wide: (t: number) => number, open: (at: Vec) => number) {
    const rings = Array.from({ length: steps + 1 }, (_, i) => {
      const t = i / steps,
        at = through(points, t),
        way = unit(add(through(points, min(1, t + 0.02)), through(points, max(0, t - 0.02)), -1));
      const one = unit(cross(way, [0.25, 0.1, 1])),
        two = cross(way, one);
      return Array.from({ length: sides + 1 }, (_, k) => {
        const angle = (k / sides) * PI * 2;
        const normal = add(one.map((part) => part * cos(angle)) as Vec, two, sin(angle));
        return [...add(at, normal, wide(t)), ...normal, kind, open(at)];
      });
    });
    for (let i = 0; i < steps; i++)
      for (let k = 0; k < sides; k++)
        solid.push(...rings[i][k], ...rings[i][k + 1], ...rings[i + 1][k], ...rings[i + 1][k], ...rings[i][k + 1], ...rings[i + 1][k + 1]);
  }

  // The trunk is a bundle of strands wound around each other. They spread into roots at the
  // foot, and part into two boughs at the top.
  const left: Vec[] = [[-0.02, 0.0, 0], [-0.012, 0.05, 0], [0.004, 0.1, 0], [-0.035, 0.142, 0.012], [-0.082, 0.165, 0.015], [-0.105, 0.215, 0.01], [-0.12, 0.28, 0]];
  const right: Vec[] = [[-0.02, 0.0, 0], [-0.008, 0.05, 0], [0.018, 0.1, 0], [0.045, 0.14, 0], [0.066, 0.175, -0.005], [0.07, 0.22, 0], [0.09, 0.29, -0.01]];
  const bark = (at: Vec) => 1 - 0.75 * min(1, max(0, (at[1] - 0.17) / 0.12));
  for (let n = 0; n < 15; n++) {
    const bough = n % 2 ? left : right,
      start = n * 2.4,
      far = 0.55 + 0.45 * random();
    const strand = Array.from({ length: 15 }, (_, i) => {
      const t = i / 14,
        angle = start + t * 5.2;
      const off = (0.026 * (1 - 0.62 * t) + 0.07 * exp(-t * 24) * far) * (n < 3 ? 0.4 : 1);
      const at = add(through(bough, t), [cos(angle) * off, 0, sin(angle) * off]);
      if (!i) at[1] -= 0.018 + 0.02 * far; // into the ground
      return at;
    });
    tube(strand, 44, 9, 0, (t) => 0.0175 * (1 - 0.68 * t) * (0.75 + 0.35 * sin(t * 21 + n * 2)) * (t < 0.06 ? 0.75 : 1), bark);
  }

  // Branches: each reaches for a place in the crown from the nearest wood that is there already.
  const place = (deep: number): Vec => {
    for (;;) {
      const q: Vec = [random() * 2 - 1, random() * 2 - 1, random() * 2 - 1];
      const far = hypot(...q),
        lumpy = 1 - 0.07 * (1 + sin(q[0] * 9 + 2 * sin(q[1] * 7)) * sin(q[2] * 8 + q[1] * 5));
      // Open in the middle, where the boughs show, and lowest at the sides.
      if (far < lumpy && far > deep && q[1] > -0.06 + 0.34 * q[2] - 0.86 * Math.abs(q[0] - 0.05) ** 1.15 + 0.12 * sin(q[0] * 19)) return [CROWN[0] + q[0] * REACH[0], CROWN[1] + q[1] * REACH[1], CROWN[2] + q[2] * REACH[2]];
    }
  };
  const wood = [left, right].flatMap((bough) => [0.6, 0.7, 0.8, 0.9, 1].map((t) => ({ at: through(bough, t), wide: 0.0105 - 0.004 * t })));
  const ends = Array.from({ length: 210 }, () => place(0.35)).sort((a, b) => hypot(a[0], a[1] - 0.2, a[2]) - hypot(b[0], b[1] - 0.2, b[2]));
  for (const end of ends) {
    const from = wood.reduce((a, b) => (hypot(...add(a.at, end, -1)) < hypot(...add(b.at, end, -1)) ? a : b));
    const long = hypot(...add(end, from.at, -1));
    const middle = add(add(from.at, add(end, from.at, -1), 0.5), [spread() * 0.2 * long, (0.1 + spread() * 0.2) * long, spread() * 0.2 * long]);
    const wide = max(0.0017, from.wide * 0.8);
    tube([from.at, middle, end], 6, 5, 0, (t) => wide * (1 - 0.6 * t), () => 0.7);
    wood.push({ at: through([from.at, middle, end], 0.5), wide: wide * 0.8 }, { at: end, wide: wide * 0.5 });
  }

  // Four petals to a flower, looking outwards.
  const flower = (at: Vec, face: Vec, size: number) => {
    const one = unit(cross(face, [spread(), spread(), spread()])),
      two = cross(face, one),
      turn = random() * PI;
    for (let k = 0; k < 4; k++) {
      const angle = turn + k * (PI / 2) + spread() * 0.2;
      const way = add(add(one.map((part) => part * cos(angle)) as Vec, two, sin(angle)), face, 0.25 + 0.4 * random());
      petals.push(...at, random(), ...way, ...face, 0, size * (0.8 + 0.4 * random()));
    }
  };
  for (let n = 0; n < 5200; n++) {
    const at = place(n % 4 ? 0.8 : 0.45);
    const q = unit([(at[0] - CROWN[0]) / REACH[0], (at[1] - CROWN[1]) / REACH[1], (at[2] - CROWN[2]) / REACH[2]]);
    flower(at, unit(add(q, [spread(), spread(), spread() + 0.3], 0.75)), 0.0105 + 0.0055 * random());
  }

  // The rock: a cushion on top, boulders around its edge, a rough point below.
  const beat = (x: number, y: number, z: number) => sin(x * 1.1 + 2 * sin(y * 0.7 + z)) * sin(y * 1.3 + 1.7 * sin(z * 0.8 + x * 0.6)) * sin(z * 1.2 + 1.5 * sin(x * 0.9 + 1));
  const AROUND = 150,
    DOWN = 80;
  const ground = (v: number, angle: number): Vec => {
      const top = min(1, v / 0.4),
        low = max(0, (v - 0.4) / 0.6);
      const r = 0.19 * top * (1 - low) ** 0.72,
        y = -0.004 - 0.052 * top * top - 0.235 * low ** 0.92;
      return [cos(angle) * r, y, sin(angle) * r * 0.9];
  };
  // Each boulder swells around its own middle, and the gaps between them stay dark.
  const boulders = Array.from({ length: 78 }, (_, n) => ({ at: ground(n < 30 ? 0.37 + 0.06 * random() : 0.12 + 0.88 * random(), n * 2.4 + random()), wide: n < 30 ? 0.025 + 0.012 * random() : 0.026 + 0.022 * random() }));
  const rock = Array.from({ length: DOWN + 1 }, (_, i) =>
    Array.from({ length: AROUND }, (_, k) => {
      const v = i / DOWN,
        angle = (k / AROUND) * PI * 2,
        at = ground(v, angle);
      const top = min(1, v / 0.4),
        low = max(0, (v - 0.4) / 0.6),
        r = hypot(at[0], at[2]);
      const boulder = boulders.reduce((most, b) => max(most, 1 - (hypot(...add(at, b.at, -1)) / b.wide) ** 2), 0),
        rough = beat(at[0] * 95, at[1] * 120 + 4, at[2] * 95);
      const push = (0.052 * (sqrt(boulder) - 0.42) * (1 - 0.35 * low) + 0.008 * rough) * min(1, top * 1.4) * min(1, (1 - low) * 5);
      return { at: add(at, [cos(angle) * push, push * 0.55 * (1 - low), sin(angle) * push]), open: min(1, max(0.12, sqrt(boulder) * 1.25 - 0.15 + 0.12 * rough)) * (1 - 0.35 * low) * (0.35 + 0.65 * min(1, r / 0.09 + low)) };
    }),
  );
  const rockAt = (i: number, k: number) => rock[min(DOWN, max(0, i))][(k + AROUND) % AROUND];
  const normalAt = (i: number, k: number) => unit(cross(add(rockAt(i, k + 1).at, rockAt(i, k - 1).at, -1), add(rockAt(i + 1, k).at, rockAt(i - 1, k).at, -1)));
  for (let i = 0; i < DOWN; i++)
    for (let k = 0; k < AROUND; k++)
      for (const [a, b] of [[0, 0], [0, 1], [1, 0], [1, 0], [0, 1], [1, 1]]) {
        const { at, open } = rockAt(i + a, k + b);
        solid.push(...at, ...normalAt(i + a, k + b), 2, open);
      }

  // Moss in tufts, and a few flowers that fell into it.
  for (let n = 0; n < 5200; n++) {
    const i = round(DOWN * 0.46 * sqrt(random())),
      k = floor(random() * AROUND),
      { at, open } = rockAt(i, k),
      up = normalAt(i, k);
    if (up[1] < 0.15 || beat(at[0] * 60, 5, at[2] * 60) + random() * 0.45 < 0.2) continue;
    if (n % 38 === 0) flower(add(at, up, 0.005), unit(add(up, [spread(), 0.5, 0.6])), 0.0085);
    else petals.push(...at, random(), ...add(up, [spread() * 0.8, 0.5, spread() * 0.8]), spread(), 0.4, 1, 1, 0.0045 + 0.007 * random() * (0.4 + open));
  }

  // Pale roots hang from under the edge, and fork on their way down.
  for (let n = 0; n < 46; n++) {
    const at: Vec = [...rockAt(round(DOWN * (0.42 + 0.22 * random() ** 1.6)), floor((n / 46) * AROUND)).at];
    const long = 0.07 + 0.13 * random();
    const hang = (from: Vec, reach: number) => {
      const out = unit([from[0], 0, from[2]]);
      return [0, 1, 2, 3, 4].map((i): Vec => add(from, [out[0] * 0.012 * sqrt(i) + spread() * 0.0075 * i, (-reach * i) / 4, out[2] * 0.012 * sqrt(i) + spread() * 0.006 * i]));
    };
    at[0] *= 0.94;
    at[2] *= 0.94; // from inside the rock
    const wide = 0.0009 + 0.002 * random() ** 3,
      main = hang(at, long);
    tube(main, 14, 6, 1, (t) => wide * (1.25 - t) * min(1, 0.3 + t * 6) * (1 + 0.5 * sin(t * 25 + n) ** 6) + 0.0003, () => 1);
    for (const t of [0.3, 0.55]) if (random() < 0.7) tube(hang(through(main, t), long * 0.6 * random()), 8, 5, 1, (s) => wide * 0.6 * (1.1 - s) + 0.0003, () => 1);
  }
  return { solid: new Float32Array(solid), petals: new Float32Array(petals), wings: makeWings() };
}

const PETAL_SIZES = [4, 3, 3, 2];
const PETAL_LONG = 12;

function makePainter(gl: WebGL2RenderingContext, { solid, petals, wings }: ReturnType<typeof makeTree>) {
  const makePass = (vertex: string, fragment: string) => {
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
      throw new Error(gl.getProgramInfoLog(program) ?? "WingedTree: shader failed");
    const [res, clock, fit, turn, veil] = ["uRes", "uTime", "uFit", "uTurn", "uVeil"].map((name) => gl.getUniformLocation(program, name));
    return { program, res, clock, fit, turn, veil };
  };
  const makeShape = (data: Float32Array | number, sizes: number[], each = 0) => {
    const shape = gl.createVertexArray(),
      buffer = gl.createBuffer();
    gl.bindVertexArray(shape);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    if (typeof data === "number") gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    else gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const stride = sizes.reduce((sum, size) => sum + size, 0) * 4;
    let offset = 0;
    sizes.forEach((size, i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, stride, offset);
      gl.vertexAttribDivisor(i, each);
      offset += size * 4;
    });
    return { shape, buffer };
  };

  const airPass = makePass(COVER, AIR),
    wingPass = makePass(WING, WING_INK),
    solidPass = makePass(SOLID, MATTER),
    petalPass = makePass(PETAL, PLAIN);
  const bare = { shape: gl.createVertexArray() };
  const wingShape = makeShape(wings, [4, 2]),
    solidShape = makeShape(solid, [3, 3, 2]),
    petalShape = makeShape(petals, PETAL_SIZES, 1),
    looseShape = makeShape(LOOSE * PETAL_LONG * 4, PETAL_SIZES, 1);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE);

  return (time: number, turn: number, lift: number, loose: Float32Array, count: number) => {
    const { width, height } = gl.canvas;
    const use = (pass: ReturnType<typeof makePass>, { shape }: { shape: WebGLVertexArrayObject }, veil = 0) => {
      gl.useProgram(pass.program);
      gl.uniform2f(pass.res, width, height);
      gl.uniform1f(pass.clock, time);
      gl.uniform1f(pass.fit, fitOf(width, height));
      gl.uniform2f(pass.turn, turn, lift);
      gl.uniform1f(pass.veil, veil);
      gl.bindVertexArray(shape);
    };
    gl.viewport(0, 0, width, height);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST);
    use(airPass, bare);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND);
    use(wingPass, wingShape);
    gl.drawArrays(gl.TRIANGLES, 0, wings.length / 6);
    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    use(petalPass, petalShape);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 8, petals.length / PETAL_LONG);
    use(solidPass, solidShape);
    gl.drawArrays(gl.TRIANGLES, 0, solid.length / 8);
    if (count) {
      use(petalPass, looseShape);
      gl.bindBuffer(gl.ARRAY_BUFFER, looseShape.buffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, loose, 0, count * PETAL_LONG);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 8, count);
    }
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    use(airPass, bare, 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.BLEND);
  };
}

// On a narrow scene the tree keeps to the width, and the wings run off the sides.
const fitOf = (width: number, height: number) => min(1, width / height / 0.8);

function mountTree(main: HTMLDivElement) {
  // Made here, not in the markup: a context that was given back cannot be used again.
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: true });
  if (!gl) return; // the pale background stays
  main.appendChild(canvas);

  const scene = makeTree();
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let paint: ReturnType<typeof makePainter> | null = makePainter(gl, scene);
  let time = 0,
    last = 0,
    raf = 0,
    visible = false,
    owed = 0;
  // Petals in the air.
  let falling: { at: Vec; way: Vec; random: number; size: number; born: number }[] = [];
  const loose = new Float32Array(LOOSE * PETAL_LONG);

  function live(step: number) {
    // Now and then one comes off, anywhere on the crown.
    owed += step * 1.6;
    if (owed > 1 && falling.length < LOOSE) {
      owed--;
      const angle = Math.random() * PI * 2;
      const at: Vec = [0.32 * cos(angle), 0.13 + 0.26 * Math.random() * (1 - 0.6 * Math.abs(cos(angle))), 0.27 * sin(angle)];
      falling.push({ at, way: [0, 0, 0], random: Math.random(), size: 0.011 + 0.006 * Math.random(), born: time });
    }

    falling = falling.filter(({ at, born }) => at[1] > -0.4 && time - born < 14);
    falling.forEach((petal, i) => {
      const { at, way, random } = petal,
        phase = time * (1.6 + random) + random * 40;
      const drag = 1 - exp(-2.2 * step);
      way[0] += (0.045 * sin(phase) - way[0]) * drag;
      way[1] += (-0.055 - 0.03 * random - way[1]) * drag;
      way[2] += (0.035 * cos(phase * 0.8) - way[2]) * drag;
      petal.at = add(at, way, step);
      const age = time - petal.born;
      const size = petal.size * min(1, age * 5, max(0, (petal.at[1] + 0.4) * 12));
      loose.set([...petal.at, random, cos(phase), 0.5 * sin(phase * 0.7), sin(phase), 0.4 * sin(phase), 1, 0.7 * cos(phase * 0.9), 2, size], i * PETAL_LONG);
    });
  }
  function draw() {
    if (canvas.width && canvas.height) paint?.(time, 0.05 * sin(time * 0.24), 0.008 * sin(time * 0.7), loose, falling.length);
  }
  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    const step = last ? min(0.1, (now - last) / 1000) : 0;
    last = now;
    time += step;
    if (step) live(step);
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
    const ratio = min(devicePixelRatio || 1, 2, sqrt(2200000 / max(1, W * H)));
    canvas.width = round(W * ratio);
    canvas.height = round(H * ratio);
    draw();
  }

  const events = new AbortController();
  const { signal } = events;
  calm.addEventListener("change", play, { signal });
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
      paint = makePainter(gl, scene);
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
