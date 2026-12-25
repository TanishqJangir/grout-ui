"use client";

import { useEffect, useRef, type ReactNode } from "react";

// The Milky Way pours over a cliff and falls into a lake, where a man stands in a small boat with a lantern.
// The falls part around the cursor, as water does around a hand, and splash off it. Anything inside it sits on top.
export function StarFalls({ className = "h-96", children }: { className?: string; children?: ReactNode }) {
  const sceneRef = useRef<HTMLDivElement>(null);

  useEffect(() => mountFalls(sceneRef.current!), []);

  return (
    <div className={`relative isolate w-full overflow-hidden bg-[#03050d] ${className}`}>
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

// The cursor and where it was a moment ago, each link a little later than the one before.
const LINKS = 24;
const DELAY = 0.05; // seconds between two links

// What the shaders share: the view and the land.
// Places on the screen are in heights of the scene from its middle.
const SHARED = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec3 uHand[${LINKS}]; // place, and how far the falls are open there
const float HALF = .19; // half the width of the falls
float wide() { return uRes.x / uRes.y; }
// On a phone the falls are in the middle and lower, under the text.
float middle() { return wide() > 1. ? .21 * wide() : 0.; }
float lip() { return wide() > 1. ? .17 : -.02; }
float base() { return wide() > 1. ? -.2 : -.27; }
float ridge(float x) {
  float d = abs(x - middle());
  float rock = .035 + .05 * sin(x * 5.3 + 1.) + .022 * sin(x * 17. + 2.) + .009 * sin(x * 47.) + .004 * sin(x * 131.);
  return lip() + .007 * sin(x * 23. + 1.) + .004 * sin(x * 61.) + smoothstep(HALF - .02, HALF + .07, d) * max(rock, .012);
}
// How far open the falls are at this place, and around which point. The gap runs down at the pace of the water.
vec3 hand(vec2 p) {
  float link = clamp((uHand[0].y - p.y) / .4 / ${DELAY}, 0., ${LINKS - 1}.);
  int i = min(int(link), ${LINKS - 2});
  vec3 at = mix(uHand[i], uHand[i + 1], link - float(i));
  float down = at.y - p.y;
  return vec3(at.xy, at.z * smoothstep(-.06, .035, down) * exp(-max(0., down) * 4.5));
}
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = p - i;
  f *= f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
`;

const COVER = `#version 300 es
in vec4 aPlace;
void main() { gl_Position = vec4(aPlace.xy, 0., 1.); }`;

// The night sky, the dark of the rock and the lake, and the soft light around the falls.
const SKY = `${SHARED}
out vec4 colour;
void main() {
  vec2 p = (gl_FragCoord.xy - .5 * uRes) / uRes.y;
  float x = p.x - middle(), top = ridge(p.x), pixel = 1. / uRes.y;
  vec3 sky = vec3(.012, .02, .05) + vec3(.03, .11, .32) * exp(-max(0., p.y - lip()) * 4.5) * exp(-x * x * 1.6);
  vec3 rock = vec3(.006, .01, .022);
  vec3 lake = vec3(.006, .013, .036) + vec3(.015, .07, .2) * exp(-x * x * 5.);
  vec3 c = mix(rock, sky, smoothstep(-pixel, pixel, p.y - top));
  c = mix(lake, c, smoothstep(-.004, .004, p.y - base()));
  // The body of the water: long silky threads that speed up as they drop.
  vec3 open = hand(p);
  float y = p.y - base(), half_ = HALF * (1. + .2 * smoothstep(.4, .62, (top - p.y) / (top - base())));
  float gap = open.z * smoothstep(.08, .03, abs(p.x - open.x) + .012 * (noise(vec2(p.y * 40. + uTime * 3., 1.)) - .5));
  float inside = smoothstep(half_, half_ - .05, abs(x)) * smoothstep(top + .002, top - .008, p.y) * smoothstep(-.004, .012, y);
  if (inside > 0.) {
    float drop = clamp((top - p.y) / (top - base()), 0., 1.);
    float fallen = (sqrt(.09 + 2.8 * drop) - .3) / 1.4; // how long this water has been falling
    float sway = p.x + .004 * sin(drop * 13. + x * 47.);
    float threads = noise(vec2(sway * 210., fallen * 7. - uTime * 1.5)) * .6 + noise(vec2(sway * 75., fallen * 4. - uTime * .9)) * .7;
    float folds = .35 + .9 * noise(vec2(sway * 26., 3. + fallen * .8 - uTime * .12));
    float light = threads * threads * folds;
    vec3 wet = rock + vec3(.018, .05, .12) * pow(noise(p * vec2(46., 90.)), 3.) * 2.4;
    vec3 water = mix(vec3(.012, .1, .36), vec3(.3, .62, 1.), light) * (.2 + .75 * light);
    c = mix(c, mix(water, wet, gap), inside);
  }
  // Mist boils up where they land.
  float cloud = noise(vec2(x * 11. + uTime * .1, y * 13. - uTime * .35)) * .65 + noise(vec2(x * 27. - uTime * .15, y * 29. - uTime * .6)) * .35;
  float mist = exp(-x * x * 26.) * (y > 0. ? exp(-y * (20. - 13. * cloud)) * (.45 + cloud) : exp(y * 13.) * .8);
  c += vec3(.24, .5, .95) * .95 * mist * (1. - .4 * gap);
  c += vec3(.02, .07, .2) * exp(-length(vec2(x, y - .1) * vec2(1., .8)) * 3.);
  colour = vec4(c + (hash(gl_FragCoord.xy) - .5) / 110., 1.);
}`;

const GRAIN = `${SHARED}
in vec4 aPlace; // two places in what it belongs to, what that is, a random number
out vec3 vColour;
out float vWide;
out float vStretch;
void main() {
  float side = aPlace.y, kind = aPlace.z, random = aPlace.w;
  float other = fract(random * 57.), third = fract(random * 911.);
  float m = middle(), high = lip(), low = base();
  vec2 at;
  float size = .0016 + .0011 * other, power, stretch = 1.;
  vec3 tint;
  if (kind < .5) {
    // The stream: out of the sky, over the lip and down.
    float lane = fract(sin(floor(side * 1000.) * 12.99) * 437.58);
    float s = fract(aPlace.x + uTime * (.105 + .02 * lane));
    float heart = exp(-side * side * 2.2);
    if (s < .45) {
      float q = s / .45;
      q = mix(q, 1. - (1. - q) * (1. - q), .75);
      vec2 from = vec2(m + .62 * wide(), .6), bend = vec2(m + .02, high + .2), to = vec2(m, ridge(m + side * HALF));
      at = mix(mix(from, bend, q), mix(bend, to, q), q);
      float loose = (1. - q) * (1. - q);
      at += side * mix(vec2(HALF, 0.), vec2(.11, -.17), loose);
      at += (vec2(other, third) - .5) * vec2(.1, .16) * (1. - q);
      at += .014 * (1. - q) * vec2(sin(q * 14. + lane * 6.), cos(q * 11. + side * 5.));
      // Clouds of stars, not an even band.
      float cloud = .5 + .5 * sin(at.x * 13. + 3. * sin(at.y * 9.)) * sin(at.y * 17. + side * 3.);
      power = (.1 + .75 * pow(third, 5.) + .28 * heart) * mix(.35 + .9 * cloud, 1., q * q) * mix(.8, .42, q);
      power *= smoothstep(0., .1, s) * (wide() > 1. ? .72 : mix(.08, .72, pow(q, 5.))); // on a phone it passes behind the text
      tint = mix(vec3(.36, .55, 1.), vec3(.86, .92, 1.), heart * .6 + .3 * other);
      if (other > .93) tint = vec3(1., .74, .5);
    } else {
      float q = (s - .45) / .55, drop = mix(q, q * q, .7);
      // Halfway down it strikes a ledge and spreads.
      float ledge = .46 + .1 * sin(side * 7.) + .04 * lane, struck = smoothstep(ledge, ledge + .16, drop);
      at.x = m + side * HALF * (1. + .2 * struck) + .005 * sin(drop * 13. + side * 9.) + (other - .5) * mix(.004, .016, struck);
      at.y = mix(ridge(at.x), low, drop);
      // Clumps of water: they belong to the grains, so they fall with them and stretch as they speed up.
      float clump = noise(vec2(side * 17., aPlace.x * 46.)) * .65 + noise(vec2(side * 41., aPlace.x * 110.)) * .35;
      power = (.03 + .3 * pow(lane, 2.4) + 1.15 * pow(clump, 3.5)) * (.2 + .8 * third * third);
      power *= 1. + .8 * exp(-pow((drop - ledge) / .03, 2.)) - .35 * exp(-drop * 7.);
      power *= smoothstep(1., .8, abs(side) + .16 * clump * drop);
      size *= .8;
      stretch = 1. + 5.5 * sqrt(drop) * (1. - .45 * struck);
      tint = mix(vec3(.16, .42, 1.), vec3(.55, .82, 1.), lane);
      tint = mix(tint, vec3(.93, .97, 1.), clamp(.3 * exp(-drop * 9.) + .8 * clump * clump + .5 * smoothstep(.75, 1., drop), 0., 1.));
    }
  } else if (kind < 1.5) {
    // The lake: rows of ripples that come slowly towards us, wider as they do.
    float a = fract(side + uTime * .012), row = floor(side * 110. + .5);
    float across = (aPlace.x - .5) * 3.6;
    at = vec2(m + across * (.36 + 1.05 * a), low - (low + .53) * pow(a, 1.45));
    at.x += .02 * a * sin(uTime * .5 + row);
    float wave = sin(across * (7. + 5. * sin(row * 1.7)) + row * 2.4 + uTime * .7) * .5 + .5;
    float shine = exp(-across * across * 3.4);
    at.y += .003 * a * sin(across * 9. + uTime + row);
    power = (.06 + 1.35 * shine) * (.12 + pow(wave, 3.)) * (.25 + .9 * third * third) * (1. - .45 * a) + .04;
    power *= exp(-across * across * .35);
    tint = mix(vec3(.13, .36, 1.), vec3(.72, .88, 1.), shine * wave * (1. - .5 * a));
    // The first warmth of morning lies on the near water.
    float warm = step(.74, other) * smoothstep(.12, .6, a);
    tint = mix(tint, vec3(1., .58, .36), warm);
    power *= 1. + 1.2 * warm;
    size *= 1. + .7 * a;
    // Rings run out from a cursor on the lake.
    float ring = length((at - uHand[0].xy) * vec2(1., 1. / (.25 + .5 * a)));
    float crest = sin(ring * 60. - uTime * 5.) * .5 + .5;
    power *= 1. + uHand[0].z * step(uHand[0].y, low) * exp(-ring * 6.) * (5. * crest * crest * crest - .8);
    power *= smoothstep(0., .03, a) * smoothstep(1., .93, a);
  } else if (kind < 2.5) {
    // Spray, thrown up where the falls land.
    float life = fract(aPlace.x + uTime * (.12 + .14 * other));
    at = vec2(m + side * HALF * 1.3 + (third - .5) * .22 * life, low + .15 * (.25 + other) * sin(life * 2.6) - .008);
    power = .95 * pow(1. - life, 1.6) * smoothstep(0., .1, life) * (.3 + third);
    tint = vec3(.68, .86, 1.);
  } else if (kind < 2.75) {
    // Drops that splash off the cursor. Each leaves from where the cursor was then, so they trail behind it.
    float life = fract(aPlace.x + uTime * (.95 + .35 * other)), age = life * .75;
    float link = age / ${DELAY};
    int i = int(link);
    vec3 from = mix(uHand[i], uHand[i + 1], link - float(i));
    vec2 push = (uHand[i].xy - uHand[i + 1].xy) / ${DELAY};
    float way = side * 1.45, speed = .1 + .34 * third * third;
    at = from.xy + vec2(sin(way) * .055, .012 + cos(way) * .035);
    // Only where there is water to splash.
    float wetHere = smoothstep(HALF + .04, HALF - .02, abs(from.x - m)) * smoothstep(low, low + .04, from.y) * smoothstep(high + .16, high - .01, from.y);
    at += (vec2(sin(way), .35 + .8 * cos(way)) * speed + push * .3) * age - vec2(0., .62) * age * age;
    power = 1.5 * from.z * wetHere * pow(1. - life, .8) * (.35 + other);
    power *= step(low, at.y);
    size *= .9 + .7 * other;
    tint = vec3(.86, .95, 1.);
  } else if (kind < 3.5) {
    at = vec2((aPlace.x - .5) * wide(), mix(high, .5, side));
    size = .0014 + .0024 * pow(other, 9.);
    power = (.12 + .7 * third * third) * (.65 + .35 * sin(uTime * (.5 + 1.5 * other) + random * 90.));
    power *= smoothstep(0., .01, at.y - ridge(at.x));
    tint = third > .9 ? vec3(1., .78, .58) : vec3(.78, .87, 1.);
  } else {
    // Grains of rock, lit by the falls.
    at.x = m + side * abs(side) * 1.5;
    at.y = mix(low, ridge(at.x), aPlace.x);
    float d = max(0., abs(at.x - m) - HALF);
    float face = sin(at.x * 42. + 5. * sin(at.y * 13.)) * .5 + .5;
    face *= .4 + .6 * sin(at.y * 75. + 7. * sin(at.x * 11.)) * sin(at.x * 19.);
    power = (.05 + .8 * max(0., face)) * exp(-d * 6.5) * (.25 + .7 * third);
    power += .3 * exp(-(ridge(at.x) - at.y) * 130.) * exp(-d * 2.6) * third; // the edge against the sky
    power *= smoothstep(-.02, .03, abs(at.x - m) - HALF);
    tint = vec3(.2, .42, .95);
  }
  // Whatever falls goes around the hand and piles up at its edge. A thin veil still runs across the gap.
  if (kind < .5) {
    vec3 open = hand(at);
    float d = at.x - open.x, veil = step(.93, fract(random * 313.));
    float room = open.z * (.0032 + .0026 * other) * (1. - .97 * veil);
    room *= .75 + .7 * noise(vec2(at.y * 26. + uTime * 2.6, d < 0. ? 3. : 9.)); // the edge is never still
    at.x = open.x + (d < 0. ? -1. : 1.) * sqrt(d * d + room);
    power *= mix(1., .35, veil * open.z * exp(-d * d * 300.));
    float edge = open.z * exp(-d * d * 330.) * smoothstep(-.2, .02, at.y - open.y);
    power *= 1. - .25 * edge; // they are already crowded there
    tint = mix(tint, vec3(.94, .98, 1.), .45 * edge);
  } else if (kind > 2.8) {
    // Away from the water the cursor is a soft light: it brings out the stars and the face of the rock.
    vec2 d = at - uHand[0].xy;
    float near = uHand[0].z * exp(-dot(d, d) * 55.);
    power *= 1. + (kind < 3.5 ? 3. : 5.) * near;
    if (kind > 3.5) power += .34 * near * third * smoothstep(-.02, .03, abs(at.x - m) - HALF);
    else size *= 1. + .5 * near;
  }
  vWide = size * uRes.y;
  // Too small to draw at its own size: draw it larger and fainter.
  if (vWide < 1.4) { power *= vWide / 1.4; vWide = 1.4; }
  vStretch = stretch;
  vColour = tint * power / mix(1., stretch, .55);
  gl_PointSize = ceil(vWide * stretch) + 1.;
  gl_Position = vec4(at * 2. / vec2(wide(), 1.), 0., 1.);
}`;

const DOT = `#version 300 es
precision highp float;
in vec3 vColour;
in float vWide;
in float vStretch;
out vec4 colour;
void main() {
  // Falling water is drawn as short streaks, not round dots.
  float r = length((gl_PointCoord - .5) * vec2(1., 1. / vStretch)) * (ceil(vWide * vStretch) + 1.);
  // No alpha: these add their light to what is there.
  colour = vec4(vColour * clamp(vWide * .5 - r + .5, 0., 1.), 0.);
}`;

// The boat with the man in it, on one rectangle.
const SPOT = `${SHARED}
in vec4 aPlace;
out vec2 vPlace; // the boat is 1 long and floats at 0
void main() {
  vPlace = aPlace.xy;
  float drift = wide() > 1. ? -.1 : -.02;
  vec2 at = vec2(middle() + drift + .02 * sin(uTime * .11), mix(base(), -.5, .34) + .0012 * sin(uTime * 1.1)) + aPlace.xy * .27;
  gl_Position = vec4(at * 2. / vec2(wide(), 1.), 0., 1.);
}`;

const BOAT = `${SHARED}
in vec2 vPlace;
out vec4 colour;
// A limb that is thicker at one end than at the other.
float limb(vec2 p, vec2 a, vec2 b, float from, float to) {
  vec2 d = b - a;
  float t = clamp(dot(p - a, d) / dot(d, d), 0., 1.);
  return length(p - a - d * t) - mix(from, to, t);
}
float blend(float a, float b, float soft) {
  float h = max(soft - abs(a - b), 0.) / soft;
  return min(a, b) - h * h * soft * .25;
}
// Where an elbow or a knee must be, for a limb of these two lengths.
vec2 joint(vec2 a, vec2 b, float upper, float lower, float side) {
  vec2 d = b - a;
  float far = min(length(d), upper + lower - .001);
  d = normalize(d);
  float along = (upper * upper - lower * lower + far * far) / (2. * far);
  return a + d * along + vec2(d.y, -d.x) * side * sqrt(max(0., upper * upper - along * along));
}
float push() { return sin(uTime * .75); }
float leg(vec2 p, vec2 hip, vec2 ankle) {
  vec2 knee = joint(hip, ankle, .245, .24, 1.);
  float d = limb(p, hip, knee, .066, .047);
  vec2 calf = mix(knee, ankle, .32) + vec2(.008, 0.);
  d = blend(d, limb(p, knee, calf, .046, .043), .03);
  d = blend(d, limb(p, calf, ankle, .043, .034), .03);
  // A shoe: heel, sole and toe.
  d = blend(d, limb(p, ankle + vec2(.014, -.026), ankle + vec2(-.082, -.029), .023, .016), .015);
  return max(d, ankle.y - .045 - p.y);
}
float arm(vec2 p, vec2 shoulder, vec2 grip) {
  vec2 elbow = joint(shoulder, grip, .172, .155, -1.);
  float d = limb(p, shoulder, elbow, .048, .037);
  d = blend(d, limb(p, elbow, grip, .037, .024), .02);
  return min(d, limb(p, grip + vec2(.006, -.012), grip + vec2(-.004, .014), .021, .018)); // the fist
}
vec2 poleAt(float height) { return vec2(mix(-.25, -.335 - .05 * push(), (height + .2) / 1.5), height); }
// He is 1 tall, stands at 0 and looks to the left. The measures are those of a grown man.
float man(vec2 p) {
  float lean = .016 * push();
  vec2 hip = vec2(.02 - lean * .4, .52), chest = vec2(-.018 - lean, .745), neck = vec2(-.035 - lean * 1.2, .835), head = vec2(-.055 - lean * 1.4, .93);
  float d = leg(p, hip + vec2(-.012, -.005), vec2(-.105, .045));
  d = min(d, leg(p, hip + vec2(.014, -.005), vec2(.125, .045)));
  // Hips, waist, chest, and the slope from the neck to the shoulders.
  float body = limb(p, hip, vec2(.004, .62), .076, .074);
  body = blend(body, limb(p, vec2(.004, .62), chest, .074, .092), .04);
  body = blend(body, limb(p, chest + vec2(-.045, .045), chest + vec2(.056, .038), .05, .052), .04);
  // The hem of a jacket.
  body = blend(body, limb(p, hip + vec2(-.042, -.03), hip + vec2(.045, -.036), .042, .044), .03);
  d = blend(d, body, .012);
  d = blend(d, limb(p, neck + vec2(.012, -.03), head + vec2(.014, -.03), .046, .036), .035);
  // The head from the side: skull, jaw, chin, nose.
  float skull = (length((p - head - vec2(.006, .014)) / vec2(.056, .054)) - 1.) * .054;
  skull = blend(skull, limb(p, head + vec2(-.008, -.014), head + vec2(-.03, -.045), .036, .015), .02);
  skull = blend(skull, limb(p, head + vec2(-.046, .012), head + vec2(-.057, -.006), .006, .006), .012);
  // Hair: fuller at the back, down to the nape.
  skull = blend(skull, (length((p - head - vec2(.014, .026)) / vec2(.06, .052)) - 1.) * .052, .012);
  skull = blend(skull, limb(p, head + vec2(.04, .01), head + vec2(.034, -.032), .03, .018), .02);
  // A collar.
  d = blend(d, limb(p, neck + vec2(-.03, -.018), neck + vec2(.045, -.004), .02, .022), .02);
  d = blend(d, skull, .01);
  d = min(d, arm(p, chest + vec2(-.042, .045), poleAt(.9)));
  return min(d, arm(p, chest + vec2(.028, .04), poleAt(.66)));
}
const float TALL = .42;
const vec2 STAND = vec2(.2, .062);
const vec2 LAMP = vec2(-.4, .2);
float rail(float x) { return .052 + .17 * x * x + .5 * pow(max(0., -x - .2), 2.4); } // the top edge of the near side
// x: him and his pole, y: the near side of the boat, z: its open inside, w: the lamp and its hook
vec4 shapes(vec2 p) {
  vec2 q = (p - STAND) / TALL;
  float him = 9.;
  if (abs(q.x + .1) < .5) him = min(man(q), limb(q, poleAt(-.2), poleAt(1.3), .0085, .0075)) * TALL;
  float up = rail(p.x);
  float bow = -.505 + .5 * max(0., up - p.y), stern = .478 - .22 * (up - p.y);
  float ends = max(bow - p.x, p.x - stern) * .9;
  float side = max(max(p.y - up, ends), -p.y - .004);
  float opening = max(max(p.y - up - .03 * sqrt(max(0., 1. - pow(p.x / .49, 2.))), up - p.y - .004), ends);
  float lamp = limb(p, vec2(-.465, .08), vec2(-.462, .285), .0055, .004);
  lamp = min(lamp, limb(p, vec2(-.462, .285), vec2(-.4, .276), .004, .0035));
  lamp = min(lamp, limb(p, vec2(-.4, .276), vec2(-.4, .23), .0018, .0018));
  lamp = min(lamp, limb(p, LAMP + vec2(-.012, .024), LAMP + vec2(.012, .024), .005, .005));
  lamp = min(lamp, limb(p, LAMP + vec2(-.014, -.025), LAMP + vec2(.014, -.025), .004, .004));
  lamp = min(lamp, abs(abs(p.x - LAMP.x) - .016) + max(0., abs(p.y - LAMP.y) - .024) - .0018);
  return vec4(him, side, opening, lamp);
}
void main() {
  // It rocks a little, and more when the cursor stirs the lake beside it.
  vec2 stir = uHand[8].xy - vec2(middle() - .1, mix(base(), -.5, .34));
  float tilt = .012 * sin(uTime * .8) + .035 * uHand[8].z * exp(-dot(stir, stir) * 22.) * sin(uTime * 2.6);
  vec2 p = vPlace + vec2(-vPlace.y, vPlace.x) * tilt;
  float pixel = 1. / (.27 * uRes.y);
  float flicker = 1. + .07 * sin(uTime * 7.) * sin(uTime * 4.3);
  vec3 c = vec3(0.);
  float dark = 0.;
  vec2 toLamp = LAMP - p;
  float far = length(toLamp);
  if (vPlace.y > -.012) {
    vec4 d = shapes(p), right = shapes(p + vec2(.003, 0.)), above = shapes(p + vec2(0., .003));
    vec4 cover = clamp(.5 - d / pixel, 0., 1.);
    vec3 warm = vec3(1., .56, .24) * flicker;
    // From the back to the front: the inside, the man, the near side, the lamp.
    float ribs = smoothstep(.75, .95, abs(sin(p.x * 34.)));
    c = mix(c, vec3(.006, .009, .016) + warm * (.2 + .2 * ribs) * exp(-far * 6.), cover.z);
    vec2 n = normalize(vec2(right.x - d.x, above.x - d.x) + 1e-6);
    float edge = smoothstep(-.012, -.001, d.x);
    vec3 cloth = vec3(.004, .006, .012);
    cloth += vec3(.3, .58, 1.) * edge * (.05 + .3 * max(0., n.y)) * smoothstep(.1, .3, p.y); // the falls behind him
    cloth += warm * smoothstep(-.009, 0., d.x) * max(0., dot(n, toLamp / far)) * .13 / (.25 + far);
    c = mix(c, cloth, cover.x);
    float below = rail(p.x) - p.y;
    float seam = smoothstep(.0035, 0., abs(fract(below / .019) - .5) * .019); // planks
    float grain = noise(p * vec2(26., 420.));
    vec3 wood = vec3(.007, .008, .013) + vec3(.02, .035, .07) * grain * .3;
    wood += warm * (.24 * exp(-far * 5.)) * (.5 + .6 * grain) * (1. - .75 * seam);
    wood += (vec3(.16, .3, .55) * .45 + warm * .75 * exp(-far * 4.)) * smoothstep(.0065, .003, abs(below - .004)); // the rail
    c = mix(c, wood, cover.y);
    c = mix(c, vec3(.01, .008, .008) + warm * .22, cover.w);
    dark = max(max(cover.x, cover.y), max(cover.z, cover.w));
    vec2 glass = abs(p - LAMP) - vec2(.013, .021);
    c += vec3(1., .8, .48) * 1.25 * flicker * smoothstep(.004, -.003, max(glass.x, glass.y)) * (.55 + .6 * exp(-length((p - LAMP) * vec2(1.6, 1.)) * 70.));
  }
  // In the water it stands on its head, broken up by the ripples.
  if (p.y < 0.) {
    float deep = smoothstep(0., -.2, p.y);
    vec2 under = vec2(p.x + (.003 + .012 * deep) * sin(p.y * 95. + uTime * 2.) + .008 * deep * sin(p.y * 41. - uTime * 1.3), -p.y * 1.05);
    vec4 d = shapes(under);
    float soft = .004 + .016 * deep;
    float mirror = smoothstep(soft, -soft, min(min(d.x, d.y), d.z)) * mix(.92, .5, deep) * smoothstep(-.53, -.3, p.y);
    c = mix(vec3(.004, .009, .024), c, dark);
    dark = max(dark, mirror);
    c *= dark;
    // Where the hull meets the water.
    c += vec3(.3, .52, .9) * .3 * smoothstep(.006, 0., abs(p.y + .006 + .002 * sin(p.x * 70. + uTime * 2.))) * smoothstep(.5, .4, abs(p.x));
  }
  c += vec3(1., .54, .22) * flicker * .3 * exp(-far * 12.) * smoothstep(.45, .2, far) * step(0., p.y);
  float trail = exp(-pow((p.x - LAMP.x + .014 * sin(p.y * 80. + uTime * 2.4)) / .024, 2.)) * smoothstep(0., -.05, p.y) * smoothstep(-.5, -.1, p.y);
  c += vec3(1., .54, .22) * flicker * .6 * trail * (.55 + .45 * sin(p.y * 120. + uTime * 3.));
  colour = vec4(c, dark);
}`;

// Four numbers for each dot. They never change; the shader moves them.
function makeGrains() {
  const random = randomFrom(47);
  const grains: number[] = [];
  const lanes = 300,
    dots = 600;
  for (let lane = 0; lane < lanes; lane++) {
    const side = ((lane + random()) / lanes) * 2 - 1;
    const start = random();
    for (let i = 0; i < dots; i++) grains.push((i + start) / dots, side, 0, random());
  }
  for (let i = 0; i < 52000; i++) grains.push(random(), round(random() * 110) / 110, 1, random());
  for (let i = 0; i < 9000; i++) grains.push(random(), random() * 2 - 1, 2, random());
  for (let i = 0; i < 1100; i++) grains.push(random(), random() * 2 - 1, 2.6, random());
  for (let i = 0; i < 1700; i++) grains.push(random(), random(), 3, random());
  for (let i = 0; i < 26000; i++) grains.push(random(), random() * 2 - 1, 4, random());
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
      throw new Error(gl.getProgramInfoLog(program) ?? "StarFalls: shader failed");
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const [res, clock, hand] = ["uRes", "uTime", "uHand"].map((name) => gl.getUniformLocation(program, name));
    return { program, buffer, mode, count: data.length / 4, res, clock, hand };
  };
  const passes = [
    // One triangle that covers the screen, then the dots, then the boat.
    makePass(COVER, SKY, new Float32Array([-1, -1, 0, 0, 3, -1, 0, 0, -1, 3, 0, 0]), gl.TRIANGLES),
    makePass(GRAIN, DOT, makeGrains(), gl.POINTS),
    makePass(SPOT, BOAT, new Float32Array([-0.68, -0.55, 0, 0, 0.68, -0.55, 0, 0, -0.68, 0.62, 0, 0, 0.68, 0.62, 0, 0]), gl.TRIANGLE_STRIP),
  ];
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.enableVertexAttribArray(0);

  return (time: number, hand: Float32Array) => {
    const { width, height } = gl.canvas;
    gl.viewport(0, 0, width, height);
    for (const pass of passes) {
      gl.useProgram(pass.program);
      gl.bindBuffer(gl.ARRAY_BUFFER, pass.buffer);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
      gl.uniform2f(pass.res, width, height);
      gl.uniform1f(pass.clock, time);
      gl.uniform3fv(pass.hand, hand);
      gl.drawArrays(pass.mode, 0, pass.count);
    }
  };
}

function mountFalls(main: HTMLDivElement) {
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
  const hand = new Float32Array(LINKS * 3);
  const goal = [0, 0, 0];

  function draw() {
    if (canvas.width && canvas.height) paint?.(time, hand);
  }
  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    const step = last ? min(0.1, (now - last) / 1000) : 0;
    last = now;
    time += step;
    // Each link follows the one before it. From the last to the first, so that none skips ahead.
    const follow = 1 - exp(-step / DELAY);
    for (let i = hand.length - 1; i >= 3; i--) hand[i] += (hand[i - 3] - hand[i]) * follow;
    for (let i = 0; i < 3; i++) hand[i] += (goal[i] - hand[i]) * (1 - exp(-step * (i < 2 ? 14 : 6)));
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

  // Listens on the window, so the falls also answer under links and text.
  function move(event: PointerEvent) {
    const rect = main.getBoundingClientRect();
    const x = event.clientX - rect.left,
      y = event.clientY - rect.top;
    if (x < 0 || y < 0 || x > rect.width || y > rect.height || !rect.height) return leave();
    goal[0] = (x - rect.width / 2) / rect.height;
    goal[1] = 0.5 - y / rect.height;
    goal[2] = 1;
    // It opens where the cursor comes in, not on the way there from where it was last.
    if (hand[2] < 0.02) for (let i = 0; i < hand.length; i++) if (i % 3 < 2) hand[i] = goal[i % 3];
  }
  function leave() {
    goal[2] = 0;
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
