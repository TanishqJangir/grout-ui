"use client";

import { useEffect, useRef, type ReactNode } from "react";

const COLORS = ["#2457ff", "#00b981", "#ff2e88", "#ff8a1f"];

// Inks in a clear fluid that really flows: they fold and curl around each other by themselves, and the
// cursor stirs them and leaves more. Made to sit behind a whole website: your page goes inside it.
export function InkFlow({
  colors = COLORS,
  className = "min-h-dvh",
  children,
}: {
  colors?: string[];
  className?: string;
  children?: ReactNode;
}) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const inkRef = useRef<ReturnType<typeof mountInk>>(undefined);

  useEffect(() => {
    const ink = mountInk(sceneRef.current!);
    inkRef.current = ink;
    return () => ink?.stop();
  }, []);
  useEffect(() => inkRef.current?.recolour(colors), [colors]);

  // light-dark() follows the page's color-scheme. The inks are mixed into this same background.
  return (
    <div
      style={{ backgroundColor: "light-dark(#f7f6f4, #08080b)", color: "light-dark(#10131c, #f2f4fa)" }}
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

// Three stirrers wander through the fluid and leave a thread of ink. The fourth is the cursor.
const STIRRERS = 4;
// How finely the flow and the ink are worked out, in rows. The ink is what you see, so it gets more.
const FLOW_ROWS = 144;
const INK_ROWS = 720;

const VERT = `#version 300 es
in vec2 p;
out vec2 uv;
void main() { uv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;

const HEAD = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 result;
uniform float uStep;
uniform float uAspect;
uniform vec4 uStir[${STIRRERS}]; // x and y, and the speed it moves at, in heights of the scene
uniform vec4 uInk[${STIRRERS}]; // how much it leaves of each of the four inks
uniform float uTime;
uniform sampler2D uFlow;
uniform sampler2D uOther;
// How close a point is to the stretch a stirrer just moved along.
float near(int i, float size) {
  vec2 away = (uv - uStir[i].xy) * vec2(uAspect, 1.), path = -uStir[i].zw * uStep;
  away -= path * clamp(dot(away, path) / max(dot(path, path), .000001), 0., 1.);
  return exp(-dot(away, away) / (size * size));
}
// Where each ink wells up, in large shapes that slowly change. Some of the page stays clear.
vec4 well() {
  vec2 p = (uv - .5) * vec2(uAspect, 1.);
  float t = uTime * .09;
  p += .3 * sin(p.yx * vec2(2.7, 2.1) + vec2(t, 1.3 - t));
  p += .14 * sin(p.yx * vec2(6.1, 5.3) + vec2(2. - t * 1.4, t));
  vec4 rise = sin(vec4(p.x * 2.6 + p.y * 3.1, p.y * 3.7 - p.x * 2.2, p.x * 3.4 - p.y * 1.9, p.x * 1.5 + p.y * 4.3)
    + vec4(2.6, .4, 1.2, 5.6) + t * vec4(1., -1.2, .8, -.9));
  float clear = smoothstep(-.3, .7, sin(p.x * 2.3 - p.y * 3.3 + 2.1 - t) + .5 * sin(p.x * 4.1 + p.y * 2.2 + t));
  return smoothstep(.1, 1., rise) * clear * 1.5;
}
`;

// The flow carries itself along, is pushed by the stirrers, and follows a slow current.
const PUSH = `${HEAD}
void main() {
  vec2 flow = texture(uFlow, uv).xy;
  flow = texture(uFlow, uv - uStep * flow / vec2(uAspect, 1.)).xy;
  // A slow current that folds the inks over each other all across the page.
  vec2 p = (uv - .5) * vec2(uAspect, 1.);
  float t = uTime * .3;
  vec2 current = .13 * vec2(sin(p.y * 3.9 + t) + .5 * sin(p.y * 7.3 - t * 1.3 + 1.), sin(p.x * 3.3 - t * .8 + 2.) + .5 * sin(p.x * 6.7 + t * 1.1));
  flow += (current - flow) * (1. - exp(-.7 * uStep));
  for (int i = 0; i < ${STIRRERS}; i++) flow += (uStir[i].zw - flow) * near(i, .1) * min(1., 9. * uStep) * step(.0001, dot(uStir[i].zw, uStir[i].zw));
  result = vec4(clamp(flow, -3., 3.), 0., 1.);
}`;

// A fluid cannot be squeezed. These three find where the flow would pile up, spread that out as
// pressure over many rounds, and take it off the flow.
const PILE = `${HEAD}
void main() {
  vec2 e = 1. / vec2(textureSize(uFlow, 0));
  result = vec4(.5 * (texture(uFlow, uv + vec2(e.x, 0.)).x - texture(uFlow, uv - vec2(e.x, 0.)).x
    + texture(uFlow, uv + vec2(0., e.y)).y - texture(uFlow, uv - vec2(0., e.y)).y), 0., 0., 1.);
}`;
const AROUND = `
  vec2 e = 1. / vec2(textureSize(uOther, 0));
  float l = texture(uOther, uv - vec2(e.x, 0.)).x, r = texture(uOther, uv + vec2(e.x, 0.)).x;
  float b = texture(uOther, uv - vec2(0., e.y)).x, t = texture(uOther, uv + vec2(0., e.y)).x;`;
const PRESS = `${HEAD}
void main() {${AROUND}
  result = vec4((l + r + b + t - texture(uFlow, uv).x) * .25, 0., 0., 1.);
}`;
const EASE = `${HEAD}
void main() {${AROUND}
  result = vec4(texture(uFlow, uv).xy - .5 * vec2(r - l, t - b), 0., 1.);
}`;

// The ink goes where the flow takes it, while more wells up and old ink thins out. Ink from the cursor is
// kept apart (uFresh is 1): nothing replaces it, and it is gone within seconds.
const CARRY = `${HEAD}
uniform float uFresh;
// A sharper look-up than the built-in one, so that fine threads last (Catmull-Rom in 9 reads).
vec4 sharp(vec2 at) {
  vec2 size = vec2(textureSize(uOther, 0));
  at *= size;
  vec2 mid = floor(at - .5) + .5, f = at - mid;
  vec2 w0 = f * (-.5 + f * (1. - .5 * f)), w1 = 1. + f * f * (-2.5 + 1.5 * f);
  vec2 w3 = f * f * (-.5 + .5 * f), w2 = 1. - w0 - w1 - w3, w12 = w1 + w2;
  vec2 a = (mid - 1.) / size, b = (mid + w2 / w12) / size, c = (mid + 2.) / size;
  return (texture(uOther, a) * w0.x + texture(uOther, vec2(b.x, a.y)) * w12.x + texture(uOther, vec2(c.x, a.y)) * w3.x) * w0.y
    + (texture(uOther, vec2(a.x, b.y)) * w0.x + texture(uOther, b) * w12.x + texture(uOther, vec2(c.x, b.y)) * w3.x) * w12.y
    + (texture(uOther, vec2(a.x, c.y)) * w0.x + texture(uOther, vec2(b.x, c.y)) * w12.x + texture(uOther, c) * w3.x) * w3.y;
}
void main() {
  if (uStep == 0.) { result = well() * (1. - uFresh); return; }
  vec2 shape = vec2(uAspect, 1.);
  // Looks up the flow halfway back along the path, which keeps the curls round.
  vec2 middle = uv - .5 * uStep * texture(uFlow, uv).xy / shape;
  vec4 ink = max(sharp(uv - uStep * texture(uFlow, middle).xy / shape), 0.);
  ink += (well() * (1. - uFresh) - ink) * (1. - exp(-mix(.11, 1.1, uFresh) * uStep));
  for (int i = 0; i < ${STIRRERS}; i++) ink += uInk[i] * near(i, i == ${STIRRERS - 1} ? .045 : .016) * uStep;
  result = min(ink, 3.);
}`;

const SHOW = `${HEAD}
uniform vec3 uBase;
uniform vec3 uColours[4];
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
// Both kinds of ink together: the fluid's own, and what the cursor left.
vec4 inkAt(vec2 at) { return texture(uOther, at) + texture(uFlow, at); }
void main() {
  vec2 e = 3. / vec2(textureSize(uOther, 0));
  vec4 ink = max(inkAt(uv), 0.);
  float dark = 1. - smoothstep(.3, .6, dot(uBase, vec3(.3, .59, .11)));
  // Where inks meet the stronger one wins, so they marble and do not turn to mud.
  vec4 w = pow(ink / max(max(ink.x, ink.y), max(ink.z, ink.w) + .0001), vec4(7.)) + .00001;
  w /= dot(w, vec4(1.));
  // Mixed as light, not as numbers, which keeps the seams bright.
  #define LIGHT(i) uColours[i] * uColours[i]
  vec3 hue = sqrt(LIGHT(0) * w.x + LIGHT(1) * w.y + LIGHT(2) * w.z + LIGHT(3) * w.w);
  float much = dot(ink, vec4(1.));
  float cover = 1. - exp(-3. * much * much);

  // Each ink stands a little proud of the next, like wet paint, and catches light from the upper left.
  vec4 dx = inkAt(uv + vec2(e.x, 0.)) - inkAt(uv - vec2(e.x, 0.));
  vec4 dy = inkAt(uv + vec2(0., e.y)) - inkAt(uv - vec2(0., e.y));
  const vec4 PROUD = vec4(1., .55, 1.25, .8);
  vec2 tilt = vec2(dot(dx, PROUD), dot(dy, PROUD));
  tilt /= 1. + 3. * length(tilt);
  vec3 n = normalize(vec3(-tilt * 1.5, 1.));
  float lit = dot(n, normalize(vec3(-.5, .6, .8))) - .716;
  float gloss = pow(max(dot(n, normalize(vec3(-.3, .36, 1.))), 0.), 70.) * smoothstep(.01, .12, 1. - n.z);

  vec3 day = mix(uBase, hue, cover * .92) + cover * lit * .45;
  day = mix(day, vec3(1.), .4 * gloss * cover);
  // Purer in the dark, where a dimmed orange would turn brown.
  hue = pow(hue, vec3(1.8));
  vec3 night = mix(uBase, hue * (.9 + .9 * lit), cover) + mix(hue, vec3(1.), .6) * .4 * gloss * cover;
  vec3 c = clamp(mix(day, night, dark), 0., 1.);
  // Whatever the colours, text stays readable: a dark page never gets too bright, nor a light one too dark.
  float bright = pow(dot(pow(c, vec3(2.2)), vec3(.2126, .7152, .0722)), .4545);
  c = mix(mix(c, vec3(1.), clamp((.6 - bright) / (1. - bright + .001), 0., 1.)), c * min(1., .41 / max(bright, .001)), dark);
  // A little noise, against bands in the soft shades.
  result = vec4(c + (hash(gl_FragCoord.xy) - .5) / 160., 1.);
}`;

type Colours = { base: number[]; inks: number[] };

// The fluid itself, on the GPU. `aspect` is the shape of the page it is made for.
function makeFluid(gl: WebGL2RenderingContext, aspect: number) {
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  // One triangle that covers the screen.
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  function makePass(source: string) {
    const program = gl.createProgram()!;
    for (const [type, text] of [
      [gl.VERTEX_SHADER, VERT],
      [gl.FRAGMENT_SHADER, source],
    ] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, text);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.bindAttribLocation(program, 0, "p");
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost())
      throw new Error(gl.getProgramInfoLog(program) ?? "InkFlow: shader failed");
    const spots = Object.fromEntries(
      ["uStep", "uAspect", "uStir", "uInk", "uTime", "uFresh", "uFlow", "uOther", "uBase", "uColours"].map((name) => [name, gl.getUniformLocation(program, name)]),
    );
    return { program, spots };
  }
  const [push, pile, press, ease, carry, show] = [PUSH, PILE, PRESS, EASE, CARRY, SHOW].map(makePass);

  function makeSheet(rows: number) {
    const width = Math.max(1, Math.round(rows * aspect));
    const texture = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, width, rows);
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
    for (const way of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, way, gl.LINEAR);
    const frame = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    return { texture, frame, width, height: rows };
  }
  type Sheet = ReturnType<typeof makeSheet>;
  // Pairs: one is read while the other is drawn, then they swap.
  const flow = [makeSheet(FLOW_ROWS), makeSheet(FLOW_ROWS)];
  const pressure = [makeSheet(FLOW_ROWS), makeSheet(FLOW_ROWS)];
  const ink = [makeSheet(INK_ROWS), makeSheet(INK_ROWS)];
  const fresh = [makeSheet(INK_ROWS), makeSheet(INK_ROWS)];
  const piled = makeSheet(FLOW_ROWS);

  function run(pass: ReturnType<typeof makePass>, to: Sheet | null, first: Sheet, second: Sheet, more?: () => void) {
    gl.useProgram(pass.program);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to?.frame ?? null);
    gl.viewport(0, 0, to?.width ?? gl.canvas.width, to?.height ?? gl.canvas.height);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, first.texture);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, second.texture);
    gl.uniform1i(pass.spots.uFlow, 0);
    gl.uniform1i(pass.spots.uOther, 1);
    gl.uniform1f(pass.spots.uAspect, aspect);
    more?.();
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  return {
    aspect,
    step(time: number, seconds: number, stir: Float32Array, left: Float32Array) {
      run(push, flow[1], flow[0], pressure[0], () => {
        gl.uniform1f(push.spots.uStep, seconds);
        gl.uniform1f(push.spots.uTime, time);
        gl.uniform4fv(push.spots.uStir, stir);
      });
      flow.reverse();
      run(pile, piled, flow[0], pressure[0]);
      for (let i = 0; i < 18; i++) {
        run(press, pressure[1], piled, pressure[0]);
        pressure.reverse();
      }
      run(ease, flow[1], flow[0], pressure[0]);
      flow.reverse();
      [ink, fresh].forEach((sheets, kind) => {
        run(carry, sheets[1], flow[0], sheets[0], () => {
          gl.uniform1f(carry.spots.uStep, seconds); // no time at all lays down the first ink
          gl.uniform1f(carry.spots.uTime, time);
          gl.uniform1f(carry.spots.uFresh, kind);
          gl.uniform4fv(carry.spots.uStir, stir);
          // The cursor is the last stirrer: its ink goes with the fresh, all other ink with the rest.
          gl.uniform4fv(carry.spots.uInk, left.map((much, i) => (+(i >= (STIRRERS - 1) * 4) === kind ? much : 0)));
        });
        sheets.reverse();
      });
    },
    show(colours: Colours) {
      run(show, null, fresh[0], ink[0], () => {
        gl.uniform3fv(show.spots.uBase, colours.base);
        gl.uniform3fv(show.spots.uColours, colours.inks);
      });
    },
    drop() {
      for (const { texture, frame } of [...flow, ...pressure, ...ink, ...fresh, piled]) {
        gl.deleteTexture(texture);
        gl.deleteFramebuffer(frame);
      }
      for (const { program } of [push, pile, press, ease, carry, show]) gl.deleteProgram(program);
    },
  };
}

// Any CSS colour as red, green and blue from 0 to 1.
function readColour(css: string) {
  const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  pen.fillStyle = css;
  pen.fillRect(0, 0, 1, 1);
  return [...pen.getImageData(0, 0, 1, 1).data.slice(0, 3)].map((part) => part / 255);
}

function mountInk(main: HTMLDivElement) {
  // Made here, not in the markup: a context that was given back cannot be used again.
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
  // The flow needs textures that hold fractions. Without them the plain background stays.
  const able = () => gl!.getExtension("EXT_color_buffer_float") ?? gl!.getExtension("EXT_color_buffer_middlefloat");
  if (!gl || !able()) return;
  main.appendChild(canvas);

  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const colours: Colours = { base: [0, 0, 0], inks: Array(12).fill(0) };
  const stir = new Float32Array(STIRRERS * 4);
  const left = new Float32Array(STIRRERS * 4);
  const cursor = { x: 0, y: 0, toX: 0, toY: 0, known: false };
  let fluid: ReturnType<typeof makeFluid> | null = null;
  let time = 0,
    last = 0,
    raf = 0,
    visible = false;

  function draw() {
    if (canvas.width && canvas.height) fluid?.show(colours);
  }
  function step(seconds: number) {
    if (!fluid || !seconds) return;
    time += seconds;
    for (let i = 0; i < STIRRERS - 1; i++) {
      // Wide loops that never quite repeat. The speed is how they change, in heights per second.
      const a = 0.31 + 0.07 * i,
        b = 0.43 - 0.05 * i,
        turn = i * 2.1;
      const x = 0.5 + 0.42 * Math.sin(time * a + turn),
        y = 0.5 + 0.4 * Math.sin(time * b + turn * 1.7);
      const speed = [0.42 * a * Math.cos(time * a + turn) * fluid.aspect, 0.4 * b * Math.cos(time * b + turn * 1.7)];
      stir.set([x, y, speed[0] * 2.4, speed[1] * 2.4], i * 4);
      // Each breathes, so its thread comes and goes.
      left[i * 5] = 5 * Math.max(0, Math.sin(time * 0.8 + i * 2));
    }
    const follow = 1 - Math.exp(-seconds * 14);
    const dx = (cursor.toX - cursor.x) * follow,
      dy = (cursor.toY - cursor.y) * follow;
    cursor.x += dx;
    cursor.y += dy;
    const speedX = (dx / seconds) * fluid.aspect,
      speedY = dy / seconds;
    const fast = Math.hypot(speedX, speedY);
    // A resting cursor leaves the fluid alone.
    stir.set(fast > 0.02 ? [cursor.x, cursor.y, speedX, speedY] : [9, 9, 0, 0], (STIRRERS - 1) * 4);
    // The cursor changes ink as it goes, one colour melting into the next.
    for (let i = 0; i < 4; i++) {
      const turn = Math.max(0, Math.cos(time * 0.9 - (i * Math.PI) / 2));
      left[(STIRRERS - 1) * 4 + i] = Math.min(26, fast * 16) * turn * turn;
    }
    fluid.step(time, seconds, stir, left);
  }
  function fill() {
    fluid?.drop();
    fluid = makeFluid(gl!, canvas.width / canvas.height);
    fluid.step(time, 0, stir, left);
    // Starts with a few seconds already gone by, so the inks are folded from the first picture on.
    for (let i = 0; i < 90; i++) step(1 / 25);
  }
  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    step(last ? Math.min(1 / 25, (now - last) / 1000) : 0);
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
    if (!W || !H) return;
    // The ink is soft, so it looks the same with fewer pixels, and leaves the GPU to your page.
    const ratio = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1300000 / (W * H)));
    canvas.width = Math.round(W * ratio);
    canvas.height = Math.round(H * ratio);
    // A small change, such as a phone's address bar, stretches the ink a little. A big one starts anew.
    const change = fluid ? W / H / fluid.aspect : 0;
    if (!gl!.isContextLost() && (change < 0.8 || change > 1.25)) fill();
    draw();
  }

  // Listens on the window, so the ink also answers under links and text.
  function move(event: PointerEvent) {
    const rect = main.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    cursor.toX = (event.clientX - rect.left) / rect.width;
    cursor.toY = 1 - (event.clientY - rect.top) / rect.height;
    // The first time, and wherever a finger lands, it starts from there.
    if (!cursor.known || event.type === "pointerdown") {
      cursor.x = cursor.toX;
      cursor.y = cursor.toY;
    }
    cursor.known = true;
  }
  function rebase() {
    colours.base = readColour(getComputedStyle(main.parentElement!.parentElement!).backgroundColor);
    draw();
  }

  const events = new AbortController();
  const { signal } = events;
  const options = { passive: true, signal };
  window.addEventListener("pointermove", move, options);
  window.addEventListener("pointerdown", move, options);
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", rebase, options);
  calm.addEventListener("change", play, options);
  canvas.addEventListener(
    "webglcontextlost",
    (event) => {
      event.preventDefault();
      fluid = null;
    },
    { signal },
  );
  canvas.addEventListener(
    "webglcontextrestored",
    () => {
      able();
      size();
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

  function recolour(colors: string[]) {
    // Always four inks: a shorter list repeats.
    colours.inks = [0, 1, 2, 3].flatMap((i) => readColour(colors[i % colors.length]));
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
