import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { allDocs, componentHref, getComponentDoc } from "@/registry";
import { previews } from "@/registry/previews";
import { PreviewLinks } from "@/components/ui/preview-links";
import { PreviewThemeToggle } from "@/components/ui/preview-theme-toggle";

// A component's URL with /preview in front. Rendered alone inside the docs iframe, so breakpoints, scrolling and the
// theme all belong to the preview and not to the docs around it.

// Only ever loaded as a whole document inside the docs iframe, never by a
// client navigation, so there is no shared App Shell to keep instant.
export const instant = false;

export function generateStaticParams() {
  return allDocs.map((doc) => ({ path: componentHref(doc).slice(1).split("/") }));
}

export async function generateMetadata({
  params,
}: PageProps<"/preview/[...path]">): Promise<Metadata> {
  const doc = getComponentDoc(`/${(await params).path.join("/")}`);
  return { title: doc ? `${doc.name} preview - Grout UI` : "Preview - Grout UI" };
}

export default async function PreviewPage({
  params,
}: PageProps<"/preview/[...path]">) {
  const href = `/${(await params).path.join("/")}`;
  const doc = getComponentDoc(href);
  if (!doc) notFound();
  return (
    <main className="flex min-h-dvh flex-col">
      {previews[href]}
      <PreviewLinks />
      {!doc.ownColours && <PreviewThemeToggle />}
    </main>
  );
}
