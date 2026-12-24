"use client";

import { useEffect, useState } from "react";
import { Icon } from "./icons";

export function CopyButton({
  text,
  label = "Copy code",
  className = "",
}: {
  text: string;
  label?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <button
      type="button"
      onClick={() => navigator.clipboard.writeText(text).then(() => setCopied(true))}
      aria-label={label}
      className={`-mr-2 flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2 text-[13px] font-medium text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-foreground/40 ${className}`}
    >
      <span className="relative">
        <Icon name="copy" className={`size-3.5 transition-all duration-200 ease-snappy ${copied ? "scale-50 opacity-0" : ""}`} />
        <Icon name="check" className={`absolute inset-0 size-3.5 transition-all duration-200 ease-snappy ${copied ? "" : "scale-50 opacity-0"}`} />
      </span>
      <span aria-hidden>{copied ? "Copied" : "Copy"}</span>
      <span aria-live="polite" className="sr-only">
        {copied ? "Copied to clipboard" : ""}
      </span>
    </button>
  );
}
