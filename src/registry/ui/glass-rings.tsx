"use client";

import { useEffect, useRef, type ReactNode } from "react";

// Ribbed glass pressed in rings, like the lens of a lighthouse, with green and coral light behind it. Every
// ring can turn: stroke one with the cursor and it takes its slice of the light along. Anything inside sits on top.
export function GlassRings({ className = "h-96", children }: { className?: string; children?: ReactNode }) {
  const sceneRef = useRef<HTMLDivElement>(null);

  useEffect(() => mountLens(sceneRef.current!), []);

  return (
    <div className={`relative isolate w-full overflow-hidden bg-[#04100f] ${className}`}>
      <div ref={sceneRef} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10" />
      {children}
    </div>
  );
}

const { atan2, exp, hypot, max, min, round, sin, sqrt } = Math;

const RIBS = 15; // to the height of the scene
const RINGS = 48; // enough for a very wide screen; past that, the last one repeats
const MIDDLE = -0.56; // of the rings, in heights of the scene from its middle

const VERT = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uTurn[${RINGS}]; // how far each ring has turned
out vec4 colour;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

const vec3 DARK = vec3(.012, .05, .05);
vec3 green(float v) {
  vec3 c = mix(DARK, vec3(0., .2, .17), smoothstep(0., .3, v));
  c = mix(c, vec3(0., .56, .33), smoothstep(.2, .52, v));
  c = mix(c, vec3(.6, .9, .24), smoothstep(.46, .78, v));
  return mix(c, vec3(1., .99, .8), smoothstep(.76, 1., v));
}
vec3 coral(float v) {
  vec3 c = mix(DARK, vec3(.25, .03, .1), smoothstep(0., .3, v));
  c = mix(c, vec3(.93, .2, .16), smoothstep(.2, .52, v));
  c = mix(c, vec3(1., .6, .34), smoothstep(.46, .78, v));
  return mix(c, vec3(1., .95, .8), smoothstep(.76, 1., v));
}

// A sheet of light: a bright crest that fades slowly inwards and quickly outwards.
float sheet(float h, float inwards, float outwards) { return h > 0. ? exp(-h * inwards) : exp(h * outwards); }

// The light behind the glass, by distance and angle from the middle of the rings.
// Only whole waves around the circle, so a ring can turn all the way without a seam.
vec3 light(float r, float a) {
  float t = uTime;
  float one = .6 + .13 * sin(a * 3. + t * .21) + .06 * sin(a * 7. - t * .29) - r;
  float two = .4 + .12 * sin(a * 4. - t * .17 + 2.) + .04 * sin(a * 9. + t * .25) - r;
  float x = min(1., sheet(one, 3.4, 12.) * (.8 + .2 * sin(a * 5. - t * .3)));
  float y = min(1., sheet(two, 3.8, 10.) * .62);
  float side = smoothstep(-.6, .6, sin(a * 2. + 1.1 + .5 * sin(t * .13)) + .3 * sin(a * 3. - t * .11));
  // Green and red would meet in brown. Held back at the border, they meet in the dark instead.
  float hold = 1. - 2.2 * side * (1. - side);
  vec3 front = mix(coral(x * hold), green(x * hold), side), back = mix(coral(y * hold), green(y * hold), side);
  return 1. - (1. - front) * (1. - back * .7);
}

// The glass at one point. "edge" says how close that is to a seam: 1 is on it.
vec3 pane(vec2 p, out float edge) {
  float r = length(p), rib = r * ${RIBS}.;
  float u = fract(rib) * 2. - 1.;
  float a = atan(p.y, p.x) - uTurn[min(int(rib), ${RINGS - 1})];

  // Across a rib the glass is round: the further from its middle, the harder it bends the light. Blue bends more than red.
  float bend = -(u * .1 + u * u * u * .08);
  vec3 c = vec3(light(r + bend * .92, a).r, light(r + bend, a).g, light(r + bend * 1.08, a).b);

  // Where two ribs meet the light is lost. Just beside that the skin mirrors what is next to it.
  edge = abs(u);
  c *= 1. - .8 * smoothstep(.8, 1., edge);
  if (edge > .62) c += light(r + sign(u) * .22, a) * .3 * smoothstep(.62, .88, edge) * smoothstep(1., .9, edge);
  // Two lamps in the room each draw a line along every rib, but only where it faces them.
  float around = atan(p.x, p.y);
  float lamps = exp(-pow((around + .62) / .3, 2.)) + .6 * exp(-pow((around - .85) / .22, 2.));
  float line = exp(-pow((u - .42) / .08, 2.)) + .3 * exp(-pow((u + .55) / .06, 2.));
  c += (vec3(.7, 1., .92) * .16 + c * .4) * line * (.12 + lamps);
  // The body of the glass, just visible where there is no light behind it.
  return c + vec3(.012, .035, .034) * (1. - u * u) * (.5 + lamps);
}

void main() {
  vec2 p = (gl_FragCoord.xy - .5 * uRes) / uRes.y - vec2(0., ${MIDDLE});
  float edge, other;
  vec3 c = pane(p, edge);
  // Seams are sharp, so there, and only there, look twice more to either side.
  if (edge > .86) {
    vec2 aside = normalize(p) * .33 / uRes.y;
    c = (c + pane(p - aside, other) + pane(p + aside, other)) / 3.;
  }
  // Fine grain in the glass, stronger in the light. It also hides bands in the dark.
  c += (hash(gl_FragCoord.xy) - .5) * (.012 + .03 * dot(c, vec3(.33)));
  colour = vec4(c, 1.);
}`;

function makePainter(gl: WebGL2RenderingContext) {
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
    throw new Error(gl.getProgramInfoLog(program) ?? "GlassRings: shader failed");
  gl.useProgram(program);
  gl.bindVertexArray(gl.createVertexArray());
  const [res, clock, turns] = ["uRes", "uTime", "uTurn"].map((name) => gl.getUniformLocation(program, name));

  return (time: number, turn: Float32Array) => {
    const { width, height } = gl.canvas;
    gl.viewport(0, 0, width, height);
    gl.uniform2f(res, width, height);
    gl.uniform1f(clock, time);
    gl.uniform1fv(turns, turn);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

function mountLens(main: HTMLDivElement) {
  // Made here, not in the markup: a context that was given back cannot be used again.
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
  if (!gl) return; // the dark background stays
  main.appendChild(canvas);

  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let paint: ReturnType<typeof makePainter> | null = makePainter(gl);
  let time = 5,
    last = 0,
    raf = 0,
    visible = false;
  // How far the cursor has pushed each ring, how much of that it has followed, and the angle it is drawn at.
  const pushed = new Float32Array(RINGS),
    followed = new Float32Array(RINGS),
    turn = new Float32Array(RINGS);
  let from: { angle: number; ring: number } | null = null; // where the cursor was

  function draw() {
    // Left alone, the rings still sway, each a little behind the one inside it.
    for (let i = 0; i < RINGS; i++) turn[i] = followed[i] + 0.1 * sin(time * 0.3 - i * 0.55);
    if (canvas.width && canvas.height) paint?.(time, turn);
  }
  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    const step = last ? min(0.1, (now - last) / 1000) : 0;
    last = now;
    time += step;
    // Glass is heavy: a ring is slow to follow the hand, and much slower to come back.
    for (let i = 0; i < RINGS; i++) {
      followed[i] += (pushed[i] - followed[i]) * (1 - exp(-5 * step));
      pushed[i] *= exp(-0.45 * step);
    }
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
    // shortcut: caps the pixels so an integrated GPU keeps up; raise it if the ribs look soft.
    const ratio = min(devicePixelRatio || 1, 2, sqrt(2200000 / max(1, W * H)));
    canvas.width = round(W * ratio);
    canvas.height = round(H * ratio);
    draw();
  }

  // Listens on the window, so the glass also answers under links and text.
  function move(event: PointerEvent) {
    const rect = main.getBoundingClientRect();
    const x = (event.clientX - rect.left - rect.width / 2) / rect.height,
      y = 0.5 - (event.clientY - rect.top) / rect.height;
    if (!visible || !rect.height || Math.abs(y) > 0.5 || Math.abs(x) > rect.width / rect.height / 2) {
      from = null;
      return;
    }
    const at = { angle: atan2(y - MIDDLE, x), ring: hypot(x, y - MIDDLE) * RIBS - 0.5 };
    if (from) {
      const by = at.angle - from.angle;
      // The rings under the stroke go with it, and their neighbours a little.
      const low = min(at.ring, from.ring),
        high = max(at.ring, from.ring);
      for (let i = 0; i < RINGS; i++) {
        const off = max(low - i, i - high, 0);
        pushed[i] += by * 1.3 * exp(-off * off * 0.55);
      }
    }
    from = at;
  }
  function leave() {
    from = null;
  }

  const events = new AbortController();
  const { signal } = events;
  const options = { passive: true, signal };
  window.addEventListener("pointermove", move, options);
  // A finger that lands somewhere new does not drag the rings there.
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
