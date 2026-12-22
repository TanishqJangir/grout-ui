"use client";

import { useEffect, useRef } from "react";

const COLOURS = ["#ff5a3c", "#ffc24a", "#ff7fa8", "#7fe3d2", "#c3adff", "#fff0c9"];
// Where the water starts in night.webp, from the top.
const HORIZON = 0.75;

type Shell = { x: number; y: number; top: number; speed: number; colour: string };
type Spark = { x: number; y: number; vx: number; vy: number; age: number; life: number; colour: string; size: number };

// Fireworks that go up on their own while on screen, and wherever the sky is pressed. The river
// carries a faint reflection. Fills its parent, which shows night.webp sized to cover from the bottom.
export function Fireworks({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = 0;
    let height = 0;
    let water = 0;
    let shells: Shell[] = [];
    let sparks: Spark[] = [];

    const pick = () => COLOURS[Math.floor(Math.random() * COLOURS.length)];

    function burst(x: number, y: number, colour: string) {
      const size = Math.min(width, height * 1.3) * (0.24 + Math.random() * 0.14);
      const second = Math.random() < 0.5 ? pick() : colour;
      // Two rings and a heart, thrown evenly so the flower comes out round.
      for (const [count, reach, tone] of [[54, 1, colour], [32, 0.62, second], [14, 0.28, "#fff0c9"]] as const) {
        const turn = Math.random() * 6.28;
        for (let i = 0; i < count; i++) {
          const a = turn + (i / count) * Math.PI * 2;
          const v = size * reach * (0.94 + Math.random() * 0.12) * 2.1;
          sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life: 1.5 + Math.random() * 0.8, colour: tone, size: reach > 0.9 ? 2.4 : 1.8 });
        }
      }
    }

    function launch(x: number, top: number) {
      shells.push({ x, y: water, top, speed: (water - top) * 1.75, colour: pick() });
    }

    function dot(x: number, y: number, size: number, alpha: number) {
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, 6.29);
      ctx.fill();
      // Squashed and rippled in the river.
      ctx.globalAlpha = alpha * 0.28;
      ctx.fillRect(x - size * 3 + Math.sin(y * 0.3) * 4, water + (water - y) * 0.32, size * 6, 1.4);
    }

    function draw(dt: number) {
      // Fades what is there instead of clearing it, which leaves the trails.
      ctx.globalCompositeOperation = "destination-out";
      ctx.globalAlpha = 1 - Math.exp(-dt * 5.5);
      ctx.fillRect(0, 0, width, height);
      ctx.globalCompositeOperation = "lighter";

      shells = shells.filter((shell) => {
        shell.speed = Math.max(shell.speed - (water - shell.top) * 1.5 * dt, 40);
        shell.y -= shell.speed * dt;
        ctx.fillStyle = "#ffe2a6";
        dot(shell.x + Math.sin(shell.y * 0.05) * 1.5, shell.y, 1.8, 0.9);
        if (shell.y > shell.top) return true;
        burst(shell.x, shell.y, shell.colour);
        return false;
      });
      sparks = sparks.filter((spark) => {
        spark.age += dt;
        const drag = Math.exp(-dt * 2.1);
        spark.vx *= drag;
        spark.vy = spark.vy * drag + 34 * dt;
        spark.x += spark.vx * dt;
        spark.y += spark.vy * dt;
        const left = 1 - spark.age / spark.life;
        if (left <= 0) return false;
        ctx.fillStyle = spark.colour;
        // Crackles as it dies.
        dot(spark.x, spark.y, spark.size, left < 0.35 && Math.random() < 0.5 ? 0.1 : Math.min(left * 1.6, 1));
        return true;
      });
      ctx.globalAlpha = 1;
    }

    const resize = new ResizeObserver(() => {
      const ratio = Math.min(devicePixelRatio, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      // The picture is 16 by 9, covers the box and sits on its bottom edge.
      const picture = Math.max(height, (width * 9) / 16);
      water = height - picture * (1 - HORIZON);
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (!still) return;
      // One moment of the show, held.
      sparks = [];
      for (const [x, y] of [[0.2, 0.3], [0.5, 0.16], [0.8, 0.34]]) burst(width * x, water * y, pick());
      for (let i = 0; i < 40; i++) draw(1 / 60);
    });
    resize.observe(canvas);
    if (still) return () => resize.disconnect();

    let frame = 0;
    let before = 0;
    let next = 0;
    const step = (now: number) => {
      const dt = Math.min((now - before) / 1000, 0.04);
      before = now;
      next -= dt;
      if (next <= 0) {
        launch(width * (0.08 + Math.random() * 0.84), water * (0.12 + Math.random() * 0.42));
        next = 0.45 + Math.random() * 0.9;
      }
      draw(dt);
      frame = requestAnimationFrame(step);
    };
    const seen = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (!entry.isIntersecting) return;
      before = performance.now();
      frame = requestAnimationFrame(step);
    });
    seen.observe(canvas);

    const press = (e: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      launch(e.clientX - box.left, Math.min(e.clientY - box.top, water * 0.85));
    };
    canvas.addEventListener("pointerdown", press);

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      seen.disconnect();
      canvas.removeEventListener("pointerdown", press);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden className={className} />;
}
