"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { Icon, Logo } from "@/components/ui/icons";
import { GitHubLink, SiteNav } from "@/components/ui/site-nav";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { useWorkspaceState, WorkspaceContext } from "@/features/component-library/workspace-context";
import { Search } from "./search";
import { CollapsedRail, Sidebar } from "./sidebar";

export function Shell({
  version,
  children,
}: {
  version: string;
  children: ReactNode;
}) {
  const state = useWorkspaceState();
  const drawer = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();

  // The layout survives navigation, so close the mobile menu here.
  useEffect(() => {
    drawer.current?.close();
  }, [pathname]);

  const { setNavCollapsed } = state;
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "b") {
        event.preventDefault();
        setNavCollapsed((collapsed) => !collapsed);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setNavCollapsed]);

  return (
    <WorkspaceContext value={state}>
      <div className="flex h-dvh flex-col overflow-hidden bg-background text-foreground">
        <header className="flex h-12 shrink-0 items-center gap-1 border-b border-border px-2 sm:px-4 lg:h-14">
          <button
            type="button"
            onClick={() => drawer.current?.showModal()}
            aria-label="Open navigation"
            className="flex size-9 items-center justify-center rounded-md hover:bg-accent lg:hidden"
          >
            <Icon name="menu" className="size-4" />
          </button>
          <Link href="/component" className="flex items-center gap-2 rounded-md px-1 text-sm font-semibold tracking-tight focus-visible:outline-2 lg:gap-2.5 lg:px-0 lg:text-[15px]">
            <Logo className="size-4 lg:size-5" />
            Grout UI
          </Link>
          <span className="ml-1.5 hidden rounded-full border border-border px-1.5 py-px font-mono text-[10px] text-muted-foreground lg:block">
            v{version}
          </span>
          <SiteNav className="ml-3 hidden md:flex" />
          <button
            type="button"
            onClick={() => state.setSearchOpen(true)}
            aria-label="Search components"
            className="ml-auto flex size-9 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground lg:hidden"
          >
            <Icon name="search" className="size-4" />
          </button>
          <div className="flex items-center gap-1 lg:ml-auto">
            <GitHubLink />
            <ThemeToggle />
          </div>
        </header>
        <div className="flex min-h-0 flex-1">
          {/* Both layers stay mounted: the full sidebar keeps its width and is
              clipped, so its text never reflows while the rail fades in over it. */}
          <aside
            className={`relative hidden shrink-0 overflow-hidden border-r border-border bg-surface transition-[width] duration-300 ease-snappy lg:block ${
              state.navCollapsed ? "w-14" : "w-[248px]"
            }`}
          >
            <div
              inert={state.navCollapsed}
              className={`absolute inset-y-0 left-0 w-[248px] transition-opacity duration-200 ${
                state.navCollapsed ? "opacity-0" : "opacity-100 delay-75"
              }`}
            >
              <Sidebar version={version} />
            </div>
            <div
              inert={!state.navCollapsed}
              className={`absolute inset-y-0 left-0 w-14 transition-opacity duration-200 ${
                state.navCollapsed ? "opacity-100 delay-100" : "pointer-events-none opacity-0"
              }`}
            >
              <CollapsedRail />
            </div>
          </aside>

          <div className="flex min-w-0 flex-1 flex-col">
            {children}
          </div>
        </div>
      </div>

      <dialog
        ref={drawer}
        aria-label="Navigation"
        onClick={(event) => event.target === drawer.current && drawer.current.close()}
        className="m-0 h-dvh max-h-none w-[280px] p-0 max-w-[85vw] -translate-x-full border-r border-border bg-surface text-foreground transition-[translate,display,overlay] transition-discrete duration-300 ease-snappy backdrop:bg-black/40 backdrop:opacity-0 backdrop:transition-[opacity,display,overlay] backdrop:transition-discrete backdrop:duration-300 open:translate-x-0 open:backdrop:opacity-100 starting:open:-translate-x-full starting:open:backdrop:opacity-0 lg:hidden"
      >
        <Sidebar version={version} onClose={() => drawer.current?.close()} />
      </dialog>

      <Search />
    </WorkspaceContext>
  );
}
