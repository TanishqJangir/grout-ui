"use client";

import { useEffect, useRef, type ReactNode } from "react";

// Clear drops of liquid glass that drift, stretch and melt into each other, bending the light behind
// them. A small one follows the cursor. Made to sit behind a whole website: your page goes inside it.
export function GlassDrops({
  tint = "#6a5cff",
  className = "min-h-dvh",
  children,
}: {
  tint?: string;
  className?: string;
  children?: ReactNode;
}) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const dropsRef = useRef<ReturnType<typeof mountDrops>>(undefined);

  useEffect(() => {
    const drops = mountDrops(sceneRef.current!);
    dropsRef.current = drops;
    return () => drops?.stop();
  }, []);
  useEffect(() => dropsRef.current?.recolour(tint), [tint]);

  // light-dark() follows the page's color-scheme. The glass is mixed from this same background.
  return (
    <div
      style={{ backgroundColor: "light-dark(#f5f7fb, #07090f)", color: "light-dark(#10131c, #f2f4fa)" }}
      className={`relative isolate w-full overflow-clip ${className}`}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        {/* Stays in the window while a long page scrolls over it, so it never needs more pixels than that. */}
        <div ref={sceneRef} className="sticky top-0 h-full max-h-dvh" />
      </div>
      {children}
    </div>
  );
}

// Where each drop drifts around, from -1 to 1 across and up the window, and how large it is. The
// middle is left mostly free. The last two follow the cursor.
const HOMES = [
  [-0.86, 0.62, 0.27],
  [-0.62, 0.86, 0.15],
  [0.72, 0.6, 0.25],
  [0.95, 0.12, 0.17],
  [0.6, -0.72, 0.3],
  [0.22, -0.9, 0.15],
  [-0.78, -0.76, 0.21],
  [-0.98, -0.2, 0.12],
];
const COUNT = HOMES.length + 2;

const VERT = `attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`;

const FRAG = `precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec3 uBase;
uniform vec3 uTint;
uniform vec3 uDrops[${COUNT}]; // x, y and size, in heights of the scene from its middle

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

// Distance to the edge of the glass, negative inside. Drops that come close pull together and join.
float glass(vec2 p) {
  p += .012 * sin(p.yx * vec2(9., 8.) + uTime * vec2(.5, -.4));
  float d = 1.;
  for (int i = 0; i < ${COUNT}; i++) {
    float one = length(p - uDrops[i].xy) - uDrops[i].z;
    float h = max(.17 - abs(d - one), 0.) / .17;
    d = min(d, one) - h * h * h * .17 / 6.;
  }
  return d;
}

// The light on the wall behind the glass, from 0 to 1 for the tint (x) and for its neighbour (y).
vec2 wall(vec2 p) {
  float t = uTime * .12;
  p += .16 * sin(p.yx * 2.6 + vec2(t, -t * 1.3));
  float one = .5 + .5 * sin(p.x * 3.1 + p.y * 4.3 + t);
  float two = .5 + .5 * sin(p.x * 4.4 - p.y * 2.7 - t * 1.2 + 2.);
  return vec2(one * one, two * two);
}

vec3 page(vec2 light, vec3 other, float dark, float much) {
  vec3 day = uBase - ((1. - uTint) * light.x + (1. - other) * light.y) * .2 * much;
  vec3 night = uBase + (uTint * light.x + other * light.y) * .16 * much;
  return mix(day, night, dark);
}

void main() {
  vec2 p = (gl_FragCoord.xy - .5 * uRes) / uRes.y;
  float dark = 1. - smoothstep(.3, .6, dot(uBase, vec3(.3, .59, .11)));
  // A neighbour of the tint, for a second colour of light.
  vec3 other = mix(uTint, uTint.brg, .6);

  float d = glass(p);
  vec3 c = page(wall(p), other, dark, .4);
  // The glass throws a soft shadow down and to the right, with gathered light in the middle of it.
  float fall = glass(p + vec2(-.025, .045));
  float shade = smoothstep(.05, -.06, fall);
  c = mix(c, c * mix(vec3(.9), vec3(.55), dark), shade * .8);
  c += uTint * mix(.0, .1, dark) * smoothstep(-.02, -.16, fall);

  float edge = smoothstep(.75, -.75, d * uRes.y);
  if (edge > 0.) {
    vec2 e = vec2(.003, 0.);
    vec2 away = vec2(glass(p + e.xy) - d, glass(p + e.yx) - d) / e.x;
    // The drop is round at its rim and nearly flat inside, so it bends light most near the rim.
    float rim = 1. - clamp(-d / .15, 0., 1.);
    float bend = rim * rim * rim;
    vec2 wave = .012 * sin(p.yx * vec2(13., 11.) + uTime * vec2(.4, -.5));
    // Red, green and blue bend by different amounts and part into fringes.
    vec2 push = -away * bend * .62 + wave - p * .06;
    vec3 seen = vec3(
      page(wall(p + push * .84), other, dark, 1.).r,
      page(wall(p + push), other, dark, 1.).g,
      page(wall(p + push * 1.16), other, dark, 1.).b);

    float lamp = dot(away, normalize(vec2(-.55, .83)));
    float thin = exp(-pow((rim - .9) / .055, 2.)); // a bright line just inside the rim
    float wide = smoothstep(.35, .95, rim);
    float under = smoothstep(.1, 1., -lamp), over = smoothstep(.2, 1., lamp);
    vec3 hue = mix(uTint, other, .5 + .5 * away.x);

    vec3 day = seen - (1. - hue) * (.34 * bend * (.35 + .65 * under) + .015);
    day = mix(day, vec3(1.), .9 * thin * (over + .7 * under) + .3 * wide * over);
    vec3 night = seen + hue * (.34 * bend * (.3 + .7 * under) + .02);
    night += mix(hue, vec3(1.), .6) * (.5 * thin * (over + .5 * under) + .07 * wide * over);
    c = mix(c, mix(day, night, dark), edge);
  }
  // Whatever the tint, text stays readable: a dark page never gets too bright, nor a light one too dark.
  float bright = dot(pow(max(c, 0.), vec3(2.2)), vec3(.2126, .7152, .0722));
  c *= mix(1., min(1., pow(.14 / max(bright, .001), .4545)), dark);
  c = mix(c, vec3(1.), .6 * smoothstep(.42, .05, bright) * (1. - dark));
  // A little noise, against bands in the soft shades.
  gl_FragColor = vec4(c + (hash(gl_FragCoord.xy) - .5) / 160., 1.);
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
    throw new Error(gl.getProgramInfoLog(program) ?? "GlassDrops: shader failed");
  gl.useProgram(program);
  // One triangle that covers the screen.
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const at = (name: string) => gl.getUniformLocation(program, name);
  const [res, clock, base, tint, spots] = ["uRes", "uTime", "uBase", "uTint", "uDrops"].map(at);

  return (time: number, colours: { base: number[]; tint: number[] }, drops: Float32Array) => {
    const { width, height } = gl.canvas;
    gl.viewport(0, 0, width, height);
    gl.uniform2f(res, width, height);
    gl.uniform1f(clock, time);
    gl.uniform3fv(base, colours.base);
    gl.uniform3fv(tint, colours.tint);
    gl.uniform3fv(spots, drops);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

// Any CSS colour as red, green and blue from 0 to 1.
function readColour(css: string) {
  const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  pen.fillStyle = css;
  pen.fillRect(0, 0, 1, 1);
  return [...pen.getImageData(0, 0, 1, 1).data.slice(0, 3)].map((part) => part / 255);
}

function mountDrops(main: HTMLDivElement) {
  // Made here, not in the markup: a context that was given back cannot be used again.
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false });
  if (!gl) return; // the plain background stays
  main.appendChild(canvas);

  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let paint: ReturnType<typeof makePainter> | null = makePainter(gl);
  let time = 20,
    last = 0,
    raf = 0,
    visible = false;
  const colours = { base: [0, 0, 0], tint: [0, 0, 0] };
  const drops = new Float32Array(COUNT * 3);
  // The drop at the cursor, where it is going, and how much of it is there. A second one trails it.
  const spot = { x: 0, y: 0, tailX: 0, tailY: 0, size: 0, toX: 0, toY: 0, toSize: 0 };

  function place() {
    const half = canvas.width / canvas.height / 2;
    // Narrow pages get smaller drops.
    const scale = Math.min(1, 0.45 + half * 0.7);
    HOMES.forEach(([x, y, size], i) => {
      const t = time * (0.1 + 0.013 * i) + i * 2.4;
      drops.set([x * half + 0.13 * scale * Math.sin(t), y * 0.5 + 0.1 * scale * Math.cos(t * 1.3), size * scale], i * 3);
    });
    // A drop of no size is put far away, so it does not pull at the others.
    const gone = spot.size < 0.01 ? 9 : 0;
    drops.set([spot.x + gone, spot.y, 0.085 * spot.size], HOMES.length * 3);
    drops.set([spot.tailX + gone, spot.tailY, 0.05 * spot.size], HOMES.length * 3 + 3);
  }
  function draw() {
    if (!canvas.width || !canvas.height) return;
    place();
    paint?.(time, colours, drops);
  }
  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    const step = last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    time += step;
    const follow = 1 - Math.exp(-step * 6),
      trail = 1 - Math.exp(-step * 2.6);
    spot.x += (spot.toX - spot.x) * follow;
    spot.y += (spot.toY - spot.y) * follow;
    spot.tailX += (spot.x - spot.tailX) * trail;
    spot.tailY += (spot.y - spot.tailY) * trail;
    spot.size += (spot.toSize - spot.size) * trail;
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
    // shortcut: caps the pixels, to leave the GPU to your page; raise it if the rims look soft.
    const ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(1800000 / (W * H || 1)));
    canvas.width = Math.round(W * ratio);
    canvas.height = Math.round(H * ratio);
    draw();
  }

  // Listens on the window, so the drop also follows under links and text.
  function move(event: PointerEvent) {
    if (event.pointerType === "touch") return;
    const rect = main.getBoundingClientRect();
    if (!rect.height) return;
    spot.toX = (event.clientX - rect.left - rect.width / 2) / rect.height;
    spot.toY = (rect.height / 2 - (event.clientY - rect.top)) / rect.height;
    // The first time, it starts where the cursor is.
    if (spot.size < 0.01) {
      spot.x = spot.tailX = spot.toX;
      spot.y = spot.tailY = spot.toY;
    }
    const inside = Math.abs(spot.toY) < 0.55 && Math.abs(spot.toX) < rect.width / rect.height / 2 + 0.05;
    spot.toSize = inside ? 1 : 0;
  }
  function leave() {
    spot.toSize = 0;
  }
  function rebase() {
    colours.base = readColour(getComputedStyle(main.parentElement!.parentElement!).backgroundColor);
    draw();
  }

  const events = new AbortController();
  const { signal } = events;
  const options = { passive: true, signal };
  window.addEventListener("pointermove", move, options);
  document.documentElement.addEventListener("pointerleave", leave, options);
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", rebase, options);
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
  // Theme switches set one of these on <html>.
  const theme = new MutationObserver(rebase);
  theme.observe(document.documentElement, { attributeFilter: ["class", "style", "data-theme"] });
  rebase();
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    play();
  });
  seen.observe(main);
  const resized = new ResizeObserver(size);
  resized.observe(main);

  function recolour(tint: string) {
    colours.tint = readColour(tint);
    draw();
  }
  const stop = () => {
    cancelAnimationFrame(raf);
    events.abort();
    seen.disconnect();
    theme.disconnect();
    resized.disconnect();
    // Browsers allow only a few contexts at once: hand this one back.
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    canvas.remove();
  };
  return { recolour, stop };
}
