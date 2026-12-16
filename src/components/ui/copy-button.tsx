"use client";

import { useEffect, useState } from "react";
import { Icon } from "./icons";

export function CopyButton({
  text,
  label = "Copy code",
}: {
  text: string;
  label?: string;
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
      aria-label={copied ? "Copied" : label}
      title={copied ? "Copied" : label}
      className="relative flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
    >
      <span
        className={`transition-all duration-200 ease-snappy ${copied ? "scale-50 opacity-0" : "scale-100 opacity-100"}`}
      >
        <Icon name="copy" />
      </span>
      <span
        className={`absolute text-emerald-600 transition-all duration-200 ease-snappy dark:text-emerald-400 ${copied ? "scale-100 opacity-100" : "scale-50 opacity-0"}`}
      >
        <Icon name="check" />
      </span>
      <span aria-live="polite" className="sr-only">
        {copied ? "Copied to clipboard" : ""}
      </span>
    </button>
  );
}
