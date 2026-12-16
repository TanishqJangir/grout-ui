"use client";

import { useEffect, useRef, useState } from "react";

// Drives an iframe showing /preview/[slug]. Same origin, so the frame's <html>
// takes data attributes (theme, canvas) directly. `run` is the frame's key:
// reload() bumps it to remount the frame and restart every animation.
export function usePreviewFrame(
  src: string,
  data: Record<string, string>,
  onReady?: (win: Window) => void,
) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [run, setRun] = useState(0);
  const [loaded, setLoaded] = useState(false);

  function sync() {
    const root = ref.current?.contentDocument?.documentElement;
    if (root) Object.assign(root.dataset, data);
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
