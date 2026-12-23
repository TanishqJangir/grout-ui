import { notFound } from "next/navigation";
import { componentHref, library, type LibraryKind } from "@/registry";
import { cardGrid, LibraryCard } from "./library-card";
import { libraryFrame, LibraryPage } from "./library-page";
import { LivePreview } from "./live-preview";

export async function CategoryIndex({
  params,
  kind = "component",
}: {
  params: Promise<{ category: string }>;
  kind?: LibraryKind;
}) {
  const { category } = await params;
  const lib = library(kind);
  const group = lib.groups.find(({ slug }) => slug === category);
  if (!group) notFound();

  return (
    <LibraryPage title={group.name} count={group.items.length}>
      <ul className={cardGrid}>
        {group.items.map((doc) => (
          <li key={doc.slug}>
            <LibraryCard href={componentHref(doc)} title={doc.name}>
              <LivePreview name={doc.name} href={componentHref(doc)} />
            </LibraryCard>
          </li>
        ))}
      </ul>
    </LibraryPage>
  );
}

export function CategoryIndexSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading category" className="min-h-0 flex-1 overflow-hidden">
      <div className={libraryFrame}>
        <div className="flex h-10 items-center">
          <div className="h-5 w-32 animate-pulse rounded bg-muted" />
        </div>
        <div className="@container">
          <div className={cardGrid}>
            {[0, 1, 2].map((i) => (
              <div key={i} className="aspect-[16/10] animate-pulse rounded-2xl bg-surface" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
