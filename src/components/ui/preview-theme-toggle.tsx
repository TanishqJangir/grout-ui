"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/icons";
import { switchTheme } from "@/lib/theme-transition";

const isDark = (root: HTMLElement) =>
  (root.dataset.theme ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")) === "dark";

// A theme button for a preview opened in its own window. Inside the docs
// frame the toolbar sets the theme instead, so it stays hidden there.
export function PreviewThemeToggle() {
  const [standalone, setStandalone] = useState(false);
  const [dark, setDark] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- only known in the browser
    setStandalone(window.self === window.top);
    setDark(isDark(document.documentElement));
  }, []);

  if (!standalone) return null;

  return (
    <button
      type="button"
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
      onClick={(e) => {
        const root = document.documentElement;
        const next = isDark(root) ? "light" : "dark";
        const r = e.currentTarget.getBoundingClientRect();
        switchTheme(
          document,
          () => {
            root.dataset.theme = next;
          },
          r.left + r.width / 2,
          r.top + r.height / 2,
        );
        setDark(next === "dark");
      }}
      className="fixed top-4 right-4 z-[60] flex size-10 items-center justify-center rounded-full border border-border bg-surface/80 text-foreground shadow-sm backdrop-blur-md transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground/40"
    >
      <Icon name={dark ? "sun" : "moon"} className="size-[18px]" />
    </button>
  );
}
