"use client";

import type { MouseEvent } from "react";
import { switchTheme } from "@/lib/theme-transition";

// shortcut: the choice resets on reload, persist it when theming becomes a real feature
// The new theme grows as a circle from the button.
function toggleTheme(event: MouseEvent<HTMLButtonElement>) {
  const root = document.documentElement;
  const current =
    root.dataset.theme ??
    (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  const r = event.currentTarget.getBoundingClientRect();
  switchTheme(
    document,
    () => {
      root.dataset.theme = current === "dark" ? "light" : "dark";
    },
    r.left + r.width / 2,
    r.top + r.height / 2,
  );
}

export function ThemeToggle() {
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Toggle theme"
      className="flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
        className="size-4"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M12 3v18M12 9l4.65-4.65M12 14.3l7.37-7.37M12 19.6l8.85-8.85" />
      </svg>
    </button>
  );
}
