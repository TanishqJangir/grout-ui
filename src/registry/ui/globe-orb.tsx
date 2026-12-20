"use client";

import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { FRAG, LETTER_SIZE, LOGO_ACCENT, LOGO_INK, LOGO_VIEWBOX, VERT, bakeLetterField } from "./orb-shader";

// Every number below is read from labs.griflan.com's orb component (see docs/research/griflan).
const TAU = Math.PI * 2;
const RPM = TAU / 60; // rad/s in one turn a minute
const FLAT_HOVER_SPEED = 2 * TAU; // the CSS fallback has no motion blur, so a faster coin would only flicker
const SPIN_UP = 4; // exp(-4 dt) approach to the hover speed
const SHUTTER_PER_RAD_S = 1 / 15; // motion-blur arc per unit of angular speed, capped at PI
const SPRING = { response: 1.5, dampingRatio: 1 };
const FADE = 0.35; // power1.out, presence and dim
const SHOW_DELAY = 0.5;
const DRAG_SLOP = 8; // px a click may travel and still count
const SWELL = 48; // px — the radius the ball grows over as it appears
const MAX_DPR = 2;
const SMALL_QUERY = "(max-width: 649.98px), (max-width: 999.98px) and (orientation: portrait)";

const MERIDIANS = 6; // lattice circles through the poles in the CSS fallback

type Ease = (t: number) => number;
const power1Out: Ease = (t) => 1 - (1 - t) ** 2;
const power2Out: Ease = (t) => 1 - (1 - t) ** 3;
// GSAP elastic.out(1, 0.55)
const elasticOut: Ease = (t) => {
  const period = 0.55;
  const p3 = (period / TAU) * Math.asin(1);
  return t === 1 ? 1 : 2 ** (-10 * t) * Math.sin((t - p3) * (TAU / period)) + 1;
};

/** The source's analytic spring (stiffness/damping from response + damping ratio, mass 1). */
class Spring {
  value = 0;
  target = 0;
  velocity = 0;
  sleeping = true;
  private k: number;
  private c: number;

  constructor(response: number, dampingRatio: number) {
    const w = TAU / Math.max(response, 1e-4);
    this.k = w * w;
    this.c = 2 * dampingRatio * Math.sqrt(this.k);
  }

  snap(v: number) {
    this.value = v;
    this.target = v;
    this.velocity = 0;
    this.sleeping = true;
    return this;
  }

  addVelocity(v: number) {
    this.velocity += v;
    this.sleeping = false;
    return this;
  }

  setTarget(t: number) {
    if (t !== this.target) {
      this.target = t;
      this.sleeping = false;
    }
    return this;
  }

  step(dt: number) {
    if (this.sleeping) return;
    const r = Math.sqrt(this.k);
    const o = this.c / (2 * Math.sqrt(this.k));
    let a: number, b: number, c: number, d: number;
    if (o < 1) {
      const y = r * Math.sqrt(1 - o * o);
      const m = Math.exp(-o * r * dt);
      const cs = Math.cos(y * dt);
      const sn = Math.sin(y * dt);
      const x = o * r;
      a = m * (cs + (x / y) * sn);
      b = m * (sn / y);
      c = m * (-(x * x) / y - y) * sn;
      d = m * (cs - (x / y) * sn);
    } else if (o === 1) {
      const y = Math.exp(-r * dt);
      a = y * (1 + r * dt);
      b = y * dt;
      c = y * (-r * r * dt);
      d = y * (1 - r * dt);
    } else {
      const l = Math.sqrt(o * o - 1);
      const u = -r * (o - l);
      const cc = -r * (o + l);
      const h = Math.exp(u * dt);
      const f = Math.exp(cc * dt);
      const inv = 1 / (u - cc);
      a = (-cc * h + u * f) * inv;
      b = (h - f) * inv;
      c = (-u * cc * h + u * cc * f) * inv;
      d = (u * h - cc * f) * inv;
    }
    const x0 = this.value - this.target;
    const v0 = this.velocity;
    const x1 = a * x0 + b * v0;
    const v1 = c * x0 + d * v0;
    if (Math.abs(x1) < 0.001 && Math.abs(v1) < 0.001) {
      this.value = this.target;
      this.velocity = 0;
      this.sleeping = true;
    } else {
      this.value = this.target + x1;
      this.velocity = v1;
    }
  }
}

type Tween = {
  to: number;
  dur: number;
  ease: Ease;
  delay: number;
  t0: number;
  from: number;
  started: boolean;
  onStart?: () => void;
  onComplete?: () => void;
};

/** The colour actually under the ball: the nearest ancestor with an opaque background. */
/** Line colours: the source's cream on a dark page, near black on a light one. */
const LIGHT_INK = [1.0, 0.99216, 0.85882];
const DARK_INK = [0.1, 0.098, 0.098];

function pageColor(el: Element): [number, number, number] {
  for (let n: Element | null = el.parentElement; n; n = n.parentElement) {
    const m = getComputedStyle(n).backgroundColor.match(/[\d.]+/g);
    if (m && m.length >= 3 && !(m.length >= 4 && !(+m[3] > 0))) return [+m[0] / 255, +m[1] / 255, +m[2] / 255];
  }
  return [24 / 255, 22 / 255, 22 / 255];
}

type Controls = { hover: (on: boolean) => void; press: (on: boolean) => void; shown: () => boolean };

/**
 * The glass globe button from labs.griflan.com: fixed bottom-left, a refracting glass
 * ball with an etched lattice and a "T" monogram that coin-spins under the pointer.
 */
export function GlobeOrb({
  href = "/",
  speed = 2.5,
  hoverSpeed = 480,
  spinLogo = true,
}: {
  href?: string;
  speed?: number;
  hoverSpeed?: number;
  spinLogo?: boolean;
}) {
  const router = useRouter();
  const btnRef = useRef<HTMLButtonElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const flatRef = useRef<HTMLSpanElement>(null);
  const controls = useRef<Controls | null>(null);
  const downAt = useRef({ x: 0, y: 0 });
  const [small, setSmall] = useState(true);
  const [live, setLive] = useState(false);
  const [cssFallback, setCssFallback] = useState(false);

  // Read by the loop, so that changing one does not rebuild the WebGL scene.
  const motion = useRef({ speed, hoverSpeed, spinLogo });
  useEffect(() => {
    motion.current = { speed, hoverSpeed, spinLogo };
  }, [speed, hoverSpeed, spinLogo]);

  useEffect(() => {
    const el = btnRef.current;
    const canvas = canvasRef.current;
    if (!el || !canvas) return;

    const X = { presence: 0, dim: 0, press: 0 };
    type Key = keyof typeof X;
    const tweens = new Map<Key, Tween>();
    const tween = (key: Key, to: number, dur: number, ease: Ease, opts: Partial<Tween> = {}) =>
      tweens.set(key, { to, dur, ease, delay: 0, t0: performance.now(), from: 0, started: false, ...opts });
    const runTweens = (now: number) => {
      for (const [k, tw] of tweens) {
        const t = (now - tw.t0) / 1000 - tw.delay;
        if (t < 0) continue;
        if (!tw.started) {
          tw.started = true;
          tw.from = X[k];
          tw.onStart?.();
        }
        const f = Math.min(1, t / tw.dur);
        X[k] = tw.from + (tw.to - tw.from) * tw.ease(f);
        if (f >= 1) {
          tweens.delete(k);
          tw.onComplete?.();
        }
      }
    };

    // spin state: g idle lattice angle, p coin angle, T coin speed
    let g = 0;
    let p = 0;
    let T = 0;
    let spinning = false;
    let settling = false;
    const spring = new Spring(SPRING.response, SPRING.dampingRatio);

    const smallMq = window.matchMedia(SMALL_QUERY);
    const motionMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    let isSmall = smallMq.matches;
    let reduced = motionMq.matches;
    setSmall(isSmall);

    const reset = () => {
      setLive(false);
      spinning = false;
      settling = false;
      p = 0;
      T = 0;
    };
    const show = () => {
      if (X.presence > 0) {
        setLive(true);
        tween("presence", 1, FADE, power1Out);
      } else {
        tween("presence", 1, FADE, power1Out, { delay: SHOW_DELAY, onStart: () => setLive(true) });
      }
    };
    const hide = () => {
      tweens.delete("presence");
      if (X.presence <= 0 || isSmall) {
        X.presence = 0;
        reset();
        return;
      }
      tween("presence", 0, FADE, power1Out, { onComplete: reset });
    };

    const setSpin = (on: boolean) => {
      if (reduced || on === spinning) return;
      if (on) {
        settling = false;
        spinning = true;
        return;
      }
      spinning = false;
      settling = true;
      // settle on the nearest whole turn past where the momentum would carry it
      const projected = p + (T * SPRING.response) / TAU;
      spring.snap(p).addVelocity(T).setTarget(Math.round(projected / TAU) * TAU);
    };
    controls.current = {
      hover: (on) => {
        setSpin(on);
        tween("dim", on ? 1 : 0, FADE, power1Out);
      },
      press: (on) => tween("press", on ? 1 : 0, on ? 0.16 : 0.5, on ? power2Out : elasticOut),
      shown: () => !isSmall,
    };

    // --- GL ---
    const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false });
    let prog: WebGLProgram | null = null;
    let tex: WebGLTexture | null = null;
    let loc: Record<"page" | "ink" | "a" | "b" | "c", WebGLUniformLocation | null> | null = null;
    if (gl) {
      const shader = (type: number, src: string) => {
        const s = gl.createShader(type)!;
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
        return s;
      };
      const vs = shader(gl.VERTEX_SHADER, VERT);
      const fs = shader(gl.FRAGMENT_SHADER, FRAG);
      prog = gl.createProgram()!;
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        console.error(gl.getProgramInfoLog(prog));
        gl.deleteProgram(prog);
        prog = null;
      }
    }
    if (gl && prog) {
      gl.useProgram(prog);
      loc = {
        page: gl.getUniformLocation(prog, "uPage"),
        ink: gl.getUniformLocation(prog, "uInk"),
        a: gl.getUniformLocation(prog, "uA"),
        b: gl.getUniformLocation(prog, "uB"),
        c: gl.getUniformLocation(prog, "uC"),
      };
      tex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, LETTER_SIZE, LETTER_SIZE, 0, gl.RG, gl.FLOAT, bakeLetterField());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.uniform1i(gl.getUniformLocation(prog, "uLetter"), 0);
      gl.clearColor(0, 0, 0, 0);
    }
    // the source's DOM fallback: the CSS globe, faded by presence. Used without WebGL2,
    // and from then on if the GPU drops the context while the orb is showing.
    let flat = !gl || !prog;
    if (flat) setCssFallback(true);
    const onLost = () => {
      flat = true;
      setCssFallback(true);
    };
    canvas.addEventListener("webglcontextlost", onLost);

    // canvas: the ball plus its shadow's reach (1.45 R down-right), pinned to device pixels
    let R = 0;
    let dpr = 1;
    let cx = 0;
    let cy = 0;
    let page = pageColor(el);
    const measure = () => {
      page = pageColor(el);
      const rect = el.getBoundingClientRect();
      R = Math.min(rect.width, rect.height) / 2;
      if (!gl) return;
      dpr = Math.min(MAX_DPR, window.devicePixelRatio || 1);
      const ox = Math.floor((rect.left - 2) * dpr) / dpr - rect.left;
      const oy = Math.floor((rect.top - 2) * dpr) / dpr - rect.top;
      const w = Math.ceil((R * 2.45 - ox) * dpr);
      const h = Math.ceil((R * 2.45 - oy) * dpr);
      canvas.width = w;
      canvas.height = h;
      Object.assign(canvas.style, { left: `${ox}px`, top: `${oy}px`, width: `${w / dpr}px`, height: `${h / dpr}px` });
      cx = R - ox;
      cy = h / dpr - (R - oy);
      gl.viewport(0, 0, w, h);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("resize", measure);
    // A theme switch changes the page colour without a resize, so read it again then.
    const repaint = () => {
      page = pageColor(el);
    };
    const themeMo = new MutationObserver(repaint);
    themeMo.observe(document.documentElement, { attributes: true });
    themeMo.observe(document.body, { attributes: true });
    const schemeMq = window.matchMedia("(prefers-color-scheme: dark)");
    schemeMq.addEventListener("change", repaint);

    const drawFlat = (ink: number[]) => {
      const { spinLogo } = motion.current;
      const turn = spinLogo ? g : g + p;
      el.style.opacity = String(X.presence);
      const globe = flatRef.current;
      if (!globe) return;
      globe.style.color = `rgb(${ink.map((v) => Math.round(v * 255)).join(" ")})`;
      globe.style.transform = `scale(${1 - 0.06 * X.press})`;
      globe.querySelectorAll("ellipse").forEach((ring, i) => {
        ring.setAttribute("rx", String(Math.abs(Math.sin(turn + (i * Math.PI) / MERIDIANS)) * 0.96));
      });
      globe.querySelector<SVGElement>("[data-letter]")!.style.transform = `rotateY(${spinLogo ? p : 0}rad)`;
    };

    let cleared = false;
    const step = (dt: number) => {
      if (X.presence <= 0) {
        if (flat) el.style.opacity = "0";
        else if (!cleared) gl?.clear(gl.COLOR_BUFFER_BIT);
        cleared = true;
        return;
      }
      cleared = false;
      const { speed, hoverSpeed, spinLogo } = motion.current;
      if (!reduced) g = (g + speed * RPM * dt) % TAU;
      if (spinning) {
        const full = hoverSpeed * RPM;
        const top = flat ? Math.max(-FLAT_HOVER_SPEED, Math.min(FLAT_HOVER_SPEED, full)) : full;
        T = top + (T - top) * Math.exp(-SPIN_UP * dt);
        p += T * dt;
      } else if (settling) {
        spring.step(dt);
        p = spring.value;
        T = spring.velocity;
        if (spring.sleeping) {
          settling = false;
          p = 0;
          T = 0;
        }
      }
      const ink = 0.2126 * page[0] + 0.7152 * page[1] + 0.0722 * page[2] > 0.5 ? DARK_INK : LIGHT_INK;
      if (flat || !gl || !loc) {
        drawFlat(ink);
        return;
      }
      const shutter = spinning || settling ? Math.min(Math.PI, Math.abs(T) * SHUTTER_PER_RAD_S) : 0;
      if (spinning) p %= TAU;
      const on = 1 - (1 - X.presence) * Math.min(1, R / SWELL);

      gl.uniform3f(loc.page, page[0], page[1], page[2]);
      gl.uniform3f(loc.ink, ink[0], ink[1], ink[2]);
      gl.uniform4f(loc.a, cx, cy, R, dpr);
      gl.uniform4f(loc.b, on, X.press, g + p, X.dim);
      gl.uniform3f(loc.c, spinLogo ? p : 0, shutter, spinLogo ? shutter : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    // the source's ticker: ratio is the frame's length in 60 Hz frames, floored at a quarter
    let raf = 0;
    let last = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const ratio = last ? (now - last) / (1000 / 60) : 0;
      last = now;
      runTweens(now);
      step(Math.max(ratio, 0.25) / 60);
    };
    raf = requestAnimationFrame(frame);

    const onSmall = () => {
      isSmall = smallMq.matches;
      setSmall(isSmall);
      tweens.delete("presence");
      if (isSmall) hide();
      else {
        measure();
        show();
      }
    };
    const onMotion = () => {
      reduced = motionMq.matches;
    };
    smallMq.addEventListener("change", onSmall);
    motionMq.addEventListener("change", onMotion);
    if (!isSmall) show();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener("webglcontextlost", onLost);
      window.removeEventListener("resize", measure);
      themeMo.disconnect();
      schemeMq.removeEventListener("change", repaint);
      smallMq.removeEventListener("change", onSmall);
      motionMq.removeEventListener("change", onMotion);
      controls.current = null;
      if (gl) {
        gl.deleteTexture(tex);
        gl.deleteProgram(prog);
      }
    };
  }, []);

  const onPointerDown = (e: PointerEvent) => {
    downAt.current = { x: e.clientX, y: e.clientY };
    controls.current?.press(true);
  };
  const onClick = (e: MouseEvent) => {
    if (!controls.current?.shown()) return;
    if (e.detail && Math.hypot(e.clientX - downAt.current.x, e.clientY - downAt.current.y) > DRAG_SLOP) return;
    router.push(href);
  };

  return (
    <button
      ref={btnRef}
      type="button"
      aria-label="Back to the globe"
      inert={!live}
      data-orb-css={cssFallback || undefined}
      className={cn(
        "group fixed z-50 aspect-square cursor-pointer rounded-full",
        "[--r:clamp(5px,100vw/180,20px)] bottom-[calc(2.5*var(--r))] w-[calc(9*var(--r))]",
        "left-[calc(100%/44_-_max(1.68*var(--r),1.68*min(8px,0.75vw)))]",
        "focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-[calc(0.5*var(--r))] focus-visible:outline-[#FFFDDB]",
        small ? "hidden" : "block",
        !live && "pointer-events-none",
      )}
      onClick={onClick}
      onPointerDown={onPointerDown}
      onPointerUp={() => controls.current?.press(false)}
      onPointerCancel={() => controls.current?.press(false)}
      onPointerEnter={(e) => e.pointerType === "mouse" && controls.current?.hover(true)}
      onPointerLeave={() => {
        controls.current?.hover(false);
        controls.current?.press(false);
      }}
      onFocus={(e) => e.currentTarget.matches(":focus-visible") && controls.current?.hover(true)}
      onBlur={() => controls.current?.hover(false)}
    >
      <canvas ref={canvasRef} aria-hidden="true" className={cn("pointer-events-none absolute", cssFallback && "hidden")} />
      {cssFallback && (
        <span
          ref={flatRef}
          aria-hidden="true"
          className="absolute inset-0 overflow-hidden rounded-full border border-current/20 bg-[radial-gradient(circle_at_35%_28%,color-mix(in_oklab,currentColor_4%,transparent),color-mix(in_oklab,currentColor_16%,transparent))] shadow-[calc(0.3*var(--r))_calc(0.5*var(--r))_calc(1.2*var(--r))_0_rgba(0,0,0,0.2)]"
        >
          <svg
            viewBox="-1 -1 2 2"
            className="absolute inset-0 size-full opacity-45 transition-opacity duration-[.35s] group-hover:opacity-25"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
          >
            {Array.from({ length: MERIDIANS }, (_, i) => (
              <ellipse key={i} ry="0.96" vectorEffect="non-scaling-stroke" />
            ))}
            <path d="M-0.96 0H0.96M-0.82 -0.5H0.82M-0.82 0.5H0.82" vectorEffect="non-scaling-stroke" />
          </svg>
          <svg
            data-letter
            viewBox={LOGO_VIEWBOX}
            fill="currentColor"
            className="absolute inset-0 m-auto h-1/4 w-auto"
          >
            {LOGO_INK.map((d) => (
              <path key={d} d={d} />
            ))}
            {LOGO_ACCENT.map((d) => (
              <path key={d} d={d} fill="#cd1c18" />
            ))}
          </svg>
        </span>
      )}
    </button>
  );
}
