"use client";

import { useEffect, useRef, useState } from "react";
import { switchTheme } from "@/lib/theme-transition";

// Drives an iframe showing a /preview page. Same origin, so the frame's <html>
// takes data attributes (theme, canvas, content) directly, and its <body> the optional bg colour. `run` is the frame's key:
// reload() bumps it to remount the frame and restart every animation.
export function usePreviewFrame(
  src: string,
  data: Record<string, string>,
  onReady?: (win: Window) => void,
) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [run, setRun] = useState(0);
  const [loaded, setLoaded] = useState(false);

  // The theme the frame is showing or switching to, so a switch animates once.
  const shown = useRef(data.theme);

  function sync() {
    const doc = ref.current?.contentDocument;
    // Mid-load the frame's document can have no root element yet.
    const root = doc?.documentElement;
    if (!doc || !root) return;
    const { bg = "", ...attrs } = data;
    const apply = () => {
      Object.assign(root.dataset, attrs);
      // Inline, so it beats the theme's background; empty gives the theme's back.
      doc.body.style.backgroundColor = bg;
    };
    const flip = data.theme !== shown.current;
    shown.current = data.theme;
    // While the page itself is switching theme its circle already covers the
    // frame, and a second transition nested inside it crashes Chrome.
    const pageSwitching = "themeFlip" in document.documentElement.dataset;
    // A theme switch grows from the frame's top right, under the toolbar's theme button.
    if (flip && !pageSwitching) switchTheme(doc, apply, root.clientWidth, 0);
    else apply();
  }

  useEffect(sync);

  function onLoad() {
    const win = ref.current?.contentWindow;
    // A lazy frame first reports the load of its blank document.
    if (!win || win.location.pathname !== src) return;
    sync();
    setLoaded(true);
    onReady?.(win);
  }

  // The frame can finish loading before hydration, when onLoad has no listener yet.
  useEffect(() => {
    const win = ref.current?.contentWindow;
    if (win?.location.pathname === src && win.document.readyState === "complete") onLoad();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per frame
  }, [run]);

  function reload() {
    setLoaded(false);
    setRun((n) => n + 1);
  }

  return { ref, run, loaded, onLoad, reload };
}
