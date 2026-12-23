"use client";

import { useEffect, useState, type ComponentProps } from "react";
import { Playground } from "./playground";
import { AsciiSky } from "./ui/ascii-sky";

const link =
  "inline-flex h-11 items-center rounded-full px-6 text-[15px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

// The sky with a made-up hero on it, and a switch to see it without.
function SkyHero(props: ComponentProps<typeof AsciiSky>) {
  const [content, setContent] = useState(true);
  const [standalone, setStandalone] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- only known in the browser
    setStandalone(window.self === window.top);
  }, []);

  return (
    <AsciiSky {...props}>
      <div
        inert={!content}
        className={`flex flex-col items-center px-6 pt-[19dvh] text-center text-white transition-opacity duration-300 ${content ? "" : "opacity-0"}`}
      >
        <h1 className="max-w-[14ch] text-[clamp(2.5rem,6vw,5rem)] leading-none font-semibold tracking-[-0.035em] text-balance">
          Learn to fly without an engine.
        </h1>
        <p className="mt-5 max-w-[29rem] text-base leading-relaxed text-pretty sm:text-lg">
          Weekend gliding lessons from a quiet grass airfield. You take the controls on your very first flight.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <a href="#" className={`${link} bg-white text-[#14264f] hover:bg-white/85`}>
            Book a first flight
          </a>
          <a href="#" className={`${link} bg-[#0d1c42]/45 hover:bg-[#0d1c42]/65`}>
            See the airfield
          </a>
        </div>
      </div>
      {/* Like the props bar: only the docs page sets data-canvas, so the gallery tiles stay clean. */}
      <button
        type="button"
        role="switch"
        aria-checked={content}
        onClick={() => setContent(!content)}
        // Raised on small screens, to clear the props bar.
        className={`group fixed right-4 bottom-16 lg:bottom-4 z-60 h-9 cursor-pointer items-center gap-2.5 rounded-full border border-border bg-surface/90 pr-2 pl-3.5 text-xs font-medium whitespace-nowrap text-foreground shadow-sm backdrop-blur-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground/40 ${standalone ? "flex" : "hidden in-[[data-canvas]]:flex"}`}
      >
        Demo content
        <span
          aria-hidden
          className="flex h-5 w-9 rounded-full bg-foreground/25 p-0.5 transition-colors duration-200 group-aria-checked:bg-foreground"
        >
          <span className="size-4 rounded-full bg-background shadow-sm transition-transform duration-200 ease-snappy group-aria-checked:translate-x-4 motion-reduce:transition-none" />
        </span>
      </button>
    </AsciiSky>
  );
}

export function AsciiSkyDemo() {
  return (
    <Playground
      of={SkyHero}
      props={{ className: "h-dvh" }}
      controls={{
        theme: {
          type: "select",
          value: "auto",
          options: [
            ["auto", "Match the page"],
            ["day", "Day"],
            ["dusk", "Dusk"],
            ["night", "Night"],
          ],
        },
        speed: { type: "range", min: 0, max: 3, step: 0.1, value: 1 },
        cellSize: { type: "range", label: "Character size", min: 5, max: 16, value: 7 },
      }}
    />
  );
}
