import { componentHref, library, type LibraryKind } from "@/registry";
import { cardGrid, LibraryCard } from "./library-card";
import { LibraryPage } from "./library-page";
import { LivePreview } from "./live-preview";

export function ComponentIndex({ kind = "component" }: { kind?: LibraryKind }) {
  const lib = library(kind);
  return (
    <LibraryPage title={lib.title} count={lib.items.length}>
      <ul className={cardGrid}>
        {/* In the sidebar's order. A card only runs while it is on screen. */}
        {lib.groups.flatMap((group) => group.items).map((doc) => (
          <li key={componentHref(doc)}>
            <LibraryCard href={componentHref(doc)} title={doc.name}>
              <LivePreview name={doc.name} href={componentHref(doc)} />
            </LibraryCard>
          </li>
        ))}
      </ul>
    </LibraryPage>
  );
}
