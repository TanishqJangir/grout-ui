import { notFound } from "next/navigation";
import { componentHref, library, type LibraryKind } from "@/registry";
import { cardGrid, LibraryCard, Thumbnail } from "./library-card";
import { libraryFrame, LibraryPage, plural } from "./library-page";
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
    <LibraryPage
      trail={[{ name: lib.title, href: lib.href }]}
      title={group.name}
      counts={plural(group.items.length, kind)}
      intro={group.description}
    >
      <ul className={cardGrid}>
        {group.items.map((doc) => {
          const still = <Thumbnail doc={doc} />;
          return (
            <li key={doc.slug}>
              <LibraryCard
                href={componentHref(doc)}
                title={doc.name}
                aside={doc.isNew && <NewBadge />}
                description={doc.description}
              >
                {doc.imageOnly ? (
                  still
                ) : (
                  <LivePreview slug={doc.slug} name={doc.name} href={componentHref(doc)}>
                    {still}
                  </LivePreview>
                )}
              </LibraryCard>
            </li>
          );
        })}
      </ul>
    </LibraryPage>
  );
}

function NewBadge() {
  return (
    <span className="shrink-0 rounded-full bg-emerald-500/10 px-1.5 text-[10px]/4 font-medium text-emerald-700 dark:text-emerald-400">
      New
    </span>
  );
}

export function CategoryIndexSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading category" className="min-h-0 flex-1 overflow-hidden">
      <div className={libraryFrame}>
        <div className="h-3 w-32 animate-pulse rounded bg-muted" />
        <div className="mt-4 h-7 w-40 animate-pulse rounded bg-muted" />
        <div className="mt-3 h-4 w-72 max-w-full animate-pulse rounded bg-muted" />
        <div className="@container">
          <div className={cardGrid}>
            {[0, 1, 2].map((i) => (
              <div key={i} className="aspect-[6/5] animate-pulse rounded-xl border border-border bg-surface" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
