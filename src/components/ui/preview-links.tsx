"use client";

import { useEffect } from "react";

// Links in a preview would open another page inside the preview, so they do nothing here.
// Links within the component's own page and downloads still work.
export function PreviewLinks() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element).closest<HTMLAnchorElement>("a[href]");
      if (!link || link.hasAttribute("download") || link.getAttribute("href")!.startsWith("#")) return;
      event.preventDefault();
    };
    // Before the component's own handlers, so Next.js links see it too.
    window.addEventListener("click", onClick, true);
    return () => window.removeEventListener("click", onClick, true);
  }, []);

  return null;
}
