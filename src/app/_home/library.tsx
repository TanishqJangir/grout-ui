"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useNight } from "@/components/ui/ascii-clouds";
import { IconButton } from "../component/icon-button";
import { Icon, type IconName } from "../component/icons";

export type LibraryItem = {
  slug: string;
  name: string;
  category: string;
  description: string;
  hint: string;
  icon: IconName;
  href: string;
};

export type LibraryCategory = { name: string; about: string; count: number; icons: IconName[] };

// Every component in the registry gets a live tile. Tiles pair up in rows of
// alternating weight (7/5, then 5/7); a last tile on its own takes the row.
function span(index: number, total: number) {
  if (index === total - 1 && index % 2 === 0) return "lg:col-span-12";
  const wideFirst = Math.floor(index / 2) % 2 === 0;
  return (index % 2 === 0) === wideFirst ? "lg:col-span-7" : "lg:col-span-5";
}

export function Library({ items, categories }: { items: LibraryItem[]; categories: LibraryCategory[] }) {
  const [filter, setFilter] = useState<string | null>(null);
  const shown = filter ? items.filter((item) => item.category === filter) : items;
  const options = [{ name: "All", about: "Everything in the library.", count: items.length, icons: [] as IconName[] }, ...categories];

  return (
    <>
      <div
        role="group"
        aria-label="Filter by category"
        className="grid grid-cols-2 gap-px border-y border-border bg-border lg:grid-cols-5"
      >
        {options.map((option) => {
          const value = option.name === "All" ? null : option.name;
          return (
            <button
              key={option.name}
              type="button"
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
              className="group relative flex flex-col items-start gap-1 bg-background px-5 py-4 text-left transition-colors first:max-lg:col-span-2 hover:bg-surface focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground/40 aria-pressed:bg-surface sm:px-6 sm:py-5"
            >
              {/* The selected cell gets a brand edge along the grout line. */}
              <span aria-hidden className="absolute inset-x-0 top-0 h-px scale-x-0 bg-brand transition-transform duration-300 ease-snappy group-aria-pressed:scale-x-100" />
              <span className="flex w-full items-baseline gap-2">
                <span className="text-sm font-medium">{option.name}</span>
                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                  {String(option.count).padStart(2, "0")}
                </span>
                <span className="ml-auto flex gap-1 text-muted-foreground/70 group-aria-pressed:text-foreground">
                  {option.icons.map((icon, i) => (
                    <Icon key={i} name={icon} className="size-3.5" />
                  ))}
                </span>
              </span>
              <span className="text-[12.5px]/5 text-pretty text-muted-foreground max-sm:hidden">
                {option.about}
              </span>
            </button>
          );
        })}
      </div>

      <ul className="grid grid-cols-1 gap-px bg-border lg:grid-cols-12">
        {shown.map((item, index) => (
          <li key={item.slug} className={`bg-background ${span(index, shown.length)}`}>
            <Tile item={item} index={items.indexOf(item)} />
          </li>
        ))}
      </ul>
    </>
  );
}

// The same /preview route the docs use, so each tile is the real component,
// isolated, with its own breakpoints, scrolling and theme.
function Tile({ item, index }: { item: LibraryItem; index: number }) {
  const night = useNight();
  const [themeOverride, setThemeOverride] = useState<"light" | "dark" | null>(null);
  const theme = themeOverride ?? (night ? "dark" : "light");
  const frame = useRef<HTMLIFrameElement>(null);
  const [run, setRun] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const src = `/preview/${item.slug}`;

  // Same origin, so the frame's <html> takes the theme directly.
  function sync() {
    const root = frame.current?.contentDocument?.documentElement;
    if (root) root.dataset.theme = theme;
  }
  useEffect(sync);

  function onLoad() {
    // A lazy frame first reports the load of its blank document.
    if (frame.current?.contentWindow?.location.pathname !== src) return;
    sync();
    setLoaded(true);
  }

  // The frame can finish loading before hydration, when onLoad has no listener yet.
  useEffect(() => {
    const win = frame.current?.contentWindow;
    if (win?.location.pathname === src && win.document.readyState === "complete") onLoad();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per frame
  }, [run]);

  return (
    <article aria-labelledby={`tile-${item.slug}`} className="group/tile flex h-full flex-col">
      <div className="relative h-[360px] overflow-hidden bg-canvas sm:h-[440px]">
        <iframe
          key={run}
          ref={frame}
          src={src}
          loading="lazy"
          title={`${item.name} live preview`}
          onLoad={onLoad}
          className={`size-full transition-opacity duration-500 ${loaded ? "opacity-100" : "opacity-0"}`}
        />
        {!loaded && (
          <div role="status" className="absolute inset-0 grid place-items-center">
            <span className="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span className="size-3 animate-spin rounded-full border-[1.5px] border-current border-t-transparent" />
              Loading {item.name}
            </span>
          </div>
        )}
        <div className="absolute top-3 right-3 flex items-center gap-0.5 rounded-lg border border-border bg-background/85 p-0.5 opacity-0 shadow-sm backdrop-blur transition-opacity duration-200 group-hover/tile:opacity-100 group-focus-within/tile:opacity-100 max-lg:opacity-100">
          <IconButton
            icon={theme === "dark" ? "sun" : "moon"}
            label={theme === "dark" ? "Preview in light mode" : "Preview in dark mode"}
            onClick={() => setThemeOverride(theme === "dark" ? "light" : "dark")}
          />
          <IconButton
            icon="reset"
            label="Reload preview"
            onClick={() => {
              setLoaded(false);
              setRun((n) => n + 1);
            }}
          />
        </div>
      </div>

      <div className="relative flex flex-1 items-start gap-4 border-t border-border px-5 py-5 sm:px-6">
        <div className="min-w-0 flex-1">
          <p className="font-mono text-[11px] tracking-[0.12em] text-muted-foreground uppercase">
            <span className="text-brand">{String(index + 1).padStart(2, "0")}</span>
            <span className="mx-2 opacity-40">/</span>
            {item.category}
          </p>
          <h3 id={`tile-${item.slug}`} className="mt-2 text-lg font-semibold tracking-tight">
            <Link
              href={item.href}
              className="after:absolute after:inset-0 focus-visible:outline-none after:focus-visible:outline-2 after:focus-visible:-outline-offset-2 after:focus-visible:outline-foreground/40"
            >
              {item.name}
            </Link>
          </h3>
          <p className="mt-1 max-w-md text-[13.5px]/5.5 text-pretty text-muted-foreground">
            {item.description}
          </p>
          <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground/80">
            <Icon name="info" className="size-3" />
            {item.hint}
          </p>
        </div>
        <span
          aria-hidden
          className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground transition-[color,border-color,translate] duration-200 ease-snappy group-hover/tile:border-foreground/25 group-hover/tile:text-foreground [div:hover>&]:translate-x-0.5"
        >
          <Icon name="arrowRight" className="size-3.5" />
        </span>
      </div>
    </article>
  );
}
