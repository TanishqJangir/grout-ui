import Link from "next/link";
import { categories, categoryDescriptions, componentHref, componentsIn, registry } from "@/registry";
import { Arrow } from "@/features/homepage/components/buttons";
import { Eyebrow } from "@/features/homepage/components/section";
import { LibraryGrid } from "./library-grid";

export function LibrarySection() {
  const libraryCategories = categories
    .map((name) => {
      const members = componentsIn(name);
      return { name, about: categoryDescriptions[name], count: members.length, icons: members.map((d) => d.icon) };
    })
    .filter((c) => c.count > 0);

  return (
    <>
      <div className="reveal flex flex-col gap-6 px-5 pt-14 pb-10 sm:px-10 sm:pt-20 md:flex-row md:items-end">
        <div>
          <Eyebrow index="02">Library</Eyebrow>
          <h2 className="mt-5 max-w-2xl text-4xl leading-[1.02] font-semibold tracking-[-0.035em] text-balance sm:text-5xl">
            Every tile is live.
          </h2>
          <p className="mt-4 max-w-xl text-[15px]/7 text-pretty text-muted-foreground">
            These are the real components, not screenshots. Hover, draw,
            scroll and click inside them, flip a tile to light or dark, then
            open the docs to install.
          </p>
        </div>
        <Link
          href="/component"
          className="group inline-flex shrink-0 items-center gap-1.5 text-sm font-medium underline-offset-4 hover:underline md:ml-auto"
        >
          All {registry.length} components
          <Arrow />
        </Link>
      </div>
      <LibraryGrid
        categories={libraryCategories}
        items={registry.map((doc) => ({
          slug: doc.slug,
          name: doc.name,
          category: doc.category,
          description: doc.description,
          hint: doc.hint,
          icon: doc.icon,
          href: componentHref(doc),
        }))}
      />
    </>
  );
}
