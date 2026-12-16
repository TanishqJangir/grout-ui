"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Icon } from "@/components/ui/icons";

const methods = [
  { id: "command", label: "Command" },
  { id: "manual", label: "Manual" },
] as const;
type Method = (typeof methods)[number]["id"];

// Command and Manual are separate views. This remounts each time the
// Installation tab opens, so Manual is always what a reader lands on.
export function InstallTabs({ name, manual }: { name: string; manual: ReactNode }) {
  const [method, setMethod] = useState<Method>("manual");
  const id = useId();
  const refs = useRef<Partial<Record<Method, HTMLButtonElement | null>>>({});

  function onKey(event: KeyboardEvent) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    const next = method === "manual" ? "command" : "manual";
    setMethod(next);
    refs.current[next]?.focus();
  }

  return (
    <div className="text-[13.5px]/6">
      <div
        role="tablist"
        aria-label="Installation method"
        onKeyDown={onKey}
        className="mb-6 flex gap-4 border-b border-border"
      >
        {methods.map((m) => (
          <button
            key={m.id}
            ref={(el) => {
              refs.current[m.id] = el;
            }}
            type="button"
            role="tab"
            id={`${id}-${m.id}-tab`}
            aria-selected={method === m.id}
            aria-controls={`${id}-${m.id}`}
            tabIndex={method === m.id ? 0 : -1}
            onClick={() => setMethod(m.id)}
            className="relative flex items-center gap-1.5 pb-2 text-[13px] text-muted-foreground transition-colors after:absolute after:inset-x-0 after:-bottom-px after:h-px after:scale-x-0 after:bg-foreground after:transition-transform after:duration-200 hover:text-foreground focus-visible:outline-none focus-visible:after:h-0.5 focus-visible:after:scale-x-100 aria-selected:font-medium aria-selected:text-foreground aria-selected:after:scale-x-100"
          >
            {m.label}
            {m.id === "command" && (
              <span className="rounded-full border border-border px-1.5 text-[10px] leading-4 font-medium text-muted-foreground">
                Soon
              </span>
            )}
          </button>
        ))}
      </div>

      <div
        key={method}
        role="tabpanel"
        id={`${id}-${method}`}
        aria-labelledby={`${id}-${method}-tab`}
        className="transition-[opacity,translate] duration-200 ease-snappy starting:translate-y-1 starting:opacity-0"
      >
        {method === "manual" ? (
          manual
        ) : (
          <div className="flex flex-col items-center rounded-lg border border-dashed border-border bg-surface px-6 py-10 text-center">
            <span className="flex size-10 items-center justify-center rounded-xl border border-border bg-background text-muted-foreground">
              <Icon name="terminal" className="size-4.5" />
            </span>
            <p className="mt-4 text-[13.5px] font-medium">CLI installation is in development</p>
            <p className="mt-1.5 max-w-[280px] text-[13px]/5.5 text-pretty text-muted-foreground">
              Soon you will add {name} to your project with a single command.
              Until then, the manual steps install it in a few minutes.
            </p>
            <button
              type="button"
              onClick={() => {
                setMethod("manual");
                refs.current.manual?.focus();
              }}
              className="group mt-5 inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-background px-3 text-[13px] font-medium transition-colors hover:bg-accent"
            >
              Install manually
              <Icon name="arrowRight" className="size-3 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
