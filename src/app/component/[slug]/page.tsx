import type { Metadata } from "next";
import { Suspense } from "react";
import { ComponentDocView, WorkspaceSkeleton } from "@/features/component-library";
import { getComponentDoc, registry } from "@/registry";

export function generateStaticParams() {
  return registry.map((doc) => ({ slug: doc.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/component/[slug]">): Promise<Metadata> {
  const doc = getComponentDoc((await params).slug);
  if (!doc) return {};
  return { title: `${doc.name} - Grout UI`, description: doc.description };
}

export default function ComponentDocPage({
  params,
}: PageProps<"/component/[slug]">) {
  // The param is read inside Suspense so every doc shares one prefetched shell.
  return (
    <Suspense fallback={<WorkspaceSkeleton />}>
      <ComponentDocView params={params} />
    </Suspense>
  );
}
