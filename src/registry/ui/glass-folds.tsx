"use client";

import { useEffect, useRef, type ReactNode } from "react";

// Folds of dark liquid glass that slowly turn over and catch a silver and blue light, with thin
// rainbow edges where they crease. Anything inside it sits on top.
export function GlassFolds({ className = "h-96", children }: { className?: string; children?: ReactNode }) {
  const sceneRef = useRef<HTMLDivElement>(null);

  useEffect(() => mountGlass(sceneRef.current!), []);

  return (
    <div className={`relative isolate w-full overflow-hidden bg-black ${className}`}>
      <div ref={sceneRef} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10" />
      {children}
    </div>
  );
}

const VERT = `attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`;

const FRAG = `precision highp float;
uniform vec2 uRes;
uniform float uTime;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
// Smooth noise, from -1 to 1.
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y) * 2. - 1.;
}

// A fold: a long gentle stretch, then a sudden snap back. The nearer k is to 1, the harder the crease.
float snap(float x, float k) { return atan(k * sin(x), 1. - k * cos(x)); }
// How squeezed the glass is there: 0 along the stretch, high in the crease.
float pinch(float x, float k) {
  float c = cos(x);
  return clamp(k * (c - k) / (1. - 2. * k * c + k * k) * .5, 0., 1.);
}

// How thick the glass is at a point, for one colour of light. ray is how far that colour
// strays from the middle one; it only shows in the creases.
float glass(vec2 p, float ray) {
  float t = uTime;
  // Ribbons stand tall and lean a little to the right.
  vec2 q = vec2(p.x - p.y * .25, p.y + p.x * .25);
  q.x += .05 * sin(q.y * 3.7 + t * .23) + .02 * sin(q.y * 7.1 - t * .31 + q.x * 3.);

  // Upright creases, then a second set that hooks and cuts across them.
  float k = .82 + .115 * sin(q.y * 2.7 + q.x * 1.9 + t * .21);
  float x = q.x * 8. + 1.4 * sin(q.y * 2.1 + t * .27) + t * .12;
  float tight = pinch(x, k);
  float bend = 1. + ray * (.008 + .04 * tight);
  q += bend * vec2(.2 * snap(x, k), .07 * snap(x + .5, k));
  k = .66 + .26 * sin(q.x * 4.1 - q.y * 2.1 - t * .17);
  x = q.y * 4.4 - q.x * 2. + sin(q.x * 3.7 - t * .22) - t * .1;
  float across = pinch(x, k);
  q += (1. + ray * (.008 + .04 * across)) * vec2(.05, .24) * snap(x, k);
  tight = min(1., tight + .6 * across);

  // The ribbons, and a fine grain that a crease squeezes into bundles of hairlines.
  return noise(q * vec2(17., 1.1) + vec2(t * .05, -t * .11))
    + mix(.06, .75, tight) * noise(q * vec2(34., 1.6) + vec2(7. - t * .09, 3.));
}

// From no light to full light: black, navy, steel, silver, sky, azure, deep blue.
vec3 tint(float v) {
  vec3 c = mix(vec3(0.), vec3(0., .02, .1), smoothstep(.06, .16, v));
  c = mix(c, vec3(.09, .25, .4), smoothstep(.12, .3, v));
  c = mix(c, vec3(.36, .5, .64), smoothstep(.26, .4, v));
  c = mix(c, vec3(.72, .79, .87), smoothstep(.38, .52, v));
  c = mix(c, vec3(.42, .71, .9), smoothstep(.53, .62, v));
  c = mix(c, vec3(.05, .52, .86), smoothstep(.6, .7, v));
  c = mix(c, vec3(.01, .27, .55), smoothstep(.7, .82, v));
  return mix(c, vec3(.008, .07, .26), smoothstep(.82, 1., v));
}

void main() {
  float t = uTime;
  vec2 at = (gl_FragCoord.xy - .5 * uRes) / uRes.y;
  // Where there is glass at all, and how much light each part of it catches. The light swells and
  // fades faster than the glass moves, and carries a ribbon from steel to silver to blue.
  float cover = .3 * noise(at * vec2(1.9, 1.2) + vec2(t * .1, 40. - t * .07)) - .16;
  float light = .6 + .42 * noise(at * vec2(2.1, 1.) + vec2(9. - t * .13, t * .21)) + .24 * sin(t * .8 + at.x * 1.7 + at.y);
  light = max(light, .14);

  vec3 sum = vec3(0.), weight = vec3(0.);
  // Each sample is one ray of light, from red through blue to green. In a crease they part into thin
  // fringes. Spread over the pixel, they also smooth the edges.
  for (int i = 0; i < 9; i++) {
    float k = (float(i) + .5) / 9.;
    vec2 jitter = vec2(fract(float(i) * .618) - .5, fract(float(i) * .382 + .3) - .5);
    vec2 p = at + (jitter + vec2(k - .5, 0.)) / uRes.y;
    vec3 colour = max(vec3(0.), 1. - abs(k - vec3(.17, .83, .5)) * 4.5);
    float thick = max(0., glass(p, k - .5) + cover);
    sum += colour * tint(light * (1. - exp(-3. * thick)));
    weight += colour;
  }
  // A little noise, against bands in the dark gradients.
  gl_FragColor = vec4(sum / weight + (hash(gl_FragCoord.xy) - .5) / 255., 1.);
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
    throw new Error(gl.getProgramInfoLog(program) ?? "GlassFolds: shader failed");
  gl.useProgram(program);
  // One triangle that covers the screen.
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const res = gl.getUniformLocation(program, "uRes");
  const clock = gl.getUniformLocation(program, "uTime");

  return (time: number) => {
    const { width, height } = gl.canvas;
    gl.viewport(0, 0, width, height);
    gl.uniform2f(res, width, height);
    gl.uniform1f(clock, time);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

function mountGlass(main: HTMLDivElement) {
  // Made here, not in the markup: a context that was given back cannot be used again.
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false });
  if (!gl) return; // the black behind it stays
  main.appendChild(canvas);

  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let paint: ReturnType<typeof makePainter> | null = makePainter(gl);
  let time = 12, // a moment that also looks good standing still
    last = 0,
    raf = 0,
    visible = false;

  function draw() {
    if (canvas.width && canvas.height) paint?.(time);
  }
  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    time += last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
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
    // The folds are soft, so a big screen gets by with fewer pixels than it has.
    const ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2200000 / (W * H || 1)));
    canvas.width = Math.round(W * ratio);
    canvas.height = Math.round(H * ratio);
    draw();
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
