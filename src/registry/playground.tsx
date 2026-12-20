"use client";

import { useEffect, useRef, useState, type ComponentType, type PointerEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { IconButton } from "@/components/ui/icon-button";
import { Icon } from "@/components/ui/icons";

// How one prop can be changed. `value` is where it starts when the demo does not pass the prop:
// the component's own default.
export type Control = { label?: string } & (
  | { type: "range"; min: number; max: number; step?: number; value?: number }
  // For a list: how many of its items to show. `replay` mounts the component afresh.
  | { type: "items"; min: number; replay?: boolean }
  // `optional` leaves the prop out while the field is empty.
  | { type: "text"; wide?: boolean; optional?: boolean; value?: string }
  // Words, separated by commas.
  | { type: "words" }
  | { type: "color"; value?: string }
  | { type: "colors"; palettes: { name: string; colors: string[] }[] }
  | { type: "toggle"; value?: boolean }
  | { type: "select"; options: [value: string | number, label: string][]; value?: string | number }
);

const field =
  "rounded-md px-1.5 py-1 text-foreground outline-none hover:bg-accent focus:bg-background focus:ring-1 focus:ring-foreground/40";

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
      className={`w-10 cursor-text tabular-nums ${field}`}
    />
  );
}

function WordsField({ label, value, onChange }: { label: string; value: string[]; onChange: (value: string[]) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <input
      type="text"
      aria-label={label}
      value={draft ?? value.join(", ")}
      onChange={(e) => {
        setDraft(e.target.value);
        const words = e.target.value.split(",").map((word) => word.trim()).filter(Boolean);
        if (words.length) onChange(words);
      }}
      onBlur={() => setDraft(null)}
      className={`w-56 bg-muted ${field}`}
    />
  );
}

function ColorWell({ label, value, onChange }: { label: string; value?: string; onChange: (value: string) => void }) {
  return (
    <label
      title={label}
      style={{ background: value ?? "currentColor" }}
      className="relative size-6 shrink-0 rounded-md ring-1 ring-foreground/25 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-foreground/40"
    >
      <input
        type="color"
        aria-label={label}
        value={value ?? "#808080"}
        onChange={(e) => onChange(e.target.value)}
        className="absolute inset-0 size-full cursor-pointer opacity-0"
      />
    </label>
  );
}

/* eslint-disable @typescript-eslint/no-explicit-any -- the values belong to whichever component is shown */
function Field({
  label,
  control,
  value,
  most,
  onChange,
}: {
  label: string;
  control: Control;
  value: any;
  most: number;
  onChange: (value: any) => void;
}) {
  switch (control.type) {
    case "range":
    case "items": {
      const { min, max, step = 1 } = control.type === "range" ? control : { min: control.min, max: most };
      return (
        <>
          <input
            type="range"
            aria-label={label}
            min={min}
            max={max}
            step={step}
            value={value}
            onChange={(e) => onChange(e.target.valueAsNumber)}
            className="w-20 cursor-pointer accent-foreground"
          />
          <NumberField label={label} min={min} max={max} step={step} value={value} onChange={onChange} />
        </>
      );
    }
    case "text":
      return (
        <input
          type="text"
          aria-label={label}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`bg-muted ${control.wide ? "w-56" : "w-32"} ${field}`}
        />
      );
    case "words":
      return <WordsField label={label} value={value} onChange={onChange} />;
    case "color":
      return <ColorWell label={label} value={value} onChange={onChange} />;
    case "colors":
      return (
        <div className="flex items-center gap-1.5">
          {value.map((color: string, i: number) => (
            <ColorWell key={i} label={`${label} ${i + 1}`} value={color} onChange={(next) => onChange(value.with(i, next))} />
          ))}
          {control.palettes.map(({ name, colors }) => (
            <button
              key={name}
              type="button"
              aria-label={name}
              title={name}
              aria-pressed={colors.join() === value.join()}
              onClick={() => onChange(colors)}
              style={{ background: `linear-gradient(135deg, ${colors[0]} 50%, ${colors[1]} 50%)` }}
              className="size-6 cursor-pointer rounded-full ring-offset-2 ring-offset-surface first-of-type:ml-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-foreground/40 aria-pressed:ring-2 aria-pressed:ring-foreground"
            />
          ))}
        </div>
      );
    case "toggle":
      return (
        <input
          type="checkbox"
          aria-label={label}
          checked={value}
          onChange={(e) => onChange(e.target.checked)}
          className="size-4 cursor-pointer accent-foreground"
        />
      );
    case "select":
      return (
        <select
          aria-label={label}
          value={value}
          onChange={(e) => onChange(control.options.find(([option]) => String(option) === e.target.value)![0])}
          className={`cursor-pointer bg-muted ${field}`}
        >
          {control.options.map(([option, name]) => (
            <option key={option} value={option} className="bg-background">
              {name}
            </option>
          ))}
        </select>
      );
  }
}

type Spot = { x: number; y: number };

// Keeps a box inside the window. A spot is how far it is from its usual place, bottom centre.
function inside(box: HTMLElement, { x, y }: Spot): Spot {
  const side = Math.max(0, (window.innerWidth - box.offsetWidth) / 2 - 8);
  const up = Math.max(0, window.innerHeight - box.offsetHeight - 24);
  return { x: Math.min(Math.max(x, -side), side), y: Math.min(Math.max(y, -up), 8) };
}

const at = ({ x, y }: Spot) => ({ left: `calc(50% + ${x}px)`, bottom: `calc(1rem - ${y}px)` });

// The "Try the props" button and the bar it opens. Both can be dragged anywhere in the window.
function Floating({ onReset, children }: { onReset: () => void; children: ReactNode }) {
  const [standalone, setStandalone] = useState(false);
  const [open, setOpen] = useState(false);
  const [barSpot, setBarSpot] = useState<Spot>({ x: 0, y: 0 });
  const [buttonSpot, setButtonSpot] = useState<Spot>({ x: 0, y: 0 });
  const barRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const drag = useRef({ on: false, moved: false, x: 0, y: 0 });

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- only known in the browser
    setStandalone(window.self === window.top);
    const onResize = () => {
      setBarSpot((spot) => inside(barRef.current!, spot));
      setButtonSpot((spot) => inside(buttonRef.current!, spot));
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const toggle = (next: boolean) => {
    // The bar opens where the button is, and the button follows a bar that was dragged.
    if (next) setBarSpot(inside(barRef.current!, buttonSpot));
    else if (drag.current.moved) setButtonSpot(inside(buttonRef.current!, barSpot));
    drag.current.moved = false;
    flushSync(() => setOpen(next));
    // The focus follows too, as the one that closes can no longer hold it.
    (next ? barRef : buttonRef).current?.focus({ preventScroll: true });
  };

  const dragging = (spot: Spot, setSpot: (spot: Spot) => void) => ({
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      const target = e.target as Element;
      const control = target.closest("input, select, label, button");
      if (e.button || (control && control !== e.currentTarget)) return;
      // A finger scrolls a tall bar, so there it drags by the handle only.
      if (e.pointerType !== "mouse" && e.currentTarget === barRef.current && !target.closest("[data-handle]")) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      // The bar remembers that it was moved until it closes; each press of the button starts anew.
      const moved = e.currentTarget === barRef.current && drag.current.moved;
      drag.current = { on: true, moved, x: e.clientX - spot.x, y: e.clientY - spot.y };
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      const from = drag.current;
      if (!from.on) return;
      const next = { x: e.clientX - from.x, y: e.clientY - from.y };
      // A few pixels of slack, so a shaky click is still a click.
      if (!from.moved && Math.hypot(next.x - spot.x, next.y - spot.y) < 5) return;
      from.moved = true;
      setSpot(inside(e.currentTarget, next));
    },
    onLostPointerCapture: () => {
      drag.current.on = false;
    },
  });

  // Only the docs page sets data-canvas on its frame, so the small gallery tiles stay clean.
  const look = `fixed z-70 -translate-x-1/2 origin-bottom items-center border border-border bg-surface/90 text-xs text-muted-foreground shadow-sm backdrop-blur-md transition-[opacity,scale,translate,color] duration-400 ease-snappy select-none motion-reduce:transition-none ${
    standalone ? "flex" : "hidden in-[[data-canvas]]:flex"
  }`;

  // Both stay in the page, so that closing is animated too. `inert` takes the hidden one out of reach.
  return (
    <>
      <div
        ref={barRef}
        role="group"
        tabIndex={-1}
        inert={!open}
        aria-label="Try the props"
        data-preview-controls
        style={at(barSpot)}
        {...dragging(barSpot, setBarSpot)}
        className={`${look} max-h-[45dvh] w-max max-w-[calc(100vw-2rem)] cursor-grab flex-wrap justify-center gap-x-4 gap-y-2 overflow-y-auto rounded-xl px-4 py-2.5 outline-none active:cursor-grabbing ${open ? "" : "translate-y-4 scale-90 opacity-0"}`}
      >
        <span data-handle aria-hidden title="Drag to move" className="-mx-2 grid size-7 touch-none place-items-center">
          <Icon name="dots" className="size-4" />
        </span>
        {children}
        <div className="flex items-center gap-1">
          <IconButton icon="reset" label="Reset" side="left" onClick={onReset} />
          <IconButton icon="x" label="Hide" side="left" onClick={() => toggle(false)} />
        </div>
      </div>
      <button
        ref={buttonRef}
        inert={open}
        type="button"
        data-preview-controls
        style={at(buttonSpot)}
        {...dragging(buttonSpot, setButtonSpot)}
        onClick={(e) => {
          // Letting go after a drag is a click too. The keyboard's clicks have no detail.
          if (!drag.current.moved || !e.detail) toggle(true);
        }}
        className={`${look} cursor-pointer touch-none gap-2 rounded-full px-3.5 py-2 font-medium whitespace-nowrap hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground/40 active:cursor-grabbing ${open ? "scale-50 opacity-0" : ""}`}
      >
        <Icon name="sliders" className="size-4" />
        Try the props
      </button>
    </>
  );
}

// Shows a component with a button that opens a bar to try its props on.
export function Playground<P extends object>({
  of: Component,
  props,
  controls,
}: {
  of: ComponentType<P>;
  props: NoInfer<P>;
  controls: { [K in keyof NoInfer<P>]?: Control };
}) {
  const entries = Object.entries(controls) as [string, Control][];
  const given = props as Record<string, any>;
  const [start] = useState(() =>
    Object.fromEntries(
      entries.map(([name, control]) => [
        name,
        control.type === "items"
          ? given[name].length
          : (given[name] ?? ("value" in control ? control.value : control.type === "text" ? "" : undefined)),
      ]),
    ),
  );
  const [values, setValues] = useState(start);

  // Lists keep their identity until their count changes, as some components rebuild on a new one.
  const [lists, setLists] = useState<Record<string, any[]>>({});
  const change = (name: string, control: Control, value: any) => {
    setValues((now) => ({ ...now, [name]: value }));
    if (control.type === "items") setLists((now) => ({ ...now, [name]: given[name].slice(0, value) }));
  };

  const live = { ...props } as Record<string, any>;
  for (const [name, control] of entries)
    live[name] =
      control.type === "items"
        ? (lists[name] ?? given[name])
        : control.type === "text" && control.optional
          ? values[name] || undefined
          : values[name];
  const replay = entries.filter(([, control]) => control.type === "items" && control.replay).map(([name]) => values[name]);

  return (
    <>
      <Component key={replay.join()} {...(live as P)} />
      <Floating
        onReset={() => {
          setValues(start);
          setLists({});
        }}
      >
        {entries.map(([name, control]) => {
          const label = control.label ?? name[0].toUpperCase() + name.slice(1);
          return (
            <div key={name} className="flex items-center gap-2">
              <span className="min-w-9">{label}</span>
              <Field
                label={label}
                control={control}
                value={values[name]}
                most={control.type === "items" ? given[name].length : 0}
                onChange={(value) => change(name, control, value)}
              />
            </div>
          );
        })}
      </Floating>
    </>
  );
}
