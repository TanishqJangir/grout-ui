"use client";

import { useEffect, useRef, useState } from "react";
import { usePreviewFrame } from "@/hooks/use-preview-frame";
import { framingOf } from "@/registry/framing";
import { useNight } from "@/registry/ui/ascii-clouds";

// Runs the component for as long as its card is on screen, so a long grid only runs what can be seen.
// It is for looking at: the cursor and touch go through to the card, and the page scrolls as usual.
export function LivePreview({ name, href }: { name: string; href: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const observer = new IntersectionObserver(
      ([entry]) => {
        clearTimeout(timer);
        // A short wait, so scrolling fast does not start every card on the way.
        if (entry.isIntersecting) timer = setTimeout(() => setLive(true), 200);
        else setLive(false);
      },
      { threshold: 0.15 },
    );
    observer.observe(box.current!);
    // Next keeps the page you left mounted but hidden; stop its previews too.
    return () => {
      clearTimeout(timer);
      observer.disconnect();
      setLive(false);
    };
  }, []);

  return (
    <div ref={box} className="@container pointer-events-none absolute inset-0">
      <span className="absolute inset-0 grid place-items-center bg-[radial-gradient(var(--border)_1px,transparent_1px)] [background-size:16px_16px] p-4 text-center font-mono text-xs text-muted-foreground">
        {name}
      </span>
      {live && <Frame name={name} href={href} />}
    </div>
  );
}

function Frame({ name, href }: { name: string; href: string }) {
  const src = `/preview${href}`;
  const { width, height, zoom, x, y, scroll, stroke } = framingOf(href);
  const { ref, loaded, onLoad } = usePreviewFrame(src, { theme: useNight() ? "dark" : "light" }, (win) => {
    win.scrollTo(0, scroll);
    win.document.documentElement.style.scrollbarWidth = "none";
    if (!stroke || win.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // The frame's own timer, so it ends with the frame.
    win.setInterval(() => {
      const t = win.performance.now() / 900;
      const clientX = width * (0.5 + 0.36 * Math.sin(t));
      const clientY = height * (0.5 + 0.28 * Math.sin(t * 2));
      win.document
        .elementFromPoint(clientX, clientY)
        ?.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientX, clientY }));
    }, 16);
  });

  return (
    <iframe
      ref={ref}
      src={src}
      tabIndex={-1}
      title={`${name} live preview`}
      onLoad={onLoad}
      // Laid out at its framing's page size, then scaled to the card, so breakpoints hold.
      style={{
        width,
        height,
        left: "50%",
        top: "50%",
        transform: `scale(tan(atan2(100cqw, ${width / zoom}px))) translate(${-x}px, ${-y}px)`,
      }}
      className={`absolute max-w-none -translate-1/2 bg-background transition-opacity duration-300 ${loaded ? "opacity-100" : "opacity-0"}`}
    />
  );
}
