import { library, type LibraryKind } from "@/registry";
import { cardGrid, LibraryCard, Thumbnail } from "./library-card";
import { LibraryPage, plural } from "./library-page";
import { SearchHint } from "./search-hint";

const intros: Record<LibraryKind, string> = {
  component:
    "Interactive components for React and Tailwind CSS v4. Pick a category to see what is in it, then open a component to try it live and install it.",
  section:
    "Whole page sections, ready to drop into a page as they are. Pick a category to see what is in it, then open a section to try it live and install it.",
  "landing page":
    "Full landing pages, ready to make your own. Pick a category to see what is in it, then open a page to try it live and install it.",
};

// Up to three stills from the category itself, set like tiles with grout between.
const mosaics = [
  "",
  "grid-cols-2",
  "grid-cols-[2fr_1fr] grid-rows-2 *:first:row-span-2 [&_img]:object-contain",
];

export function ComponentIndex({ kind = "component" }: { kind?: LibraryKind }) {
  const lib = library(kind);
  return (
    <LibraryPage
      trail={[{ name: "Home", href: "/" }]}
      title={lib.title}
      counts={`${plural(lib.items.length, kind)} in ${lib.groups.length} ${lib.groups.length === 1 ? "category" : "categories"}`}
      intro={intros[kind]}
    >
      <SearchHint />
      <ul className={cardGrid}>
        {lib.groups.map((group) => {
          const shown = group.items.slice(0, 3);
          return (
            <li key={group.slug}>
              <LibraryCard
                href={group.href}
                title={group.name}
                aside={
                  <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                    {plural(group.items.length, kind)}
                  </span>
                }
                description={group.description}
              >
                <span className={`grid size-full gap-px bg-border ${mosaics[shown.length - 1]}`}>
                  {shown.map((doc) => (
                    <span key={doc.slug} className="relative overflow-hidden bg-background">
                      <Thumbnail doc={doc} />
                    </span>
                  ))}
                </span>
              </LibraryCard>
            </li>
          );
        })}
      </ul>
    </LibraryPage>
  );
}
