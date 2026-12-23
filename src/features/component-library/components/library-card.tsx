import Link from "next/link";
import type { ReactNode } from "react";

// Columns follow the room the sidebar leaves, not the window: LibraryPage is the
// container. Few and large, so each component can be seen.
export const cardGrid =
  "mt-4 grid gap-x-6 gap-y-10 @min-[600px]:grid-cols-2 @min-[1240px]:grid-cols-3";

// A component running in a frame, and its name.
export function LibraryCard({
  href,
  title,
  ratio = "aspect-[16/10]",
  children,
}: {
  href: string;
  title: string;
  ratio?: string;
  children: ReactNode;
}) {
  return (
    <div className="group relative">
      <div className={`relative overflow-hidden rounded-2xl bg-surface ${ratio}`}>
        <div className="absolute inset-0 transition-transform duration-700 ease-snappy group-hover:scale-[1.025] motion-reduce:transform-none">
          {children}
        </div>
        {/* Drawn over the preview, so its edge shows whatever the component's colours. */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 z-20 rounded-2xl ring-1 ring-border transition-shadow duration-300 ring-inset group-hover:ring-foreground/25"
        />
      </div>
      {/* Stretched over the card, preview included. */}
      <Link
        href={href}
        className="mt-3 block truncate px-1 text-[15px] font-medium tracking-[-0.01em] outline-none after:absolute after:inset-0 after:rounded-2xl after:focus-visible:outline-2 after:focus-visible:outline-offset-4 after:focus-visible:outline-foreground"
      >
        {title}
      </Link>
    </div>
  );
}
