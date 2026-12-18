"use client";

import type { KeyboardEvent } from "react";
import { CopyButton } from "@/components/ui/copy-button";
import { Icon } from "@/components/ui/icons";
import { useWorkspace, type PackageManager } from "@/features/component-library/workspace-context";

const commands: Record<PackageManager, string> = {
  pnpm: "pnpm add",
  npm: "npm install",
  yarn: "yarn add",
  bun: "bun add",
};
const managers = Object.keys(commands) as PackageManager[];

function installCommand(manager: PackageManager, packages: string[]) {
  return `${commands[manager]} ${packages.join(" ")}`;
}

// One command for any list of packages, in whichever manager the reader picked.
// The choice lives in the layout, so it holds across tabs and components.
export function InstallCommand({ packages }: { packages: string[] }) {
  const { packageManager, setPackageManager } = useWorkspace();
  const command = installCommand(packageManager, packages);

  function onKey(event: KeyboardEvent) {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    const next = managers[(managers.indexOf(packageManager) + step + managers.length) % managers.length];
    setPackageManager(next);
    event.currentTarget.querySelector<HTMLElement>(`[data-manager="${next}"]`)?.focus();
  }

  return (
    <figure className="overflow-hidden rounded-lg border border-border bg-surface text-[12.5px]">
      <div className="flex h-9 items-center gap-1 border-b border-border pr-1 pl-2.5">
        <Icon name="terminal" className="mr-1 size-3.5 text-muted-foreground" />
        <div role="tablist" aria-label="Package manager" onKeyDown={onKey} className="flex gap-0.5">
          {managers.map((manager) => (
            <button
              key={manager}
              type="button"
              role="tab"
              data-manager={manager}
              aria-selected={manager === packageManager}
              tabIndex={manager === packageManager ? 0 : -1}
              onClick={() => setPackageManager(manager)}
              className="h-6 rounded-md px-2 font-mono text-xs text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline-2 focus-visible:outline-foreground/40 aria-selected:bg-accent aria-selected:text-foreground"
            >
              {manager}
            </button>
          ))}
        </div>
        <div className="ml-auto">
          <CopyButton text={command} label="Copy command" />
        </div>
      </div>
      <pre className="overflow-x-auto py-3 font-mono leading-5 [scrollbar-width:thin]">
        {/* Remounts per manager so the new command fades in. The side padding
            lives on a w-max code, as in CodeBlock: a scroll box drops its own
            end padding, which left the last character against the edge. */}
        <code key={packageManager} className="block w-max min-w-full px-3.5 transition-opacity duration-200 starting:opacity-0">
          <span className="text-[#6f42c1] dark:text-[#b392f0]">{commands[packageManager]}</span>{" "}
          <span className="text-[#032f62] dark:text-[#9ecbff]">{packages.join(" ")}</span>
        </code>
      </pre>
    </figure>
  );
}
