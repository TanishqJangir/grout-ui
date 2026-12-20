"use client";

import Link from "next/link";
import { Fragment } from "react";
import { Icon } from "@/components/ui/icons";
import { useIsMac, useWorkspace } from "@/features/component-library/workspace-context";

export type PageLink = { name: string; href: string };

export function Breadcrumb({ trail, current }: { trail: PageLink[]; current: string }) {
  const { navCollapsed, setNavCollapsed } = useWorkspace();
  const isMac = useIsMac();
  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-muted-foreground">
      {navCollapsed && (
        <button
          type="button"
          onClick={() => setNavCollapsed(false)}
          aria-label="Open sidebar"
          aria-keyshortcuts={isMac ? "Meta+B" : "Control+B"}
          title={`Open sidebar · ${isMac ? "⌘" : "Ctrl "}B`}
          // Taller than the text, so the margins keep the page from shifting.
          className="-my-1.5 -ml-1.5 hidden size-7 items-center justify-center rounded-md transition-colors hover:bg-accent hover:text-foreground lg:flex"
        >
          <Icon name="panelLeftOpen" className="size-4" />
        </button>
      )}
      {trail.map(({ name, href }) => (
        <Fragment key={href}>
          <Link href={href} className="transition-colors hover:text-foreground">
            {name}
          </Link>
          <Icon name="chevronRight" className="size-3 opacity-50" />
        </Fragment>
      ))}
      <span aria-current="page" className="text-foreground">
        {current}
      </span>
    </nav>
  );
}
