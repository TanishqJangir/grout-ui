"use client";

import type { ComponentProps } from "react";
import { useSmoothSpeed } from "./petals-demo";
import { Playground } from "./playground";
import { Snowfall } from "./ui/snowfall";

// Plain dark in both themes, as white snow would not show on a light page. The snow itself has no background.
function SmoothSnowfall({ speed = 1, count, ...props }: ComponentProps<typeof Snowfall>) {
  const boxRef = useSmoothSpeed(speed, count);
  return (
    <div ref={boxRef} className="relative h-dvh bg-[#09090a]">
      <Snowfall {...props} count={count} speed={1} />
    </div>
  );
}

export function SnowfallDemo() {
  return (
    <Playground
      of={SmoothSnowfall}
      props={{ design: "mixed", color: "#ffffff", count: 100, speed: 0.45, size: 8, thickness: 0.5 }}
      controls={{
        design: {
          type: "select",
          options: [["mixed", "Mixed"], ["star", "Star"], ["fern", "Fern"], ["plate", "Plate"]],
        },
        color: { type: "color", label: "Colour" },
        count: { type: "range", label: "Flakes", min: 10, max: 300 },
        speed: { type: "range", min: 0.1, max: 3, step: 0.05 },
        size: { type: "range", min: 2, max: 80 },
        thickness: { type: "range", min: 0.1, max: 3, step: 0.1 },
      }}
    />
  );
}
