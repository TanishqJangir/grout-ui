"use client";

import { useEffect, useRef, type ReactNode } from "react";

// A pane of ribbed glass with slow warm and cool light behind it. Every rib is a lens that flips its
// slice of the light, and the ribs bend around the cursor. Anything inside sits on top.
export function FlutedGlass({ className = "h-96", children }: { className?: string; children?: ReactNode }) {
  const sceneRef = useRef<HTMLDivElement>(null);

  useEffect(() => mountPane(sceneRef.current!), []);

  return (
    <div className={`relative isolate w-full overflow-hidden bg-[#07060f] ${className}`}>
      <div ref={sceneRef} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10" />
      {children}
    </div>
  );
}

const VERT = `attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`;

const FRAG = `precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec3 uCursor; // where it is, and how strongly it is felt

const float RIBS = 15.; // to the height of the page

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

vec3 warm(float v) {
  vec3 c = mix(vec3(.022, .016, .05), vec3(.3, .03, .34), smoothstep(0., .3, v));
  c = mix(c, vec3(.95, .1, .32), smoothstep(.2, .52, v));
  c = mix(c, vec3(1., .46, .12), smoothstep(.46, .76, v));
  return mix(c, vec3(1., .93, .78), smoothstep(.74, 1., v));
}

vec3 cool(float v) {
  vec3 c = mix(vec3(.022, .016, .05), vec3(.1, .06, .5), smoothstep(0., .3, v));
  c = mix(c, vec3(.1, .26, 1.), smoothstep(.2, .52, v));
  c = mix(c, vec3(.2, .76, 1.), smoothstep(.46, .78, v));
  return mix(c, vec3(.92, .99, 1.), smoothstep(.76, 1., v));
}

// A sheet of light: a bright crest that fades slowly below and quickly above.
float sheet(float h, float below, float above) { return h > 0. ? exp(-h * below) : exp(h * above); }

// The light behind the glass.
vec3 light(vec2 p) {
  float t = uTime;
  float one = -.17 + .17 * sin(p.x * 1.7 + t * .23) + .06 * sin(p.x * 3.9 - t * .31) - p.y;
  float two = -.3 + .2 * sin(p.x * 1.2 - t * .19 + 2.2) + .05 * sin(p.x * 4.6 + t * .27) - p.y;
  vec2 o = p - uCursor.xy;
  float near = uCursor.z * exp(-dot(o, o) * 9.);
  float a = min(1., sheet(one, 3.1, 13.) * (.8 + .2 * sin(p.x * 2.1 - t * .4)) + near * .2);
  float b = min(1., sheet(two, 3.6, 11.) * .68 + near * .16);
  // Warm on one side, cool on the other, and the border wanders.
  float side = smoothstep(-.55, .55, p.x + .35 * sin(t * .16) + p.y * .5);
  // Cream over cyan would turn grey. Held back at the border, the two meet in violet instead.
  float hold = 1. - .5 * 4. * side * (1. - side);
  a *= hold;
  b *= hold;
  vec3 front = mix(warm(a), cool(a), side), back = mix(cool(b), warm(b), side);
  return 1. - (1. - front) * (1. - back * .8);
}

// The glass at one point. "edge" says how close that is to a seam: 1 is on it.
vec3 pane(vec2 p, out float edge) {
  // The ribs sway a little, and part around the cursor like something soft.
  vec2 o = p - uCursor.xy;
  float x = p.x + .016 * sin(p.y * 3.1 + uTime * .35) + .009 * sin(p.y * 6.7 - uTime * .27 + p.x * 2.);
  x -= uCursor.z * o.x * .38 * exp(-dot(o, o) * 13.);
  float rib = x * RIBS, u = fract(rib) * 2. - 1.;

  // Across a rib the glass is round: the further from its middle, the harder it bends the light, so
  // each rib shows a wide slice of the scene, squeezed and flipped. Blue bends more than red.
  float bend = -(u * .1 + u * u * u * .085), lift = .02 * (1. - u * u);
  vec3 c = vec3(light(p + vec2(bend * .93, lift)).r, light(p + vec2(bend, lift)).g, light(p + vec2(bend * 1.08, lift)).b);

  // Where two ribs meet the light is lost. Just beside that the skin mirrors what is next to it.
  edge = abs(u);
  c *= 1. - .78 * smoothstep(.8, 1., edge);
  if (edge > .62) c += light(p + vec2(sign(u) * .3, .1)) * .34 * smoothstep(.62, .88, edge) * smoothstep(1., .9, edge);
  // A lamp in the room draws a thin line down every rib, brighter higher up.
  float lamp = exp(-pow((u + .46) / .07, 2.)) + .35 * exp(-pow((u - .58) / .05, 2.));
  float where_ = .35 + .65 * smoothstep(-.6, .6, p.y + .25 * sin(p.x * 1.6 + uTime * .2));
  c += vec3(.72, .78, 1.) * lamp * where_ * .13;
  c += c * lamp * .35;
  // The body of the glass, just visible where there is no light behind it.
  return c + vec3(.03, .032, .06) * (1. - u * u) * where_;
}

void main() {
  vec2 p = (gl_FragCoord.xy - .5 * uRes) / uRes.y;
  float edge, other;
  vec3 c = pane(p, edge);
  // Seams are sharp, so there, and only there, look twice more to either side.
  if (edge > .88) {
    vec2 aside = vec2(.33 / uRes.y, 0.);
    c = (c + pane(p - aside, other) + pane(p + aside, other)) / 3.;
  }
  // Fine grain in the glass, stronger in the light. It also hides bands in the dark.
  c += (hash(gl_FragCoord.xy) - .5) * (.012 + .035 * dot(c, vec3(.33)));
  gl_FragColor = vec4(c, 1.);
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
    throw new Error(gl.getProgramInfoLog(program) ?? "FlutedGlass: shader failed");
  gl.useProgram(program);
  // One triangle that covers the screen.
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const at = (name: string) => gl.getUniformLocation(program, name);
  const [res, clock, cursor] = ["uRes", "uTime", "uCursor"].map(at);

  return (time: number, x: number, y: number, felt: number) => {
    const { width, height } = gl.canvas;
    gl.viewport(0, 0, width, height);
    gl.uniform2f(res, width, height);
    gl.uniform1f(clock, time);
    gl.uniform3f(cursor, x, y, felt);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

function mountPane(main: HTMLDivElement) {
  // Made here, not in the markup: a context that was given back cannot be used again.
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false });
  if (!gl) return; // the dark background stays
  main.appendChild(canvas);

  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let paint: ReturnType<typeof makePainter> | null = makePainter(gl);
  let time = 6,
    last = 0,
    raf = 0,
    visible = false;
  // Where the light at the cursor is, in heights of the scene from its middle, and where it is going.
  const spot = { x: 0, y: 0, felt: 0, toX: 0, toY: 0, toFelt: 0 };

  function draw() {
    if (!canvas.width || !canvas.height) return;
    paint?.(time, spot.x, spot.y, spot.felt);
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
    const ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2200000 / (W * H || 1)));
    canvas.width = Math.round(W * ratio);
    canvas.height = Math.round(H * ratio);
    draw();
  }

  // Listens on the window, so the glass also answers under links and text.
  function move(event: PointerEvent) {
    if (event.pointerType === "touch") return;
    const rect = main.getBoundingClientRect();
    if (!rect.height) return;
    spot.toX = (event.clientX - rect.left - rect.width / 2) / rect.height;
    spot.toY = (rect.height / 2 - (event.clientY - rect.top)) / rect.height;
    // The first time, it starts where the cursor is.
    if (spot.felt < 0.01) {
      spot.x = spot.toX;
      spot.y = spot.toY;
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
