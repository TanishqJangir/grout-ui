"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { IconButton } from "@/components/ui/icon-button";
import { Icon, Logo, type IconName } from "@/components/ui/icons";
import { SiteNav } from "@/components/ui/site-nav";
import { componentHref, library, libraryOf, type LibraryGroup } from "@/registry";
import { useIsMac, useWorkspace } from "@/features/component-library/workspace-context";

export function Sidebar({ version, onClose }: { version: string; onClose?: () => void }) {
  const pathname = usePathname();
  const lib = library(libraryOf(pathname));
  const { setSearchOpen, setNavCollapsed } = useWorkspace();
  const isMac = useIsMac();
  const [closed, setClosed] = useState<string[]>([]);
  const nav = useRef<HTMLElement>(null);
  // The sidebar is on the page twice: beside the content and in the mobile menu.
  const uid = useId();

  const isCurrent = (group: LibraryGroup) =>
    pathname === group.href || group.items.some((doc) => componentHref(doc) === pathname);

  // Arriving on a page opens its category, so the current entry always shows.
  const [shownPath, setShownPath] = useState(pathname);
  if (shownPath !== pathname) {
    setShownPath(pathname);
    setClosed(closed.filter((slug) => !lib.groups.some((g) => g.slug === slug && isCurrent(g))));
  }

  // In a long library the current entry can sit below the fold.
  useEffect(() => {
    nav.current?.querySelector("[aria-current=page]")?.scrollIntoView({ block: "nearest" });
  }, [pathname]);

  return (
    <div className="flex h-full flex-col">
      {/* On desktop the navbar above carries the logo. */}
      {onClose && (
        <div className="flex h-14 shrink-0 items-center gap-2.5 px-4">
          <Link
            href="/component"
            className="flex items-center gap-2.5 rounded-md text-[15px] font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            <Logo />
            Grout UI
          </Link>
          <span className="rounded-full border border-border px-1.5 py-px font-mono text-[10px] text-muted-foreground">
            v{version}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="ml-auto flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <Icon name="x" className="size-4" />
          </button>
        </div>
      )}

      {/* Too narrow for the navbar's links, so the menu carries them. */}
      {onClose && <SiteNav className="flex flex-wrap px-3 pb-2 md:hidden" />}

      <div className={`flex items-center gap-1 px-3 ${onClose ? "" : "pt-3"}`}>
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-md border border-border bg-background px-2.5 text-[13px] text-muted-foreground shadow-[0_1px_2px_rgb(0_0_0/0.04)] transition-colors hover:border-foreground/15 hover:text-foreground"
        >
          <Icon name="search" />
          Search
          <kbd className="ml-auto whitespace-nowrap rounded border border-border bg-surface px-1 font-sans text-[10.5px] font-medium">
            {isMac ? "⌘K" : "Ctrl K"}
          </kbd>
        </button>
        {!onClose && (
          <IconButton
            icon="panelLeftClose"
            label={`Collapse sidebar · ${isMac ? "⌘" : "Ctrl "}B`}
            aria-keyshortcuts={isMac ? "Meta+B" : "Control+B"}
            onClick={() => setNavCollapsed(true)}
          />
        )}
      </div>

      <nav ref={nav} aria-label={lib.title} className="mt-3 min-h-0 flex-1 overflow-y-auto px-3 pb-6">
        <Link
          href={lib.href}
          aria-current={pathname === lib.href ? "page" : undefined}
          className="flex h-8 items-center gap-2 rounded-md px-2 text-[13px] text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground aria-[current=page]:bg-accent aria-[current=page]:font-medium aria-[current=page]:text-foreground"
        >
          All {lib.title.toLowerCase()}
          <span className="ml-auto text-[11px] text-muted-foreground tabular-nums">
            {lib.items.length}
          </span>
        </Link>

        {lib.groups.map((group) => {
          const open = !closed.includes(group.slug);
          const id = `${uid}-${group.slug}`;
          return (
            <div key={group.slug} className="mt-3 border-t border-border pt-3">
              <div className="flex items-center gap-0.5">
                <Link
                  href={group.href}
                  aria-current={pathname === group.href ? "page" : isCurrent(group) ? "true" : undefined}
                  className="flex h-7 min-w-0 flex-1 items-center gap-1.5 rounded-md px-2 text-[11px] font-medium tracking-wide text-muted-foreground uppercase transition-colors hover:bg-accent/60 hover:text-foreground aria-[current]:text-foreground aria-[current=page]:bg-accent"
                >
                  <span className="truncate">{group.name}</span>
                  <span className="font-normal tabular-nums opacity-60">{group.items.length}</span>
                </Link>
                <button
                  type="button"
                  aria-label={`${open ? "Collapse" : "Expand"} ${group.name}`}
                  aria-expanded={open}
                  aria-controls={id}
                  onClick={() =>
                    setClosed(open ? [...closed, group.slug] : closed.filter((slug) => slug !== group.slug))
                  }
                  className="flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground/60 transition-colors hover:bg-accent/60 hover:text-foreground"
                >
                  <Icon
                    name="chevronDown"
                    className={`size-3 transition-[rotate] duration-200 ${open ? "" : "-rotate-90"}`}
                  />
                </button>
              </div>
              <div
                id={id}
                inert={!open}
                className={`grid transition-[grid-template-rows,opacity] duration-200 ease-snappy ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0"}`}
              >
                <ul className="mt-1 ml-3 overflow-hidden border-l border-border">
                  {group.items.map((doc) => {
                    const href = componentHref(doc);
                    return (
                      <li key={doc.slug}>
                        <Link
                          href={href}
                          aria-current={pathname === href ? "page" : undefined}
                          className="-ml-px flex h-8 items-center border-l border-transparent pl-3.5 text-[13px] text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground aria-[current=page]:border-foreground aria-[current=page]:font-medium aria-[current=page]:text-foreground"
                        >
                          {doc.name}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          );
        })}
      </nav>

      <div className="flex h-12 shrink-0 items-center gap-1 border-t border-border px-3">
        <Link
          href="/"
          className="flex h-8 items-center gap-2 rounded-md px-2 text-[13px] text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground"
        >
          <Icon name="home" />
          Home
        </Link>
      </div>
    </div>
  );
}

// Tooltips here are fixed to the viewport: the rail clips its overflow while it
// animates, and a fixed box is the one thing that escapes that clip.
function useRailTip(label: string) {
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  const show = (event: { currentTarget: HTMLElement }) => {
    const box = event.currentTarget.getBoundingClientRect();
    setAt({ x: box.right + 10, y: box.top + box.height / 2 });
  };
  const hide = () => setAt(null);
  return {
    handlers: { onMouseEnter: show, onFocus: show, onMouseLeave: hide, onBlur: hide },
    tip: at && (
      <span
        aria-hidden
        style={{ left: at.x, top: at.y }}
        className="pointer-events-none fixed z-50 -translate-y-1/2 rounded-md bg-primary px-2 py-1 text-[11px] font-medium whitespace-nowrap text-primary-foreground shadow-sm transition-[opacity,translate] delay-150 duration-150 starting:-translate-x-1 starting:opacity-0"
      >
        {label}
      </span>
    ),
  };
}

const railItem =
  "flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-150 hover:bg-accent/60 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-foreground/40";

// Only the controls, never an entry per component: a closed sidebar looks the
// same however large the library gets.
export function CollapsedRail() {
  const { setSearchOpen, setNavCollapsed } = useWorkspace();
  const isMac = useIsMac();
  const mod = isMac ? "⌘" : "Ctrl ";
  const home = useRailTip("Home");

  return (
    <div className="flex h-full flex-col items-center">
      <div className="flex h-14 shrink-0 items-center">
        <RailButton
          icon="panelLeftOpen"
          label={`Expand sidebar · ${mod}B`}
          shortcut={isMac ? "Meta+B" : "Control+B"}
          onClick={() => setNavCollapsed(false)}
        />
      </div>
      <RailButton icon="search" label={`Search · ${mod}K`} onClick={() => setSearchOpen(true)} />
      <div className="mt-auto flex h-12 shrink-0 items-center border-t border-border">
        <Link href="/" aria-label="Home" className={railItem} {...home.handlers}>
          <Icon name="home" className="size-4" />
          {home.tip}
        </Link>
      </div>
    </div>
  );
}

function RailButton({ icon, label, onClick, shortcut }: { icon: IconName; label: string; onClick: () => void; shortcut?: string }) {
  const { handlers, tip } = useRailTip(label);
  return (
    <button type="button" aria-label={label} aria-keyshortcuts={shortcut} onClick={onClick} className={railItem} {...handlers}>
      <Icon name={icon} className="size-4" />
      {tip}
    </button>
  );
}
