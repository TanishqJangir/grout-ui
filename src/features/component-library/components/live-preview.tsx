"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePreviewFrame } from "@/hooks/use-preview-frame";
import { forwardSearchKey, useWorkspace } from "@/features/component-library/workspace-context";
import { framingOf } from "@/registry/framing";
import { useNight } from "@/registry/ui/ascii-clouds";

// `children` is the still. The real component replaces it while a mouse rests on
// the card, so a gallery of any size runs one at a time. Touch keeps the still:
// a swipe should scroll the page, not drag the component.
export function LivePreview({
  slug,
  name,
  href,
  children,
}: {
  slug: string;
  name: string;
  href: string;
  children: ReactNode;
}) {
  const [live, setLive] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  function stop() {
    clearTimeout(timer.current);
    setLive(false);
  }

  // Next keeps the page you left mounted but hidden; stop its preview too.
  useEffect(() => stop, []);

  return (
    <div
      className="@container absolute inset-0 z-10"
      onPointerEnter={(event) => {
        // A short rest, so crossing the grid does not start every card on the way.
        if (event.pointerType === "mouse") timer.current = setTimeout(() => setLive(true), 150);
      }}
      onPointerLeave={stop}
    >
      {children}
      {/* This box covers the card's own link, so it carries one for the mouse and touch. */}
      <Link href={href} tabIndex={-1} aria-hidden className="absolute inset-0" />
      {live && <Frame slug={slug} name={name} href={href} />}
    </div>
  );
}

function Frame({ slug, name, href }: { slug: string; name: string; href: string }) {
  const { setSearchOpen } = useWorkspace();
  const router = useRouter();
  const src = `/preview/${slug}`;
  const { width, height, zoom, x, y, scroll } = framingOf(slug);
  const { ref, loaded, onLoad } = usePreviewFrame(src, { theme: useNight() ? "dark" : "light" }, (win) => {
    forwardSearchKey(win, () => setSearchOpen(true));
    win.scrollTo(0, scroll);
    win.document.documentElement.style.scrollbarWidth = "none";

    // A click opens the component, as anywhere else on the card; a drag plays with it.
    let from = { x: 0, y: 0 };
    win.addEventListener("pointerdown", (event) => (from = { x: event.clientX, y: event.clientY }), true);
    win.addEventListener(
      "click",
      (event) => {
        event.preventDefault();
        event.stopPropagation();
        if (Math.hypot(event.clientX - from.x, event.clientY - from.y) > 6) return;
        if (event.metaKey || event.ctrlKey) window.open(href, "_blank");
        else router.push(href);
      },
      true,
    );
  });

  return (
    <iframe
      ref={ref}
      src={src}
      tabIndex={-1}
      title={`${name} live preview`}
      onLoad={onLoad}
      // Laid out at its framing's page size, then scaled to the card, as the still was.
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
