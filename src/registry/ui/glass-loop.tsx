"use client";

import { useEffect, useRef, type ReactNode } from "react";

// A loop of liquid glass that twists around itself in a white studio, splitting the light into
// colours. It tilts towards the cursor. Anything inside sits on top.
export function GlassLoop({ className = "h-96", children }: { className?: string; children?: ReactNode }) {
  const sceneRef = useRef<HTMLDivElement>(null);

  useEffect(() => mountLoop(sceneRef.current!), []);

  return (
    <div className={`relative isolate w-full overflow-hidden bg-[#ecebf4] ${className}`}>
      <div ref={sceneRef} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10" />
      {children}
    </div>
  );
}

const VERT = `attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`;

// Rays are followed in the loop's own space, where it lies still; "uTurn" takes them there.
const FRAG = `precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec3 uPlace; // where the loop sits on the page, and how large it is
uniform mat3 uTurn;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float melt(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.) / k;
  return min(a, b) - h * h * k * .25;
}

// Distance to the glass: a flat band bent into a ring, with three half twists, that swells and thins
// as it flows, and two drops that leave it and come back.
float glass(vec3 p) {
  float around = atan(p.y, p.x);
  float flow = sin(around * 2. - uTime * .5);
  vec2 q = vec2(length(p.xy) - .62 - .05 * sin(around * 3. + uTime * .37), p.z - .07 * sin(around * 2. + uTime * .29));
  float a = around * 1.5 + uTime * .22 + .25 * flow;
  float c = cos(a), s = sin(a);
  q = vec2(c * q.x + s * q.y, c * q.y - s * q.x);
  // Cut across, the band is an ellipse: no flat side meets a round one, so reflections stay smooth.
  vec2 size = vec2(.27 + .045 * flow, .088 + .024 * sin(around + uTime * .41));
  float k = length(q / size);
  float d = k * (k - 1.) / max(length(q / (size * size)), .001);
  float t = uTime * .33;
  vec3 one = vec3(cos(t) * .62, sin(t) * .62, .42 * sin(t * 1.7));
  vec3 two = vec3(cos(2.4 - t * .8) * .66, sin(2.4 - t * .8) * .66, .46 * cos(t * 1.3));
  d = melt(d, length(p - one) - .085, .16);
  return melt(d, length(p - two) - .06, .13);
}

vec3 facing(vec3 p) {
  vec2 e = vec2(.0025, -.0025);
  return normalize(e.xyy * glass(p + e.xyy) + e.yyx * glass(p + e.yyx) + e.yxy * glass(p + e.yxy) + e.xxx * glass(p + e.xxx));
}

float strip(float x, float at, float wide, float soft) { return smoothstep(wide + soft, wide, abs(x - at)); }

// The studio around the loop, by direction. Straight ahead is the pale wall. To the sides stand
// coloured lamps and black screens, which is what draws the edges of the glass.
vec3 studio(vec3 d) {
  float side = atan(d.x, -d.z), up = d.y;
  vec3 c = mix(vec3(.8, .8, .9), vec3(.96, .96, 1.), smoothstep(-.7, .6, up));
  c = mix(c, vec3(.16, .3, 1.), strip(side, -.95, .2, .35) * .95);
  c = mix(c, vec3(1., .22, .5), strip(side, .85, .16, .32) * .9);
  c = mix(c, vec3(1., .62, .16), strip(side, 1.35, .12, .25) * .9);
  c = mix(c, vec3(.1, .85, .95), strip(side, -1.6, .14, .28) * .85);
  c = mix(c, vec3(.03, .02, .1), strip(side, 2.05, .2, .22));
  c = mix(c, vec3(.03, .02, .12), strip(side, -2.2, .22, .22));
  c = mix(c, vec3(.1, .06, .28), smoothstep(-.62, -.86, up) * .9);
  // Straight up and down, where all sides meet, there is only the wall colour.
  c = mix(c, vec3(.93, .93, .98), smoothstep(.6, .85, up));
  // A long soft box overhead, and a window behind us.
  vec2 box = abs(d.xz) / max(up, .05);
  c += 1.6 * smoothstep(.85, .6, box.x) * smoothstep(.42, .24, box.y) * step(0., up);
  c += 1.5 * strip(abs(side), 2.75, .16, .05) * strip(up, .28, .26, .05);
  return c;
}

// The wall behind the loop, with the loop's soft shadow and the colours it throws.
vec3 wall(vec2 p) {
  vec3 c = mix(vec3(.875, .87, .935), vec3(.965, .965, .985), smoothstep(-.6, .5, p.y + .15 * p.x));
  vec2 o = (p - uPlace.xy) / uPlace.z;
  vec2 below = (o - vec2(.05, -.4)) / vec2(.62, .34);
  c -= vec3(.13, .15, .07) * exp(-dot(below, below) * 1.6);
  vec2 a = o - vec2(-.42 + .06 * sin(uTime * .3), -.34), b = o - vec2(.4, -.38 + .05 * sin(uTime * .24));
  c = mix(c, vec3(.5, .62, 1.), .34 * exp(-dot(a, a) * 9.));
  c = mix(c, vec3(1., .62, .7), .34 * exp(-dot(b, b) * 9.));
  return c;
}

// Lays the glass over the wall for one ray. Says whether there was any.
bool look(vec2 at, inout vec3 colour) {
  vec2 p = (at - uPlace.xy) / uPlace.z;

  vec3 eye = vec3(0., 0., 4.), ray = normalize(vec3(p, -2.2));
  // Only rays that pass near the loop are worth following.
  float mid = dot(-eye, ray), miss = dot(eye, eye) - mid * mid;
  if (miss > 1.1) return false;
  vec3 o = uTurn * eye, d = uTurn * ray;
  float half_ = sqrt(1.1 - miss), t = mid - half_, end = mid + half_, near = 1., gap = 1.;
  for (int i = 0; i < 64; i++) {
    gap = glass(o + d * t);
    near = min(near, gap / t);
    if (gap < .001 || t > end) break;
    t += gap * .75;
  }
  // How much of this pixel the glass covers, for a smooth outline.
  float pixel = 1. / (2.2 * uRes.y * uPlace.z);
  float cover = gap < .002 ? 1. : smoothstep(pixel * 2., 0., near);
  if (gap > .01 || cover <= 0.) return false;
  vec3 q = o + d * t, n = facing(q);
  float graze = pow(1. - clamp(dot(-d, n), 0., 1.), 5.);
  vec3 mirror = studio(reflect(d, n) * uTurn);
  float first = .04 + .96 * graze;

  // Follow the light through: into the glass, out of it, and once more if it meets it again.
  vec3 r = refract(d, n, 1. / 1.46), last = n, inside = r;
  float depth = 0.;
  for (int pass = 0; pass < 2; pass++) {
    q -= n * .006;
    float run = 0.;
    for (int i = 0; i < 32; i++) {
      float g = -glass(q + r * run);
      if (g < .0015) break;
      // Deep inside, the distance is only a guess: short steps, or the ray jumps out the far side.
      run += clamp(g * .7, .003, .035);
    }
    q += r * run;
    depth += run;
    n = -facing(q);
    last = n;
    inside = r;
    vec3 out_ = refract(r, n, 1.46);
    // Too shallow to leave: it bounces, and we take the light from where it is heading.
    r = dot(out_, out_) < .01 ? reflect(r, n) : out_;
    if (pass == 1) break;
    q += r * .02;
    float on = 0., g = 1.;
    for (int i = 0; i < 20; i++) {
      g = glass(q + r * on);
      if (g < .002 || on > 1.6) break;
      on += max(g * .85, .004);
    }
    if (g > .01) break;
    q += r * on;
    n = facing(q);
    r = refract(r, n, 1. / 1.46);
  }
  // Each colour leaves at its own angle.
  vec3 red = refract(inside, last, 1.4), blue = refract(inside, last, 1.53);
  if (dot(red, red) < .01) red = r;
  if (dot(blue, blue) < .01) blue = reflect(inside, last);
  vec3 through = vec3(studio(red * uTurn).r, studio(r * uTurn).g, studio(blue * uTurn).b);
  through *= exp(-depth * vec3(.5, .38, .12));

  // A film on the skin, like on a soap bubble, seen at an angle.
  vec3 film = .5 + .5 * cos(6.2832 * (graze * 1.6 + n.y * .35 + vec3(0., .33, .67)));
  vec3 glassy = mix(through, mirror, first);
  glassy += film * .22 * smoothstep(.02, .5, graze) * (1. - graze);
  // Bright lamps roll off instead of clipping.
  glassy = mix(glassy, 1. - exp(-glassy * 1.6), smoothstep(.75, 1.5, glassy));
  colour = mix(colour, glassy, cover);
  return true;
}

void main() {
  vec2 at = (gl_FragCoord.xy - .5 * uRes) / uRes.y;
  vec3 back = wall(at), colour = back;
  // Two rays wherever there is glass, against jagged colours inside it.
  if (look(at + vec2(.25, .15) / uRes.y, colour)) {
    vec3 again = back;
    look(at - vec2(.25, .15) / uRes.y, again);
    colour = (colour + again) * .5;
  }
  // A little noise, against bands on the wall.
  gl_FragColor = vec4(colour + (hash(gl_FragCoord.xy) - .5) / 128., 1.);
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
    throw new Error(gl.getProgramInfoLog(program) ?? "GlassLoop: shader failed");
  gl.useProgram(program);
  // One triangle that covers the screen.
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const at = (name: string) => gl.getUniformLocation(program, name);
  const [res, clock, place, turn] = ["uRes", "uTime", "uPlace", "uTurn"].map(at);

  return (time: number, x: number, y: number, scale: number, tiltX: number, tiltY: number) => {
    const { width, height } = gl.canvas;
    gl.viewport(0, 0, width, height);
    gl.uniform2f(res, width, height);
    gl.uniform1f(clock, time);
    gl.uniform3f(place, x, y, scale);
    // Turned about the upright axis, then nodded.
    const [a, b, c, d] = [Math.cos(tiltY), Math.sin(tiltY), Math.cos(tiltX), Math.sin(tiltX)];
    gl.uniformMatrix3fv(turn, false, [a, b * d, b * c, 0, c, -d, -b, a * d, a * c]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

function mountLoop(main: HTMLDivElement) {
  // Made here, not in the markup: a context that was given back cannot be used again.
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false });
  if (!gl) return; // the pale wall behind it stays
  main.appendChild(canvas);

  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let paint: ReturnType<typeof makePainter> | null = makePainter(gl);
  let time = 6,
    last = 0,
    raf = 0,
    visible = false;
  // Where the cursor pulls the loop, from -1 to 1 each way, and how far it has followed.
  const pull = { x: 0, y: 0, toX: 0, toY: 0 };

  function draw() {
    if (!canvas.width || !canvas.height) return;
    const aspect = canvas.width / canvas.height;
    // To the right on a wide page, above the middle on a tall one.
    const wide = aspect > 1.1;
    const scale = wide ? Math.min(1, aspect * 0.62) : aspect * 1.02;
    const tiltX = -0.5 + 0.22 * Math.sin(time * 0.21) - pull.y * 0.35;
    const tiltY = 0.55 * Math.sin(time * 0.17) + pull.x * 0.45;
    paint?.(time, wide ? aspect * 0.2 : 0, wide ? 0 : 0.14, scale, tiltX, tiltY);
  }
  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    const step = last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    time += step;
    const follow = 1 - Math.exp(-step * 3);
    pull.x += (pull.toX - pull.x) * follow;
    pull.y += (pull.toY - pull.y) * follow;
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
    // shortcut: caps the pixels so an integrated GPU keeps up; raise it if the glass looks soft.
    const ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(1500000 / (W * H || 1)));
    canvas.width = Math.round(W * ratio);
    canvas.height = Math.round(H * ratio);
    draw();
  }

  // Listens on the window, so the loop also answers under links and text.
  function move(event: PointerEvent) {
    if (event.pointerType === "touch") return;
    const rect = main.getBoundingClientRect();
    pull.toX = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1));
    pull.toY = Math.max(-1, Math.min(1, 1 - ((event.clientY - rect.top) / rect.height) * 2));
  }
  function leave() {
    pull.toX = 0;
    pull.toY = 0;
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
