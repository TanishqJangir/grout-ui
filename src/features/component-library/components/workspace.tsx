"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { IconButton } from "@/components/ui/icon-button";
import { Icon } from "@/components/ui/icons";
import { library, libraryOf } from "@/registry";
import { useWorkspace, type Tab } from "@/features/component-library/workspace-context";
import { ComponentPreview } from "./component-preview";
import { DocsPanel, docTabs } from "./docs-panel";

type PageLink = { name: string; href: string };

export function Workspace({
  doc,
  previous,
  next,
  sections,
}: {
  doc: {
    slug: string;
    name: string;
    category: string;
    description: string;
    hint: string;
    isNew: boolean;
  };
  previous?: PageLink;
  next?: PageLink;
  sections: Record<Tab, ReactNode>;
}) {
  const { panel, setPanel, lastTab } = useWorkspace();
  const lib = library(libraryOf(usePathname()));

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
      <div className="relative flex min-w-0 flex-1 overflow-hidden">
        <main className="flex min-w-0 flex-1 flex-col overflow-y-auto">
          <header className="px-4 pt-5 sm:px-8 sm:pt-7">
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Link href={lib.href} className="transition-colors hover:text-foreground">
                {lib.title}
              </Link>
              <Icon name="chevronRight" className="size-3 opacity-50" />
              <span>{doc.category}</span>
              <Icon name="chevronRight" className="size-3 opacity-50" />
              <span aria-current="page" className="text-foreground">
                {doc.name}
              </span>
            </nav>

            <div className="mt-3 flex items-center gap-3">
              <h1 className="text-2xl font-semibold tracking-tight">{doc.name}</h1>
              {doc.isNew && (
                <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-emerald-600/20 ring-inset dark:text-emerald-400">
                  New
                </span>
              )}
              <div className="ml-auto flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setPanel("overview")}
                  className="flex h-8 items-center gap-1.5 rounded-md border border-border px-2.5 text-[13px] font-medium md:hidden"
                >
                  <Icon name="info" />
                  Docs
                </button>
                {previous && (
                  <Link
                    href={previous.href}
                    aria-label={`Previous: ${previous.name}`}
                    title={previous.name}
                    className="hidden size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground sm:flex"
                  >
                    <Icon name="arrowLeft" />
                  </Link>
                )}
                {next && (
                  <Link
                    href={next.href}
                    aria-label={`Next: ${next.name}`}
                    title={next.name}
                    className="hidden size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground sm:flex"
                  >
                    <Icon name="arrowRight" />
                  </Link>
                )}
              </div>
            </div>
            <p className="mt-1.5 max-w-2xl text-sm text-pretty text-muted-foreground">
              {doc.description}
            </p>
          </header>

          <ComponentPreview slug={doc.slug} name={doc.name} hint={doc.hint} />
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

      {/* A floating dock rather than a strip: it shares the page background and
          sits beside whatever is open, so it reads as part of the layout. */}
      <nav
        aria-label="Documentation"
        className="hidden shrink-0 flex-col pt-5 pr-2.5 sm:pt-7 md:flex"
      >
        <div className="flex flex-col items-center gap-0.5 rounded-xl border border-border bg-surface p-1">
          <IconButton
            icon={panel ? "panelRightClose" : "panelRightOpen"}
            label={panel ? "Hide docs" : "Show docs"}
            side="left"
            active={panel !== null}
            aria-expanded={panel !== null}
            onClick={() => setPanel(panel ? null : lastTab)}
            className="size-8 data-active:bg-background data-active:shadow-[0_0_0_1px_var(--border)]"
          />
          <span aria-hidden className="my-1 h-px w-4 bg-border" />
          {docTabs.map((tab) => (
            <IconButton
              key={tab.id}
              icon={tab.icon}
              label={panel === tab.id ? `Close ${tab.label}` : tab.label}
              side="left"
              active={panel === tab.id}
              aria-pressed={panel === tab.id}
              onClick={() => setPanel(panel === tab.id ? null : tab.id)}
              className="size-8 before:absolute before:top-1/2 before:-left-[5px] before:h-3.5 before:w-0.5 before:-translate-y-1/2 before:scale-y-0 before:rounded-full before:bg-foreground before:transition-transform before:duration-200 data-active:bg-background data-active:shadow-[0_0_0_1px_var(--border)] data-active:before:scale-y-100"
            />
          ))}
        </div>
      </nav>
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
    <div aria-busy="true" aria-label="Loading component" className="flex min-h-0 flex-1 flex-col px-4 pt-5 pb-8 sm:px-8 sm:pt-7 md:mr-12">
      <div className="h-3 w-48 animate-pulse rounded bg-muted" />
      <div className="mt-4 h-7 w-56 animate-pulse rounded bg-muted" />
      <div className="mt-3 h-4 w-96 max-w-full animate-pulse rounded bg-muted" />
      <div className="mt-9 flex-1 animate-pulse rounded-xl border border-border bg-canvas" />
    </div>
  );
}
