import Link from "next/link";
import { Icon } from "./icons";

type PageLink = { name: string; href: string };

export function PageHeader({
  title,
  description,
  previous,
  next,
}: {
  title: string;
  description: string;
  previous?: PageLink;
  next: PageLink;
}) {
  return (
    <>
      <div className="flex items-start justify-between">
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        <div className="flex gap-2">
          <div className="hidden h-7 items-center rounded-lg bg-muted text-[0.8rem] font-medium sm:flex">
            <button
              type="button"
              className="flex h-full items-center gap-1.5 pr-2 pl-2.5"
            >
              <Icon name="copy" />
              Copy Page
            </button>
            <span className="h-full w-px bg-border" />
            <button
              type="button"
              aria-label="More copy options"
              className="flex h-full w-7 items-center justify-center"
            >
              <Icon name="chevronDown" />
            </button>
          </div>
          {previous && (
            <Link
              href={previous.href}
              aria-label={`Previous: ${previous.name}`}
              className="flex size-7 items-center justify-center rounded-lg bg-muted hover:bg-accent"
            >
              <Icon name="arrowLeft" />
            </Link>
          )}
          <Link
            href={next.href}
            aria-label={`Next: ${next.name}`}
            className="flex size-7 items-center justify-center rounded-lg bg-muted hover:bg-accent"
          >
            <Icon name="arrowRight" />
          </Link>
        </div>
      </div>
      <p className="mt-2 max-w-lg text-balance text-muted-foreground">
        {description}
      </p>
    </>
  );
}
