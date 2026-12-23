"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { IconButton } from "@/components/ui/icon-button";
import { Icon, Logo } from "@/components/ui/icons";
import { GitHubLink, SiteNav } from "@/components/ui/site-nav";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { componentHref, library, libraryOf } from "@/registry";
import { useIsMac, useWorkspace } from "@/features/component-library/workspace-context";

const row =
  "flex h-8 items-center rounded-lg px-3 text-sm transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 aria-[current=page]:bg-accent aria-[current=page]:text-foreground";

// Beside the content on wide screens, and the menu on small ones (with onClose).
export function Sidebar({ onClose }: { onClose?: () => void }) {
  const pathname = usePathname();
  const lib = library(libraryOf(pathname));
  const { setSearchOpen, setNavCollapsed } = useWorkspace();
  const isMac = useIsMac();
  const nav = useRef<HTMLElement>(null);

  // In a long library the current entry can sit below the fold.
  useEffect(() => {
    nav.current?.querySelector("[aria-current=page]")?.scrollIntoView({ block: "nearest" });
  }, [pathname]);

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center justify-between pr-3 pl-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-md text-[15px] font-medium tracking-[-0.01em] focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          <Logo className="size-[18px]" />
          Grout UI
        </Link>
        {onClose ? (
          <IconButton icon="x" label="Close navigation" onClick={onClose} />
        ) : (
          <IconButton
            icon="panelLeftClose"
            label={`Close sidebar · ${isMac ? "⌘" : "Ctrl "}B`}
            aria-keyshortcuts={isMac ? "Meta+B" : "Control+B"}
            onClick={() => setNavCollapsed(true)}
          />
        )}
      </div>

      <div className="px-3">
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="flex h-9 w-full items-center gap-2 rounded-lg bg-muted px-3 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <Icon name="search" />
          Search
          <kbd className="ml-auto font-sans text-xs">{isMac ? "⌘K" : "Ctrl K"}</kbd>
        </button>
        <SiteNav className="mt-3 grid" />
      </div>

      <nav ref={nav} aria-label={lib.title} className="mt-3 min-h-0 flex-1 overflow-y-auto px-3 pb-6">
        {lib.groups.map((group) => (
          <div key={group.slug} className="mt-4">
            <Link
              href={group.href}
              aria-current={pathname === group.href ? "page" : undefined}
              className={`${row} text-[13px] text-muted-foreground/75`}
            >
              {group.name}
            </Link>
            <ul>
              {group.items.map((doc) => {
                const href = componentHref(doc);
                return (
                  <li key={doc.slug}>
                    <Link
                      href={href}
                      aria-current={pathname === href ? "page" : undefined}
                      className={`${row} text-foreground/85`}
                    >
                      {doc.name}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="flex shrink-0 items-center px-3.5 py-3">
        <GitHubLink />
        <ThemeToggle />
      </div>
    </div>
  );
}
