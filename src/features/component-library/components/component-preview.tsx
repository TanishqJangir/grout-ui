"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { IconButton, Tooltip } from "@/components/ui/icon-button";
import { Icon, type IconName } from "@/components/ui/icons";
import { usePreviewFrame } from "@/hooks/use-preview-frame";
import { libraryOf } from "@/registry";
import { useNight } from "@/registry/ui/ascii-clouds";
import { forwardSearchKey, useWorkspace, type Viewport } from "@/features/component-library/workspace-context";
import type { PreviewDoc } from "./workspace";
import { SidebarToggle } from "./sidebar-toggle";

const viewports: { id: Viewport; label: string; icon: IconName; width?: number; height?: number }[] = [
  { id: "desktop", label: "Desktop · full width", icon: "monitor" },
  { id: "tablet", label: "Tablet · 768px", icon: "tablet", width: 768, height: 1024 },
  { id: "mobile", label: "Mobile · 390px", icon: "phone", width: 390, height: 844 },
];

export function ComponentPreview({ href, name, hint, ownColours = false, demoContent = false }: PreviewDoc) {
  const { panel, setPanel, viewport, setViewport, previewTheme, setPreviewTheme, setSearchOpen } =
    useWorkspace();
  const night = useNight();
  const theme = previewTheme ?? (night ? "dark" : "light");
  const stage = useRef<HTMLElement>(null);
  const [fullscreen, setFullscreen] = useState(false);
  // A page colour to try the component on; empty is the theme's own background.
  const [bg, setBg] = useState("");
  // Off, a background is shown bare; on, with its sample content.
  const [content, setContent] = useState(false);
  const { width, height } = viewports.find((v) => v.id === viewport)!;
  // A landing page is made for a whole window. In a shorter box it is laid out 720px tall and
  // scaled down to fit, so its parts keep the room they need. On desktop the box is half as
  // tall as it is wide, but never taller than fits on the screen with the bar above it.
  const wholePage = libraryOf(href) === "landing page";
  const tall = wholePage && !width && !fullscreen;
  const room = width ? "(100cqh - 1.5rem)" : "100cqh";
  // Beside the open docs panel the desktop preview shrinks like a picture: it stays laid out at
  // full width and is scaled into the room left (27.75rem is the 420px panel and the padding).
  const shrink =
    !width && !fullscreen
      ? `xl:w-[calc(100cqw-1.5rem)] xl:origin-left xl:transition-[scale] xl:duration-300 xl:ease-snappy ${
          panel ? "xl:scale-[tan(atan2(100cqw_-_27.75rem,100cqw_-_1.5rem))]" : ""
        }`
      : "";
  const src = `/preview${href}`;
  const { ref: frame, run, loaded, onLoad, reload } = usePreviewFrame(src, { theme, canvas: "plain", bg, content: content ? "on" : "off" }, (win) => {
    forwardSearchKey(win, () => setSearchOpen(true));
    // Its scrollbar would be a dark strip beside a page with its own colours.
    if (wholePage) win.document.documentElement.style.scrollbarWidth = "none";
  });

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === stage.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  return (
    <section
      ref={stage}
      aria-label={`${name} preview`}
      className={`flex min-h-[440px] flex-col ${tall ? "flex-[1_0_auto]" : "flex-1"} px-3 pb-3 [&:fullscreen]:bg-background`}
    >
      <div className="flex h-16 shrink-0 items-center gap-2 px-2">
        <SidebarToggle />
        <h1 className="truncate text-[17px] font-medium md:shrink-0 tracking-[-0.02em]">{name}</h1>
        <p className="ml-2 min-w-0 truncate text-sm text-muted-foreground max-xl:hidden">{hint}</p>

        <div className="ml-auto flex shrink-0 items-center gap-0.5">
          {demoContent && (
            <button
              type="button"
              role="switch"
              aria-checked={content}
              aria-label="Demo content"
              onClick={() => setContent(!content)}
              className="group group/tip relative mr-1.5 flex h-7 cursor-pointer items-center rounded-lg px-1.5 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-foreground/40"
            >
              <span
                aria-hidden
                className="flex h-4.5 w-8 rounded-full bg-foreground/25 p-0.5 transition-colors duration-200 group-aria-checked:bg-foreground"
              >
                <span className="size-3.5 rounded-full bg-background shadow-sm transition-transform duration-200 ease-snappy group-aria-checked:translate-x-3.5 motion-reduce:transition-none" />
              </span>
              <Tooltip label="Demo content" />
            </button>
          )}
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
                  style={{ background: bg || (theme === "dark" ? "#09090a" : "#fcfcfd") }}
                />
                <input
                  type="color"
                  aria-label="Preview background colour"
                  value={bg || (theme === "dark" ? "#09090a" : "#fcfcfd")}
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
            // Tablet and mobile open in a window of their own size; a tab would be as wide as the browser.
            onClick={(event) => {
              if (!width || event.ctrlKey || event.metaKey || event.shiftKey) return;
              event.preventDefault();
              window.open(src, "_blank", `popup,noreferrer,width=${width},height=${height}`);
            }}
            aria-label={width ? `Open preview in a ${width}px wide window` : "Open preview in a new tab"}
            title={width ? `Open in a ${width}px wide window` : "Open in a new tab"}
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
          {/* The panel opens outside the fullscreen stage. */}
          {!fullscreen && (
            <button
              type="button"
              aria-expanded={panel !== null}
              onClick={() => setPanel(panel ? null : "install")}
              className="ml-2 h-9 shrink-0 rounded-full bg-primary px-4 text-sm font-medium whitespace-nowrap text-primary-foreground transition-colors hover:bg-primary/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
            >
              {panel ? "Close" : "Get code"}
            </button>
          )}
        </div>
      </div>

      <div
        className={`relative flex justify-center overflow-hidden rounded-2xl bg-canvas ring-1 ring-border [container-type:size] ${
          tall ? "aspect-2/1 max-h-[calc(100dvh-4.75rem)] flex-[1_0_auto]" : "flex-1"
        } ${shrink}`}
      >
        <iframe
          key={run}
          ref={frame}
          src={src}
          title={`${name} live preview`}
          onLoad={onLoad}
          style={
            wholePage
              ? ({
                  "--scale": `min(1, tan(atan2(${room}, 720px)))`,
                  width: width ?? "calc(100cqw / var(--scale))",
                  maxWidth: "calc(100cqw / var(--scale))",
                  height: `calc(${room} / var(--scale))`,
                  scale: "var(--scale)",
                } as CSSProperties)
              : { width: width ?? "100%" }
          }
          className={`max-w-full shrink-0 origin-top bg-background transition-[width,opacity] duration-500 ease-snappy ${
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
