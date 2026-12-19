import type { Metadata } from "next";
import { Suspense } from "react";
import { CategoryIndex, CategoryIndexSkeleton } from "@/features/component-library";
import { library } from "@/registry";

const { groups, title } = library("landing page");

export function generateStaticParams() {
  return groups.map(({ slug }) => ({ category: slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/landing-page/category/[category]">): Promise<Metadata> {
  const { category } = await params;
  const group = groups.find(({ slug }) => slug === category);
  if (!group) return {};
  return { title: `${group.name} ${title.toLowerCase()} - Grout UI`, description: group.description };
}

export default function LandingPageCategoryPage({
  params,
}: PageProps<"/landing-page/category/[category]">) {
  // The param is read inside Suspense so every category shares one prefetched shell.
  return (
    <Suspense fallback={<CategoryIndexSkeleton />}>
      <CategoryIndex params={params} kind="landing page" />
    </Suspense>
  );
}
