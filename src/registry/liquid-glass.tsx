"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";

type Lens = { width: number; height: number; map: string; pull: number };

// Draws how far each point of a rounded box bends the light: not at all in the middle, and more and more
// towards the rim, like the curved edge of a thick piece of glass. Red is sideways, green up and down.
function makeLens(width: number, height: number, corner: number): Lens {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const pen = canvas.getContext("2d")!;
  const image = pen.createImageData(width, height);
  const round = Math.min(corner, width / 2, height / 2);
  const bevel = Math.min(46, Math.min(width, height) * 0.42);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const px = x + 0.5 - width / 2,
        py = y + 0.5 - height / 2;
      const qx = Math.abs(px) - width / 2 + round,
        qy = Math.abs(py) - height / 2 + round;
      const ox = Math.max(qx, 0),
        oy = Math.max(qy, 0),
        out = Math.hypot(ox, oy);
      const depth = round - out - Math.min(Math.max(qx, qy), 0);
      const bend = (1 - Math.min(Math.max(depth / bevel, 0), 1)) ** 2.4;
      // Which way the nearest edge lies.
      const nx = out ? ox / out : +(qx > qy),
        ny = out ? oy / out : +(qx <= qy);
      image.data.set([127.5 - 127.5 * Math.sign(px) * nx * bend, 127.5 - 127.5 * Math.sign(py) * ny * bend, 128, 255], (y * width + x) * 4);
    }
  pen.putImageData(image, 0, 0);
  return { width, height, map: canvas.toDataURL(), pull: bevel * 3.2 };
}

// A piece of clear glass that bends what is behind it at its rim. Only Chromium browsers can bend a
// backdrop; the others show the same glass with a light blur.
export function LiquidGlass({ className = "", children }: { className?: string; children?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const id = `lens-${useId().replace(/\W/g, "")}`;
  const [lens, setLens] = useState<Lens>();

  useEffect(() => {
    if (!/Chrome\//.test(navigator.userAgent)) return;
    const box = ref.current!;
    const sized = new ResizeObserver(() => {
      const { offsetWidth, offsetHeight } = box;
      if (offsetWidth && offsetHeight) setLens(makeLens(offsetWidth, offsetHeight, parseFloat(getComputedStyle(box).borderTopLeftRadius) || 0));
    });
    sized.observe(box);
    return () => sized.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ backdropFilter: lens ? `blur(1px) url(#${id}) saturate(1.2)` : "blur(5px) saturate(1.2)" }}
      className={`relative bg-[light-dark(rgb(255_255_255/0.16),rgb(0_0_0/0.24))] shadow-[inset_0_0_14px_light-dark(rgb(255_255_255/0.45),rgb(255_255_255/0.14)),inset_1.5px_1.5px_1px_-0.5px_rgb(255_255_255/0.85),inset_-1.5px_-1.5px_1px_-0.5px_rgb(255_255_255/0.55),0_12px_32px_-8px_rgb(0_0_0/0.3)] ${className}`}
    >
      {lens && (
        <svg aria-hidden="true" className="absolute size-0">
          <filter id={id} x="0" y="0" width={lens.width} height={lens.height} filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
            <feImage href={lens.map} x="0" y="0" width={lens.width} height={lens.height} preserveAspectRatio="none" result="map" />
            <feDisplacementMap in="SourceGraphic" in2="map" scale={lens.pull} xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </svg>
      )}
      {children}
    </div>
  );
}
