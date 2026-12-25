"use client";

import { useEffect, useRef, type ReactNode } from "react";

// A pool of black magnetic liquid under a burning sky. Unseen magnets drift below it and pull it up
// into crowns of spikes. One follows the cursor and draws a long ridge behind it. Anything inside it sits on top.
export function Ferrofluid({ className = "h-96", children }: { className?: string; children?: ReactNode }) {
  const sceneRef = useRef<HTMLDivElement>(null);

  useEffect(() => mountPool(sceneRef.current!), []);

  return (
    <div className={`relative isolate w-full overflow-hidden bg-[#ff6a2b] ${className}`}>
      <div ref={sceneRef} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10" />
      {children}
    </div>
  );
}

const VERT = `attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`;

const FRAG = `precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec3 uCursor; // where it is, in heights of the scene from its middle, and how much it is felt
uniform vec2 uTail; // where it was a moment ago

const vec3 EYE = vec3(0., .74, 3.3);
const float TOP = 1.05; // nothing rises higher than this

// The magnets under the pool: x, z, and how strong each one is. Set once per pixel, in main.
// The first is a long one: it reaches from magnetA to tailA.
vec3 magnetA, magnetB, magnetC;
vec2 tailA;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

// The way a point on the page looks into the scene. Tall, narrow pages see it from further off.
vec3 look(vec2 at) {
  at *= max(1., .95 * uRes.y / uRes.x);
  vec3 ahead = normalize(vec3(0., .36, 0.) - EYE);
  vec3 right = normalize(cross(ahead, vec3(0., 1., 0.)));
  return normalize(ahead * 1.75 + right * at.x + cross(right, ahead) * at.y);
}

// One magnet's pull at a point, added to "pull" (which way) and returned (how hard).
float tug(vec2 away, float strong, float tight, inout vec2 pull) {
  float e = strong * exp(-dot(away, away) * tight);
  pull += away * e;
  return e;
}
float magnets(vec2 p, out vec2 pull) {
  pull = vec2(0.);
  vec2 along = tailA - magnetA.xy, away = p - magnetA.xy;
  away -= along * clamp(dot(away, along) / max(dot(along, along), .0001), 0., 1.);
  return tug(away, magnetA.z, 2.6, pull) + tug(p - magnetB.xy, magnetB.z, 2.6, pull) + tug(p - magnetC.xy, magnetC.z, 2.6, pull);
}

// How far a ray may go from the last point without skipping a spike. Set by above().
float stride;

// How far a point is above the liquid, straight down. Spikes stand on a honeycomb, as in the real
// thing, and lean away from the magnet along its field.
float above(vec3 p) {
  vec2 pull;
  float field = magnets(p.xz, pull);
  vec2 q = p.xz - pull * p.y * .7;
  float ripple = .004 * sin(q.x * 5. + uTime * .9 + sin(q.y * 4. - uTime * .6)) * (1. - min(field, 1.));
  // Far from the magnets there is only the ripple. Easing in from zero here leaves no seam.
  field = max(0., field - .01);
  field = field * field / (field + .05);
  float level = p.y - ripple - .16 * field;
  stride = level * .5;
  if (field == 0.) return level;

  q += .03 * vec2(sin(q.y * 2.3 + uTime * .21), sin(q.x * 2.1 - uTime * .17));
  const float K = 31.;
  float comb = cos(K * q.x) + cos(K * (.5 * q.x + .866 * q.y)) + cos(K * (.5 * q.x - .866 * q.y));
  // Below a certain pull the liquid only swells. Above it, it breaks into spikes.
  float rise = smoothstep(.12, 1., field);
  float sharp = mix(.5, .95, rise);
  float tall = .6 * rise * (1. + .1 * sin(uTime * 1.7 - 5. * length(q - magnetA.xy)));
  float gap = level - tall * exp((comb - 3.) * sharp);
  // At this height, spikes are only as wide as where "comb" passes a certain value, and "comb"
  // changes by no more than about 2K per unit: that tells how far off the nearest one is.
  float off = 3. + log(max(level, .0001) / max(tall, .0001)) / sharp - comb;
  stride = max(gap * .1, min(off / (2.4 * K), level * .5));
  return gap;
}

vec3 facing(vec3 p, float e) {
  float h = above(p);
  return normalize(vec3(above(p + vec3(e, 0., 0.)) - h, above(p + vec3(0., e, 0.)) - h, above(p + vec3(0., 0., e)) - h));
}

// The sky, by direction: pale at the horizon, then orange, then a hot red.
vec3 sky(vec3 d) {
  float up = max(d.y, 0.);
  vec3 c = mix(vec3(1., .77, .5), vec3(1., .45, .16), smoothstep(0., .16, up));
  c = mix(c, vec3(.93, .2, .1), smoothstep(.1, .5, up));
  // A low sun, wide and soft, behind the pool.
  float sun = max(dot(d, normalize(vec3(.12, .06, -1.))), 0.);
  return c + vec3(.1, .2, .2) * pow(sun, 24.);
}

// What the liquid mirrors: the sky, and behind us a dark room with a pink and a white lamp.
vec3 around(vec3 d) {
  vec3 c = mix(sky(d), vec3(.05, .012, .05), smoothstep(-.1, .7, d.z));
  c = mix(c, vec3(.03, .006, .03), smoothstep(.02, -.3, d.y));
  float pink = smoothstep(.3, .1, abs(d.x + .62)) * smoothstep(.55, .15, abs(d.y - .35)) * smoothstep(-.1, .3, d.z);
  float white = smoothstep(.12, .05, abs(d.x - .5)) * smoothstep(.5, .3, abs(d.y - .45)) * smoothstep(0., .3, d.z);
  return c + vec3(3., .4, 1.1) * pink + vec3(6., 5.4, 5.6) * white;
}

vec3 scene(vec2 at) {
  vec3 d = look(at);
  float t = 1.2, gap = 1., before = t;
  float far = d.y < 0. ? -EYE.y / d.y : (TOP - EYE.y) / max(d.y, .0001);
  bool hit = false;
  // When a step goes too deep, halve back to the surface.
  for (int i = 0; i < 110; i++) {
    if (t > min(far, 8.)) break;
    gap = above(EYE + d * t);
    if (gap < .001) { hit = true; break; }
    before = t;
    t += clamp(stride, .003, .16);
  }
  if (hit) {
    float deep = t;
    for (int i = 0; i < 6; i++) {
      t = .5 * (before + deep);
      if (above(EYE + d * t) < 0.) deep = t; else before = t;
    }
  } else {
    if (d.y >= 0.) return sky(d);
    t = far;
  }

  vec3 p = EYE + d * t;
  vec3 n = facing(p, .0015 * t);
  float c = clamp(-dot(n, d), 0., 1.);
  vec3 r = reflect(d, n);
  // Down between the spikes there is little sky left to mirror.
  vec2 pull;
  float field = min(1., magnets(p.xz, pull));
  float open = mix(1., smoothstep(-.05, .5, p.y), .8 * field);
  // The still pool stays black up close; the spikes catch more of the sky along their sides.
  float mirror = mix(.03, .17, field) + .9 * pow(1. - c, mix(5.5, 2.2, field));
  vec3 colour = vec3(.012, .004, .012) + around(r) * mirror * open;
  // Far off, the pool melts into the horizon.
  return mix(colour, sky(vec3(d.x, 0., d.z)), smoothstep(5., 26., t));
}

// Where a point on the page lies on the pool, kept to the part we can see well.
vec2 onPool(vec2 at) {
  vec3 d = look(at);
  vec3 spot = EYE + d * (d.y < -.02 ? (.2 - EYE.y) / d.y : 9.);
  return clamp(spot.xz, vec2(-2.8, -3.), vec2(2.8, 1.));
}

// The path of the long magnet while there is no cursor.
vec2 drift(float t) { return vec2(.75 * sin(t * .31), .05 + .4 * sin(t * .43)); }

void main() {
  float t = uTime;
  vec2 at = (gl_FragCoord.xy - .5 * uRes) / uRes.y;

  magnetA = vec3(mix(drift(t), onPool(uCursor.xy), uCursor.z), 1.);
  tailA = mix(drift(t - 2.5), onPool(uTail), uCursor.z);
  magnetB = vec3(-1.5 + .5 * sin(t * .23 + 1.), -.9 + .5 * cos(t * .29), .62 + .3 * sin(t * .47));
  magnetC = vec3(1.6 + .45 * cos(t * .27), -1.1 + .5 * sin(t * .21), .62 + .3 * sin(t * .39 + 2.5));

  // Two looks per pixel smooth the outlines.
  vec3 c = vec3(0.);
  for (int i = 0; i < 2; i++) c += .5 * scene(at + (.5 * float(i) - .25) / uRes.y);
  // A little noise, against bands in the sky.
  gl_FragColor = vec4(c + (hash(gl_FragCoord.xy) - .5) / 128., 1.);
}`;

function makePainter(gl: WebGLRenderingContext) {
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
  gl.bindAttribLocation(program, 0, "p");
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost())
    throw new Error(gl.getProgramInfoLog(program) ?? "Ferrofluid: shader failed");
  gl.useProgram(program);
  // One triangle that covers the screen.
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const at = (name: string) => gl.getUniformLocation(program, name);
  const [res, clock, cursor, tail] = ["uRes", "uTime", "uCursor", "uTail"].map(at);

  return (time: number, x: number, y: number, felt: number, tailX: number, tailY: number) => {
    const { width, height } = gl.canvas;
    gl.viewport(0, 0, width, height);
    gl.uniform2f(res, width, height);
    gl.uniform1f(clock, time);
    gl.uniform3f(cursor, x, y, felt);
    gl.uniform2f(tail, tailX, tailY);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

function mountPool(main: HTMLDivElement) {
  // Made here, not in the markup: a context that was given back cannot be used again.
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false });
  if (!gl) return; // the orange background stays
  main.appendChild(canvas);

  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let paint: ReturnType<typeof makePainter> | null = makePainter(gl);
  let time = 6,
    last = 0,
    raf = 0,
    visible = false;
  // Where the magnet at the cursor is, in heights of the scene from its middle, and where it is going.
  const spot = { x: 0, y: 0, felt: 0, toX: 0, toY: 0, toFelt: 0, tailX: 0, tailY: 0 };

  function draw() {
    if (!canvas.width || !canvas.height) return;
    paint?.(time, spot.x, spot.y, spot.felt, spot.tailX, spot.tailY);
  }
  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    const step = last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    time += step;
    const follow = 1 - Math.exp(-step * 4);
    spot.x += (spot.toX - spot.x) * follow;
    spot.y += (spot.toY - spot.y) * follow;
    spot.felt += (spot.toFelt - spot.felt) * follow;
    // The tail is slower, so a sweep of the cursor raises a long ridge that then gathers itself.
    const trail = 1 - Math.exp(-step * 1.1);
    spot.tailX += (spot.x - spot.tailX) * trail;
    spot.tailY += (spot.y - spot.tailY) * trail;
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
    // shortcut: caps the pixels so an integrated GPU keeps up; raise it if the spikes look soft.
    const ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(1100000 / (W * H || 1)));
    canvas.width = Math.round(W * ratio);
    canvas.height = Math.round(H * ratio);
    draw();
  }

  // Listens on the window, so the liquid also answers under links and text.
  function move(event: PointerEvent) {
    if (event.pointerType === "touch") return;
    const rect = main.getBoundingClientRect();
    if (!rect.height) return;
    spot.toX = (event.clientX - rect.left - rect.width / 2) / rect.height;
    spot.toY = (rect.height / 2 - (event.clientY - rect.top)) / rect.height;
    // The first time, it starts where the cursor is.
    if (spot.felt < 0.01) {
      spot.x = spot.tailX = spot.toX;
      spot.y = spot.tailY = spot.toY;
    }
    const inside = Math.abs(spot.toY) < 0.6 && Math.abs(spot.toX) < rect.width / rect.height / 2 + 0.1;
    spot.toFelt = inside ? 1 : 0;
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
