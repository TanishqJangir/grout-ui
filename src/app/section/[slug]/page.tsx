import type { Metadata } from "next";
import { Suspense } from "react";
import { ComponentDocView, WorkspaceSkeleton } from "@/features/component-library";
import { getComponentDoc, sections } from "@/registry";

export function generateStaticParams() {
  return sections.map((doc) => ({ slug: doc.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/section/[slug]">): Promise<Metadata> {
  const doc = getComponentDoc((await params).slug);
  if (!doc) return {};
  return { title: `${doc.name} - Grout UI`, description: doc.description };
}

export default function SectionDocPage({ params }: PageProps<"/section/[slug]">) {
  // The param is read inside Suspense so every doc shares one prefetched shell.
  return (
    <Suspense fallback={<WorkspaceSkeleton />}>
      <ComponentDocView params={params} kind="section" />
    </Suspense>
  );
}
