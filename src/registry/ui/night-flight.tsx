"use client";

import { useEffect, useRef, type ReactNode } from "react";

// A slow flight over a city at night. The offices are mostly dark; a building under the cursor wakes up,
// floor by floor from the street, and its lights go out one by one afterwards. Anything inside it sits on top.
export function NightFlight({ className = "h-96", children }: { className?: string; children?: ReactNode }) {
  const sceneRef = useRef<HTMLDivElement>(null);

  useEffect(() => mountCity(sceneRef.current!), []);

  return (
    <div className={`relative isolate w-full overflow-hidden bg-[#050812] ${className}`}>
      <div ref={sceneRef} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10" />
      {children}
    </div>
  );
}

const { sqrt, exp, max, min, round, abs, sin, PI } = Math;

function randomFrom(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// The city is in metres: x to the right, y up, z away from us. We hang over the avenue at x = 0.
const EYE = 150;
const LENS = 1.15;
const HORIZON = -0.07; // in heights of the scene from its middle
const SPEED = 7; // metres a second
// One block and its street. The avenues run away from us.
const WIDE = 84;
const DEEP = 92;
const AVENUE = 24;
const STREET = 18;
const COLUMNS = 40;
const ROWS = 25;
// What falls behind us at NEAR comes back at the far end, inside the haze.
const NEAR = 100;
const LONG = ROWS * DEEP;

const SHARED = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uTravel;
const vec3 HAZE = vec3(.026, .058, .105);
vec4 project(vec3 at) {
  float n = 40., f = 4000.;
  return vec4(at.x * ${LENS} * 2. * uRes.y / uRes.x, ((at.y - ${EYE}.) * ${LENS} + ${HORIZON} * at.z) * 2., (at.z * (f + n) - 2. * f * n) / (f - n), at.z);
}
float along(float z) { return ${NEAR}. + mod(z - uTravel, ${LONG}.); }
// How much of a thing is left at this distance. The haze is thickest near the streets.
float clear(vec3 at) { return exp(-at.z / mix(1050., 1900., clamp(at.y / 220., 0., 1.))) * smoothstep(${NEAR + LONG}., ${NEAR + LONG - 500}., at.z); }
float hash(vec3 p) {
  p = fract(p * vec3(.1031, .1030, .0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}
vec3 sky(vec2 p) {
  float up = max(0., p.y - (${HORIZON}));
  vec3 c = mix(HAZE, vec3(.008, .012, .032), 1. - exp(-up * 5.5));
  return c + vec3(.085, .125, .15) * exp(-up * 11.) * (.45 + .55 * exp(-pow((p.x - .12) * 1.6, 2.)));
}
`;

const COVER = `${SHARED}
in vec4 aA;
void main() { gl_Position = vec4(aA.xy, 0., 1.); }`;

const SKY = `${SHARED}
out vec4 colour;
void main() {
  vec2 p = (gl_FragCoord.xy - .5 * uRes) / uRes.y;
  vec3 c = sky(p);
  vec2 g = p * 46., cell = floor(g);
  float r = hash(vec3(cell, 3.)), other = hash(vec3(cell, 9.));
  float d = length(fract(g) - .2 - .6 * vec2(other, hash(vec3(cell, 5.)))) * uRes.y / 46.;
  c += vec3(.75, .85, 1.) * step(.8, r) * (.15 + .7 * other * other) * (.7 + .3 * sin(uTime * (.6 + other) + r * 90.)) * smoothstep(1.5, .3, d) * smoothstep(.05, .3, p.y);
  colour = vec4(c + (hash(vec3(gl_FragCoord.xy, 1.)) - .5) / 128., 1.);
}`;

const GROUND = `${SHARED}
in vec4 aA;
out vec3 vAt;
void main() {
  vAt = vec3(aA.x, 0., aA.y);
  gl_Position = project(vAt);
}`;

const STREETS = `${SHARED}
in vec3 vAt;
out vec4 colour;
void main() {
  float x = abs(mod(vAt.x + ${WIDE / 2}., ${WIDE}.) - ${WIDE / 2}.);
  float z = abs(mod(vAt.z - ${NEAR}. + uTravel + ${DEEP / 2}., ${DEEP}.) - ${DEEP / 2}.);
  float road = max(smoothstep(${AVENUE / 2}., 6., x), .7 * smoothstep(${STREET / 2}., 4., z));
  vec3 c = vec3(.012, .016, .03) + vec3(.13, .15, .2) * road;
  vec2 p = (gl_FragCoord.xy - .5 * uRes) / uRes.y;
  colour = vec4(mix(sky(p), c, clear(vAt)), 1.);
}`;

const BOX = `${SHARED}
in vec4 aA; // a corner of the box: which side it is on (x, y, z), and which face (0 left or right, 1 front, 2 roof)
in vec4 aB; // middle x and z, half the width and half the depth
in vec4 aC; // foot, top, style, random
in vec2 aD; // how high the light has climbed, how much of it is left
out vec3 vAt;
out vec2 vFace;
flat out vec4 vKind;
flat out vec2 vWake;
flat out float vSpan;
void main() {
  vec3 at = vec3(aB.x + aA.x * aB.z, mix(aC.x, aC.y, aA.y), along(aB.y) + aA.z * aB.w);
  vAt = at;
  vFace = aA.w > 1.5 ? aA.xz : vec2(aA.w > .5 ? (aA.x + 1.) * aB.z : (aA.z + 1.) * aB.w, at.y);
  vSpan = 2. * (aA.w > .5 ? aB.z : aB.w);
  vKind = vec4(aA.w, aC.yzw);
  vWake = aD;
  gl_Position = project(at);
}`;

const WALLS = `${SHARED}
in vec3 vAt;
in vec2 vFace;
flat in vec4 vKind;
flat in vec2 vWake;
flat in float vSpan;
out vec4 colour;
void main() {
  float face = vKind.x, top = vKind.y, style = vKind.z, seed = vKind.w * 317.;
  vec3 c;
  float awake = smoothstep(top - 8., top, vWake.x) * vWake.y;
  if (face > 1.5) {
    // A roof: dark, with a pale line along the wall around it.
    vec2 rim = (1. - abs(vFace)) / fwidth(vFace);
    c = vec3(.016, .021, .038) + mix(vec3(.05, .065, .1), vec3(1., .55, .2), awake) * smoothstep(1.6, .4, min(rim.x, rim.y));
  } else {
    vec2 size = style < 1. ? vec2(3.1, 3.7) : style < 2. ? vec2(1.9, 3.7) : vec2(6.5, 4.1);
    vec2 glass = style < 1. ? vec2(.56, .5) : style < 2. ? vec2(.62, .74) : vec2(.93, .42);
    size.x = vSpan / max(1., round(vSpan / size.x));
    vec2 grid = vFace / size, room = floor(grid), blur = fwidth(grid);
    vec2 edge = (glass * .5 - abs(fract(grid) - .5)) / max(blur, 1e-4) + .5;
    float pane = clamp(edge.x, 0., 1.) * clamp(edge.y, 0., 1.);
    vec3 who = vec3(room, seed + face * 41.);
    float a = hash(who), b = hash(who + 7.7), d = hash(who + 19.3);
    // Some floors are busy, most are not. Now and then somebody comes or goes.
    float busy = .07 + .62 * pow(hash(vec3(room.y, seed, 2.)), 3.);
    float turn = fract(a + uTime * (.004 + .012 * d));
    float lit = smoothstep(0., .004, turn) * smoothstep(busy, busy - .004, turn) * (.3 + .7 * b * b);
    float on = step(vAt.y + 14. * a, vWake.x) * smoothstep(d * .85, d * .85 + .1, vWake.y) * step(.08, b);
    float front = exp(-max(0., vWake.x - vAt.y) * .06);
    // Windows smaller than a dot of the screen melt into their average, or they would flicker.
    float far = smoothstep(.45, 1.1, max(blur.x, blur.y)), share = glass.x * glass.y;
    pane = mix(pane, share, far);
    lit = mix(lit, (.07 + .62 * .25) * .55, far * .7);
    vec3 cold = mix(vec3(.55, .72, 1.), vec3(1., .95, .88), step(.55, d));
    vec3 warm = mix(vec3(1., .5, .14), vec3(1., .76, .38), b) * (.75 + .5 * a + .9 * front);
    // The wall itself: a little sky from above, a little street from below.
    c = (face > .5 ? vec3(.014, .019, .036) : vec3(.022, .029, .052)) * (.75 + .5 * vAt.y / 150.);
    c += vec3(.05, .055, .07) * exp(-vAt.y / 14.);
    c += vec3(.1, .045, .012) * on;
    c += pane * mix(cold * lit * .85, warm, on);
  }
  vec2 p = (gl_FragCoord.xy - .5 * uRes) / uRes.y;
  // The light of a woken building cuts through the haze.
  colour = vec4(mix(sky(vec2(p.x, max(p.y, ${HORIZON}))), c, clear(vAt)), 1.);
}`;

const LIGHT = `${SHARED}
in vec4 aA; // where it is, and what: 0 a car on an avenue, 1 a car on a street, 2 a street lamp, 3 a red light on a roof
in vec4 aB; // speed, random
out vec3 vColour;
out float vWide;
void main() {
  vec3 at = aA.xyz;
  float kind = aA.w, size = 1.5, power = 1.;
  vec3 tint = aB.x > 0. ? vec3(1., .1, .07) : vec3(1., .95, .85);
  if (kind < .5) at.z += aB.x * uTime;
  else if (kind < 1.5) at.x = mod(at.x + aB.x * uTime, ${WIDE * COLUMNS}.) - ${(WIDE * COLUMNS) / 2}.;
  else if (kind < 2.5) { tint = vec3(.8, .88, 1.); size = 1.3; power = .5; }
  else { tint = vec3(1., .08, .06); size = 2.6; power = .12 + pow(.5 + .5 * sin(uTime * 1.9 + aB.y * 6.283), 6.); }
  at.z = along(at.z);
  vec4 place = project(at);
  vWide = size * ${LENS} / at.z * uRes.y;
  // Too small to draw at its own size: draw it larger and fainter.
  if (vWide < 1.6) { power *= max(.25, vWide / 1.6); vWide = 1.6; }
  vColour = tint * power * clear(at);
  gl_PointSize = ceil(vWide) + 1.;
  gl_Position = place;
}`;

const DOT = `${SHARED}
in vec3 vColour;
in float vWide;
out vec4 colour;
void main() {
  float r = length(gl_PointCoord - .5) * (ceil(vWide) + 1.);
  colour = vec4(vColour * clamp(vWide * .5 - r + .5, 0., 1.), 0.);
}`;

// The finished picture, with a glow around what is bright. The smaller copies of the picture are the blur.
const GLOW = `${SHARED}
uniform sampler2D uPicture;
out vec4 colour;
vec3 soft(vec2 p, float level) {
  vec2 d = exp2(level) * .5 / uRes;
  return .25 * (textureLod(uPicture, p + d, level).rgb + textureLod(uPicture, p - d, level).rgb
    + textureLod(uPicture, p + vec2(d.x, -d.y), level).rgb + textureLod(uPicture, p + vec2(-d.x, d.y), level).rgb);
}
void main() {
  vec2 p = gl_FragCoord.xy / uRes;
  float size = log2(uRes.y / 800.);
  vec3 c = textureLod(uPicture, p, 0.).rgb;
  vec3 glow = .4 * soft(p, 2. + size) + .35 * soft(p, 3. + size) + .3 * soft(p, 4. + size) + .25 * soft(p, 5. + size);
  float peak = max(glow.r, max(glow.g, glow.b)); // by the brightest channel, so that the glow keeps its colour
  c += glow * max(0., 1. - .2 / max(peak, .001)) * 1.2;
  colour = vec4(c + (hash(vec3(gl_FragCoord.xy, 1.)) - .5) / 200., 1.);
}`;

type Box = { x: number; z: number; w: number; d: number; foot: number; top: number; style: number; random: number; owner: number };

// The boxes of the city, and every light that is not a window.
function buildCity() {
  const random = randomFrom(2024);
  const boxes: Box[] = [];
  const lights: number[] = [];
  let owner = 0;

  function building(x: number, z: number, w: number, d: number, tall: number) {
    const style = random() * 3;
    const add = (foot: number, top: number, part: number, dx = 0, dz = 0) =>
      boxes.push({ x: x + dx, z: z + dz, w: w * part, d: d * part, foot, top, style, random: random(), owner });
    if (tall > 105) {
      // A tower: it gets thinner on its way up. Some end in a mast.
      const first = tall * (0.45 + 0.2 * random()),
        second = tall * (0.8 + 0.1 * random());
      add(0, first, 1);
      add(first, second, 0.8);
      add(second, tall, 0.55);
      const mast = random() < 0.5 ? 22 + 25 * random() : 0;
      if (mast) add(tall, tall + mast, 0.035);
      lights.push(x, tall + mast + 1, z, 3, 0, random(), 0, 0);
    } else {
      add(0, tall, 1);
      if (random() < 0.4) add(tall, tall + 9 * random() + 5, 0.68);
      else add(tall, tall + 3.5, 0.25, w * (random() - 0.5), d * (random() - 0.5));
    }
    owner++;
  }

  for (let column = 0; column < COLUMNS; column++)
    for (let row = 0; row < ROWS; row++) {
      const x = (column + 0.5 - COLUMNS / 2) * WIDE,
        z = (row + 0.5) * DEEP;
      const w = (WIDE - AVENUE) / 2,
        d = (DEEP - STREET) / 2;
      // Two centres with towers. Next to our avenue all stays below the eye, so the sky over it is free for text.
      const centre = exp(-(((x - 330) / 230) ** 2)) + 0.75 * exp(-(((x + 900) / 260) ** 2));
      const rise = centre * (0.6 + 0.4 * sin((row / ROWS) * PI * 4 + 1));
      if (abs(x) > 160 && random() < rise * 0.5) {
        building(x, z, w * 0.8, d * 0.72, 150 + 190 * random() * (0.5 + rise));
        continue;
      }
      for (const i of [-1, 1])
        for (const j of [-1, 1]) {
          const tall = min(104, 16 + 50 * random() ** 1.6 + 62 * rise * random() + (random() < 0.07 ? 30 : 0));
          building(x + (i * w) / 2, z + (j * d) / 2, w * (0.4 + 0.09 * random()), d * (0.4 + 0.09 * random()), tall);
        }
    }

  for (let line = 1; line < COLUMNS; line++) {
    const x = (line - COLUMNS / 2) * WIDE,
      main = x === 0;
    for (let z = 0; z < LONG; z += DEEP / 3) for (const side of [-10, 10]) lights.push(x + side, 8, z, 2, 0, 0, 0, 0);
    // Each lane has one speed, so nobody drives through anybody.
    for (const lane of main ? [-8, -5, -2, 2, 5, 8] : [-3, 3]) {
      const speed = lane > 0 ? 17 + abs(lane) : -10 - abs(lane);
      for (let z = 0; z < LONG; z += main ? 16 + 60 * random() ** 2 : 25 + 130 * random())
        for (const side of [-0.8, 0.8]) lights.push(x + lane + side, 0.8, z, 0, speed, 0, 0, 0);
    }
  }
  for (let row = 0; row < ROWS; row++)
    for (const lane of [-3, 3])
      for (let x = 0; x < WIDE * COLUMNS; x += 30 + 150 * random()) lights.push(x, 0.8, row * DEEP + lane, 1, lane * 3.5, 0, 0, 0);

  return { boxes, lights: new Float32Array(lights), owners: owner };
}

// The faces we can ever see: both sides, the front and the roof.
const CORNERS = (() => {
  const faces = [
    [[-1, 0, -1], [-1, 0, 1], [-1, 1, 1], [-1, 1, -1], 0],
    [[1, 0, -1], [1, 0, 1], [1, 1, 1], [1, 1, -1], 0],
    [[-1, 0, -1], [1, 0, -1], [1, 1, -1], [-1, 1, -1], 1],
    [[-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1], 2],
  ] as [number[], number[], number[], number[], number][];
  return new Float32Array(faces.flatMap(([a, b, c, d, face]) => [a, b, c, a, c, d].flatMap((corner) => [...corner, face])));
})();

function makePainter(gl: WebGL2RenderingContext, { boxes, lights }: ReturnType<typeof buildCity>) {
  const makeProgram = (vertex: string, fragment: string) => {
    const program = gl.createProgram()!;
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    ["aA", "aB", "aC", "aD"].forEach((name, i) => gl.bindAttribLocation(program, i, name));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost())
      throw new Error(gl.getProgramInfoLog(program) ?? "NightFlight: shader failed");
    const [res, clock, travel] = ["uRes", "uTime", "uTravel"].map((name) => gl.getUniformLocation(program, name));
    return { program, res, clock, travel };
  };
  // Fills a buffer and hands its numbers to the attributes from `first` on, `sizes` numbers each.
  const feed = (data: Float32Array, first: number, sizes: number[], each = 0) => {
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, each && sizes[0] === 2 ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
    const stride = sizes.reduce((sum, size) => sum + size, 0) * 4;
    let offset = 0;
    sizes.forEach((size, i) => {
      gl.enableVertexAttribArray(first + i);
      gl.vertexAttribPointer(first + i, size, gl.FLOAT, false, stride, offset);
      gl.vertexAttribDivisor(first + i, each);
      offset += size * 4;
    });
    return buffer;
  };
  const makeShape = (fill: () => void) => {
    const shape = gl.createVertexArray();
    gl.bindVertexArray(shape);
    fill();
    return shape;
  };

  const skyPass = makeProgram(COVER, SKY),
    groundPass = makeProgram(GROUND, STREETS),
    boxPass = makeProgram(BOX, WALLS),
    lightPass = makeProgram(LIGHT, DOT),
    glowPass = makeProgram(COVER, GLOW);
  const cover = makeShape(() => feed(new Float32Array([-1, -1, 0, 0, 3, -1, 0, 0, -1, 3, 0, 0]), 0, [4]));
  const far = NEAR + LONG;
  const ground = makeShape(() => feed(new Float32Array([-6000, 50, 0, 0, 6000, 50, 0, 0, -6000, far, 0, 0, 6000, far, 0, 0]), 0, [4]));
  let wakeBuffer: WebGLBuffer | null = null;
  const city = makeShape(() => {
    feed(CORNERS, 0, [4]);
    feed(new Float32Array(boxes.flatMap((b) => [b.x, b.z, b.w, b.d, b.foot, b.top, b.style, b.random])), 1, [4, 4], 1);
    wakeBuffer = feed(new Float32Array(boxes.length * 2), 3, [2], 1);
  });
  const dots = makeShape(() => feed(lights, 0, [4, 4]));

  // Drawn with smooth edges first, then copied to a picture that the glow can read.
  const smooth = gl.createFramebuffer(),
    colourStore = gl.createRenderbuffer(),
    depthStore = gl.createRenderbuffer();
  const plain = gl.createFramebuffer(),
    picture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, picture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  let madeWide = 0,
    madeHigh = 0;
  function resize(width: number, height: number) {
    if (width === madeWide && height === madeHigh) return;
    madeWide = width;
    madeHigh = height;
    gl.bindFramebuffer(gl.FRAMEBUFFER, smooth);
    for (const [store, format, slot] of [
      [colourStore, gl.RGBA8, gl.COLOR_ATTACHMENT0],
      [depthStore, gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT],
    ] as const) {
      gl.bindRenderbuffer(gl.RENDERBUFFER, store);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, format, width, height);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, slot, gl.RENDERBUFFER, store);
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, plain);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, picture, 0);
  }
  gl.blendFunc(gl.ONE, gl.ONE);

  return (time: number, travel: number, wake: Float32Array) => {
    const { width, height } = gl.canvas;
    const use = (pass: ReturnType<typeof makeProgram>, shape: WebGLVertexArrayObject) => {
      gl.useProgram(pass.program);
      gl.uniform2f(pass.res, width, height);
      gl.uniform1f(pass.clock, time);
      gl.uniform1f(pass.travel, travel);
      gl.bindVertexArray(shape);
    };
    resize(width, height);
    gl.viewport(0, 0, width, height);
    gl.bindBuffer(gl.ARRAY_BUFFER, wakeBuffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, wake);

    gl.bindFramebuffer(gl.FRAMEBUFFER, smooth);
    gl.depthMask(true);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST);
    use(skyPass, cover);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST);
    use(boxPass, city);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, CORNERS.length / 4, boxes.length);
    use(groundPass, ground);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    use(lightPass, dots);
    gl.drawArrays(gl.POINTS, 0, lights.length / 8);
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);

    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, smooth);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, plain);
    gl.blitFramebuffer(0, 0, width, height, 0, 0, width, height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.generateMipmap(gl.TEXTURE_2D);
    use(glowPass, cover);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

// The cursor wakes what is under it and a little around it, so a quick move leaves no gaps.
const TOUCHES = [[0, 0], ...Array.from({ length: 6 }, (_, i) => [0.025 * Math.cos((i * PI) / 3), 0.025 * sin((i * PI) / 3)])];

function mountCity(main: HTMLDivElement) {
  // Made here, not in the markup: a context that was given back cannot be used again.
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
  if (!gl) return; // the dark background stays
  main.appendChild(canvas);

  const city = buildCity();
  const { boxes } = city;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let paint: ReturnType<typeof makePainter> | null = makePainter(gl, city);
  let time = 40,
    last = 0,
    raf = 0,
    visible = false,
    nextGuest = 0;
  let cursor: { x: number; y: number } | null = null; // in heights of the scene from its middle
  // For each building: how high its light has climbed, how much is left, and until when it stays.
  const climbed = new Float32Array(city.owners),
    left = new Float32Array(city.owners),
    until = new Float32Array(city.owners);
  const wake = new Float32Array(boxes.length * 2);
  const zOf = (box: Box) => NEAR + ((((box.z - time * SPEED) % LONG) + LONG) % LONG);

  // The first building that a line from the eye through this place on the screen runs into.
  function buildingAt(px: number, py: number) {
    const dx = px / LENS,
      dy = (py - HORIZON) / LENS;
    let nearest = Infinity,
      found = -1;
    for (const box of boxes) {
      const z = zOf(box);
      let from = z - box.d,
        to = z + box.d;
      if (from > nearest) continue;
      const a = (box.x - box.w) / dx,
        b = (box.x + box.w) / dx;
      from = max(from, min(a, b));
      to = min(to, max(a, b));
      // Below the horizon the line sinks into the roof, above it rises out of the wall.
      const roof = (box.top - EYE) / dy;
      if (dy < 0) from = max(from, roof);
      else to = min(to, roof);
      if (from <= to && from < nearest) {
        nearest = from;
        found = box.owner;
      }
    }
    return found;
  }

  function wakeUp(owner: number, seconds: number) {
    if (owner >= 0) until[owner] = max(until[owner], time + seconds);
  }
  function live(step: number) {
    if (cursor) for (const [x, y] of TOUCHES) wakeUp(buildingAt(cursor.x + x, cursor.y + y), 1.6);
    // Now and then a building wakes by itself, so the city also lives without a cursor.
    if (time > nextGuest) {
      nextGuest = time + 1.4;
      const wide = main.clientWidth / max(1, main.clientHeight);
      wakeUp(buildingAt((Math.random() - 0.5) * wide, HORIZON - 0.4 * Math.random()), 3);
    }
    for (let i = 0; i < city.owners; i++) {
      if (time < until[i]) {
        climbed[i] = min(400, climbed[i] + 130 * step);
        left[i] = min(1, left[i] + 3 * step);
      } else if (left[i] > 0) {
        left[i] = max(0, left[i] - step / 2.6);
        if (!left[i]) climbed[i] = 0;
      }
    }
    boxes.forEach(({ owner }, i) => {
      wake[i * 2] = climbed[owner];
      wake[i * 2 + 1] = left[owner];
    });
  }

  function draw() {
    if (canvas.width && canvas.height) paint?.(time, time * SPEED, wake);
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
    const ratio = min(devicePixelRatio || 1, 2, sqrt(2600000 / max(1, W * H)));
    canvas.width = round(W * ratio);
    canvas.height = round(H * ratio);
    draw();
  }

  // Listens on the window, so the city also answers under links and text.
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
      paint = makePainter(gl, city);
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
