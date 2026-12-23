"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { Icon } from "@/components/ui/icons";
import { SiteHeader } from "@/components/ui/site-header";
import { useWorkspaceState, WorkspaceContext } from "@/features/component-library/workspace-context";
import { Search } from "./search";
import { Sidebar } from "./sidebar";

export function Shell({ children }: { children: ReactNode }) {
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
        {/* On wide screens the sidebar carries all of this. */}
        <div className="lg:hidden">
          <SiteHeader
            before={
              <button
                type="button"
                onClick={() => drawer.current?.showModal()}
                aria-label="Open navigation"
                className="-ml-2 flex size-9 items-center justify-center rounded-full hover:bg-accent"
              >
                <Icon name="menu" className="size-4" />
              </button>
            }
            after={
              <button
                type="button"
                onClick={() => state.setSearchOpen(true)}
                aria-label="Search components"
                className="flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <Icon name="search" className="size-4" />
              </button>
            }
          />
        </div>
        <div className="flex min-h-0 flex-1">
          {/* The sidebar keeps its width and is clipped, so its text never reflows while it closes. */}
          <aside
            className={`relative hidden shrink-0 overflow-hidden transition-[width] duration-300 ease-snappy lg:block ${
              state.navCollapsed ? "w-0" : "w-[256px]"
            }`}
          >
            <div
              inert={state.navCollapsed}
              className={`absolute inset-y-0 left-0 w-[256px] transition-opacity duration-200 ${
                state.navCollapsed ? "opacity-0" : "opacity-100 delay-75"
              }`}
            >
              <Sidebar />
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
        className="m-0 h-dvh max-h-none w-[280px] p-0 max-w-[85vw] -translate-x-full border-r border-border bg-background text-foreground transition-[translate,display,overlay] transition-discrete duration-300 ease-snappy backdrop:bg-black/40 backdrop:opacity-0 backdrop:transition-[opacity,display,overlay] backdrop:transition-discrete backdrop:duration-300 open:translate-x-0 open:backdrop:opacity-100 starting:open:-translate-x-full starting:open:backdrop:opacity-0 lg:hidden"
      >
        <Sidebar onClose={() => drawer.current?.close()} />
      </dialog>

      <Search />
    </WorkspaceContext>
  );
}
