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

// How much light a surface mirrors; the rest goes through. "eta" is the glass ahead over the glass
// behind. It climbs smoothly to all of it, so colours never break where light can no longer leave.
float mirrored(float c, float eta) {
  float g = eta * eta - 1. + c * c;
  if (g <= 0.) return 1.;
  g = sqrt(g);
  float a = (g - c) / (g + c), b = (c * (g + c) - 1.) / (c * (g - c) + 1.);
  return min(1., .5 * a * a * (1. + b * b));
}

float glow(float x, float at, float wide) { x = (x - at) / wide; return exp(-x * x); }

// The studio around the loop, by direction. Straight ahead is the wall, "c". To the sides the light
// runs through soft colours into the dark, which is what draws the glass.
vec3 studio(vec3 d, vec3 c) {
  float side = atan(d.x, -d.z), up = d.y;
  // Straight up and down all sides meet, so the colours fade out there.
  float level = smoothstep(.98, .6, abs(up));
  side += up * .35;
  c = mix(c, vec3(.62, .72, 1.), .55 * glow(side, -.55, .3) * level);
  c = mix(c, vec3(1., .74, .84), .55 * glow(side, .55, .3) * level);
  c = mix(c, vec3(.1, .24, 1.), .96 * glow(side, -1.12, .3) * level);
  c = mix(c, vec3(.36, .1, .86), .9 * glow(side, -1.62, .26) * level);
  c = mix(c, vec3(1., .16, .5), .94 * glow(side, 1.08, .26) * level);
  c = mix(c, vec3(1., .52, .14), .94 * glow(side, 1.5, .24) * level);
  c = mix(c, vec3(.05, .03, .2), .9 * glow(abs(side), 2.12, .24) * level);
  c = mix(c, vec3(.05, .72, .95), .75 * glow(side, -.86, .1) * glow(up, -.35, .4));
  return c;
}

// What the outside of the glass mirrors: the studio, and two long soft lamps behind us.
vec3 lamps(vec3 d) {
  float front = smoothstep(-.1, .5, d.z);
  vec2 q = d.xy + vec2(.3 * d.y, 0.);
  float one = smoothstep(.17, .05, abs(q.x + .42)) * smoothstep(.95, .3, abs(d.y - .1));
  float two = smoothstep(.07, .02, abs(q.x - .62)) * smoothstep(.8, .2, abs(d.y));
  float top = smoothstep(.62, .9, d.y);
  return studio(d, vec3(.95, .95, 1.)) + front * (one * 9. + two * 6.) + top * 3.;
}

// The wall behind the loop, with the loop's soft shadow and the light that falls through it.
vec3 wall(vec2 p) {
  vec3 c = mix(vec3(.885, .88, .95), vec3(.975, .972, .992), smoothstep(-.6, .5, p.y + .15 * p.x));
  vec2 o = (p - uPlace.xy) / uPlace.z;
  vec2 a = o - vec2(-.5 + .06 * sin(uTime * .3), -.3), b = o - vec2(.52, -.32 + .05 * sin(uTime * .24)), e = o - vec2(.1, .5);
  c = mix(c, vec3(.52, .62, 1.), .36 * exp(-dot(a, a) * 4.));
  c = mix(c, vec3(1., .6, .72), .34 * exp(-dot(b, b) * 4.));
  c = mix(c, vec3(1., .84, .72), .3 * exp(-dot(e, e) * 5.));
  // The shadow is a ring too, a little lower, with a bright thread of gathered light inside it.
  vec2 q = o - vec2(.02, -.1);
  float r = length(q * vec2(1., 1.12)), low = smoothstep(.2, -.35, q.y);
  c -= vec3(.13, .14, .06) * glow(r, .37, .11) * low;
  float turn = atan(q.y, q.x);
  float thread = r - .39 - .03 * sin(turn * 3. + uTime * .3) - .014 * sin(turn * 5. - uTime * .23);
  c += vec3(.2, .17, .15) * (glow(thread, 0., .01) + .5 * glow(thread, .025, .025)) * low * (.6 + .4 * sin(turn * 4. + uTime * .2));
  return c;
}

// Light leaving the glass for good: six colours, each bent a little more than the last.
vec3 leave(vec3 r, vec3 n, vec2 at) {
  float c = -dot(r, n);
  // The wall as seen through the glass: shifted by how far the light was bent.
  vec3 on = refract(r, n, 1.46) * uTurn;
  vec3 behind = wall(at + on.xy / max(-on.z, .35) * .3 * uPlace.z) * 1.03;
  vec3 back = studio(reflect(r, n) * uTurn, behind), sum = vec3(0.), whole = vec3(0.);
  for (int i = 0; i < 6; i++) {
    float x = float(i) / 5., eta = 1.4 + .15 * x;
    vec3 share = max(vec3(0.), 1. - abs(x - vec3(.1, .5, .9)) / .5), out_ = refract(r, n, eta);
    sum += share * mix(studio(out_ * uTurn, behind), back, mirrored(c, 1. / eta));
    whole += share;
  }
  return sum / whole;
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
  float c = clamp(-dot(d, n), 0., 1.), first = mirrored(c, 1.46);

  // Follow the light: into the glass, out of it, and once more if it meets the loop again. At every
  // surface the mirrored part is counted and the rest goes on.
  vec3 r = refract(d, n, 1. / 1.46), glassy = first * lamps(reflect(d, n) * uTurn);
  float left = 1. - first, depth = 0.;
  vec3 pale = colour;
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
    vec3 clear = exp(-depth * vec3(.3, .22, .05));
    float back = mirrored(-dot(r, n), 1. / 1.46), on = 0., g = 1.;
    vec3 out_ = refract(r, n, 1.46);
    if (pass == 0 && back < .99) {
      vec3 from = q + out_ * .02;
      for (int i = 0; i < 20; i++) {
        g = glass(from + out_ * on);
        if (g < .002 || on > 1.6) break;
        on += max(g * .85, .004);
      }
      q = from + out_ * on;
    }
    if (g > .01) {
      glassy += left * clear * leave(r, n, at);
      break;
    }
    glassy += left * back * clear * studio(reflect(r, n) * uTurn, pale);
    left *= 1. - back;
    n = facing(q);
    float again = mirrored(clamp(-dot(out_, n), 0., 1.), 1.46);
    glassy += left * again * clear * studio(reflect(out_, n) * uTurn, pale);
    left *= 1. - again;
    r = refract(out_, n, 1. / 1.46);
  }

  // A thin film on the skin, like on a soap bubble, strongest at an angle.
  float slant = 1. - c;
  vec3 film = cos(6.2832 * (slant * 1.3 + n.y * .3 + vec3(0., .33, .67)));
  glassy += film * .09 * smoothstep(.15, .8, slant) * smoothstep(1., .85, slant);
  // Bright lamps roll off instead of clipping.
  vec3 over = max(glassy - .8, 0.);
  glassy = min(glassy, .8) + .2 * (1. - exp(-over * 4.));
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
