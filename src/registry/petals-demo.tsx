"use client";

import { useEffect, useRef, useState } from "react";
import { IconButton } from "@/components/ui/icon-button";
import { Petals } from "./ui/petals";

const palettes = [
  { name: "Sunset", colors: ["#ef3b2d", "#ffc81a"] },
  { name: "Blossom", colors: ["#f9a8c4", "#fbd0de"] },
  { name: "Lavender", colors: ["#8b5cf6", "#c4b5fd"] },
  { name: "Leaves", colors: ["#4d7c0f", "#a3c644"] },
];

const sliders = [
  { id: "count", label: "Petals", min: 5, max: 120, step: 1 },
  { id: "speed", label: "Speed", min: 0.1, max: 3, step: 0.05 },
  { id: "size", label: "Size", min: 4, max: 80, step: 1 },
] as const;

const start = { colors: palettes[0].colors, count: 20, speed: 0.5, size: 10 };

// Reads as plain text until it is clicked, then takes a number from the keyboard.
function NumberField({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}) {
  // What is being typed, which may not be a usable number yet.
  const [draft, setDraft] = useState<string | null>(null);

  const finish = () => {
    const typed = parseFloat(draft ?? "");
    if (!Number.isNaN(typed)) {
      const inRange = Math.min(Math.max(typed, min), max);
      onChange(step === 1 ? Math.round(inRange) : inRange);
    }
    setDraft(null);
  };

  return (
    <input
      type="text"
      inputMode="decimal"
      aria-label={`${label} value`}
      value={draft ?? value}
      onFocus={(e) => e.target.select()}
      onChange={(e) => setDraft(e.target.value)}
      onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
      onBlur={finish}
      className="w-10 cursor-text rounded-md px-1.5 py-1 text-foreground tabular-nums outline-none hover:bg-accent focus:bg-background focus:ring-1 focus:ring-foreground/40"
    />
  );
}

// The Petals preview, with a bar to try its props on.
export function PetalsDemo() {
  const boxRef = useRef<HTMLDivElement>(null);
  const [props, setProps] = useState(start);
  const [standalone, setStandalone] = useState(false);
  const { colors, count, speed, size } = props;

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- only known in the browser
    setStandalone(window.self === window.top);
  }, []);

  // Looks the same as the speed prop, which would make the petals jump while the slider moves.
  useEffect(() => {
    for (const fall of boxRef.current!.getAnimations({ subtree: true })) fall.updatePlaybackRate(speed);
  }, [speed, count]);

  return (
    <div className="relative h-dvh">
      <div ref={boxRef}>
        <Petals colors={colors} count={count} size={size} speed={1} />
      </div>
      {/* Only the docs page sets data-canvas on its frame, so the small gallery tiles stay clean. */}
      <div
        role="group"
        aria-label="Try the props"
        data-preview-controls
        className={`absolute bottom-4 left-1/2 w-max max-w-[calc(100%-2rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-x-5 gap-y-3 rounded-xl border border-border bg-surface/90 px-4 py-3 text-xs text-muted-foreground shadow-sm backdrop-blur-md ${
          standalone ? "flex" : "hidden in-[[data-canvas]]:flex"
        }`}
      >
        <div className="flex items-center gap-1.5">
          {palettes.map((palette) => (
            <button
              key={palette.name}
              type="button"
              aria-label={palette.name}
              title={palette.name}
              aria-pressed={palette.colors.join() === colors.join()}
              onClick={() => setProps({ ...props, colors: palette.colors })}
              style={{ background: `linear-gradient(135deg, ${palette.colors[0]} 50%, ${palette.colors[1]} 50%)` }}
              className="size-6 cursor-pointer rounded-full ring-offset-2 ring-offset-surface focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-foreground/40 aria-pressed:ring-2 aria-pressed:ring-foreground"
            />
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          Colours
          {colors.map((color, i) => (
            <label
              key={i}
              title={`Colour ${i + 1}`}
              style={{ background: color }}
              className="relative size-6 rounded-md ring-1 ring-foreground/25 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-foreground/40"
            >
              <input
                type="color"
                aria-label={`Colour ${i + 1}`}
                value={color}
                onChange={(e) => setProps({ ...props, colors: colors.with(i, e.target.value) })}
                className="absolute inset-0 size-full cursor-pointer opacity-0"
              />
            </label>
          ))}
        </div>
        {sliders.map(({ id, label, ...range }) => (
          <div key={id} className="flex items-center gap-2">
            <span className="min-w-9">{label}</span>
            <input
              type="range"
              aria-label={label}
              {...range}
              value={props[id]}
              onChange={(e) => setProps({ ...props, [id]: e.target.valueAsNumber })}
              className="w-24 cursor-pointer accent-foreground"
            />
            <NumberField label={label} {...range} value={props[id]} onChange={(value) => setProps({ ...props, [id]: value })} />
          </div>
        ))}
        <IconButton icon="reset" label="Reset" side="left" onClick={() => setProps(start)} />
      </div>
    </div>
  );
}
