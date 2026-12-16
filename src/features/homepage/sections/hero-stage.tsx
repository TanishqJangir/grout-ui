"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { IconButton } from "@/components/ui/icon-button";
import { LiveStatus } from "@/components/ui/live-status";

const views = ["Preview", "Code"] as const;
type View = (typeof views)[number];

// The live tiles and their source, behind one small toolbar. Reset remounts
// the components, so every animation starts again from its first frame.
export function HeroStage({ preview, code }: { preview: ReactNode; code: ReactNode }) {
  const [view, setView] = useState<View>("Preview");
  const [run, setRun] = useState(0);
  const id = useId();
  const tabs = useRef<Partial<Record<View, HTMLButtonElement | null>>>({});

  function onKey(event: KeyboardEvent) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    const next = view === "Preview" ? "Code" : "Preview";
    setView(next);
    tabs.current[next]?.focus();
  }

  return (
    <div>
      <div className="flex h-11 items-center gap-3 border-b border-border px-3 sm:px-4">
        <div role="tablist" aria-label="Showcase view" onKeyDown={onKey} className="flex gap-0.5 rounded-lg bg-muted p-0.5">
          {views.map((v) => (
            <button
              key={v}
              ref={(el) => {
                tabs.current[v] = el;
              }}
              type="button"
              role="tab"
              id={`${id}-${v}-tab`}
              aria-selected={view === v}
              aria-controls={`${id}-${v}`}
              tabIndex={view === v ? 0 : -1}
              onClick={() => setView(v)}
              className="h-6 rounded-md px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-foreground/40 aria-selected:bg-background aria-selected:text-foreground aria-selected:shadow-[0_0_0_1px_var(--border)]"
            >
              {v}
            </button>
          ))}
        </div>
        <LiveStatus hint="move your cursor across the tiles" />
        <IconButton
          icon="reset"
          label="Restart animations"
          onClick={() => setRun((n) => n + 1)}
          disabled={view !== "Preview"}
          className="ml-auto disabled:pointer-events-none disabled:opacity-40"
        />
      </div>

      <div
        role="tabpanel"
        id={`${id}-${view}`}
        aria-labelledby={`${id}-${view}-tab`}
      >
        {view === "Preview" ? (
          <div key={run} className="transition-opacity duration-500 starting:opacity-0">
            {preview}
          </div>
        ) : (
          <div className="p-3 transition-opacity duration-300 starting:opacity-0 sm:p-4">{code}</div>
        )}
      </div>
    </div>
  );
}
