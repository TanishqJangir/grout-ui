// WebGL2 port of labs.griflan.com's "glass orb" WGSL shader (fsOrb + letter field).
// Constants and maths are copied from the source; only the page sampling is reduced
// (see `under`): the source refracts its own GPU-drawn frame, here the page is flat.

/** The "T" monogram from core-me's LogoMark (viewBox 0 0 64 64): the crossbar in ink,
 * the bevelled stem and the node dot in chili red. The dot is drawn as four cubics. */
export const LOGO_VIEWBOX = "8 10 48 46";
export const LOGO_INK = ["M8 10H42V22H8Z"];
export const LOGO_ACCENT = [
  "M24 22H36V46L24 56Z",
  "M56 16C56 19.314 53.314 22 50 22C46.686 22 44 19.314 44 16C44 12.686 46.686 10 50 10C53.314 10 56 12.686 56 16Z",
];

const CURVE_STEPS = 6;
/** Half-extent of the baked letter square, in letter heights. */
const FU = 0.75;
export const LETTER_SIZE = 256;

/** One path (M, L, H, V, C, Z, absolute) as a polygon in path units. */
function pathPolygon(path: string): [number, number][] {
  const t = path.match(/[MLCHVZ]|-?[\d.]+/g) ?? [];
  const pts: [number, number][] = [];
  let i = 0;
  let x = 0;
  let y = 0;
  const num = () => parseFloat(t[i++]);
  while (i < t.length) {
    const cmd = t[i++];
    if (cmd === "M" || cmd === "L") {
      x = num();
      y = num();
      pts.push([x, y]);
    } else if (cmd === "H") {
      x = num();
      pts.push([x, y]);
    } else if (cmd === "V") {
      y = num();
      pts.push([x, y]);
    } else if (cmd === "C") {
      const [x1, y1, x2, y2, x3, y3] = [num(), num(), num(), num(), num(), num()];
      for (let s = 1; s <= CURVE_STEPS; s++) {
        const a = s / CURVE_STEPS;
        const m = 1 - a;
        pts.push([
          m * m * m * x + 3 * m * m * a * x1 + 3 * m * a * a * x2 + a * a * a * x3,
          m * m * m * y + 3 * m * m * a * y1 + 3 * m * a * a * y2 + a * a * a * y3,
        ]);
      }
      x = x3;
      y = y3;
    } else break;
  }
  const [fx, fy] = pts[0];
  const [lx, ly] = pts[pts.length - 1];
  if (Math.hypot(lx - fx, ly - fy) < 0.001) pts.pop();
  return pts;
}

/** Every shape of the logo, centred together, y up, scaled to unit height. */
function logoPolygons() {
  const ink = LOGO_INK.map(pathPolygon);
  const accent = LOGO_ACCENT.map(pathPolygon);
  const all = [...ink, ...accent].flat();
  const xs = all.map((p) => p[0]);
  const ys = all.map((p) => p[1]);
  const h = Math.max(...ys) - Math.min(...ys);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const fit = (poly: [number, number][]) => poly.map(([px, py]): [number, number] => [(px - cx) / h, -(py - cy) / h]);
  return { ink: ink.map(fit), accent: accent.map(fit) };
}

/** Signed distance from q to one polygon, negative inside. */
function polygonDistance(poly: [number, number][], qx: number, qy: number) {
  const n = poly.length;
  let d = (qx - poly[0][0]) ** 2 + (qy - poly[0][1]) ** 2;
  let s = 1;
  for (let k = 0; k < n; k++) {
    const [vix, viy] = poly[k];
    const [vjx, vjy] = poly[(k + n - 1) % n];
    const ex = vjx - vix;
    const ey = vjy - viy;
    const wx = qx - vix;
    const wy = qy - viy;
    const h = Math.min(1, Math.max(0, (wx * ex + wy * ey) / (ex * ex + ey * ey)));
    const bx = wx - ex * h;
    const by = wy - ey * h;
    d = Math.min(d, bx * bx + by * by);
    const c0 = qy >= viy;
    const c1 = qy < vjy;
    const c2 = ex * wy > ey * wx;
    if ((c0 && c1 && c2) || (!c0 && !c1 && !c2)) s = -s;
  }
  return s * Math.sqrt(d);
}

/**
 * The logo's signed distance field, row 0 at the top, baked once on the CPU (~65k texels):
 * red = the whole logo, green = its accent shapes alone, which the shader paints chili.
 */
export function bakeLetterField(): Float32Array {
  const { ink, accent } = logoPolygons();
  const out = new Float32Array(LETTER_SIZE * LETTER_SIZE * 2);
  for (let j = 0; j < LETTER_SIZE; j++) {
    const qy = (1 - (2 * (j + 0.5)) / LETTER_SIZE) * FU;
    for (let i = 0; i < LETTER_SIZE; i++) {
      const qx = ((2 * (i + 0.5)) / LETTER_SIZE - 1) * FU;
      const a = Math.min(...accent.map((poly) => polygonDistance(poly, qx, qy)));
      const k = (j * LETTER_SIZE + i) * 2;
      out[k] = Math.min(a, ...ink.map((poly) => polygonDistance(poly, qx, qy)));
      out[k + 1] = a;
    }
  }
  return out;
}

export const VERT = `#version 300 es
void main() {
  vec2 uv = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0);
}`;

export const FRAG = `#version 300 es
precision highp float;

uniform vec3 uPage;      // the page colour under the ball
uniform vec4 uA;         // centre xy (css px, y up, canvas space), resting radius, dpr
uniform vec4 uB;         // on, press, spin, dim
uniform vec3 uC;         // coin, shutter, the letter's own shutter
uniform sampler2D uLetter;

out vec4 outColor;

uniform vec3 uInk;      // the lines' and crossbar's colour: cream on a dark page, near black on a light one
#define INK uInk
const vec3 CHILI = vec3(0.80392, 0.10980, 0.09412); // #cd1c18, the logo's accent
const float TILT = 0.41;
const float STEP = 0.5235988;
const float DRAWN = 24.0;
const float LINE = 0.2;
const float CROSS = 0.3;
const int TAPS = 24;
const float BLUR = 0.12;
const float IOR = 1.5;
const float DEEP = 1.9;
const float SMOKE = 0.08;
const float TINT = 0.3;
const float MILK = 0.036;
const float DIM = 0.6;
const float F0 = 0.05;
const float FPOW = 3.0;
const float SHADOW = 0.3;
const float GSCALE = 0.3;
const float FRONT = 0.34;
const float GROOVE = 0.5;
const float BACK = 0.16;
const float FU = ${FU.toFixed(2)};
const float J0 = 48.0;
const vec3 KEY = vec3(-0.6593, 0.7092, 0.2497);

// The source samples its own rendered frame here (tap/soft); this page is flat.
vec3 under() { return uPage; }

float shadowAt(vec2 x, float R) {
  vec2 o = (x - vec2(0.14, -0.24) * R) / R;
  float s = 1.0 - smoothstep(0.35, 1.3, length(o * vec2(1.0, 1.1)));
  return SHADOW * s * s * uB.x;
}

struct Tr { float len; float tq; vec2 q; vec3 n2; };

Tr trace(vec3 N1, float R, float D) {
  vec3 T1 = refract(vec3(0.0, 0.0, -1.0), N1, 1.0 / IOR);
  vec3 P1 = N1 * R;
  float t = max(-2.0 * dot(P1, T1), 0.0);
  vec3 P2 = P1 + T1 * t;
  Tr o;
  o.len = t;
  o.tq = -P1.z / min(T1.z, -1e-3);
  o.q = P1.xy + T1.xy * o.tq;
  o.n2 = P2 / R;
  return o;
}

float sdG(vec2 q) {
  vec2 uv = vec2(0.5 + 0.5 * q.x / FU, 0.5 - 0.5 * q.y / FU);
  return textureLod(uLetter, uv, 0.0).r;
}

float sdAccent(vec2 q) {
  vec2 uv = vec2(0.5 + 0.5 * q.x / FU, 0.5 - 0.5 * q.y / FU);
  return textureLod(uLetter, uv, 0.0).g;
}

float lines(float x, float fw, float w) {
  float d = abs(fract(x - 0.5) - 0.5);
  float a = clamp(w - d / max(fw, 1e-5) + 0.5, 0.0, 1.0);
  return a * (1.0 - smoothstep(0.35, 0.9, fw));
}

float lattice(vec3 n, float spin, float w, float haze) {
  float ct = cos(TILT);
  float st = sin(TILT);
  vec3 l = vec3(n.x, ct * n.y + st * n.z, -st * n.y + ct * n.z);
  float lon = atan(l.x, l.z) - spin;
  float la = asin(clamp(l.y, -1.0, 1.0));
  float fwl = (fwidth(l.x) + fwidth(l.z)) / max(length(l.xz), 1e-3) / STEP;
  float fwp = fwidth(la) / STEP;
  float pole = 1.0 - smoothstep(0.8, 0.96, abs(l.y));
  float mean = min(1.0, (2.0 * w + 1.0) * fwl) * (1.0 - smoothstep(0.35, 0.9, fwl));
  float mer = mix(lines(lon / STEP, fwl, w), mean, haze) * pole;
  float par = lines(la / STEP, fwp, w) * (1.0 - step(2.5, abs(la / STEP)));
  return max(mer, par);
}

// 0 on a dark page, 1 on a light one: there the glass stays clear instead of tinting grey,
// and the dark lines are drawn stronger, since 34% black on white reads as pale grey.
float lightPage() {
  return smoothstep(0.35, 0.75, dot(uPage, vec3(0.2126, 0.7152, 0.0722)));
}

vec3 room(vec3 d, vec3 page) {
  vec3 sweep = mix(vec3(0.07, 0.066, 0.064), vec3(0.60, 0.59, 0.55), smoothstep(-0.4, 0.9, d.y));
  sweep = mix(sweep, page, lightPage());
  return mix(sweep, page * 0.88 + INK * 0.1, smoothstep(0.15, -0.35, d.z));
}

void main() {
  float dpr = uA.w;
  float R0 = uA.z;
  vec2 p = gl_FragCoord.xy / dpr - uA.xy;

  float on = uB.x;
  float press = uB.y;
  float spin = uB.z;
  float coin = uC.x;
  float shutter = uC.y;
  int taps = uC.z > 0.001 ? TAPS : 1;
  float span = uC.z / float(max(taps - 1, 1));
  float haze = smoothstep(0.0, STEP, shutter);

  float reff = max(R0 - (1.0 - on) * max(J0, R0), 0.0);
  float R = max(reff * (1.0 - 0.05 * press), 0.5);
  float grow = R0 / DRAWN;

  float r = length(p);
  vec2 pc = p * min(1.0, 0.9985 * R / max(r, 1e-4));
  vec3 N1 = vec3(pc / R, sqrt(max(1.0 - dot(pc, pc) / (R * R), 0.0)));
  float D = DEEP * R;

  Tr t = trace(N1, R, D);

  float qfw = max(length(fwidth(t.q)), 1e-4) * 0.75;
  float w = LINE * grow * dpr;
  vec2 po = pc + vec2(0.7, -0.7) / dpr;
  vec3 NS = vec3(po / R, sqrt(max(1.0 - dot(po, po) / (R * R), 0.0)));

  float frontL = lattice(N1, spin, w, haze);
  float frontS = lattice(NS, spin, w, haze);
  float backL = lattice(t.n2, spin, w, haze);

  float sh = shadowAt(p, R);
  if (r > R + 1.0 || reff < 0.5) { outColor = vec4(0.0, 0.0, 0.0, sh); return; }

  vec3 col = under();
  float light = lightPage();
  float trans = mix(exp(-SMOKE * t.len / R), 1.0, light);
  col *= trans;
  col = mix(col, INK * 0.9 * trans, backL * BACK * (1.0 + light));
  col = mix(col * (1.0 - mix(TINT * (1.0 - light), DIM * (1.0 - 0.7 * light), uB.w)), vec3(1.0), MILK);

  float gh = GSCALE * R;
  float letter = 0.0;
  float accent = 0.0;
  float lit = 0.0;
  float fuzz = qfw + BLUR * gh * smoothstep(0.0, STEP, uC.z);

  if (all(lessThan(abs(t.q), vec2(0.53, 0.5) * gh + vec2(2.0) + fuzz))) {
    for (int i = 0; i < taps; i++) {
      float c = cos(coin - span * float(i));
      float ac = max(abs(c), 0.02);
      vec2 u = vec2(t.q.x / (c >= 0.0 ? ac : -ac), t.q.y);
      float a = clamp(0.5 - sdG(u / gh) * gh * ac / fuzz, 0.0, 1.0);
      letter += a;
      accent += min(a, clamp(0.5 - sdAccent(u / gh) * gh * ac / fuzz, 0.0, 1.0));
      lit += a * (0.55 + 0.45 * ac);
    }
    lit /= max(letter, 1e-4);
    accent /= max(letter, 1e-4);
    letter /= float(taps);
  }

  col = mix(col, mix(INK, CHILI, accent) * lit * exp(-SMOKE * 0.5 * t.tq / R), letter);

  float crossG = mix(1.0, CROSS, letter);
  col = mix(col, col * 0.5, frontS * (1.0 - frontL) * GROOVE * crossG);
  col = mix(col, INK * (0.7 + 0.3 * max(dot(N1, KEY), 0.0)), frontL * FRONT * (1.0 + 1.2 * light) * crossG);

  vec3 Rv = reflect(vec3(0.0, 0.0, -1.0), N1);
  float F = F0 + (1.0 - F0) * pow(1.0 - N1.z, FPOW);
  vec2 hitR = pc + Rv.xy * clamp((-D - N1.z * R) / min(Rv.z, -0.05), 0.0, 0.8 * R);
  vec3 pageR = under() * (1.0 - shadowAt(hitR, R));
  col = mix(col, room(Rv, pageR), clamp(F, 0.0, 1.0));

  col = clamp(col, vec3(0.0), vec3(1.0));
  float cover = clamp((R - r) * dpr + 0.5, 0.0, 1.0);
  outColor = vec4(col * cover, 1.0 - (1.0 - cover) * (1.0 - sh));
}`;
