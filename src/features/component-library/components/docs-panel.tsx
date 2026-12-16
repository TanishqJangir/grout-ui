"use client";

import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { IconButton } from "@/components/ui/icon-button";
import type { IconName } from "@/components/ui/icons";
import { useWorkspace, type Tab } from "@/features/component-library/workspace-context";

export const docTabs: { id: Tab; label: string; icon: IconName }[] = [
  { id: "overview", label: "Overview", icon: "info" },
  { id: "install", label: "Installation", icon: "download" },
  { id: "usage", label: "Usage", icon: "code" },
  { id: "props", label: "API Reference", icon: "sliders" },
];

export function DocsPanel({ name, sections }: { name: string; sections: Record<Tab, ReactNode> }) {
  const { panel, setPanel } = useWorkspace();
  // Keep the last tab while the panel slides closed, so it does not go blank.
  const [shown, setShown] = useState<Tab>("overview");
  const tab = panel ?? shown;
  if (panel && panel !== shown) setShown(panel);
  const open = panel !== null;
  const tabRefs = useRef<Partial<Record<Tab, HTMLButtonElement | null>>>({});
  const body = useRef<HTMLDivElement>(null);

  useEffect(() => {
    body.current?.scrollTo({ top: 0 });
  }, [tab]);

  function onTabKey(event: ReactKeyboardEvent) {
    const at = docTabs.findIndex((t) => t.id === tab);
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    const nextTab = docTabs[(at + step + docTabs.length) % docTabs.length].id;
    setPanel(nextTab);
    tabRefs.current[nextTab]?.focus();
  }

  return (
    <aside
      aria-label={`${name} documentation`}
      inert={!open}
      data-open={open || undefined}
      className="fixed inset-0 z-40 flex translate-y-full flex-col overflow-hidden bg-background transition-[translate,width] duration-300 ease-snappy data-open:translate-y-0 md:absolute md:inset-y-0 md:right-0 md:left-auto md:w-[min(440px,100%)] md:translate-x-full md:translate-y-0 md:border-l md:border-border md:shadow-2xl md:shadow-black/10 md:data-open:translate-x-0 xl:static xl:w-0 xl:translate-x-0 xl:shadow-none xl:data-open:w-[420px] xl:[&:not([data-open])]:border-l-0"
    >
      {/* Fixed width inside, so the text never reflows while the panel slides. */}
      <div className="flex h-full w-full flex-col md:w-[min(440px,100vw)] xl:w-[420px]">
        <div className="shrink-0 border-b border-border">
          <div className="flex h-12 items-center gap-2 pr-2 pl-5">
            <p className="truncate text-sm font-medium">{name}</p>
            <span className="text-xs text-muted-foreground">Docs</span>
            <IconButton
              icon="x"
              label="Close panel"
              onClick={() => setPanel(null)}
              className="ml-auto"
            />
          </div>
          <div role="tablist" aria-label="Documentation sections" onKeyDown={onTabKey} className="flex gap-4 px-5">
            {docTabs.map((t) => (
              <button
                key={t.id}
                ref={(el) => {
                  tabRefs.current[t.id] = el;
                }}
                type="button"
                role="tab"
                id={`tab-${t.id}`}
                aria-selected={tab === t.id}
                aria-controls="docs-panel"
                tabIndex={tab === t.id ? 0 : -1}
                onClick={() => setPanel(t.id)}
                className="relative pb-2.5 text-[13px] text-muted-foreground transition-colors after:absolute after:inset-x-0 after:-bottom-px after:h-px after:scale-x-0 after:bg-foreground after:transition-transform after:duration-200 hover:text-foreground aria-selected:font-medium aria-selected:text-foreground aria-selected:after:scale-x-100 focus-visible:outline-none focus-visible:after:h-0.5 focus-visible:after:scale-x-100"
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
        <div
          ref={body}
          id="docs-panel"
          role="tabpanel"
          aria-labelledby={`tab-${tab}`}
          className="min-h-0 flex-1 overflow-y-auto px-5 pt-5 pb-10 [scrollbar-width:thin]"
        >
          {sections[tab]}
        </div>
      </div>
    </aside>
  );
}
