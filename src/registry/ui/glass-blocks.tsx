"use client";

import { useEffect, useRef, type ReactNode } from "react";

// A sunset over a bay, seen through a wall of thick glass blocks that scramble it. The blocks around the
// cursor turn clear and show the view; without a cursor they follow a small boat. Anything inside sits on top.
export function GlassBlocks({ className = "h-96", children }: { className?: string; children?: ReactNode }) {
  const sceneRef = useRef<HTMLDivElement>(null);

  useEffect(() => mountWall(sceneRef.current!), []);

  return (
    <div className={`relative isolate w-full overflow-hidden bg-[#0c0b26] ${className}`}>
      <div ref={sceneRef} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10" />
      {children}
    </div>
  );
}

const { ceil, exp, hypot, max, min, round, sin, sqrt } = Math;

const ROWS = 9; // blocks to the height of the scene
const HORIZON = -0.17; // in heights of the scene from its middle

const VERT = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uBoat; // how far across the boat is
uniform highp sampler2D uClear; // how clear each block is
out vec4 colour;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f *= f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}

const float SOFT = .0016;
float sunX() { return .16 * uRes.x / uRes.y; }

// "up" is the height above the horizon.
vec3 sky(float x, float up) {
  vec3 c = mix(vec3(1., .66, .27), vec3(.96, .3, .27), smoothstep(0., .17, up));
  c = mix(c, vec3(.42, .13, .42), smoothstep(.12, .36, up));
  c = mix(c, vec3(.05, .045, .17), smoothstep(.28, .62, up));
  vec2 o = vec2(x - sunX(), up - .1);
  float d = length(o);
  // Long clouds, lit from below.
  float cloud = noise(vec2(x * 2.2 + uTime * .012, up * 17.)) * .65 + noise(vec2(x * 6. - uTime * .01, up * 40.)) * .35;
  c = mix(c, mix(vec3(1., .5, .3), vec3(.5, .13, .36), smoothstep(.05, .34, up)), smoothstep(.52, .78, cloud) * smoothstep(.03, .1, up) * smoothstep(.46, .26, up) * .8);
  c += vec3(1., .42, .12) * exp(-d * 9.) * .75;
  return mix(c, vec3(1., .95, .74), smoothstep(.0835, .0805, d));
}

// The line from a to b: above 0 on its left side.
float side(vec2 p, vec2 a, vec2 b) {
  vec2 e = normalize(b - a);
  return e.x * (p.y - a.y) - e.y * (p.x - a.x);
}
float sail(vec2 p, vec2 a, vec2 b, vec2 c) { return smoothstep(-SOFT, SOFT, min(side(p, a, b), min(side(p, b, c), side(p, c, a)))); }

// The boat, from the middle of its waterline.
void boat(inout vec3 c, vec2 p) {
  p /= 1.45;
  float lean = .05 * sin(uTime * .8);
  p = mat2(cos(lean), sin(lean), -sin(lean), cos(lean)) * p;
  c = mix(c, mix(vec3(1., .93, .82), vec3(.98, .7, .56), smoothstep(.0, .06, p.x)), sail(p, vec2(.004, .026), vec2(.062, .03), vec2(.004, .165)));
  c = mix(c, vec3(.93, .36, .27), sail(p, vec2(-.052, .028), vec2(-.004, .026), vec2(-.004, .14)));
  float hull = min(min(p.y + .004, .02 - p.y), .064 + p.y * .7 - abs(p.x));
  c = mix(c, vec3(.13, .05, .14), max(smoothstep(-SOFT, SOFT, hull), smoothstep(SOFT, 0., abs(p.x) - .0008) * step(0., p.y) * step(p.y, .17)));
}

vec3 air(vec2 p) {
  float up = p.y - (${HORIZON});
  vec3 c = sky(p.x, up);
  float far = .035 + .02 * sin(p.x * 3.1 + 1.) + .012 * sin(p.x * 7.3) + .006 * sin(p.x * 19.);
  c = mix(c, vec3(.62, .2, .36), smoothstep(-SOFT, SOFT, far - up) * .85);
  float close = -.03 + .085 * smoothstep(.25, 1.1, abs(p.x - .1)) + .022 * sin(p.x * 5.3 + 2.) + .006 * sin(p.x * 23.);
  return mix(c, vec3(.25, .08, .28), smoothstep(-SOFT, SOFT, close - up));
}

// Everything behind the wall.
vec3 view(vec2 p) {
  p.y = max(p.y, -.62);
  float down = ${HORIZON} - p.y;
  vec3 c;
  if (down < 0.) c = air(p);
  else {
    // The sea mirrors the sky, broken by waves that grow towards us.
    float deep = 1. / (down + .025);
    float calm = smoothstep(.0, .13, down); // far off, the waves are too small to see
    float wave = (noise(vec2(p.x * deep * .55, deep * 2.6 + uTime * .5)) - .5) * calm;
    c = air(vec2(p.x + wave * .05, ${HORIZON} + down * .9 + wave * down * .5)) * vec3(.72, .6, .85);
    c = mix(c, vec3(.1, .1, .36), smoothstep(-.12, .3, down) * .8);
    // The road of light under the sun.
    float road = exp(-pow((p.x - sunX()) / (.05 + down * .32), 2.));
    float spark = noise(vec2(p.x * deep * 1.3 + 9., deep * 4.5 - uTime * .8));
    c += vec3(1., .62, .26) * road * mix(.45, .12 + 1.1 * smoothstep(.42, .8, spark), calm);
    vec3 mirrored = c;
    boat(mirrored, vec2(p.x - uBoat + wave * .03, (down - .05) * 1.2));
    c = mix(c, mirrored * vec3(.6, .5, .66), .55 * smoothstep(.05, .06, down));
  }
  boat(c, p - vec2(uBoat, ${HORIZON} - .05));
  return c;
}

float clearness(ivec2 block) { return texelFetch(uClear, clamp(block, ivec2(0), textureSize(uClear, 0) - 1), 0).r; }

void main() {
  vec2 p = (gl_FragCoord.xy - .5 * uRes) / uRes.y;
  vec2 at = p * ${ROWS}. + vec2(textureSize(uClear, 0)) * .5;
  ivec2 block = ivec2(floor(at));
  vec2 u = fract(at) * 2. - 1.; // -1 to 1 across the block
  float px = ${ROWS * 2}. / uRes.y;
  float clear = clearness(block), thick = 1. - clear;

  // Distance to the rounded edge of the block: 0 on it, negative inside.
  vec2 q = abs(u) - .77;
  float edge = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .2;
  float rim = smoothstep(-.3, 0., edge);

  // Poured glass is never flat, and no two blocks are the same: each shows the view small, flipped and wavy.
  float own = hash(vec2(block));
  vec2 wave = .02 * vec2(sin(u.y * 5. + u.x * 2. + own * 40.), sin(u.x * 4.4 - u.y * 1.6 + own * 70.));
  vec2 bend = (wave - u * (.12 + .05 * dot(u, u))) * thick - u * rim * rim * (.006 + .1 * thick);
  vec2 from = p + bend;
  vec3 c = vec3(view(from - bend * .08).r, view(from).g, view(from + bend * .08).b);
  c *= mix(1., .74 + .2 * own, thick);

  // The thick side walls: dark, with one thin line that catches the light from above.
  vec2 out_ = normalize(u + .0001);
  c *= 1. - rim * (.05 + .43 * thick);
  float line = exp(-pow((edge + .07) / .03, 2.));
  c += (c * .8 + vec3(.16, .13, .22)) * line * (.2 + .8 * smoothstep(-.2, 1., dot(out_, normalize(vec2(-.5, .85))))) * (.3 + .7 * thick);
  // The room on our side, mirrored softly across the upper left of the face.
  c += vec3(.5, .45, .7) * .09 * smoothstep(.1, 1.5, u.y - u.x + .12 * sin(u.x * 5. + own * 20.)) * (1. - rim) * thick;

  // The joints between the blocks.
  vec3 joint = mix(vec3(.02, .015, .05), c * .55, clear);
  c = mix(c, joint, smoothstep(-px, px, edge));
  // Fine grain. It also hides bands in the dark.
  c += (hash(gl_FragCoord.xy) - .5) * .018;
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
    throw new Error(gl.getProgramInfoLog(program) ?? "GlassBlocks: shader failed");
  gl.useProgram(program);
  gl.bindVertexArray(gl.createVertexArray());
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  const [res, clock, boat] = ["uRes", "uTime", "uBoat"].map((name) => gl.getUniformLocation(program, name));

  return (time: number, boatX: number, clear: Float32Array, columns: number) => {
    const { width, height } = gl.canvas;
    gl.viewport(0, 0, width, height);
    gl.uniform2f(res, width, height);
    gl.uniform1f(clock, time);
    gl.uniform1f(boat, boatX);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, columns, ROWS, 0, gl.RED, gl.FLOAT, clear);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

function mountWall(main: HTMLDivElement) {
  // Made here, not in the markup: a context that was given back cannot be used again.
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
  if (!gl) return; // the dark background stays
  main.appendChild(canvas);

  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let paint: ReturnType<typeof makePainter> | null = makePainter(gl);
  let time = 4,
    last = 0,
    raf = 0,
    visible = false;
  let cursor: { x: number; y: number } | null = null; // in heights of the scene from its middle
  // How clear each block is, row by row from the bottom.
  let columns = 1,
    clear = new Float32Array(ROWS);
  const boatAt = () => (main.clientWidth / max(1, main.clientHeight)) * 0.34 * sin(time * 0.09 - 0.9);

  function live(step: number) {
    const spot = cursor ?? { x: boatAt(), y: HORIZON + 0.02 };
    for (let i = 0; i < clear.length; i++) {
      const x = (i % columns) + 0.5 - columns / 2,
        y = (i - (i % columns)) / columns + 0.5 - ROWS / 2;
      const goal = max(0, min(1, 3.1 - hypot(x - spot.x * ROWS, y - spot.y * ROWS)));
      // Quick to clear, slow to cloud over, and each block in its own time.
      const pace = goal > clear[i] ? 9 : 0.9 + 1.4 * ((i * 0.618) % 1);
      clear[i] += (goal - clear[i]) * (1 - exp(-pace * step));
    }
  }
  function draw() {
    if (canvas.width && canvas.height) paint?.(time, boatAt(), clear, columns);
  }
  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    const step = last ? min(0.1, (now - last) / 1000) : 0;
    last = now;
    time += step;
    live(step);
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
    const wide = max(1, ceil((W / max(1, H)) * ROWS));
    if (wide !== columns) {
      columns = wide;
      clear = new Float32Array(wide * ROWS);
      live(9); // long enough to settle, so a still picture shows the boat too
    }
    draw();
  }

  // Listens on the window, so the wall also answers under links and text.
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
