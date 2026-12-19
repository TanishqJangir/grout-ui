import type { ReactNode } from "react";
import { Breadcrumb, type PageLink } from "./breadcrumb";

// Wide enough for four cards of about 350px, never wider ones.
export const libraryFrame = "mx-auto max-w-[1528px] px-4 pt-5 pb-16 sm:px-8 sm:pt-7";

// The frame the overview and the category pages share.
export function LibraryPage({
  trail,
  title,
  counts,
  intro,
  children,
}: {
  trail: PageLink[];
  title: string;
  counts: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <main className="min-h-0 flex-1 overflow-y-auto">
      <div className={libraryFrame}>
        <Breadcrumb trail={trail} current={title} />
        <div className="mt-3 flex flex-wrap items-baseline gap-x-3">
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="text-xs text-muted-foreground tabular-nums">{counts}</p>
        </div>
        <p className="mt-1 max-w-2xl text-sm text-pretty text-muted-foreground">{intro}</p>
        <div className="@container">{children}</div>
      </div>
    </main>
  );
}

export const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;
