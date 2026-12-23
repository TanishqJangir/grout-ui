"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { IconButton } from "@/components/ui/icon-button";
import { Icon, Logo } from "@/components/ui/icons";
import { GitHubLink, SiteMenu } from "@/components/ui/site-nav";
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
  const [closed, setClosed] = useState<string[]>([]);

  // Arriving at a component (from search, say) opens its section, so the current entry always shows.
  const [lastPathname, setLastPathname] = useState(pathname);
  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    setClosed(closed.filter((href) => !pathname.startsWith(`${href}/`)));
  }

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

      <div className="border-b border-border px-3 pb-2">
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="flex h-9 w-full items-center gap-2 rounded-lg bg-muted px-3 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <Icon name="search" />
          Search
          <kbd className="ml-auto font-sans text-xs">{isMac ? "⌘K" : "Ctrl K"}</kbd>
        </button>
        <div className="mt-3">
          <SiteMenu />
        </div>
      </div>

      <nav ref={nav} aria-label={lib.title} className="min-h-0 flex-1 overflow-y-auto px-3 pb-6">
        {lib.groups.map((group) => {
          const open = !closed.includes(group.href);
          return (
            <div key={group.slug} className="mt-4">
              <div className="relative">
                <Link
                  href={group.href}
                  aria-current={pathname === group.href ? "page" : undefined}
                  className={`${row} pr-9 text-[13px] text-muted-foreground/75`}
                >
                  {group.name}
                </Link>
                <button
                  type="button"
                  aria-label={`${group.name} section`}
                  aria-expanded={open}
                  onClick={() =>
                    setClosed(open ? [...closed, group.href] : closed.filter((href) => href !== group.href))
                  }
                  className="absolute top-0.5 right-0.5 flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2"
                >
                  <Icon
                    name="chevronRight"
                    className={`size-3.5 transition-transform duration-200 ${open ? "rotate-90" : ""}`}
                  />
                </button>
              </div>
              <ul hidden={!open} className="ml-3">
                {group.items.map((doc) => {
                  const href = componentHref(doc);
                  return (
                    <li
                      key={doc.slug}
                      // The line down from the section: a branch to each component, rounded off at the last.
                      className="relative pl-3 before:absolute before:top-0 before:left-0 before:h-1/2 before:w-2.5 before:border-b before:border-l before:border-foreground/20 after:absolute after:bottom-0 after:left-0 after:h-1/2 after:w-px after:bg-foreground/20 last:before:rounded-bl-md last:after:hidden"
                    >
                      <Link
                        href={href}
                        aria-current={pathname === href ? "page" : undefined}
                        className={`${row} pl-2 text-foreground/85`}
                      >
                        {doc.name}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      <div className="flex shrink-0 items-center border-t border-border px-3.5 py-3">
        <GitHubLink />
        <ThemeToggle />
      </div>
    </div>
  );
}
