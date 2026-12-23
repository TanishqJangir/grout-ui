"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { allDocs, allGroups, componentHref } from "@/registry";
import { Icon } from "@/components/ui/icons";
import { useWorkspace } from "@/features/component-library/workspace-context";

const entries = [
  {
    name: "All components",
    category: "Browse",
    description: "Every component, grouped by category",
    href: "/component",
  },
  {
    name: "All backgrounds",
    category: "Browse",
    description: "Every background, grouped by look",
    href: "/background",
  },
  {
    name: "All sections",
    category: "Browse",
    description: "Every whole page section, grouped by type",
    href: "/section",
  },
  {
    name: "All landing pages",
    category: "Browse",
    description: "Every full landing page, grouped by type",
    href: "/landing-page",
  },
  // Before the components, so a category wins a tie with one of the same name.
  ...allGroups.map((group) => ({
    name: group.name,
    category: "Category",
    description: group.description,
    href: group.href,
  })),
  ...allDocs.map((doc) => ({
    name: doc.name,
    category: doc.category,
    description: doc.description,
    href: componentHref(doc),
  })),
];

// Drawn at once. The footer still counts every match, and typing narrows them.
const shownAtOnce = 50;

function rank(entry: (typeof entries)[number], query: string) {
  const name = entry.name.toLowerCase();
  if (name.startsWith(query)) return 4;
  if (name.split(" ").some((word) => word.startsWith(query))) return 3;
  if (name.includes(query)) return 2;
  if (entry.category.toLowerCase().includes(query)) return 1.5;
  if (entry.description.toLowerCase().includes(query)) return 1;
  return 0;
}

function Highlight({ text, query }: { text: string; query: string }) {
  const at = query ? text.toLowerCase().indexOf(query) : -1;
  if (at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <mark className="rounded-[3px] bg-foreground/15 text-inherit">
        {text.slice(at, at + query.length)}
      </mark>
      {text.slice(at + query.length)}
    </>
  );
}

export function Search() {
  const { searchOpen, setSearchOpen } = useWorkspace();
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const q = query.trim().toLowerCase();
  const matches = q
    ? entries
        .map((entry) => ({ entry, score: rank(entry, q) }))
        .filter((result) => result.score > 0)
        .sort((a, b) => b.score - a.score)
        .map((result) => result.entry)
    : entries;
  const results = matches.slice(0, shownAtOnce);

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (searchOpen && !el.open) el.showModal();
    if (!searchOpen && el.open) el.close();
  }, [searchOpen]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const typing =
        event.target instanceof HTMLElement &&
        event.target.closest("input, textarea, [contenteditable=true]");
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen((open) => !open);
      } else if (event.key === "/" && !typing) {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setSearchOpen]);

  useEffect(() => {
    list.current
      ?.querySelector("[data-active]")
      ?.scrollIntoView({ block: "nearest" });
  }, [active]);

  function search(value: string) {
    setQuery(value);
    setActive(0);
  }

  function go(href: string) {
    router.push(href);
    setSearchOpen(false);
  }

  return (
    <dialog
      ref={dialog}
      aria-label="Search components"
      onClose={() => {
        // The event comes late: search may already be open again.
        if (dialog.current?.open) return;
        setSearchOpen(false);
        search("");
      }}
      onClick={(event) => event.target === dialog.current && setSearchOpen(false)}
      className="mx-auto mt-[12vh] w-[min(620px,calc(100vw-2rem))] max-w-none scale-[0.98] overflow-hidden rounded-2xl bg-surface p-0 ring-1 ring-border text-foreground opacity-0 shadow-2xl shadow-black/20 transition-[opacity,scale,display,overlay] transition-discrete duration-200 ease-snappy backdrop:bg-black/60 backdrop:opacity-0 backdrop:backdrop-blur-sm backdrop:transition-[opacity,display,overlay] backdrop:transition-discrete backdrop:duration-200 open:scale-100 open:opacity-100 open:backdrop:opacity-100 starting:open:scale-[0.98] starting:open:opacity-0 starting:open:backdrop:opacity-0"
    >
      <div className="flex h-14 items-center gap-3 border-b border-border px-5">
        <Icon name="search" className="size-4 text-muted-foreground" />
        <input
          autoFocus
          value={query}
          onChange={(event) => search(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              const step = event.key === "ArrowDown" ? 1 : -1;
              setActive((i) => (i + step + results.length) % Math.max(results.length, 1));
            } else if (event.key === "Enter" && results[active]) {
              event.preventDefault();
              go(results[active].href);
            }
          }}
          placeholder="Search by name, category or description…"
          role="combobox"
          aria-expanded="true"
          aria-controls="search-results"
          aria-activedescendant={results[active] ? `search-${active}` : undefined}
          aria-autocomplete="list"
          className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
        />
        {query && (
          <button
            type="button"
            onClick={() => search("")}
            className="rounded px-1.5 py-0.5 text-xs text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            Clear
          </button>
        )}
        <kbd className="rounded border border-border px-1.5 py-0.5 font-sans text-[10.5px] text-muted-foreground">
          Esc
        </kbd>
      </div>

      {results.length > 0 ? (
        <ul
          ref={list}
          id="search-results"
          role="listbox"
          aria-label="Results"
          className="max-h-[min(380px,60vh)] overflow-y-auto p-1.5"
        >
          {results.map((entry, index) => (
            <li
              key={entry.href}
              id={`search-${index}`}
              role="option"
              aria-selected={index === active}
              data-active={index === active || undefined}
            >
              <Link
                href={entry.href}
                tabIndex={-1}
                onClick={() => setSearchOpen(false)}
                onMouseMove={() => setActive(index)}
                className="group flex items-center gap-3 rounded-lg px-3 py-2.5 in-data-active:bg-accent"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">
                    <Highlight text={entry.name} query={q} />
                  </span>
                  <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                    {entry.description}
                  </span>
                </span>
                <span className="shrink-0 text-[11px] text-muted-foreground">
                  <Highlight text={entry.category} query={q} />
                </span>
                <Icon
                  name="enter"
                  className="size-3.5 text-muted-foreground opacity-0 in-data-active:opacity-100"
                />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-col items-center px-6 py-12 text-center">
          <p className="text-sm font-medium">No components match “{query.trim()}”</p>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Try a name like “banner” or a category like “cards”.
          </p>
          <button
            type="button"
            onClick={() => search("")}
            className="mt-4 h-8 rounded-md border border-border px-3 text-[13px] font-medium hover:bg-accent"
          >
            Clear search
          </button>
        </div>
      )}

      <div className="flex h-9 items-center gap-4 border-t border-border px-5 text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <kbd className="font-sans">↑↓</kbd> Navigate
        </span>
        <span className="flex items-center gap-1.5">
          <kbd className="font-sans">↵</kbd> Open
        </span>
        <span className="ml-auto tabular-nums">
          {matches.length} {matches.length === 1 ? "result" : "results"}
        </span>
      </div>
    </dialog>
  );
}
