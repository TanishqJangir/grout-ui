"use client";

import { IconButton } from "@/components/ui/icon-button";
import { useIsMac, useWorkspace } from "@/features/component-library/workspace-context";

// Brings a closed sidebar back. The open one carries its own close button.
export function SidebarToggle() {
  const { navCollapsed, setNavCollapsed } = useWorkspace();
  const isMac = useIsMac();
  if (!navCollapsed) return null;
  return (
    <span className="hidden lg:block">
      <IconButton
        icon="panelLeftOpen"
        label={`Open sidebar · ${isMac ? "⌘" : "Ctrl "}B`}
        aria-keyshortcuts={isMac ? "Meta+B" : "Control+B"}
        onClick={() => setNavCollapsed(false)}
      />
    </span>
  );
}
