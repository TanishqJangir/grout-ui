"use client";

import { Icon } from "@/components/ui/icons";
import { useIsMac, useWorkspace } from "@/features/component-library/workspace-context";

export function SearchHint() {
  const { setSearchOpen } = useWorkspace();
  const isMac = useIsMac();
  return (
    <button
      type="button"
      onClick={() => setSearchOpen(true)}
      className="mt-6 flex h-9 w-full max-w-sm items-center gap-2.5 rounded-lg border border-border bg-surface px-3 text-[13px] text-muted-foreground transition-colors hover:border-foreground/15 hover:text-foreground"
    >
      <Icon name="search" />
      Find a component…
      <kbd className="ml-auto rounded border border-border bg-background px-1.5 font-sans text-[10.5px] font-medium">
        {isMac ? "⌘K" : "Ctrl K"}
      </kbd>
    </button>
  );
}
