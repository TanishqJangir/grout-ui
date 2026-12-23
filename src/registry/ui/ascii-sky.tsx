'use client'

import { useEffect, useRef, type ReactNode } from 'react'

/* ---------------------------------- Themes ---------------------------------- */

type Theme = 'day' | 'dusk' | 'night'

// Eight colours each, in the order the shaders read them. The last row is not a colour:
// where the sun or moon sits (0 to 1 from the bottom left), and how much of a night it is.
const THEMES: Record<Theme, number[]> = {
  day: [
    ...[22, 84, 176], // top of the sky
    ...[126, 190, 240], // horizon
    ...[255, 255, 255], // lit cloud
    ...[92, 138, 206], // cloud in shadow
    ...[160, 208, 246], // far cloud haze
    ...[255, 226, 128], // sun
    ...[90, 110, 100], // its glow
  ].map((v) => v / 255).concat(0.8, 0.84, 0),
  dusk: [
    ...[38, 30, 88],
    ...[250, 138, 104],
    ...[255, 214, 170],
    ...[122, 66, 128],
    ...[226, 120, 128],
    ...[255, 236, 190],
    ...[190, 90, 40],
  ].map((v) => v / 255).concat(0.74, 0.46, 0.25),
  night: [
    ...[4, 7, 22],
    ...[26, 42, 92],
    ...[176, 198, 246],
    ...[34, 48, 100],
    ...[44, 62, 122],
    ...[250, 246, 226],
    ...[24, 44, 92],
  ].map((v) => v / 255).concat(0.8, 0.8, 1),
}

// Light to dense. The first is empty.
const RAMP = " .':-~=+*coaXO0#%&@"

/* ---------------------------------- Shaders --------------------------------- */

const VERT = `attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`

const COMMON = `precision highp float;
uniform vec2 uRes;   // canvas, in device pixels
uniform vec2 uCell;  // one character, in device pixels
uniform float uTime;
uniform vec3 uTone[8];
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
`

// Drawn at one pixel per character: colour, and how solid the cloud is there.
const SCENE = `${COMMON}
uniform vec3 uPointer; // where, and how strongly it parts the clouds
float noise(float x) {
  float i = floor(x), f = fract(x);
  return mix(hash(vec2(i, 3.)), hash(vec2(i + 1., 3.)), f * f * (3. - 2. * f));
}
// A heap of balls, seen from the front: which way the nearest one faces, and how far it bulges.
vec3 puffs(vec2 p) {
  vec2 cell = floor(p), f = fract(p);
  vec3 top = vec3(0.);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y));
    float a = hash(cell + g), b = hash(cell + g + 57.);
    vec2 at = f - g - .5 - .3 * vec2(sin(uTime * .16 + a * 6.28), cos(uTime * .13 + b * 6.28));
    at /= .6 + .3 * b;
    float h = 1. - dot(at, at);
    if (h > top.z) top = vec3(at, h);
  }
  return vec3(top.xy, sqrt(top.z));
}
// One bank of cloud: which way its surface faces, how deep inside it a spot is (below zero is
// open sky), and how far below its top.
vec4 bank(vec2 p, float n, float aspect) {
  float near = n / 3.;
  float x = p.x - uTime * mix(.003, .012, near) + n * 7.3;
  // Low in the middle, tall at the sides, so the headline has clear sky.
  float side = smoothstep(.16, .62, abs(p.x / aspect - .5 + (n - 1.5) * .04));
  float swell = noise(x * mix(2.8, 1.7, near) + n * 11.);
  float top = mix(.27, .02, near) + swell * .12 + side * (.12 + swell * mix(.56, .36, near)) * min(1., aspect);
  vec2 q = vec2(x, p.y) * mix(7., 3.4, near);
  vec3 big = puffs(q), mid = puffs(q * 2.2 + 4.), small = puffs(q * 4.9 + 9.);
  vec3 all = big * .56 + mid * .29 + small * .15;
  float below = top - p.y;
  float d = below * 2.6 + (all.z - .66) * mix(.75, 1.15, near);
  vec2 away = p - uPointer.xy;
  return vec4(all.xy, d - uPointer.z * .6 * exp(-dot(away, away) * 42.), below);
}
void main() {
  vec2 uv = gl_FragCoord.xy * uCell / uRes;
  float aspect = uRes.x / uRes.y;
  vec2 p = vec2(uv.x * aspect, uv.y);
  vec2 sun = vec2(uTone[7].x * aspect, uTone[7].y);
  float night = uTone[7].z;

  vec3 colour = uTone[4];
  float solid = 0.;
  float tone = 0.;

  // The sun, or a crescent moon.
  vec2 o = p - sun;
  float r = .07 * min(1., aspect + .15);
  float soft = uCell.x / uRes.y;
  float disc = smoothstep(r + soft, r - soft, length(o));
  float bite = smoothstep(r * .95 - soft, r * .95 + soft, length(o + vec2(r * .5, -r * .22)));
  disc *= mix(1., bite, step(.6, night));
  colour = mix(colour, uTone[5], step(.01, disc));
  solid = disc;
  tone = disc * (.72 + .28 * hash(gl_FragCoord.xy));

  // Four banks, from the far haze to the near one.
  vec2 toSun = normalize(sun - p + vec2(0., .45));
  for (int i = 0; i < 4; i++) {
    float n = float(i), near = n / 3.;
    vec4 b = bank(p, n, aspect);
    float cover = smoothstep(0., .12, b.z);
    if (cover <= 0.) continue;
    // Each ball is bright on the side that faces the light; the whole bank sinks into shadow
    // toward its foot, which is what lifts the next one off it.
    float lit = .56 + dot(b.xy, toSun) * 1.05 - smoothstep(0., .5, b.w) * .4;
    lit = smoothstep(.02, .95, lit);
    float haze = (1. - near) * .4;
    colour = mix(colour, mix(mix(uTone[3], uTone[2], lit), uTone[4], haze), cover);
    tone = mix(tone, .1 + .9 * lit * (1. - haze * .35), cover);
    solid = max(solid * (1. - cover), cover);
  }
  gl_FragColor = vec4(colour, solid * (.06 + .94 * tone));
}`

// Turns each of those pixels into a character over a smooth sky.
const TYPE = `${COMMON}
uniform sampler2D uScene;
uniform sampler2D uGlyphs;
uniform vec2 uGrid;
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 at = gl_FragCoord.xy / uCell;
  vec2 cell = floor(at);
  vec4 here = texture2D(uScene, (cell + .5) / uGrid);
  vec4 blur = texture2D(uScene, at / uGrid);
  float night = uTone[7].z;

  vec3 sky = mix(uTone[1], uTone[0], smoothstep(.05, .85, uv.y));
  vec2 o = (uv - uTone[7].xy) * vec2(uRes.x / uRes.y, 1.);
  sky += uTone[6] * exp(-length(o) * 4.5) * .9;
  // Breaks up the banding a slow gradient shows.
  sky += (hash(gl_FragCoord.xy) - .5) / 255.;

  float ink = here.a;
  vec3 colour = here.rgb;
  float level = ink > .03 ? 1. + ink * (GLYPHS - 1.5) + (hash(cell) - .5) * 1.6 : 0.;
  level = ink > .03 ? clamp(level, 1., GLYPHS - 1.) : 0.;
  float alpha = 1.;

  float star = hash(cell + 19.);
  if (level == 0. && star > .988) {
    float size = hash(cell + 71.);
    level = size > .85 ? 7. : size > .5 ? 8. : 1.;
    colour = vec3(.92, .95, 1.);
    alpha = night * smoothstep(.25, .7, uv.y) * (.3 + .5 * size) * (.7 + .3 * sin(uTime * 1.4 + star * 9000.));
  }

  float mark = texture2D(uGlyphs, vec2((floor(level) + fract(at.x)) / GLYPHS, fract(at.y))).a;
  // A soft body under the characters, so the clouds hold together from afar.
  vec3 body = mix(sky, blur.rgb, smoothstep(0., .35, blur.a) * .42);
  gl_FragColor = vec4(mix(body, colour, mark * alpha), 1.);
}`.replaceAll('GLYPHS', `${RAMP.length}.`)

/* ----------------------------------- WebGL ---------------------------------- */

function makePainter(gl: WebGLRenderingContext) {
  const program = (source: string) => {
    const made = gl.createProgram()!
    for (const [type, text] of [
      [gl.VERTEX_SHADER, VERT],
      [gl.FRAGMENT_SHADER, source],
    ] as const) {
      const shader = gl.createShader(type)!
      gl.shaderSource(shader, text)
      gl.compileShader(shader)
      gl.attachShader(made, shader)
    }
    gl.bindAttribLocation(made, 0, 'p')
    gl.linkProgram(made)
    if (!gl.getProgramParameter(made, gl.LINK_STATUS) && !gl.isContextLost())
      throw new Error(gl.getProgramInfoLog(made) ?? 'AsciiSky: shader failed')
    return { made, at: (name: string) => gl.getUniformLocation(made, name) }
  }
  const scene = program(SCENE)
  const type = program(TYPE)

  // One triangle that covers the screen.
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)

  const texture = (unit: number, filter: number) => {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  }
  texture(1, gl.NEAREST) // the characters
  texture(0, gl.LINEAR) // the scene, one pixel per character
  const sceneTexture = gl.getParameter(gl.TEXTURE_BINDING_2D)
  const target = gl.createFramebuffer()

  let cell = [1, 1]
  let grid = [1, 1]

  return {
    resize(cellWidth: number, fontFamily: string) {
      const { width, height } = gl.canvas
      cell = [cellWidth, Math.round(cellWidth * 1.7)]
      grid = [Math.ceil(width / cell[0]), Math.ceil(height / cell[1])]

      const sheet = document.createElement('canvas')
      sheet.width = cell[0] * RAMP.length
      sheet.height = cell[1]
      const ctx = sheet.getContext('2d')!
      ctx.font = `600 ${cell[0] * 1.6}px ${fontFamily}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      for (let i = 0; i < RAMP.length; i++) ctx.fillText(RAMP[i], (i + 0.5) * cell[0], cell[1] / 2)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
      gl.activeTexture(gl.TEXTURE1)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet)

      gl.activeTexture(gl.TEXTURE0)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, grid[0], grid[1], 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
      gl.bindFramebuffer(gl.FRAMEBUFFER, target)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sceneTexture, 0)
    },
    draw(time: number, tones: number[], pointer: number[]) {
      const { width, height } = gl.canvas
      for (const pass of [scene, type]) {
        const first = pass === scene
        gl.bindFramebuffer(gl.FRAMEBUFFER, first ? target : null)
        gl.viewport(0, 0, first ? grid[0] : width, first ? grid[1] : height)
        gl.useProgram(pass.made)
        gl.uniform2f(pass.at('uRes'), width, height)
        gl.uniform2f(pass.at('uCell'), cell[0], cell[1])
        gl.uniform1f(pass.at('uTime'), time)
        gl.uniform3fv(pass.at('uTone'), tones)
        if (first) gl.uniform3f(pass.at('uPointer'), pointer[0], pointer[1], pointer[2])
        else {
          gl.uniform2f(pass.at('uGrid'), grid[0], grid[1])
          gl.uniform1i(pass.at('uScene'), 0)
          gl.uniform1i(pass.at('uGlyphs'), 1)
        }
        gl.drawArrays(gl.TRIANGLES, 0, 3)
      }
    },
  }
}

/* --------------------------------- Component -------------------------------- */

const FRAME_MS = 1000 / 30
const CHANGE_SECONDS = 1.5

// Banks of cloud typed out in characters, low in the middle and tall at the sides.
// Anything inside it sits on top, so it can hold a whole hero.
export function AsciiSky({
  className = 'min-h-dvh',
  theme = 'auto',
  speed = 1,
  cellSize = 7,
  children,
}: {
  className?: string
  theme?: 'auto' | 'day' | 'dusk' | 'night'
  speed?: number
  cellSize?: number
  children?: ReactNode
}) {
  const boxRef = useRef<HTMLDivElement>(null)
  // Read while it runs, so changing these does not restart the sky.
  const live = useRef({ theme, speed, redraw: () => {} })
  useEffect(() => {
    live.current.theme = theme
    live.current.speed = speed
    live.current.redraw()
  }, [theme, speed])

  useEffect(() => {
    const box = boxRef.current!
    const now = live.current
    const calm = matchMedia('(prefers-reduced-motion: reduce)')
    const dark = matchMedia('(prefers-color-scheme: dark)')
    // Made here, not in the markup: a context that was given back cannot be used again.
    const canvas = document.createElement('canvas')
    canvas.setAttribute('aria-hidden', 'true')
    canvas.className = 'absolute inset-0 -z-10 size-full font-mono'
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false })
    if (!gl) return // the plain blue behind it stays
    box.prepend(canvas)

    let painter: ReturnType<typeof makePainter> | null = makePainter(gl)
    let clock = 40
    let last = 0
    let raf = 0
    let visible = false
    const pointer = { x: 0, y: 0, power: 0, target: 0 }

    // data-theme on <html> wins, else the system setting.
    const wanted = (): Theme => {
      if (now.theme !== 'auto') return now.theme
      const page = document.documentElement.dataset.theme
      return (page ? page === 'dark' : dark.matches) ? 'night' : 'day'
    }
    let shown = wanted()
    let tones = THEMES[shown]
    let from = tones
    let mix = 1

    function draw(step: number) {
      if (!painter || !canvas.width || !canvas.height) return
      if (shown !== wanted()) {
        shown = wanted()
        from = tones
        mix = 0
      }
      if (mix < 1) {
        mix = calm.matches ? 1 : Math.min(1, mix + step / CHANGE_SECONDS)
        const ease = mix * mix * (3 - 2 * mix)
        tones = THEMES[shown].map((v, i) => from[i] + (v - from[i]) * ease)
      }
      pointer.power += (pointer.target - pointer.power) * Math.min(1, step * 3)
      // On a tall, narrow screen a high sun moves up, out of the headline's way.
      const sky = [...tones]
      if (canvas.width < canvas.height) sky[22] += Math.max(0, sky[22] - 0.6) * 0.35
      painter.draw(clock, sky, [pointer.x, pointer.y, pointer.power])
    }

    const loop = (time: number) => {
      raf = requestAnimationFrame(loop)
      if (time - last < FRAME_MS - 2) return
      const step = Math.min(0.1, (time - last) / 1000)
      last = time
      clock += step * now.speed
      draw(step)
    }
    const play = () => {
      cancelAnimationFrame(raf)
      raf = 0
      if (visible && !calm.matches) raf = requestAnimationFrame(loop)
      else draw(0)
    }
    const redraw = () => {
      if (!raf) draw(0)
    }
    now.redraw = redraw

    const size = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2)
      canvas.width = Math.round(box.clientWidth * dpr)
      canvas.height = Math.round(box.clientHeight * dpr)
      if (!canvas.width || !canvas.height) return
      painter?.resize(Math.max(3, Math.round(cellSize * dpr)), getComputedStyle(canvas).fontFamily)
      draw(0)
    }

    // On the window, so the clouds part under the content too.
    const onMove = (event: PointerEvent) => {
      if (calm.matches || event.pointerType === 'touch') return
      const rect = box.getBoundingClientRect()
      pointer.x = (event.clientX - rect.left) / rect.height
      pointer.y = 1 - (event.clientY - rect.top) / rect.height
      pointer.target = 1
    }
    const onLeave = () => {
      pointer.target = 0
    }
    const onLost = (event: Event) => {
      event.preventDefault()
      painter = null
    }
    const onRestored = () => {
      painter = makePainter(gl)
      size()
    }

    const resized = new ResizeObserver(size)
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      play()
    })
    const page = new MutationObserver(redraw)
    size()
    resized.observe(box)
    seen.observe(box)
    page.observe(document.documentElement, { attributeFilter: ['data-theme'] })
    dark.addEventListener('change', redraw)
    calm.addEventListener('change', play)
    window.addEventListener('pointermove', onMove)
    document.documentElement.addEventListener('pointerleave', onLeave)
    canvas.addEventListener('webglcontextlost', onLost)
    canvas.addEventListener('webglcontextrestored', onRestored)

    return () => {
      cancelAnimationFrame(raf)
      now.redraw = () => {}
      resized.disconnect()
      seen.disconnect()
      page.disconnect()
      dark.removeEventListener('change', redraw)
      calm.removeEventListener('change', play)
      window.removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('pointerleave', onLeave)
      canvas.removeEventListener('webglcontextlost', onLost)
      canvas.removeEventListener('webglcontextrestored', onRestored)
      // Browsers allow only a few contexts at once: hand this one back.
      gl.getExtension('WEBGL_lose_context')?.loseContext()
      canvas.remove()
    }
  }, [cellSize])

  return (
    <div ref={boxRef} className={`relative isolate w-full overflow-hidden bg-[#1b3f7a] ${className}`}>
      {children}
    </div>
  )
}
