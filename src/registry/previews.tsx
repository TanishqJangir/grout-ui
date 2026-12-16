import type { ReactNode } from "react";
import { AsciiBanner } from "./ui/ascii-banner";
import { AsciiCard } from "./ui/ascii-card";
import { AsciiClouds } from "./ui/ascii-clouds";
import { AsciiFlowTrail } from "./ui/ascii-flow-trail";
import { ProjectShowcase } from "./ui/project-showcase";
import { ProjectStack } from "./ui/project-stack";
import { registry } from "@/registry";

// The live demo of each component, rendered alone by /preview/[slug] inside the
// docs iframe and the homepage tiles. Kept apart from the metadata so only the
// preview route imports the components themselves.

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

const center = "flex min-h-dvh w-full items-center justify-center p-6 sm:p-12";

export const previews: Record<string, ReactNode> = {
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

// A component without a demo, or a demo without a component, fails the build.
const missing = registry.filter((doc) => !(doc.slug in previews)).map((doc) => doc.slug);
const stale = Object.keys(previews).filter((slug) => !registry.some((doc) => doc.slug === slug));
if (missing.length || stale.length)
  throw new Error(`Previews out of sync. Missing: ${missing.join(", ") || "none"}. Not in registry: ${stale.join(", ") || "none"}.`);
