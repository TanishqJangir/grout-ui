import type { Metadata } from "next";
import { Suspense } from "react";
import { ComponentDocView, WorkspaceSkeleton } from "@/features/component-library";
import { getComponentDoc, library } from "@/registry";

export function generateStaticParams() {
  return library("section").groups.flatMap((group) =>
    group.items.map((doc) => ({ category: group.slug, slug: doc.slug })),
  );
}

export async function generateMetadata({
  params,
}: PageProps<"/section/[category]/[slug]">): Promise<Metadata> {
  const { category, slug } = await params;
  const doc = getComponentDoc(`/section/${category}/${slug}`);
  if (!doc) return {};
  return { title: `${doc.name} - Grout UI`, description: doc.description };
}

export default function SectionDocPage({ params }: PageProps<"/section/[category]/[slug]">) {
  // The param is read inside Suspense so every doc shares one prefetched shell.
  return (
    <Suspense fallback={<WorkspaceSkeleton />}>
      <ComponentDocView params={params} kind="section" />
    </Suspense>
  );
}
