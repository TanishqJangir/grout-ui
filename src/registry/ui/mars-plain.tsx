"use client";

import { useEffect, useRef, type ReactNode } from "react";

// A red plain on Mars at dusk, with a cliff on the right, hills in the haze and a few stones about. Sand
// creeps over the ground, and dust devils wander past far off. Anything inside it sits on top.
export function MarsPlain({ className = "h-96", children }: { className?: string; children?: ReactNode }) {
  const sceneRef = useRef<HTMLDivElement>(null);

  useEffect(() => mountMars(sceneRef.current!), []);

  return (
    <div
      className={`relative isolate w-full overflow-hidden bg-[linear-gradient(#4b372d,#d99a6c_27%,#a9492c_34%,#7d2c1a_65%,#260c08)] ${className}`}
    >
      <div ref={sceneRef} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10" />
      {children}
    </div>
  );
}

const { ceil, floor, max, min, round, sqrt } = Math;

// The land never changes, so it is worked out once, strip by strip, and kept as a picture.
const HEIGHT_STRIPS = 6; // one a frame, so the page never stalls
const STRIPS = HEIGHT_STRIPS + 20;
const ROWS = 1024; // steps of distance in the map of heights
const PASSES = 4; // each looks a little beside the last one, which smooths the edges

// Every stone: across the scene, where its foot is from the top, how wide and how high. The first is a share
// of the width, the others of the height.
const STONES = [
  [0.817, 0.634, 0.036, 0.022], [0.818, 0.679, 0.042, 0.038], [0.885, 0.606, 0.029, 0.014], [0.858, 0.609, 0.022, 0.009],
  [0.858, 0.623, 0.017, 0.009], [0.785, 0.615, 0.011, 0.006], [0.738, 0.665, 0.012, 0.009], [0.703, 0.679, 0.034, 0.01],
  [0.91, 0.679, 0.022, 0.013], [0.881, 0.701, 0.03, 0.013], [0.99, 0.661, 0.038, 0.021], [0.979, 0.573, 0.028, 0.012],
  [0.883, 0.656, 0.022, 0.012], [0.638, 0.581, 0.018, 0.01], [0.683, 0.59, 0.016, 0.008], [0.31, 0.589, 0.022, 0.01],
  [0.285, 0.656, 0.034, 0.017], [0.18, 0.559, 0.009, 0.004], [0.842, 0.654, 0.014, 0.006], [0.906, 0.659, 0.014, 0.006],
  [0.404, 0.888, 0.06, 0.044], [0.424, 0.889, 0.055, 0.026], [0.327, 0.841, 0.018, 0.013], [0.61, 0.913, 0.022, 0.012],
  [0.37, 0.927, 0.012, 0.006], [0.312, 0.913, 0.034, 0.013], [0.61, 0.966, 0.018, 0.009], [0.731, 0.79, 0.042, 0.034],
  [0.698, 0.88, 0.085, 0.04], [0.95, 0.79, 0.12, 0.06], [0.99, 0.83, 0.17, 0.095], [0.925, 0.84, 0.1, 0.045],
];

// The low flat hill in the middle, and those behind it: across, down, half its width, its height, how flat it is.
const HILLS = [
  [0.655, 0.45, 1.05, 0.24], [0.45, 0, 0, 0], [0.658, 0.448, 0.5, 0.15], [0.62, 0, 0, 0],
  [0.575, 0.357, 3.1, 1.2], [0.3, 0, 0, 0], [0.675, 0.36, 1.35, 1], [0.22, 0, 0, 0],
  [0.823, 0.378, 0.8, 0.6], [0.1, 0, 0, 0], [0.875, 0.35, 1.7, 0.42], [0.4, 0, 0, 0],
  [0.298, 0.344, 0.6, 0.42], [0.1, 0, 0, 0], [0.685, 0.334, 3, 1.35], [0.1, 0, 0, 0],
  [0.75, 0.368, 1.7, 0.14], [0.4, 0, 0, 0], [0.84, 0.41, 0.3, 0.1], [0.2, 0, 0, 0], [0.862, 0.4, 0.25, 0.16], [0.2, 0, 0, 0],
];

// Lengths are in heights of our eyes above the plain: x to the right, y up, z away from us.
const SHARED = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform sampler2D uDice; // random numbers, each with its three neighbours beside it
out vec4 colour;
const float HORIZON = .187, LENS = 1.2; // the horizon is in heights of the scene from its middle

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f *= f * (3. - 2. * f);
  vec4 four = texelFetch(uDice, ivec2(i) & 255, 0);
  vec2 two = mix(four.xz, four.yw, f.x);
  return mix(two.x, two.y, f.y);
}
float fbm(vec2 p) {
  float sum = 0., part = .5;
  for (int i = 0; i < 4; i++) { sum += part * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7; part *= .5; }
  return sum;
}
// Brightest low on the left, where the sun has just gone.
vec3 sky(vec2 p) {
  float up = max(0., p.y - HORIZON), across = clamp(p.x * uRes.y / uRes.x + .5, 0., 1.);
  float left = 1. - pow(across, .75);
  vec3 c = mix(vec3(.7, .46, .37), vec3(1., .76, .59), left);
  c = mix(c, mix(vec3(.66, .4, .26), vec3(1., .76, .53), left), smoothstep(.0, .09, up));
  c = mix(c, mix(vec3(.38, .27, .2), vec3(.82, .6, .43), left), smoothstep(.08, .2, up));
  return mix(c, mix(vec3(.19, .16, .14), vec3(.58, .45, .36), left), smoothstep(.16, .32, up));
}
`;

const COVER = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`;

// The shape of the ground, for both passes that need it.
const GROUND = `${SHARED}
uniform vec2 uShift; // where in the pixel this pass looks
const float FIRST = 1.6, STEP = .0043; // the rows of the map lie this far apart, as a share of their distance

uniform vec4 uHills[${HILLS.length}];

// Where a point of the scene stands on the plain. "across" and "down" are shares of the width and height.
vec2 spot(float across, float down) {
  float t = LENS / (HORIZON - .5 + down);
  return vec2((across - .5) * uRes.x / uRes.y * t / LENS, t);
}
// Broad things get broader on a wide scene.
float broad() { return clamp(uRes.x / uRes.y / 1.34, .55, 1.6); }

// A hill in the haze: "flat" is the share of it that is level on top.
float hill(vec2 p, vec2 middle, float wide, float tall, float flat_) {
  vec2 o = (p - middle) / wide;
  float d = length(o);
  if (d > 1.5) return 0.;
  d += (fbm(o * 2.2 + middle) - .47) * .34 + (fbm(o * 9. + middle) - .47) * .12;
  float slope = clamp((1. - d) / (1. - flat_), 0., 1.);
  return tall * slope * (.55 + .45 * slope) * (.94 + .12 * noise(o * 5.));
}
// Where the cliff stands, and how far a point is from its wall. Below 0 is inside.
vec2 cliffAt() { return spot(1., .455) + vec2(.42 * broad(), 1.); }
float wall(vec2 p) {
  vec2 o = p - cliffAt();
  float d = length(o * vec2(1. / broad(), .9)) - 1.36;
  d += .5 * (noise(o * 1.5 + 3.) - .5) + .2 * (noise(o * 3.7) - .5);
  // A deep cleft that lies in the dark.
  float across = (o.x + .72 * broad()) / .2;
  return d + .42 * exp(-across * across) * step(o.y, 0.);
}
`;

// A map of heights: one column for each column of pixels, and rows that reach away from us.
const HEIGHTS = `${GROUND}
float land(vec2 p, float far) {
  float wide = broad(), across = p.x / p.y * LENS * uRes.y / uRes.x + .5;
  float h = .07 * (noise(p * .33) - .5) + .035 * (noise(p * .85 + 7.) - .5);
  // Dark rough ground close to us, higher on the left.
  float edge = 3.75 - 1.5 * smoothstep(.2, .75, across) + .5 * (noise(p * 1.3) - .5);
  float rough = smoothstep(edge + .25, edge - .5, p.y);
  h += rough * (.09 * smoothstep(.65, .1, across) + .09 * (fbm(p * 2.6) - .4));
  vec2 o = (p - spot(-.02, .645)) / vec2(.3 * wide, .4);
  h += .08 * exp(-dot(o, o));
  o = (p - spot(.45, 1.02)) / vec2(.19 * wide, .16);
  h += .1 * exp(-dot(o, o));
  // The sand that slid down from the cliff, with gullies in it, and the low ledge in front.
  float d = wall(p);
  if (d < 1.6) {
    vec2 from = p - cliffAt();
    float gully = noise(vec2(atan(from.x, -from.y) * 14., d)) - .5, fall = clamp(1. - d / (1.05 + .3 * gully), 0., 1.);
    h += .62 * fall * (.35 + .65 * fall) + .16 * gully * fall * (1. - fall) + .03 * (fbm(p * 5.) - .47) * fall;
  }
  o = (p - spot(.965, .467)) / vec2(.5 * wide, .4);
  d = length(o) + .5 * (fbm(p * 3.) - .47);
  h += .13 * smoothstep(1., .82, d) + .04 * smoothstep(.75, .6, d);
  // The low flat hill in the middle, and those behind it.
  for (int i = 0; i < ${HILLS.length / 2}; i++) {
    vec4 place = uHills[i * 2], shape = uHills[i * 2 + 1];
    h += hill(p, spot(place.x, place.y), place.z * wide, place.w, shape.x);
  }
  h += smoothstep(60., 95., p.y) * (.6 + smoothstep(.02, .3, across) * (2. + 2.6 * fbm(p * vec2(.07, .02) + 2.)));
  if (far < 14.) h += .008 * (fbm(p * 12.) - .5);
  if (far < 6.) h += rough * (.05 * max(0., fbm(p * 9.) - .52) + .022 * (fbm(p * 24.) - .5)) + .003 * (noise(p * 70.) - .5);
  return h;
}
void main() {
  float t = FIRST * exp((gl_FragCoord.y - .5) * STEP);
  float h = land(vec2((gl_FragCoord.x + uShift.x - .5 * uRes.x) / uRes.y / LENS, 1.) * t, t);
  float whole = clamp((h + .5) / 8., 0., 1.) * 255.;
  colour = vec4(floor(whole) / 255., fract(whole), 0., 1.);
}`;

const LAND = `${GROUND}
uniform sampler2D uHeights;
uniform vec4 uStones[${STONES.length}];
const vec3 SUN = vec3(-.88, .42, -.16);
float height(int x, int row) {
  vec2 two = texelFetch(uHeights, ivec2(clamp(x, 0, int(uRes.x) - 1), clamp(row, 0, ${ROWS - 1})), 0).rg;
  return (two.x + two.y / 255.) * 8. - .5;
}
// The height at a place, near enough for shadows.
float about(vec2 at) {
  float row = log(max(at.y, FIRST) / FIRST) / STEP, x = at.x / max(at.y, .1) * LENS * uRes.y + .5 * uRes.x;
  return mix(height(int(x), int(row)), height(int(x), int(row) + 1), fract(row));
}

// The rock of the cliff: ledges and cracks in a wall that leans back a little.
float rock(vec3 q) {
  float layer = q.y * 6. + .8 * noise(q.xz * 1.5), step_ = floor(layer) + smoothstep(.6, 1., fract(layer));
  float d = wall(q.xz) + .03 * step_ + .03 * (noise(vec2(step_ * 3.1, 1.)) - .5);
  vec2 along = vec2(q.x * 1.3 + q.z, q.y);
  d += .24 * (fbm(along * vec2(4., 1.1)) - .47) + .07 * (fbm(along * vec2(13., 9.)) - .47);
  float top = 1.36 + .16 * smoothstep(-.95, -.7, (q.x - cliffAt().x) / broad()) + .14 * (fbm(q.xz * 3.) - .47);
  return max(d, q.y - top) * .5;
}
// A stone is a block with flat sides, so a ray meets it exactly. Gives the way to it, or -1.
float block(vec3 from, vec3 way, vec3 half_, float seed, float rugged, out vec3 n) {
  float enter = -1e9, leave = 1e9;
  n = vec3(0., 1., 0.);
  for (float i = 0.; i < 9.; i++) {
    float turn = (i + .8 * hash(vec2(seed, i))) * .7854, lean = .15 + .75 * hash(vec2(i, seed + 3.));
    vec3 side = i < 8. ? normalize(vec3(cos(turn), lean, sin(turn))) : normalize(vec3(hash(vec2(seed, 7.)) - .5, 1.5, hash(vec2(seed, 8.)) - .5));
    float room = (i < 8. ? .62 + .3 * hash(vec2(seed + 5., i)) : .7) + rugged;
    float speed = dot(side, way / half_), t = (room - dot(side, from / half_)) / speed;
    if (speed < 0.) { if (t > enter) { enter = t; n = normalize(side / half_); } }
    else leave = min(leave, t);
  }
  return enter < leave && enter > 0. ? enter : -1.;
}

void main() {
  vec2 p = (gl_FragCoord.xy + uShift - .5 * uRes) / uRes.y;
  vec3 air = sky(p), way = vec3(p.x, p.y - HORIZON, LENS) / LENS; // one step along it is one step away from us
  colour = vec4(air, 1.);
  if (p.y > HORIZON + .12) return;

  int x = int(gl_FragCoord.x), row = 0, stride = 1;
  float t = FIRST, over = 0., before = 0.;
  for (int i = 0; i < 700 && row < ${ROWS}; i++) {
    t = FIRST * exp(float(row) * STEP);
    over = 1. + way.y * t - height(x, row);
    if (over < 0.) {
      if (stride == 1) break;
      row -= stride - 1; // stepped too far: go back and look at every row
      stride = 1;
      continue;
    }
    before = over;
    stride = clamp(int(over * .3 / (STEP * t)), 1, 8);
    row += stride;
  }
  if (over >= 0.) t = 1e4;
  else if (row > 0) t *= 1. - STEP * clamp(over / (over - before), 0., 1.);

  vec3 sun = normalize(SUN), n = vec3(0., 1., 0.);
  int kind = 0; // 0 ground, 1 cliff, 2 stone
  vec2 cliff = cliffAt();
  if (p.x * 7. > cliff.x - 2.1 * broad()) {
    float s = cliff.y - 2.;
    for (int i = 0; i < 130 && s < min(t, cliff.y + 1.5); i++) {
      float d = rock(vec3(0., 1., 0.) + way * s);
      if (d < .002) { t = s; kind = 1; break; }
      s += max(d, .003);
    }
  }
  float seed = 0.;
  for (int i = 0; i < ${STONES.length}; i++) {
    vec4 stone = uStones[i];
    vec2 foot = spot(stone.x, stone.y), size = stone.zw * foot.y / LENS;
    vec2 near = (p - vec2((stone.x - .5) * uRes.x / uRes.y, .5 - stone.y)) / stone.zw;
    if (abs(near.x) > 1.3 || near.y < -1.4 || near.y > 1.9) continue;
    vec3 half_ = vec3(.68 * size.x, 1.25 * size.y, .6 * size.x), side;
    float rugged = .5 * (fbm(near * 3.5 + float(i) * 9.) - .47);
    float s = block(vec3(-foot.x, 1. - about(foot), -foot.y), way, half_, float(i) + 11., rugged, side);
    if (s > 0. && s < t) { t = s; n = side; kind = 2; seed = float(i); }
  }
  if (t > 1e3) return;

  vec3 q = vec3(0., 1., 0.) + way * t;
  vec2 at = q.xz;
  float e = .0065 * t, touch = 1.;
  if (kind == 0) {
    n = normalize(vec3(about(at - vec2(e * .5, 0.)) - about(at + vec2(e * .5, 0.)), e, .5 * (about(at - vec2(0., e)) - about(at + vec2(0., e)))));
  } else if (kind == 1) {
    n = vec3(0.);
    for (int i = 0; i < 4; i++) {
      vec3 k = vec3(ivec3(i + 3, i, i * 2) >> 1 & 1) * 2. - 1.;
      n += k * rock(q + .012 * k);
    }
    n = normalize(n);
  } else {
    vec2 grain = (q.xy + q.zz) * 17.;
    touch = mix(.3, 1., smoothstep(0., .16, q.y - about(at))); // dark at the foot
    n = normalize(n + 2.2 * (vec3(fbm(grain), fbm(grain + 9.), fbm(grain + 21.)) - .47));
  }

  float lit = 1.;
  for (float s = .012 * t + .01, i = 0.; i < 36.; i++) {
    float gap = q.y + .004 * t + sun.y * s - about(at + sun.xz * s);
    lit = min(lit, 9. * gap / s);
    if (lit < 0.) break;
    s += clamp(gap * .5, .02 + .004 * t, .5);
  }
  // The cliff throws its shadow over itself and the sand beside it.
  if (at.x > cliff.x - 2.5 * broad() && abs(at.y - cliff.y) < 3.)
    for (float s = .05, i = 0.; i < 24.; i++) {
      float d = rock(q + n * .03 + sun * s);
      lit = min(lit, 10. * d / s);
      if (lit < 0.) break;
      s += clamp(d, .03, .3);
    }
  // The stones throw theirs along the ground.
  if (kind == 0 && t < 9.)
    for (int i = 0; i < ${STONES.length}; i++) {
      vec4 stone = uStones[i];
      vec2 foot = spot(stone.x, stone.y), size = stone.zw * foot.y / LENS, o = at - foot;
      float along = dot(o, normalize(-sun.xz)), reach = 2.3 * size.y;
      vec2 shade = vec2(along - clamp(along, 0., reach), dot(o, normalize(vec2(sun.z, -sun.x)))) / (.5 * size.x);
      shade.y *= 1. + .8 * clamp(along / reach, 0., 1.);
      lit = min(lit, smoothstep(.75, 1.15, length(shade) + .3 * (noise(at * 30.) - .5)));
      touch = min(touch, .45 + .55 * smoothstep(.6, 1.5, length(o) / (.5 * size.x)));
    }
  lit = clamp(lit, 0., 1.);
  // Hollows see less of the sky.
  float open = touch * clamp(1. - 2. * (.25 * (about(at + vec2(.09, 0.)) + about(at - vec2(.09, 0.)) + about(at + vec2(0., .09)) + about(at - vec2(0., .09))) - q.y) / .09, .35, 1.);

  // Rust, with long pale streaks where the wind has laid dust.
  float across = p.x * uRes.y / uRes.x + .5, down = .5 - p.y;
  vec3 c = mix(vec3(.24, .052, .03), vec3(.33, .078, .042), smoothstep(.3, .65, fbm(at * vec2(.5, 1.1) + 4.)));
  float streak = smoothstep(.52, .8, noise(vec2(at.x * .3, at.y * 2.2 + 2. * noise(at * .4))));
  c = mix(c, vec3(.55, .2, .11), .4 * streak);
  // The three pale tracks that wind over the plain.
  float bend = .008 * sin(across * 31.) + .006 * (noise(vec2(across * 24., 2.)) - .5);
  float track = exp(-pow((down - mix(.552, .512, smoothstep(.06, .2, across)) - bend * .4) / .0075, 2.)) * smoothstep(.42, .2, across);
  track += exp(-pow((down - .536 - .5 * bend) / .0045, 2.)) * smoothstep(.55, .7, across) + .8 * exp(-pow((down - .56 - .5 * bend) / .004, 2.)) * smoothstep(.6, .7, across) * smoothstep(.98, .85, across);
  c = mix(c, vec3(.72, .27, .14), .6 * min(1., track) * step(float(kind), .5));
  c *= .84 + .32 * fbm(at * 9.);
  // The rough ground is darker and greyer.
  float edge = 3.75 - 1.5 * smoothstep(.2, .75, across) + .5 * (noise(at * 1.3) - .5);
  float rough = smoothstep(edge + .2, edge - .5, at.y) * (.45 + .55 * smoothstep(.35, .6, fbm(at * 3.)));
  c = mix(c, vec3(.17, .062, .043) * (.5 + fbm(at * 22.)), .8 * rough);
  // Far hills are bare grey rock.
  if (kind == 0) c = mix(c, vec3(.16, .085, .07), smoothstep(.985, .9, n.y) * smoothstep(9., 16., t));
  if (kind == 0) c = mix(c, vec3(.16, .06, .04) * (.6 + .8 * fbm(at * 7.)), smoothstep(.12, .24, q.y) * smoothstep(10.4, 9.4, t + 2. * abs(across - .655) * 7.) * step(6.5, t) * step(across, .8));
  if (kind == 1) {
    float layer = q.y * 13. + 1.4 * noise(at * 1.7), crack = fbm(vec2(at.x * 9. + at.y * 6., q.y * 2.4 + 8.));
    c = mix(vec3(.11, .036, .019), vec3(.23, .083, .04), .6 * noise(vec2(layer, 3.)) + .4 * noise(vec2(layer * 3.3, at.x * 5.)));
    c *= .4 + 1.15 * smoothstep(.25, .62, crack);
    c = mix(c, vec3(.13, .06, .045), .75 * smoothstep(1.24, 1.42, q.y + .25 * (noise(at * 6.) - .5)));
  }
  if (kind == 2) c = vec3(.17, .062, .037) * (.05 + 1.9 * fbm((q.xy + q.zz) * 9. + seed));

  c *= vec3(2.1, 1.55, 1.2) * max(0., dot(n, sun)) * lit + vec3(.36, .29, .29) * open * (.6 + .4 * n.y);
  c = pow(1. - exp(-c * 1.35), vec3(.4545));

  float haze = 1. - exp(-max(0., t - 5.) * .024);
  c = mix(c, sky(vec2(p.x, HORIZON)) * vec3(.92, .86, .85), haze * .88);
  // The foreground lies in the dusk.
  c *= mix(vec3(.12, .1, .12), vec3(1.), smoothstep(-.53, .0, p.y));
  colour = vec4(c, min(.99, log2(t) / 8.)); // how far off it is
}`;

const SCENE = `${SHARED}
uniform sampler2D uLand;

// A column of dust that walks across the plain, "far" away from us.
float devil(vec2 p, float depth, float far, float speed, float start, float tall) {
  float side = .5 * uRes.x / uRes.y + .3;
  float x = mod(start + uTime * speed, 2. * side) - side;
  vec2 o = (p - vec2(x, HORIZON - LENS * .96 / far)) * far / LENS / tall; // 0 at its foot, 1 at its top
  if (depth < far || abs(o.x) > .6 || o.y < -.06 || o.y > 1.) return 0.;
  o.x += (.1 * sin(o.y * 4. - uTime * .7 + start) + .03 * sin(o.y * 11. - uTime * 1.9)) * o.y;
  float wide = .035 + .17 * o.y * o.y + .07 * exp(-max(0., o.y) * 22.);
  float swirl = noise(vec2(o.x / wide * 1.6 + uTime * 2.6, o.y * 9. - uTime * 1.1 + o.x * 6.));
  return exp(-o.x * o.x / (wide * wide)) * (.35 + .85 * swirl) * smoothstep(-.06, .03, o.y) * smoothstep(1., .25, o.y);
}

void main() {
  vec2 p = (gl_FragCoord.xy - .5 * uRes) / uRes.y;
  vec4 land = texture(uLand, gl_FragCoord.xy / uRes);
  vec3 c = land.rgb, dust = sky(vec2(p.x, HORIZON));
  float depth = land.a > .995 ? 1e4 : exp2(land.a * 8.);

  if (depth > 1e3) {
    float up = p.y - HORIZON;
    // Thin cloud, and the first stars above it.
    float cloud = fbm(vec2(p.x * 1.6 - uTime * .006, up * 11.));
    c += vec3(.12, .07, .04) * smoothstep(.42, .75, cloud) * smoothstep(.0, .06, up) * smoothstep(.3, .1, up) * .5;
    vec2 cell = floor(p * 34.), o = fract(p * 34.) - .5;
    float random = hash(cell + 40.);
    o -= (vec2(hash(cell + 3.), hash(cell + 6.)) - .5) * .7;
    float star = step(.93, random) * exp(-dot(o, o) * 900. / (.3 + 9. * (random - .93)));
    c += vec3(1., .9, .8) * .7 * star * smoothstep(.1, .3, up) * (.6 + .4 * sin(uTime * (.8 + random) + random * 80.));
  } else {
    // Sand creeps over the ground in long thin snakes.
    vec2 at = vec2(p.x * depth / LENS, depth);
    float bend = noise(at * .5 + vec2(-uTime * .1, 0.)) * 1.6;
    float snake = noise(vec2(at.x * .55 - uTime * .5, at.y * 2.6 + bend)) * noise(vec2(at.x * 1.9 - uTime * 1.1, at.y * 7. + bend * 3.));
    float gust = smoothstep(.35, .75, noise(vec2(at.x * .12 - uTime * .13, at.y * .16 + 5.)));
    c = mix(c, dust * vec3(.95, .74, .66), smoothstep(.24, .62, snake) * gust * .3 * smoothstep(1.6, 4., depth) * smoothstep(60., 15., depth) * smoothstep(-.5, -.1, p.y));
  }
  // Banks of dust drift between us and the mountains.
  for (float far = 7.; far < 70.; far *= 2.1) {
    float high = (p.y - HORIZON + LENS * .97 / far) * far / LENS;
    float bank = noise(vec2(p.x * far * .28 - uTime * .07 - far, high * 1.6)) * .65 + noise(vec2(p.x * far * .8 - uTime * .16, high * 3. + far)) * .35;
    c = mix(c, dust, smoothstep(.42, .85, bank) * exp(-high * high * 5.) * .3 * smoothstep(far * .85, far * 1.25, depth));
  }
  float devils = devil(p, depth, 26., .011, 1.1, 3.4) + devil(p, depth, 15., -.016, .35, 1.7);
  c = mix(c, dust * vec3(1.02, .88, .8), min(.72, devils * .62));

  c += (hash(gl_FragCoord.xy + fract(uTime) * 61.) - .5) * .022;
  colour = vec4(c, 1.);
}`;

function makePainter(gl: WebGL2RenderingContext) {
  // They compile beside the page, which would stand still for a moment if we asked for them too early.
  const beside = gl.getExtension("KHR_parallel_shader_compile");
  const programs = [HEIGHTS, LAND, SCENE].map((fragment) => {
    const program = gl.createProgram()!;
    for (const [type, source] of [
      [gl.VERTEX_SHADER, COVER],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    return program;
  });
  const findPass = (program: WebGLProgram) => {
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost())
      throw new Error(gl.getProgramInfoLog(program) || "MarsPlain: shader failed");
    gl.useProgram(program);
    gl.uniform1i(gl.getUniformLocation(program, "uDice"), 1);
    const [res, clock, shift, stones, hills] = ["uRes", "uTime", "uShift", "uStones", "uHills"].map((name) => gl.getUniformLocation(program, name));
    return { program, res, clock, shift, stones, hills };
  };
  let passes: ReturnType<typeof findPass>[] | null = null;
  // 256 x 256 random numbers. One look at them saves the shaders four sums, and most of their compile time.
  const dice = new Uint8Array(65536);
  for (let i = 0, seed = 7; i < dice.length; i++) dice[i] = (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) >>> 24;
  const packed = new Uint8Array(dice.length * 4);
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 256; x++)
      for (let k = 0; k < 4; k++) packed[(y * 256 + x) * 4 + k] = dice[((y + (k >> 1)) & 255) * 256 + ((x + (k & 1)) & 255)];
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, packed);
  for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, filter, gl.NEAREST);
  gl.activeTexture(gl.TEXTURE0);
  const frame = gl.createFramebuffer();
  gl.bindVertexArray(gl.createVertexArray());
  // The picture on show, and the one being made, which takes its place after the first pass.
  let heights: WebGLTexture | null = null,
    shown: WebGLTexture | null = null,
    next: WebGLTexture | null = null,
    done = 0,
    width = 0,
    height = 0;

  const makePicture = (wide: number, high: number) => {
    const picture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, picture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, wide, high);
    // Heights and distances must not be blended between near and far.
    for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, filter, gl.NEAREST);
    return picture;
  };

  return {
    start(wide: number, high: number) {
      if (next !== shown) gl.deleteTexture(next);
      [width, height, done] = [wide, high, 0];
      gl.deleteTexture(heights);
      heights = makePicture(width, ROWS);
      next = makePicture(width, height);
    },
    // Makes one more strip, and says whether the land is finished.
    work() {
      if (!next || done === STRIPS * PASSES) return true;
      if (!passes) {
        if (beside && !programs.every((program) => gl.getProgramParameter(program, beside.COMPLETION_STATUS_KHR))) return false;
        passes = programs.map(findPass);
      }
      const pass = floor(done / STRIPS),
        step = done % STRIPS,
        mapping = step < HEIGHT_STRIPS;
      const { program, res, shift, stones, hills } = passes[mapping ? 0 : 1];
      const [strip, high] = mapping ? [step, ceil(ROWS / HEIGHT_STRIPS)] : [step - HEIGHT_STRIPS, ceil(height / (STRIPS - HEIGHT_STRIPS))];
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, mapping ? heights : next, 0);
      gl.bindTexture(gl.TEXTURE_2D, mapping ? null : heights);
      gl.viewport(0, 0, width, mapping ? ROWS : height);
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(0, strip * high, width, high);
      gl.useProgram(program);
      gl.uniform2f(res, width, height);
      gl.uniform4fv(stones, STONES.flat());
      gl.uniform4fv(hills, HILLS.flat());
      gl.uniform2f(shift, [0.125, -0.125, 0.375, -0.375][pass], [0.375, -0.375, -0.125, 0.125][pass]);
      if (pass && !mapping) {
        // The average of all passes so far. The distance stays that of the first.
        gl.enable(gl.BLEND);
        gl.blendColor(0, 0, 0, 1 / (pass + 1));
        gl.blendFuncSeparate(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA, gl.ZERO, gl.ONE);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.disable(gl.BLEND);
      gl.disable(gl.SCISSOR_TEST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      if (++done === STRIPS) {
        gl.deleteTexture(shown);
        shown = next;
      }
      return done === STRIPS * PASSES;
    },
    // Says whether there was anything to draw yet.
    draw(time: number) {
      if (!shown || !passes) return false;
      const scenePass = passes[2];
      gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
      gl.bindTexture(gl.TEXTURE_2D, shown);
      gl.useProgram(scenePass.program);
      gl.uniform2f(scenePass.res, gl.canvas.width, gl.canvas.height);
      gl.uniform1f(scenePass.clock, time);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return true;
    },
  };
}

function mountMars(main: HTMLDivElement) {
  // Made here, not in the markup: a context that was given back cannot be used again.
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity .8s";
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
  if (!gl) return; // the plain colours of the scene stay
  main.appendChild(canvas);

  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let paint: ReturnType<typeof makePainter> | null = makePainter(gl);
  let time = 20,
    last = 0,
    raf = 0,
    visible = false;

  function draw() {
    if (paint?.draw(time)) canvas.style.opacity = "1";
  }
  function loop(now: number) {
    const finished = paint?.work() ?? true;
    // Without motion it only runs until the land is finished.
    raf = calm.matches && finished ? 0 : requestAnimationFrame(loop);
    if (!calm.matches && last) time += min(0.1, (now - last) / 1000);
    last = now;
    draw();
  }
  function play() {
    cancelAnimationFrame(raf);
    last = 0;
    raf = visible ? requestAnimationFrame(loop) : 0;
  }
  function size() {
    const W = main.clientWidth,
      H = main.clientHeight;
    if (!W || !H) return;
    const ratio = min(devicePixelRatio || 1, 2, sqrt(2200000 / (W * H)));
    canvas.width = max(1, round(W * ratio));
    canvas.height = max(1, round(H * ratio));
    paint?.start(canvas.width, canvas.height);
    draw();
    play();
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
      paint = makePainter(gl);
      size();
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
