"use client";

import { useEffect, useRef, type ComponentProps } from "react";
import { Playground } from "./playground";
import { Petals } from "./ui/petals";

// Looks the same as the speed prop, which would make the petals or snow jump while the slider moves.
export function useSmoothSpeed(speed: number, count?: number) {
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    for (const fall of boxRef.current!.getAnimations({ subtree: true })) fall.updatePlaybackRate(speed);
  }, [speed, count]);

  return boxRef;
}

function SmoothPetals({ speed = 1, count, ...props }: ComponentProps<typeof Petals>) {
  const boxRef = useSmoothSpeed(speed, count);
  return (
    <div ref={boxRef} className="relative h-dvh">
      <Petals {...props} count={count} speed={1} />
    </div>
  );
}

const sunset = ["#ef3b2d", "#ffc81a"];

export function PetalsDemo() {
  return (
    <Playground
      of={SmoothPetals}
      props={{ colors: sunset, count: 20, speed: 0.5, size: 10 }}
      controls={{
        colors: {
          type: "colors",
          label: "Colours",
          palettes: [
            { name: "Sunset", colors: sunset },
            { name: "Blossom", colors: ["#f9a8c4", "#fbd0de"] },
            { name: "Lavender", colors: ["#8b5cf6", "#c4b5fd"] },
            { name: "Leaves", colors: ["#4d7c0f", "#a3c644"] },
          ],
        },
        count: { type: "range", label: "Petals", min: 5, max: 120 },
        speed: { type: "range", min: 0.1, max: 3, step: 0.05 },
        size: { type: "range", min: 4, max: 80 },
      }}
    />
  );
}
