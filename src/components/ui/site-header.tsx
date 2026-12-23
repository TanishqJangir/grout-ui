import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "./icons";
import { GitHubLink, SiteNav } from "./site-nav";
import { ThemeToggle } from "./theme-toggle";

// The bar across the top of every page. `before` sits left of the logo (the
// docs menu button), `after` left of the icons (the docs search).
export function SiteHeader({ before, after }: { before?: ReactNode; after?: ReactNode }) {
  return (
    <header className="grid h-16 shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-4 px-4 sm:px-6">
      <div className="flex items-center gap-1">
        {before}
        <Link
          href="/"
          aria-label="Grout UI home"
          className="flex items-center gap-2.5 rounded-md text-[15px] font-medium tracking-[-0.01em] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          <Logo className="size-[18px]" />
          Grout UI
        </Link>
      </div>
      <SiteNav className="hidden md:flex" />
      <div className="col-start-3 flex items-center justify-end gap-1">
        {after}
        <GitHubLink />
        <ThemeToggle />
      </div>
    </header>
  );
}
