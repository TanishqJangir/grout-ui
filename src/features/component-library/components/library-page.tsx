import type { ReactNode } from "react";
import { SidebarToggle } from "./sidebar-toggle";

export const libraryFrame = "mx-auto max-w-[1480px] px-5 pt-6 pb-24 sm:px-8 lg:pt-4";

// The overview and the category pages: a name, a count and the components.
export function LibraryPage({ title, count, children }: { title: string; count: number; children: ReactNode }) {
  return (
    <main className="min-h-0 flex-1 overflow-y-auto">
      <div className={libraryFrame}>
        <div className="flex h-10 items-center gap-2">
          <SidebarToggle />
          <h1 className="text-xl font-medium tracking-[-0.025em]">{title}</h1>
          <p className="ml-1 text-sm text-muted-foreground tabular-nums">{count}</p>
        </div>
        <div className="@container">{children}</div>
      </div>
    </main>
  );
}
