"use client";

import type { KeyboardEvent } from "react";
import { CopyButton } from "@/components/ui/copy-button";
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
    <figure>
      <div className="flex items-center justify-between gap-2 pb-1.5">
        <div role="tablist" aria-label="Package manager" onKeyDown={onKey} className="flex gap-4">
          {managers.map((manager) => (
            <button
              key={manager}
              type="button"
              role="tab"
              data-manager={manager}
              aria-selected={manager === packageManager}
              tabIndex={manager === packageManager ? 0 : -1}
              onClick={() => setPackageManager(manager)}
              className="h-8 rounded-sm text-[13px] text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline-2 focus-visible:outline-foreground/40 aria-selected:font-medium aria-selected:text-foreground"
            >
              {manager}
            </button>
          ))}
        </div>
        <CopyButton text={command} label="Copy command" />
      </div>
      <pre className="rounded-lg bg-surface px-4 py-3 font-mono text-[13px]/6 break-words whitespace-pre-wrap">
        {/* Remounts per manager so the new command fades in. */}
        <code key={packageManager} className="block transition-opacity duration-200 starting:opacity-0">
          <span className="text-[#6f42c1] dark:text-[#b392f0]">{commands[packageManager]}</span>{" "}
          <span className="text-[#032f62] dark:text-[#9ecbff]">
            {/* A name moves to the next line whole, not cut at its hyphens. */}
            {packages.map((name) => (
              <span key={name}>
                <span className="inline-block max-w-full">{name}</span>{" "}
              </span>
            ))}
          </span>
        </code>
      </pre>
    </figure>
  );
}
