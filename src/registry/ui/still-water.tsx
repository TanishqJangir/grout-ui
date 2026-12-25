"use client";

import { useEffect, useRef, type ReactNode } from "react";

// The calm surface of a liquid, made to sit behind a whole website: quiet enough to read on, in your
// own colour, light or dark with the page. The cursor leaves ripples. Your page goes inside it.
export function StillWater({
  tint = "#3b6cff",
  className = "min-h-dvh",
  children,
}: {
  tint?: string;
  className?: string;
  children?: ReactNode;
}) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const waterRef = useRef<ReturnType<typeof mountWater>>(undefined);

  useEffect(() => {
    const water = mountWater(sceneRef.current!);
    waterRef.current = water;
    return () => water?.stop();
  }, []);
  useEffect(() => waterRef.current?.recolour(tint), [tint]);

  // light-dark() follows the page's color-scheme. The liquid is mixed from this same background.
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

const DROPS = 12;

const VERT = `attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`;

const FRAG = `precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec3 uBase;
uniform vec3 uTint;
uniform vec4 uDrops[${DROPS}]; // x, y, seconds since it fell, how hard

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

// A wave that leans over: a long gentle back, then a short steep front.
float lean(float x) { return atan(.6 * sin(x), 1. - .6 * cos(x)); }

// The slow swell: waves that bend each other, so it never looks like a pattern.
float swell(vec2 p) {
  float t = uTime * .16;
  vec2 q = p * 1.5 + vec2(.3 * t, 0.);
  q += .62 * sin(q.yx * vec2(1.7, 1.3) + vec2(t, -t * .8));
  q += .38 * sin(q.yx * vec2(2.9, 2.3) + vec2(-t * 1.2, t) + 1.7);
  q += .2 * sin(q.yx * vec2(4.7, 4.1) + vec2(t * 1.4, t * .9) + 4.1);
  return .75 * lean(q.x * 2.3 + q.y * 1.3) + .5 * lean(q.y * 2.9 - q.x * 1. + t);
}

// How the rings from the drops tilt the surface.
vec2 rings(vec2 p) {
  vec2 tilt = vec2(0.);
  for (int i = 0; i < ${DROPS}; i++) {
    vec4 drop = uDrops[i];
    vec2 away = p - drop.xy;
    float r = length(away), front = r - drop.z * .3;
    float w = front / (.05 + .035 * drop.z);
    tilt += away / max(r, .001) * drop.w * cos(front * 85.) * exp(-w * w - drop.z * 1.5) * smoothstep(0., .03, r);
  }
  return tilt;
}

void main() {
  vec2 p = (gl_FragCoord.xy - .5 * uRes) / uRes.y;
  vec2 ring = rings(p);
  // Rings bend what is below them a little too.
  vec2 q = p + ring * .012;
  vec2 e = vec2(.004, 0.);
  float h = swell(q);
  vec2 tilt = vec2(swell(q + e.xy) - h, swell(q + e.yx) - h) / e.x;
  // Steep fronts are eased, so they keep their shading instead of filling with one colour.
  tilt /= 1. + .16 * length(tilt);
  vec3 n = normalize(vec3(-tilt * .2 - ring * .55, 1.));

  float dark = 1. - smoothstep(.3, .6, dot(uBase, vec3(.3, .59, .11)));
  // One lamp hangs up and to the left, a fainter one down and to the right.
  float lit = dot(n, normalize(vec3(-.5, .65, .75)));
  float back = smoothstep(.55, 1., dot(n, normalize(vec3(.6, -.6, .6))));
  float steep = smoothstep(.01, .22, 1. - n.z);
  // The surface mirrors a room with soft strips of light. They follow the folds, as gloss does.
  float strips = pow(.5 + .5 * sin(n.x * 7. - n.y * 9. + h * 2.6), 4.);
  // A neighbour of the tint, for the slopes that face the other way.
  vec3 other = mix(uTint, uTint.brg, .35);
  vec3 hue = mix(uTint, other, back);

  // Light page: shadows in the tint, never deep. Dark page: light in the tint, never bright.
  vec3 day = uBase - (1. - hue) * (.05 + .24 * smoothstep(.85, .1, lit) + .06 * back);
  day = mix(day, vec3(1.), .8 * strips * (.35 + .65 * steep));
  vec3 night = uBase + hue * (.05 + .24 * steep * smoothstep(.3, 1., lit) + .17 * back);
  night += mix(hue, vec3(1.), .25) * strips * (.05 + .32 * steep);
  // However pale the tint, white text stays readable.
  float bright = dot(pow(night, vec3(2.2)), vec3(.2126, .7152, .0722));
  night *= min(1., pow(.14 / max(bright, .001), .4545));

  vec3 c = mix(day, night, dark);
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
    throw new Error(gl.getProgramInfoLog(program) ?? "StillWater: shader failed");
  gl.useProgram(program);
  // One triangle that covers the screen.
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const at = (name: string) => gl.getUniformLocation(program, name);
  const [res, clock, base, tint, rain] = ["uRes", "uTime", "uBase", "uTint", "uDrops"].map(at);

  return (time: number, colours: { base: number[]; tint: number[] }, drops: Float32Array) => {
    const { width, height } = gl.canvas;
    gl.viewport(0, 0, width, height);
    gl.uniform2f(res, width, height);
    gl.uniform1f(clock, time);
    gl.uniform3fv(base, colours.base);
    gl.uniform3fv(tint, colours.tint);
    gl.uniform4fv(rain, drops);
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

function mountWater(main: HTMLDivElement) {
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
  // The latest drops, four numbers each: x, y, age and strength. The oldest makes way for a new one.
  const drops = new Float32Array(DROPS * 4);
  let next = 0,
    untilRain = 1.5;
  const lastDrop = { x: 9, y: 9 };

  function drop(x: number, y: number, strength: number) {
    drops.set([x, y, 0, strength], next * 4);
    next = (next + 1) % DROPS;
  }
  function draw() {
    if (!canvas.width || !canvas.height) return;
    paint?.(time, colours, drops);
  }
  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    const step = last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    time += step;
    for (let i = 2; i < drops.length; i += 4) drops[i] += step;
    // Now and then a drop falls by itself.
    untilRain -= step;
    if (untilRain < 0) {
      untilRain = 3 + Math.random() * 4;
      drop((Math.random() - 0.5) * (canvas.width / canvas.height), Math.random() - 0.5, 0.8);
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
    // The surface is soft, so it looks the same with fewer pixels, and leaves the GPU to your page.
    const ratio = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1000000 / (W * H || 1)));
    canvas.width = Math.round(W * ratio);
    canvas.height = Math.round(H * ratio);
    draw();
  }

  // Listens on the window, so the water also answers under links and text.
  function touch(event: PointerEvent) {
    const rect = main.getBoundingClientRect();
    const x = (event.clientX - rect.left - rect.width / 2) / rect.height;
    const y = (rect.height / 2 - (event.clientY - rect.top)) / rect.height;
    if (!visible || calm.matches || Math.abs(y) > 0.5 || Math.abs(x) > rect.width / rect.height / 2) return;
    const pressed = event.type === "pointerdown";
    // A moving cursor leaves a drop every so often, not at every event.
    if (!pressed && (event.pointerType === "touch" || Math.hypot(x - lastDrop.x, y - lastDrop.y) < 0.09)) return;
    lastDrop.x = x;
    lastDrop.y = y;
    drop(x, y, pressed ? 1 : 0.4);
  }
  function rebase() {
    colours.base = readColour(getComputedStyle(main.parentElement!.parentElement!).backgroundColor);
    draw();
  }

  const events = new AbortController();
  const { signal } = events;
  const options = { passive: true, signal };
  window.addEventListener("pointermove", touch, options);
  window.addEventListener("pointerdown", touch, options);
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
