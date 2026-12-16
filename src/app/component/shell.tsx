"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { categories, docs, hrefOf } from "./data";
import { Icon, Logo } from "./icons";
import { Search } from "./search";
import { ThemeToggle } from "./theme-toggle";

export type Tab = "overview" | "install" | "usage" | "api";
export type Viewport = "desktop" | "tablet" | "mobile";
export type Canvas = "plain" | "dots" | "checker";

// Lives in the layout, so preview settings and the docs panel survive
// moving from one component to the next.
function useWorkspaceState() {
  const [panel, setPanel] = useState<Tab | null>(null);
  const [viewport, setViewport] = useState<Viewport>("desktop");
  const [canvas, setCanvas] = useState<Canvas>("plain");
  const [previewTheme, setPreviewTheme] = useState<"light" | "dark" | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  return {
    panel, setPanel,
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

  return (
    <WorkspaceContext value={state}>
      <div className="flex h-dvh overflow-hidden bg-background text-foreground">
        <aside className="hidden w-[248px] shrink-0 border-r border-border bg-surface lg:block">
          <Sidebar version={version} />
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
  const { setSearchOpen } = useWorkspace();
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
