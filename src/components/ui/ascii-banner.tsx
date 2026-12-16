"use client";

import { useEffect, useRef } from "react";

const RAMP = " .:-=+*#%@";
const MONO = "ui-monospace, Menlo, Consolas, monospace";
const FRAME_MS = 1000 / 24;
const INTRO_MS = 1400;

// Stable pseudo-random value in [0, 1) for a cell.
function cellNoise(x: number, y: number) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

// How much of each cell is covered by the word, stretched to fill the grid.
function wordCoverage(
  word: string,
  family: string,
  cols: number,
  rows: number,
) {
  const scale = 4;
  const canvas = document.createElement("canvas");
  canvas.width = cols * scale;
  canvas.height = rows * scale;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.font = `700 200px ${family}`;
  ctx.letterSpacing = "10px";
  const box = ctx.measureText(word);
  const left = box.actualBoundingBoxLeft;
  const textWidth = left + box.actualBoundingBoxRight;
  const textHeight = box.actualBoundingBoxAscent + box.actualBoundingBoxDescent;
  const padY = 2 * scale;
  ctx.scale(canvas.width / textWidth, (canvas.height - padY * 2) / textHeight);
  ctx.fillText(
    word,
    left,
    box.actualBoundingBoxAscent +
      (padY * textHeight) / (canvas.height - padY * 2),
  );
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const cover = new Float32Array(cols * rows);
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const cell = Math.floor(y / scale) * cols + Math.floor(x / scale);
      cover[cell] += data[(y * canvas.width + x) * 4 + 3] / 255 / scale ** 2;
    }
  }
  return cover;
}

export function AsciiBanner({
  word,
  accentColor = "#ff6b35",
  className = "",
}: {
  word: string;
  accentColor?: string;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pointer = { x: -999, y: -999, power: 0, target: 0 };
    let raf = 0;
    let last = 0;
    let start = 0;
    let visible = true;
    let disposed = false;
    let grid: ReturnType<typeof build> | null = null;

    function build() {
      const { width, height } = canvas.getBoundingClientRect();
      const small = width < 640;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      const ctx = canvas.getContext("2d")!;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = `500 ${small ? 7 : 11}px ${MONO}`;
      ctx.textBaseline = "top";
      // At least one cell, so a hidden (zero-size) banner does not throw.
      const cols = Math.max(1, Math.floor(width / (small ? 4 : 6.5)));
      const rows = Math.max(1, Math.floor(height / (small ? 7 : 10.5)));
      const family = getComputedStyle(canvas).fontFamily;
      return {
        ctx,
        width,
        height,
        cw: width / cols,
        ch: height / rows,
        cols,
        rows,
        cover: wordCoverage(word, family, cols, rows),
      };
    }

    function draw(now: number) {
      if (!grid) return;
      const { ctx, width, height, cw, ch, cols, rows, cover } = grid;
      const ink = getComputedStyle(canvas).color;
      const t = still ? 0 : now / 1000;
      const intro = still ? 1 : Math.min((now - start) / INTRO_MS, 1);
      const radius = Math.min(width * 0.16, 190);
      pointer.power += (pointer.target - pointer.power) * 0.14;
      ctx.clearRect(0, 0, width, height);

      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const dx = (x + 0.5) * cw - pointer.x;
          const dy = (y + 0.5) * ch - pointer.y;
          const dist = Math.hypot(dx, dy);
          const near = Math.max(0, 1 - dist / radius) * pointer.power;

          // Pull the sample point towards the cursor, which bulges the letters.
          const ripple = near * Math.sin(dist * 0.06 - t * 7) * 5;
          const sx = Math.round(x - (dx / (dist || 1)) * ripple);
          const sy = Math.round(y - (dy / (dist || 1)) * ripple * 0.6);
          const inside =
            sx >= 0 && sx < cols && sy >= 0 && sy < rows
              ? cover[sy * cols + sx]
              : 0;

          const noise = cellNoise(x, y);
          if (noise * 0.6 + (x / cols) * 0.4 > intro * 1.05) continue;
          const wave =
            Math.sin(x * 0.11 + t * 0.9) +
            Math.sin(y * 0.34 - t * 0.7) +
            Math.sin((x + y) * 0.07 + t * 0.5);

          let char = " ";
          if (inside > 0.12) {
            const tone = inside * (0.8 + wave * 0.08) + noise * 0.12;
            char = RAMP[Math.max(2, Math.min(9, Math.floor(tone * 10)))];
            ctx.fillStyle = near > 0.08 + noise * 0.35 ? accentColor : ink;
            ctx.globalAlpha = 1;
          } else {
            const tone = wave * 0.5 + noise * 1.1 + near * 1.6;
            if (tone > 1.15) char = tone > 1.7 ? ":" : ".";
            ctx.fillStyle = near > 0.15 ? accentColor : ink;
            ctx.globalAlpha = near > 0.15 ? 0.55 : 0.35;
          }
          if (char !== " ") ctx.fillText(char, x * cw, y * ch);
        }
      }
      ctx.globalAlpha = 1;
    }

    function loop(now: number) {
      raf = 0;
      if (!start) start = now;
      if (now - last >= FRAME_MS) {
        last = now;
        draw(now);
      }
      if (visible && !still) raf = requestAnimationFrame(loop);
    }
    function play() {
      if (!raf && !disposed) raf = requestAnimationFrame(loop);
    }
    function redraw() {
      last = 0;
      play();
    }

    const resize = new ResizeObserver(() => {
      grid = build();
      redraw();
    });
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) play();
    });
    // With reduced motion there is no loop, so repaint when the theme changes.
    const theme = new MutationObserver(redraw);
    const scheme = matchMedia("(prefers-color-scheme: dark)");
    const onMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
      pointer.target = 1;
    };
    const onLeave = () => {
      pointer.target = 0;
    };

    document.fonts
      .load(`700 200px ${getComputedStyle(canvas).fontFamily}`, word)
      .catch(() => undefined)
      .then(() => {
        if (disposed) return;
        resize.observe(canvas);
        seen.observe(canvas);
      });
    if (still) {
      theme.observe(document.documentElement, { attributes: true });
      scheme.addEventListener("change", redraw);
    } else {
      canvas.addEventListener("pointermove", onMove);
      canvas.addEventListener("pointerleave", onLeave);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      resize.disconnect();
      seen.disconnect();
      theme.disconnect();
      scheme.removeEventListener("change", redraw);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
    };
  }, [word, accentColor]);

  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={word}
      className={`block aspect-4/1 w-full ${className}`}
    />
  );
}
