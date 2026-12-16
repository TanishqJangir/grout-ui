"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { useNight } from "@/components/ui/ascii-clouds";
import { IconButton } from "./icon-button";
import { Icon, type IconName } from "./icons";
import { useWorkspace, type Canvas, type Tab, type Viewport } from "./shell";

type PageLink = { name: string; href: string };

const tabs: { id: Tab; label: string; icon: IconName }[] = [
  { id: "overview", label: "Overview", icon: "info" },
  { id: "install", label: "Installation", icon: "download" },
  { id: "usage", label: "Usage", icon: "code" },
  { id: "props", label: "API Reference", icon: "sliders" },
];

const viewports: { id: Viewport; label: string; icon: IconName; width?: number }[] = [
  { id: "desktop", label: "Desktop · full width", icon: "monitor" },
  { id: "tablet", label: "Tablet · 768px", icon: "tablet", width: 768 },
  { id: "mobile", label: "Mobile · 390px", icon: "phone", width: 390 },
];

const canvases: { id: Canvas; label: string; icon: IconName }[] = [
  { id: "plain", label: "Plain background", icon: "square" },
  { id: "dots", label: "Dot grid background", icon: "dots" },
  { id: "checker", label: "Checkerboard background", icon: "checker" },
];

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
              <Link href="/component" className="transition-colors hover:text-foreground">
                Components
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

          <Preview slug={doc.slug} name={doc.name} hint={doc.hint} />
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
        <InfoPanel name={doc.name} sections={sections} />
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
          {tabs.map((tab) => (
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

function Preview({ slug, name, hint }: { slug: string; name: string; hint: string }) {
  const { viewport, setViewport, canvas, setCanvas, previewTheme, setPreviewTheme, setSearchOpen } =
    useWorkspace();
  const night = useNight();
  const theme = previewTheme ?? (night ? "dark" : "light");
  const stage = useRef<HTMLElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [run, setRun] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const width = viewports.find((v) => v.id === viewport)?.width;
  const src = `/preview/${slug}`;

  // Same origin, so the frame's <html> takes the preview theme and background directly.
  function sync() {
    const root = frame.current?.contentDocument?.documentElement;
    if (!root) return;
    root.dataset.theme = theme;
    root.dataset.canvas = canvas;
  }
  useEffect(sync);

  // The frame can finish loading before hydration, when onLoad has no listener yet.
  useEffect(() => {
    const win = frame.current?.contentWindow;
    if (win?.location.pathname === src && win.document.readyState === "complete") onLoad();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per frame
  }, [run]);

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === stage.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  function onLoad() {
    sync();
    setLoaded(true);
    // Keys typed while the preview has focus never reach this page, so pass ⌘K on.
    frame.current?.contentWindow?.addEventListener("keydown", (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
    });
  }

  function reset() {
    setLoaded(false);
    setRun((n) => n + 1);
  }

  return (
    <section
      ref={stage}
      aria-label={`${name} preview`}
      className="flex min-h-[440px] flex-1 flex-col px-4 pt-5 pb-4 sm:px-8 sm:pb-8 [&:fullscreen]:bg-background [&:fullscreen]:p-3"
    >
      <div className="flex h-9 items-center gap-2">
        <p className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
          <span className="relative flex size-1.5 shrink-0">
            <span className="absolute inset-0 animate-ping rounded-full bg-emerald-500/60 motion-reduce:hidden" />
            <span className="relative size-1.5 rounded-full bg-emerald-500" />
          </span>
          <span className="truncate">
            <span className="font-medium text-foreground">Live</span>
            <span className="max-sm:hidden"> · {hint}</span>
          </span>
        </p>

        <div className="ml-auto flex items-center gap-0.5">
          <div role="group" aria-label="Viewport" className="hidden items-center gap-0.5 md:flex">
            {viewports.map((v) => (
              <IconButton
                key={v.id}
                icon={v.icon}
                label={v.label}
                active={viewport === v.id}
                aria-pressed={viewport === v.id}
                onClick={() => setViewport(v.id)}
              />
            ))}
          </div>
          <span aria-hidden className="mx-1.5 hidden h-4 w-px bg-border md:block" />
          <div role="group" aria-label="Background" className="flex items-center gap-0.5">
            {canvases.map((c) => (
              <IconButton
                key={c.id}
                icon={c.icon}
                label={c.label}
                active={canvas === c.id}
                aria-pressed={canvas === c.id}
                onClick={() => setCanvas(c.id)}
              />
            ))}
          </div>
          <span aria-hidden className="mx-1.5 h-4 w-px bg-border" />
          <IconButton
            icon={theme === "dark" ? "moon" : "sun"}
            label={theme === "dark" ? "Preview in light mode" : "Preview in dark mode"}
            onClick={() => setPreviewTheme(theme === "dark" ? "light" : "dark")}
          />
          <IconButton icon="reset" label="Reload preview" onClick={reset} />
          <a
            href={src}
            target="_blank"
            rel="noreferrer"
            aria-label="Open preview in a new tab"
            title="Open in a new tab"
            className="hidden size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground sm:flex"
          >
            <Icon name="external" className="size-4" />
          </a>
          <IconButton
            icon={fullscreen ? "minimize" : "maximize"}
            label={fullscreen ? "Exit fullscreen" : "Fullscreen"}
            onClick={() =>
              fullscreen ? document.exitFullscreen() : stage.current?.requestFullscreen()
            }
          />
        </div>
      </div>

      <div className="relative mt-2 flex flex-1 justify-center overflow-hidden rounded-xl border border-border bg-canvas">
        <iframe
          key={run}
          ref={frame}
          src={src}
          title={`${name} live preview`}
          onLoad={onLoad}
          style={{ width: width ?? "100%" }}
          className={`max-w-full bg-background transition-[width,opacity] duration-500 ease-snappy ${
            width ? "my-3 h-[calc(100%-1.5rem)] rounded-lg ring-1 ring-border" : "h-full"
          } ${loaded ? "opacity-100" : "opacity-0"}`}
        />
        {!loaded && (
          <div role="status" className="absolute inset-0 grid place-items-center">
            <span className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="size-3.5 animate-spin rounded-full border-[1.5px] border-current border-t-transparent" />
              Loading preview
            </span>
          </div>
        )}
      </div>
    </section>
  );
}

function InfoPanel({ name, sections }: { name: string; sections: Record<Tab, ReactNode> }) {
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
    const at = tabs.findIndex((t) => t.id === tab);
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    const nextTab = tabs[(at + step + tabs.length) % tabs.length].id;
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
            {tabs.map((t) => (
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
