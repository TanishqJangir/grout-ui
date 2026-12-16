"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { categories, docs, hrefOf } from "./data";
import { IconButton } from "./icon-button";
import { Icon, Logo, type IconName } from "./icons";
import { Search } from "./search";
import { ThemeToggle } from "./theme-toggle";

export type Tab = "overview" | "install" | "usage" | "props";
export type Viewport = "desktop" | "tablet" | "mobile";
export type Canvas = "plain" | "dots" | "checker";
export type PackageManager = "pnpm" | "npm" | "yarn" | "bun";

// Lives in the layout, so preview settings and the docs panel survive
// moving from one component to the next.
function useWorkspaceState() {
  const [panel, setPanelState] = useState<Tab | null>(null);
  // Where the docs toggle reopens the panel.
  const [lastTab, setLastTab] = useState<Tab>("overview");
  const setPanel = useCallback((tab: Tab | null) => {
    setPanelState(tab);
    if (tab) setLastTab(tab);
  }, []);
  const [navCollapsed, setNavCollapsed] = useState(false);
  const [packageManager, setPackageManager] = useState<PackageManager>("npm");
  const [viewport, setViewport] = useState<Viewport>("desktop");
  const [canvas, setCanvas] = useState<Canvas>("plain");
  const [previewTheme, setPreviewTheme] = useState<"light" | "dark" | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  return {
    panel, setPanel, lastTab,
    navCollapsed, setNavCollapsed,
    packageManager, setPackageManager,
    viewport, setViewport,
    canvas, setCanvas,
    previewTheme, setPreviewTheme,
    searchOpen, setSearchOpen,
  };
}

const WorkspaceContext = createContext<ReturnType<typeof useWorkspaceState> | null>(null);

export function useWorkspace() {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error("useWorkspace must be used inside <Shell>");
  return value;
}

const noop = () => () => {};
export function useIsMac() {
  return useSyncExternalStore(
    noop,
    () => /Mac|iPhone|iPad/.test(navigator.userAgent),
    () => false,
  );
}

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
      <div className="flex h-dvh overflow-hidden bg-background text-foreground">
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
          <header className="flex h-12 shrink-0 items-center gap-1 border-b border-border px-2 lg:hidden">
            <button
              type="button"
              onClick={() => drawer.current?.showModal()}
              aria-label="Open navigation"
              className="flex size-9 items-center justify-center rounded-md hover:bg-accent"
            >
              <Icon name="menu" className="size-4" />
            </button>
            <Link href="/component" className="flex items-center gap-2 px-1 text-sm font-semibold tracking-tight">
              <Logo className="size-4" />
              Grout UI
            </Link>
            <button
              type="button"
              onClick={() => state.setSearchOpen(true)}
              aria-label="Search components"
              className="ml-auto flex size-9 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <Icon name="search" className="size-4" />
            </button>
            <ThemeToggle />
          </header>
          {children}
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

function Sidebar({ version, onClose }: { version: string; onClose?: () => void }) {
  const pathname = usePathname();
  const { setSearchOpen, setNavCollapsed } = useWorkspace();
  const isMac = useIsMac();
  const [closed, setClosed] = useState<string[]>([]);

  return (
    <div className="flex h-full flex-col">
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
        {!onClose && (
          <IconButton
            icon="panelLeftClose"
            label={`Collapse sidebar · ${isMac ? "⌘" : "Ctrl "}B`}
            aria-keyshortcuts={isMac ? "Meta+B" : "Control+B"}
            onClick={() => setNavCollapsed(true)}
            className="ml-auto"
          />
        )}
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="ml-auto flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <Icon name="x" className="size-4" />
          </button>
        )}
      </div>

      <div className="px-3">
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="flex h-8 w-full items-center gap-2 rounded-md border border-border bg-background px-2.5 text-[13px] text-muted-foreground shadow-[0_1px_2px_rgb(0_0_0/0.04)] transition-colors hover:border-foreground/15 hover:text-foreground"
        >
          <Icon name="search" />
          Search components
          <kbd className="ml-auto rounded border border-border bg-surface px-1 font-sans text-[10.5px] font-medium">
            {isMac ? "⌘K" : "Ctrl K"}
          </kbd>
        </button>
      </div>

      <nav aria-label="Components" className="mt-3 min-h-0 flex-1 overflow-y-auto px-3 pb-6 [scrollbar-width:thin]">
        <Link
          href="/component"
          aria-current={pathname === "/component" ? "page" : undefined}
          className="flex h-8 items-center gap-2 rounded-md px-2 text-[13px] text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground aria-[current=page]:bg-accent aria-[current=page]:font-medium aria-[current=page]:text-foreground"
        >
          <Icon name="grid" />
          All components
          <span className="ml-auto text-[11px] text-muted-foreground tabular-nums">
            {docs.length}
          </span>
        </Link>

        {categories.map((category) => {
          const items = docs.filter((doc) => doc.category === category);
          const open = !closed.includes(category);
          const id = `nav-${category}`;
          return (
            <div key={category} className="mt-4">
              <button
                type="button"
                aria-expanded={open}
                aria-controls={id}
                onClick={() =>
                  setClosed(open ? [...closed, category] : closed.filter((c) => c !== category))
                }
                className="group flex h-7 w-full items-center gap-1.5 rounded-md px-2 text-[11px] font-medium tracking-wide text-muted-foreground uppercase transition-colors hover:text-foreground"
              >
                {category}
                <span className="font-normal tabular-nums opacity-60">{items.length}</span>
                <Icon
                  name="chevronDown"
                  className={`ml-auto size-3 opacity-0 transition-[rotate,opacity] duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 ${open ? "" : "-rotate-90 opacity-100"}`}
                />
              </button>
              <div
                id={id}
                inert={!open}
                className={`grid transition-[grid-template-rows,opacity] duration-200 ease-snappy ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0"}`}
              >
                <ul className="ml-3 overflow-hidden border-l border-border">
                  {items.map((doc) => {
                    const href = hrefOf(doc);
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
        <div className="ml-auto">
          <ThemeToggle />
        </div>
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
  "relative flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-150 hover:bg-accent/60 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-foreground/40 aria-[current=page]:bg-accent aria-[current=page]:text-foreground before:absolute before:top-1/2 before:-left-2.5 before:h-4 before:w-0.5 before:-translate-y-1/2 before:scale-y-0 before:rounded-full before:bg-foreground before:transition-transform before:duration-200 aria-[current=page]:before:scale-y-100";

function RailLink({ href, icon, label, current }: { href: string; icon: IconName; label: string; current: boolean }) {
  const { handlers, tip } = useRailTip(label);
  return (
    <Link href={href} aria-label={label} aria-current={current ? "page" : undefined} className={railItem} {...handlers}>
      <Icon name={icon} className="size-4" />
      {tip}
    </Link>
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

function CollapsedRail() {
  const pathname = usePathname();
  const { setSearchOpen, setNavCollapsed } = useWorkspace();
  const isMac = useIsMac();
  const mod = isMac ? "⌘" : "Ctrl ";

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

      <nav aria-label="Components" className="mt-3 flex min-h-0 flex-1 flex-col items-center gap-1 overflow-y-auto [scrollbar-width:none]">
        <RailLink href="/component" icon="grid" label="All components" current={pathname === "/component"} />
        {categories.map((category) => (
          <div key={category} role="group" aria-label={category} className="flex flex-col items-center gap-1">
            <span aria-hidden className="my-1.5 h-px w-4 bg-border" />
            {docs
              .filter((doc) => doc.category === category)
              .map((doc) => (
                <RailLink
                  key={doc.slug}
                  href={hrefOf(doc)}
                  icon={doc.icon}
                  label={doc.name}
                  current={pathname === hrefOf(doc)}
                />
              ))}
          </div>
        ))}
      </nav>

      <div className="flex shrink-0 flex-col items-center gap-1 border-t border-border py-2">
        <RailLink href="/" icon="home" label="Home" current={false} />
        <ThemeToggle />
      </div>
    </div>
  );
}
