"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useId, useRef } from "react";
import { siteConfig } from "@/lib/site";
import { Icon } from "./icons";

const links = [
  { href: "/component", label: "Components" },
  { href: "/background", label: "Backgrounds" },
  { href: "/section", label: "Sections" },
  { href: "/landing-page", label: "Landing pages" },
];

// The site's main links, shared by the header and the homepage.
export function SiteNav({ className = "" }: { className?: string }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className={`items-center gap-0.5 ${className}`}>
      {links.map(({ href, label }) => {
        const inside = pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={pathname === href ? "page" : inside ? "true" : undefined}
            className="flex h-8 items-center rounded-lg px-2 text-sm whitespace-nowrap sm:px-3 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-foreground/40 aria-[current]:text-foreground"
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

// The same links as a dropdown, for the sidebar. It grows with the list above.
export function SiteMenu() {
  const pathname = usePathname();
  const id = useId();
  const menu = useRef<HTMLElement>(null);
  const isCurrent = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  return (
    <>
      <button
        type="button"
        popoverTarget={id}
        className="flex h-9 w-full items-center justify-between rounded-lg px-3 text-sm font-medium transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:-outline-offset-2"
      >
        <span className="sr-only">Browse: </span>
        {links.find(({ href }) => isCurrent(href))?.label}
        <Icon name="chevronDown" className="size-3.5 text-muted-foreground" />
      </button>
      {/* Popovers sit in the top layer, so this is placed against the window: the sidebar
          always starts at its top left, and the button ends 148px down. */}
      <nav
        ref={menu}
        id={id}
        popover="auto"
        aria-label="Main"
        className="fixed inset-auto top-[152px] left-3 w-[232px] rounded-xl border border-border bg-surface p-1 text-foreground shadow-xl shadow-black/20 transition-[opacity,translate] duration-150 ease-snappy starting:open:-translate-y-1 starting:open:opacity-0"
      >
        {links.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            onClick={() => menu.current?.hidePopover()}
            aria-current={pathname === href ? "page" : isCurrent(href) ? "true" : undefined}
            className="group flex h-9 items-center justify-between rounded-lg px-3 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 aria-[current]:text-foreground"
          >
            {label}
            <Icon name="check" className="hidden size-3.5 group-aria-[current]:block" />
          </Link>
        ))}
      </nav>
    </>
  );
}

export function GitHubLink() {
  return (
    <a
      href={siteConfig.repoUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Grout UI on GitHub"
      className="flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
    >
      <svg viewBox="0 0 24 24" aria-hidden className="size-4 shrink-0" fill="currentColor">
        <path d="M12 .5A11.5 11.5 0 0 0 8.36 22.92c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.58.23 2.75.11 3.04.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
      </svg>
    </a>
  );
}
