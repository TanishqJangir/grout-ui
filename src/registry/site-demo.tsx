"use client";

import type { ComponentType, ReactNode } from "react";

const points = [
  ["Write it once", "Notes link themselves to the project they belong to, so nothing is filed twice."],
  ["Find it fast", "Search reads what you meant, across every page, picture and voice memo."],
  ["Share the calm", "Send one link. People see the finished page and none of the drafts."],
];

// A made-up website, longer than the window, to show a background in use.
export function SiteDemo({
  background: Background,
  tint,
  colors,
}: {
  background: ComponentType<{ tint?: string; colors?: string[]; children?: ReactNode }>;
  tint?: string;
  colors?: string[];
}) {
  return (
    <Background tint={tint} colors={colors}>
      <div className="mx-auto max-w-5xl px-6">
        <header className="flex h-20 items-center justify-between text-sm font-medium">
          <span className="text-base font-semibold">Fathom Notes</span>
          <span>Sign in</span>
        </header>
        <section className="flex min-h-[calc(100dvh-5rem)] flex-col items-start justify-center gap-6 pb-24">
          <h1 className="max-w-3xl text-5xl font-semibold tracking-tight text-balance sm:text-7xl">A quiet place for loud ideas</h1>
          <p className="max-w-lg text-lg opacity-80">One notebook for everything your team is thinking about, with room left to think.</p>
          <span className="rounded-full px-6 py-3 font-medium text-white" style={{ background: tint ?? colors?.[0] }}>
            Start writing
          </span>
        </section>
        <section className="grid gap-10 pb-40 sm:grid-cols-3">
          {points.map(([title, text]) => (
            <div key={title} className="border-t border-current/20 pt-5">
              <h2 className="font-semibold">{title}</h2>
              <p className="mt-2 leading-relaxed opacity-80">{text}</p>
            </div>
          ))}
        </section>
      </div>
    </Background>
  );
}
