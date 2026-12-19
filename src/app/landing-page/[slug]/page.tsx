import type { Metadata } from "next";
import { Suspense } from "react";
import { ComponentDocView, WorkspaceSkeleton } from "@/features/component-library";
import { getComponentDoc, landingPages } from "@/registry";

export function generateStaticParams() {
  return landingPages.map((doc) => ({ slug: doc.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/landing-page/[slug]">): Promise<Metadata> {
  const doc = getComponentDoc((await params).slug);
  if (!doc) return {};
  return { title: `${doc.name} - Grout UI`, description: doc.description };
}

export default function LandingPageDocPage({ params }: PageProps<"/landing-page/[slug]">) {
  // The param is read inside Suspense so every doc shares one prefetched shell.
  return (
    <Suspense fallback={<WorkspaceSkeleton />}>
      <ComponentDocView params={params} kind="landing page" />
    </Suspense>
  );
}
