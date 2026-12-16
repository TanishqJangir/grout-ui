"use client";

import { useEffect, useRef } from "react";

type Blend = "Normal" | "Add" | "Screen" | "Multiply" | "Difference";

// 0 halftone dots, 1 halftone square, 2 Bayer, 3 Floyd-Steinberg, 4 Atkinson.
const GLYPHS = ["●•·. ", "■□▪▫ ", "█▓▒░ ", "▣▤▥▦▧▨▩ ", "◆◇◈○◉◊◌ "];
const COMPOSITE: Record<Blend, GlobalCompositeOperation> = {
  Normal: "source-over",
  Add: "lighter",
  Screen: "screen",
  Multiply: "multiply",
  Difference: "difference",
};
const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

export function AsciiFlowTrail({
  glyphSet = 3,
  scale = 24,
  gamma = 0,
  opacity = 100,
  monochrome = true,
  invertOrder = true,
  blendMode = "Normal",
  radius = 20,
  strength = 82,
  turbulence = 100,
  tint,
  colorMix = 100,
  tail = 100,
  trailBlend = "Screen",
  trackMouse = 100,
  momentum = 42,
  className = "",
}: {
  glyphSet?: 0 | 1 | 2 | 3 | 4;
  scale?: number;
  gamma?: number;
  opacity?: number;
  monochrome?: boolean;
  invertOrder?: boolean;
  blendMode?: Blend;
  radius?: number;
  strength?: number;
  turbulence?: number;
  tint?: string;
  colorMix?: number;
  tail?: number;
  trailBlend?: Blend;
  trackMouse?: number;
  momentum?: number;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const mouse = { x: 100, y: 100 };
    const smooth = { x: 100, y: 100 };
    let trail: { x: number; y: number; life: number }[] = [];
    let time = 0;
    let raf = 0;
    let visible = true;

    const base = GLYPHS[glyphSet];
    const chars = invertOrder ? [...base].reverse().join("") : base;

    // The canvas normalises any CSS colour to #rrggbb, so no parser is needed.
    // Without a tint the trail uses the text colour, so it follows the theme.
    function tintRgb() {
      ctx.fillStyle = tint ?? getComputedStyle(canvas).color;
      const hex = String(ctx.fillStyle);
      if (!hex.startsWith("#")) return [255, 255, 255];
      return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    }

    function draw() {
      time += 0.016;
      const { width, height } = canvas;
      ctx.clearRect(0, 0, width, height);
      const [tintR, tintG, tintB] = tintRgb();

      let targetX = mouse.x;
      let targetY = mouse.y;
      if (trackMouse < 100) {
        // Mix between the mouse and an autonomous loop.
        const k = trackMouse / 100;
        targetX = mouse.x * k + (width / 2 + Math.sin(time) * 150) * (1 - k);
        targetY =
          mouse.y * k + (height / 2 + Math.cos(time * 0.7) * 150) * (1 - k);
      }
      const follow = 1 - (momentum / 100) * 0.95;
      smooth.x += (targetX - smooth.x) * follow;
      smooth.y += (targetY - smooth.y) * follow;

      trail.push({ x: smooth.x, y: smooth.y, life: 1 });
      const maxLength = Math.floor((tail / 100) * 50) + 5;
      while (trail.length > maxLength) trail.shift();
      const decay = 0.02 * (1 - tail / 100) + 0.01;
      trail.forEach((p) => (p.life -= decay));
      trail = trail.filter((p) => p.life > 0);

      const size = Math.max(6, Math.floor((16 * scale) / 100));
      ctx.font = `${size}px monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.globalCompositeOperation = COMPOSITE[blendMode];

      const maxDist = (radius / 100) * 150;
      const cols = Math.ceil(width / size);
      const rows = Math.ceil(height / size);
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const x = col * size + size / 2;
          const y = row * size + size / 2;

          let intensity = 0;
          for (const p of trail) {
            const dist = Math.hypot(x - p.x, y - p.y);
            if (dist >= maxDist) continue;
            const value = (1 - dist / maxDist) * p.life * (strength / 100);
            if (trailBlend === "Add") intensity += value;
            else if (trailBlend === "Multiply") intensity *= value;
            else if (trailBlend === "Difference")
              intensity = Math.abs(intensity - value);
            else if (trailBlend === "Screen")
              intensity = 1 - (1 - intensity) * (1 - value);
            else intensity = Math.max(intensity, value);
          }

          if (turbulence > 0 && intensity > 0)
            intensity +=
              Math.sin(x * 0.01 + time) *
              Math.cos(y * 0.01 + time * 0.7) *
              (turbulence / 1000);
          if (gamma !== 0 && intensity > 0)
            intensity = Math.pow(intensity, 1 - gamma);

          if (glyphSet > 0 && intensity > 0) {
            const dither = 0.2;
            if (glyphSet === 1)
              intensity += (Math.sin(col * 0.5) + Math.cos(row * 0.5)) * dither;
            else if (glyphSet === 2)
              intensity += ((col % 2) + (row % 2)) * dither - dither;
            else if (glyphSet === 3)
              intensity =
                intensity > BAYER[row % 4][col % 4] / 16 ? 1 : intensity * 0.5;
            else intensity += Math.random() * dither - dither / 2;
          }
          intensity = Math.max(0, Math.min(1, intensity));
          if (intensity <= 0.01) continue;

          const char =
            chars[Math.min(chars.length - 1, Math.floor(intensity * chars.length))];
          const alpha = intensity * (opacity / 100);
          if (monochrome) {
            ctx.fillStyle = `rgba(${tintR}, ${tintG}, ${tintB}, ${alpha})`;
          } else {
            // Blend white with the tint, scaled by intensity.
            const m = colorMix / 100;
            const [r, g, b] = [tintR, tintG, tintB].map((c) =>
              Math.round(intensity * (255 * (1 - m) + c * m)),
            );
            ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
          }
          ctx.fillText(char, x, y);
        }
      }
      ctx.globalCompositeOperation = "source-over";
    }

    function loop() {
      raf = 0;
      draw();
      if (visible) raf = requestAnimationFrame(loop);
    }

    const resize = new ResizeObserver(() => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width;
      canvas.height = rect.height;
    });
    // Stop drawing while the canvas is off screen.
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(loop);
    });
    const onMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = event.clientX - rect.left;
      mouse.y = event.clientY - rect.top;
    };

    resize.observe(canvas);
    seen.observe(canvas);
    canvas.addEventListener("pointermove", onMove);
    return () => {
      cancelAnimationFrame(raf);
      resize.disconnect();
      seen.disconnect();
      canvas.removeEventListener("pointermove", onMove);
    };
  }, [
    glyphSet,
    scale,
    gamma,
    opacity,
    monochrome,
    invertOrder,
    blendMode,
    radius,
    strength,
    turbulence,
    tint,
    colorMix,
    tail,
    trailBlend,
    trackMouse,
    momentum,
  ]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className={`block h-75 w-full ${className}`}
    />
  );
}
