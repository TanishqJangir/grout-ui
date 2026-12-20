import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/ui/icons";
import { thumbnailOf } from "@/features/component-library/lib/thumbnail";
import { componentHref, type ComponentDoc } from "@/registry";

// Columns follow the room the sidebar leaves, not the window: LibraryPage is the
// container. With the sidebar open that is 2 from about 900px, 3 from 1200 and
// 4 from 1600.
export const cardGrid =
  "mt-6 grid gap-x-5 gap-y-6 @min-[600px]:grid-cols-2 @min-[860px]:grid-cols-3 @min-[1240px]:grid-cols-4";

// One tile of either grid: a category on the overview, a component on its
// category's page. Every tile is the same height: the preview has a fixed ratio,
// the title one line and the description room for two.
export function LibraryCard({
  href,
  title,
  aside,
  description,
  children,
}: {
  href: string;
  title: string;
  aside?: ReactNode;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="group relative rounded-xl border border-border bg-surface p-1.5 transition-colors duration-200 hover:border-foreground/20 hover:bg-muted has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-foreground/60">
      <div className="relative aspect-[16/10] overflow-hidden rounded-lg bg-background">
        {children}
        {/* Drawn over the preview, so its edge shows whatever the component's colours. */}
        <span aria-hidden className="pointer-events-none absolute inset-0 z-20 rounded-lg ring-1 ring-border ring-inset" />
      </div>
      <div className="px-2.5 pt-3 pb-2.5">
        <div className="flex h-5 items-center gap-2">
          {/* Stretched over the card; a live preview sits above it to take the cursor. */}
          <Link href={href} className="truncate text-sm font-medium tracking-tight outline-none after:absolute after:inset-0">
            {title}
          </Link>
          {aside}
          <Icon
            name="arrowRight"
            className="ml-auto size-3.5 text-muted-foreground/60 transition-[color,translate] duration-200 ease-snappy group-hover:translate-x-0.5 group-hover:text-foreground"
          />
        </div>
        <p className="mt-1 line-clamp-2 h-10 text-[13px]/5 text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}

// Only the image of the theme in use is downloaded. Served as they are:
// already card-sized webp, and the optimizer would keep showing a retaken still's
// old version from its cache.
export function Thumbnail({ doc }: { doc: ComponentDoc }) {
  const still = thumbnailOf(componentHref(doc));
  if (!still)
    return (
      <span className="absolute inset-0 grid place-items-center bg-[radial-gradient(var(--border)_1px,transparent_1px)] [background-size:16px_16px] p-4 text-center font-mono text-xs text-muted-foreground">
        {doc.name}
      </span>
    );
  return (
    <>
      <Image src={still.light} alt="" fill unoptimized className="object-cover dark:hidden" />
      <Image src={still.dark} alt="" fill unoptimized className="hidden object-cover dark:block" />
    </>
  );
}
