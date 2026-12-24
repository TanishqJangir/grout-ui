"use client";

import { useEffect, type ReactNode } from "react";
import { Icon } from "@/components/ui/icons";
import { useWorkspace, type Tab } from "@/features/component-library/workspace-context";
import { ComponentPreview } from "./component-preview";
import { DocsPanel } from "./docs-panel";

export type PreviewDoc = { href: string; name: string; hint: string; ownColours?: boolean; demoContent?: boolean };

// Nothing but the component: its name and controls on one row, the docs behind one button.
export function Workspace({ doc, sections }: { doc: PreviewDoc; sections: Record<Tab, ReactNode> }) {
  const { panel, setPanel } = useWorkspace();

  // Esc closes the panel, unless a dialog (search, menu) is taking it.
  useEffect(() => {
    if (!panel) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !document.querySelector("dialog[open]")) setPanel(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [panel, setPanel]);

  return (
    <div className="flex min-h-0 flex-1">
      {/* A container only from xl: on small screens the docs panel is fixed to the window. */}
      <div className="relative flex min-w-0 flex-1 overflow-hidden xl:[container-type:inline-size]">
        <main className="flex min-w-0 flex-1 flex-col overflow-x-hidden overflow-y-auto">
          <ComponentPreview {...doc} />
        </main>

        {panel && (
          <button
            type="button"
            aria-label="Close documentation"
            tabIndex={-1}
            onClick={() => setPanel(null)}
            className="absolute inset-0 z-30 hidden bg-black/10 md:block xl:hidden dark:bg-black/30"
          />
        )}
        <DocsPanel name={doc.name} sections={sections} />
      </div>
    </div>
  );
}

// Lets server-rendered doc sections jump to another tab.
export function TabLink({ tab, children }: { tab: Tab; children: ReactNode }) {
  const { setPanel } = useWorkspace();
  return (
    <button
      type="button"
      onClick={() => setPanel(tab)}
      className="group inline-flex items-center gap-1 text-[13px] font-medium underline-offset-4 hover:underline"
    >
      {children}
      <Icon name="arrowRight" className="size-3 transition-transform group-hover:translate-x-0.5" />
    </button>
  );
}

export function WorkspaceSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading component" className="flex min-h-0 flex-1 flex-col px-3 pb-3">
      <div className="flex h-16 items-center px-2">
        <div className="h-5 w-32 animate-pulse rounded bg-muted" />
      </div>
      <div className="flex-1 animate-pulse rounded-2xl bg-canvas" />
    </div>
  );
}
