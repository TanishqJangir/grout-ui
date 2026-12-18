import Link from "next/link";
import { Icon } from "@/components/ui/icons";
import { componentHref, library, type LibraryKind } from "@/registry";
import { SearchHint } from "./search-hint";

const intros: Record<LibraryKind, string> = {
  component:
    "Interactive components for React and Tailwind CSS v4. Open one to try it live, then use the docs panel on the right to install it.",
  section:
    "Whole page sections, ready to drop into a page as they are. Open one to try it live, then use the docs panel on the right to install it.",
};

export function ComponentIndex({ kind = "component" }: { kind?: LibraryKind }) {
  const lib = library(kind);
  return (
    <main className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto max-w-3xl px-4 pt-10 pb-20 sm:px-8 sm:pt-16">
        <p className="text-xs font-medium text-muted-foreground">Grout UI</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">{lib.title}</h1>
        <p className="mt-3 max-w-xl text-[15px]/6 text-pretty text-muted-foreground">
          {intros[kind]}
        </p>
        <SearchHint />

        {lib.groups.map((category) => {
          const items = lib.in(category);
          return (
            <section key={category} aria-labelledby={`cat-${category}`} className="mt-12">
              <h2
                id={`cat-${category}`}
                className="flex items-baseline gap-2 border-b border-border pb-2.5 text-[13px] font-medium"
              >
                {category}
                <span className="text-xs font-normal text-muted-foreground tabular-nums">
                  {items.length}
                </span>
              </h2>
              <ul>
                {items.map((doc) => (
                  <li key={doc.slug} className="border-b border-border">
                    <Link
                      href={componentHref(doc)}
                      className="group -mx-3 flex items-center gap-4 rounded-lg px-3 py-4 transition-colors hover:bg-surface"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2 text-[15px] font-medium">
                          {doc.name}
                          {doc.isNew && (
                            <span className="rounded-full bg-emerald-500/10 px-1.5 py-px text-[10.5px] font-medium text-emerald-700 dark:text-emerald-400">
                              New
                            </span>
                          )}
                        </span>
                        <span className="mt-1 block text-[13.5px]/5.5 text-pretty text-muted-foreground">
                          {doc.description}
                        </span>
                      </span>
                      <Icon
                        name="arrowRight"
                        className="size-4 text-muted-foreground opacity-0 transition-[opacity,translate] duration-200 group-hover:translate-x-0.5 group-hover:opacity-100 max-sm:opacity-60"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </main>
  );
}
