import Link from "next/link";
import type { ReactNode } from "react";

export const frame = "mx-auto w-full max-w-[1320px] px-5 sm:px-8";

export function Section({ title, href, children }: { title: string; href: string; children: ReactNode }) {
  return (
    <section className={`${frame} pt-20 sm:pt-28`}>
      <div className="mb-6 flex items-baseline justify-between gap-6 px-1">
        <h2 className="text-xl font-medium tracking-[-0.025em]">{title}</h2>
        <Link
          href={href}
          aria-label={`All ${title.toLowerCase()}`}
          className="text-[15px] text-muted-foreground transition-colors hover:text-foreground"
        >
          View all
        </Link>
      </div>
      {children}
    </section>
  );
}
