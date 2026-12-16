import type { Metadata } from "next";
import Link from "next/link";
import { components } from "./data";
import { Icon } from "./icons";
import { PageHeader } from "./page-header";
import { Toc } from "./toc";

export const metadata: Metadata = {
  title: "Components - Grout UI",
  description: "All the components available in Grout UI.",
};

const toc = [
  { name: "New Components", href: "#new-components" },
  { name: "All Components", href: "#all-components" },
];

function ComponentGrid({ items }: { items: typeof components }) {
  return (
    <ul className="mt-8 grid grid-cols-2 gap-x-8 gap-y-6 md:grid-cols-3 lg:gap-x-16 xl:gap-x-20">
      {items.map((item) => (
        <li key={item.name}>
          <Link
            href={item.href}
            className="flex items-center gap-2 font-medium underline-offset-4 hover:underline"
          >
            {item.name}
            {item.isNew && (
              <span className="size-2 rounded-full bg-blue-500">
                <span className="sr-only">New</span>
              </span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function ComponentPage() {
  return (
    <>
      <main className="min-w-0 flex-1 px-4 pt-6 pb-20 lg:pt-12">
        <div className="mx-auto max-w-160">
          <PageHeader
            title="Components"
            description="Here you can find all the components available in the library. We are working on adding more components."
            next={components[0]}
          />

          <h2
            id="new-components"
            className="mt-6 scroll-mt-24 text-[18.75px]/[26.25px] font-semibold"
          >
            New Components
          </h2>
          <ComponentGrid items={components.filter((item) => item.isNew)} />

          <h2
            id="all-components"
            className="mt-[33px] scroll-mt-24 text-[18.75px]/[26.25px] font-semibold"
          >
            All Components
          </h2>
          <ComponentGrid items={components} />

          <hr className="mt-[46px] border-border" />
          <p className="mt-[18px] text-[15px]/[26.25px]">
            Can&apos;t find what you need? Try the{" "}
            <Link href="#" className="font-medium underline underline-offset-4">
              registry directory
            </Link>{" "}
            for community-maintained components.
          </p>

          <Link
            href={components[0].href}
            className="mt-10 ml-auto flex h-8 w-fit items-center gap-1.5 rounded-lg border border-transparent bg-muted px-2.5 text-sm font-medium hover:bg-accent"
          >
            {components[0].name}
            <Icon name="arrowRight" />
          </Link>
        </div>
      </main>

      <Toc items={toc} />
    </>
  );
}
