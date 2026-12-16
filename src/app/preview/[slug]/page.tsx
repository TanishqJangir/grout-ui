import type { Metadata } from "next";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { AsciiBanner } from "@/components/ui/ascii-banner";
import { AsciiCard } from "@/components/ui/ascii-card";
import { AsciiClouds } from "@/components/ui/ascii-clouds";
import { AsciiFlowTrail } from "@/components/ui/ascii-flow-trail";
import { ProjectShowcase } from "@/components/ui/project-showcase";
import { ProjectStack } from "@/components/ui/project-stack";
import { docs, getDoc } from "../../component/data";

// Rendered alone inside the docs iframe, so breakpoints, scrolling and the
// theme all belong to the preview and not to the docs around it.

// Dummy projects and links, for the preview only.
const projects = [
  {
    title: "Orbit",
    kind: "Personal project",
    description:
      "A tiny dashboard for watching satellites pass overhead, with alerts before each flyover.",
    image: "/demo/orbit.svg",
    tags: ["React", "TypeScript", "WebGL"],
    href: "https://example.com",
    codeUrl: "https://example.com",
    demoUrl: "https://example.com",
  },
  {
    title: "Ledger",
    kind: "Client work",
    description:
      "Invoices, expenses and tax totals for a small studio, in one calm screen.",
    image: "/demo/ledger.svg",
    tags: ["Next.js", "Postgres", "Stripe"],
    href: "https://example.com",
  },
  {
    title: "Canvas",
    kind: "Personal project",
    description:
      "A shared whiteboard where every stroke syncs live between everyone in the room.",
    image: "/demo/canvas.svg",
    tags: ["SvelteKit", "WebSockets", "Redis"],
    href: "https://example.com",
    codeUrl: "https://example.com",
  },
  {
    title: "Harbor",
    kind: "Client work",
    description:
      "A booking site for a marina: berths, dates and payments without a phone call.",
    image: "/demo/harbor.svg",
    tags: ["Astro", "Tailwind CSS", "Supabase"],
    href: "https://example.com",
    demoUrl: "https://example.com",
  },
];

// Only ever loaded as a whole document inside the docs iframe, never by a
// client navigation, so there is no shared App Shell to keep instant.
export const instant = false;

const center = "flex min-h-dvh w-full items-center justify-center p-6 sm:p-12";

const previews: Record<string, ReactNode> = {
  "ascii-banner": (
    <div className={center}>
      <div className="w-full max-w-3xl">
        <AsciiBanner word="GROUT" />
      </div>
    </div>
  ),
  "ascii-clouds": (
    <div className={center}>
      <AsciiClouds className="h-56 max-w-4xl rounded-xl sm:h-72" />
    </div>
  ),
  "ascii-flow-trail": <AsciiFlowTrail className="h-dvh! cursor-crosshair" />,
  "ascii-card": (
    <div className={center}>
      <AsciiCard
        className="w-full max-w-xl"
        topLeft="To · Grout UI"
        topRight="9:41 IST"
        bottomLeft="Say hello"
        bottomRight="Straight to my inbox"
      >
        <p className="py-4 text-sm text-muted-foreground">
          Anything you put here sits below the tear line.
        </p>
      </AsciiCard>
    </div>
  ),
  "project-stack": (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-8 sm:py-12">
      <ProjectStack projects={projects} top={24} />
    </div>
  ),
  "project-showcase": (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-8 sm:py-16">
      <ProjectShowcase projects={projects} />
    </div>
  ),
};

export function generateStaticParams() {
  return docs.map((doc) => ({ slug: doc.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/preview/[slug]">): Promise<Metadata> {
  const doc = getDoc((await params).slug);
  return { title: doc ? `${doc.name} preview - Grout UI` : "Preview - Grout UI" };
}

export default async function PreviewPage({
  params,
}: PageProps<"/preview/[slug]">) {
  const { slug } = await params;
  if (!previews[slug]) notFound();
  return <main className="flex min-h-dvh flex-col">{previews[slug]}</main>;
}
