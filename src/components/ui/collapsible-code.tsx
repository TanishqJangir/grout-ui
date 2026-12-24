"use client";

import { useRef, useState, type ReactNode } from "react";
import { Icon } from "./icons";

// Long code sits in a box whose height never changes. Closed, it is still and faded at the
// bottom; Expand lets it scroll inside the same box.
export function CollapsibleCode({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  function toggle() {
    setOpen(!open);
    // Closed, it always shows the first lines.
    if (open) box.current?.firstElementChild?.scrollTo(0, 0);
  }

  return (
    // The bottom padding lets the last lines scroll clear of the button, which lies over them.
    <div ref={box} className={`relative [&>pre]:h-80 [&>pre]:pb-16 ${open ? "" : "[&>pre]:overflow-hidden"}`}>
      {children}
      <div
        className={`pointer-events-none absolute inset-x-0 bottom-0 flex h-24 items-end justify-center rounded-b-lg pb-4 ${
          open ? "" : "bg-linear-to-t from-surface from-35% to-transparent"
        }`}
      >
        <button
          type="button"
          aria-expanded={open}
          onClick={toggle}
          className="pointer-events-auto flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-accent px-3 text-[13px] font-medium transition-colors duration-150 hover:bg-primary hover:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
        >
          {open ? "Collapse" : "Expand"}
          <Icon name="chevronDown" className={`size-3.5 ${open ? "rotate-180" : ""}`} />
        </button>
      </div>
    </div>
  );
}
