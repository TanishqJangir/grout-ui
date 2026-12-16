"use client";

import { useState } from "react";
import { Icon } from "./icons";

export function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={copied ? "Copied" : "Copy code"}
      className="flex size-7 items-center justify-center rounded-lg hover:bg-accent hover:text-foreground"
    >
      <Icon name={copied ? "check" : "copy"} />
    </button>
  );
}
