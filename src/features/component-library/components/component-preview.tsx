"use client";

import { useEffect, useRef, useState } from "react";
import { IconButton } from "@/components/ui/icon-button";
import { Icon, type IconName } from "@/components/ui/icons";
import { LiveStatus } from "@/components/ui/live-status";
import { usePreviewFrame } from "@/hooks/use-preview-frame";
import { useNight } from "@/registry/ui/ascii-clouds";
import { forwardSearchKey, useWorkspace, type Canvas, type Viewport } from "@/features/component-library/workspace-context";

const viewports: { id: Viewport; label: string; icon: IconName; width?: number }[] = [
  { id: "desktop", label: "Desktop · full width", icon: "monitor" },
  { id: "tablet", label: "Tablet · 768px", icon: "tablet", width: 768 },
  { id: "mobile", label: "Mobile · 390px", icon: "phone", width: 390 },
];

const canvases: { id: Canvas; label: string; icon: IconName }[] = [
  { id: "plain", label: "Plain background", icon: "square" },
  { id: "dots", label: "Dot grid background", icon: "dots" },
  { id: "checker", label: "Checkerboard background", icon: "checker" },
];

export function ComponentPreview({
  slug,
  name,
  hint,
  ownColours = false,
}: {
  slug: string;
  name: string;
  hint: string;
  ownColours?: boolean;
}) {
  const { viewport, setViewport, canvas, setCanvas, previewTheme, setPreviewTheme, setSearchOpen } =
    useWorkspace();
  const night = useNight();
  const theme = previewTheme ?? (night ? "dark" : "light");
  const stage = useRef<HTMLElement>(null);
  const [fullscreen, setFullscreen] = useState(false);
  // A page colour to try the component on; empty is the theme's own background.
  const [bg, setBg] = useState("");
  const width = viewports.find((v) => v.id === viewport)?.width;
  const src = `/preview/${slug}`;
  const { ref: frame, run, loaded, onLoad, reload } = usePreviewFrame(src, { theme, canvas, bg }, (win) =>
    forwardSearchKey(win, () => setSearchOpen(true)),
  );

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === stage.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  return (
    <section
      ref={stage}
      aria-label={`${name} preview`}
      className="flex min-h-[440px] flex-1 flex-col px-4 pt-5 pb-4 sm:px-8 sm:pb-8 [&:fullscreen]:bg-background [&:fullscreen]:p-3"
    >
      <div className="flex h-9 items-center gap-2">
        <LiveStatus hint={hint} />

        <div className="ml-auto flex items-center gap-0.5">
          <div role="group" aria-label="Viewport" className="hidden items-center gap-0.5 md:flex">
            {viewports.map((v) => (
              <IconButton
                key={v.id}
                icon={v.icon}
                label={v.label}
                active={viewport === v.id}
                aria-pressed={viewport === v.id}
                onClick={() => setViewport(v.id)}
              />
            ))}
          </div>
          <span aria-hidden className="mx-1.5 hidden h-4 w-px bg-border md:block" />
          {!ownColours && (
            <>
              <div role="group" aria-label="Background" className="flex items-center gap-0.5">
                {canvases.map((c) => (
                  <IconButton
                    key={c.id}
                    icon={c.icon}
                    label={c.label}
                    active={canvas === c.id}
                    aria-pressed={canvas === c.id}
                    onClick={() => setCanvas(c.id)}
                  />
                ))}
              </div>
              <span aria-hidden className="mx-1.5 h-4 w-px bg-border" />
              <IconButton
                icon={theme === "dark" ? "moon" : "sun"}
                label={theme === "dark" ? "Preview in light mode" : "Preview in dark mode"}
                onClick={() => setPreviewTheme(theme === "dark" ? "light" : "dark")}
              />
              <label
                title="Background colour"
                className="relative flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md transition-colors duration-150 hover:bg-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-1 has-focus-visible:outline-foreground/40"
              >
                <span
                  aria-hidden
                  className="size-3.5 rounded-full ring-1 ring-foreground/25"
                  style={{ background: bg || (theme === "dark" ? "#0e0e10" : "#ffffff") }}
                />
                <input
                  type="color"
                  aria-label="Preview background colour"
                  value={bg || (theme === "dark" ? "#0e0e10" : "#ffffff")}
                  onChange={(e) => setBg(e.target.value)}
                  className="absolute inset-0 cursor-pointer opacity-0"
                />
              </label>
              {bg && <IconButton icon="x" label="Reset background colour" onClick={() => setBg("")} />}
            </>
          )}
          <IconButton icon="reset" label="Reload preview" onClick={reload} />
          <a
            href={src}
            target="_blank"
            rel="noreferrer"
            aria-label="Open preview in a new tab"
            title="Open in a new tab"
            className="hidden size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground sm:flex"
          >
            <Icon name="external" className="size-4" />
          </a>
          <IconButton
            icon={fullscreen ? "minimize" : "maximize"}
            label={fullscreen ? "Exit fullscreen" : "Fullscreen"}
            onClick={() =>
              fullscreen ? document.exitFullscreen() : stage.current?.requestFullscreen()
            }
          />
        </div>
      </div>

      <div className="relative mt-2 flex flex-1 justify-center overflow-hidden rounded-xl border border-border bg-canvas">
        <iframe
          key={run}
          ref={frame}
          src={src}
          title={`${name} live preview`}
          onLoad={onLoad}
          style={{ width: width ?? "100%" }}
          className={`max-w-full bg-background transition-[width,opacity] duration-500 ease-snappy ${
            width ? "my-3 h-[calc(100%-1.5rem)] rounded-lg ring-1 ring-border" : "h-full"
          } ${loaded ? "opacity-100" : "opacity-0"}`}
        />
        {!loaded && (
          <div role="status" className="absolute inset-0 grid place-items-center">
            <span className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="size-3.5 animate-spin rounded-full border-[1.5px] border-current border-t-transparent" />
              Loading preview
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
