import type { ReactNode } from "react";

// The page is one framed column; sections are rows of tiles and the 1px
// lines between them are the grout, the same idea as the logo.
export const frame = "mx-auto w-full max-w-[1240px] sm:border-x sm:border-border";

export function Section({
  id,
  label,
  children,
  className = "",
}: {
  id?: string;
  label?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      id={id}
      aria-label={label}
      className={`relative scroll-mt-14 border-t border-border ${className}`}
    >
      {/* Where the grout lines cross. */}
      <span aria-hidden className="absolute -top-[5px] -left-[5px] hidden size-[9px] sm:block">
        <Cross />
      </span>
      <span aria-hidden className="absolute -top-[5px] -right-[5px] hidden size-[9px] sm:block">
        <Cross />
      </span>
      {children}
    </section>
  );
}

function Cross() {
  return (
    <svg viewBox="0 0 9 9" className="size-full text-muted-foreground/60">
      <path d="M4.5 0v9M0 4.5h9" stroke="currentColor" />
    </svg>
  );
}

// Mono index above each section heading, e.g. "02 — Library".
export function Eyebrow({ index, children }: { index: string; children: ReactNode }) {
  return (
    <p className="flex items-center gap-2.5 font-mono text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
      <span className="text-brand">{index}</span>
      <span aria-hidden className="h-px w-6 bg-border" />
      {children}
    </p>
  );
}
