"use client";

import { useSyncExternalStore, type ReactNode } from "react";

const subscribe = (onChange: () => void) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ["data-content"] });
  return () => observer.disconnect();
};

// Shows `content` in place of `children` (inside a background: in place of nothing) while the docs toolbar's switch is on. It sets
// data-content on the frame's <html>, for docs with `demoContent`. Swapped, not hidden, so that sound stops too.
export function DemoContent({ content, children }: { content: ReactNode; children?: ReactNode }) {
  const on = useSyncExternalStore(
    subscribe,
    () => document.documentElement.dataset.content === "on",
    () => false,
  );
  return on ? content : children;
}
