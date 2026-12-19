import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { allDocs, getComponentDoc } from "@/registry";
import { previews } from "@/registry/previews";
import { PreviewThemeToggle } from "@/components/ui/preview-theme-toggle";

// Rendered alone inside the docs iframe, so breakpoints, scrolling and the
// theme all belong to the preview and not to the docs around it.

// Only ever loaded as a whole document inside the docs iframe, never by a
// client navigation, so there is no shared App Shell to keep instant.
export const instant = false;

export function generateStaticParams() {
  return allDocs.map((doc) => ({ slug: doc.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/preview/[slug]">): Promise<Metadata> {
  const doc = getComponentDoc((await params).slug);
  return { title: doc ? `${doc.name} preview - Grout UI` : "Preview - Grout UI" };
}

export default async function PreviewPage({
  params,
}: PageProps<"/preview/[slug]">) {
  const { slug } = await params;
  if (!previews[slug]) notFound();
  return (
    <main className="flex min-h-dvh flex-col">
      {previews[slug]}
      {!getComponentDoc(slug)?.ownColours && <PreviewThemeToggle />}
    </main>
  );
}
