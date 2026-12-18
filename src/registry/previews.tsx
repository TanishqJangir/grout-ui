import type { ReactNode } from "react";
import { UnfoldingRing } from "./ui/unfolding-ring";
import { ProcessLine } from "./ui/process-line";
import { AsciiBanner } from "./ui/ascii-banner";
import { AsciiCard } from "./ui/ascii-card";
import { AsciiClouds } from "./ui/ascii-clouds";
import { AsciiFlowTrail } from "./ui/ascii-flow-trail";
import { CardOrbit } from "./ui/card-orbit";
import { ProjectShowcase } from "./ui/project-showcase";
import { ProjectStack } from "./ui/project-stack";
import { allDocs } from "@/registry";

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

// The ring as it is on tanishq's /work pages: the same 16 thumbnails and the
// same "T" monogram. Preview only; the component itself ships neither.
const orbitImages = [
  "altura", "herioum-ai-data-insights", "kairo", "cafe-ibiza", "rune",
  "nimble-saas-landing-page-mockup", "folk-coffee-editorial-landing-page",
  "shri-hit-rasmandal-ashram", "deeo-studio-creative-lab-hero", "ideas-into-reality",
  "brune-burgers", "sleekins", "modern-ui-showcase-collage", "solace",
  "nord-architectural-spaces-landing-page", "jangid-electronics",
].map((name) => `/demo/orbit/${name}-48.webp`);

function TMonogram() {
  return (
    <svg width={22} height={22} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d="M8 10H42V22H8Z" fill="currentColor" />
      <path d="M24 22H36V46L24 56Z" fill="#cd1c18" />
      <circle cx="50" cy="16" r="6" fill="#cd1c18" />
    </svg>
  );
}

// Portrait samples for the gallery, one of every colour, ordered around the
// colour wheel (red, orange, yellow, green, teal, blue, purple, pink, white,
// grey, black, brown and back to red) so neighbours always blend. The ring
// wraps, so the last card sits beside the first. Preview only.
const ringItems = [
  ["ace3", "Ace"], ["mikasa1", "Mikasa"], ["naruto1", "Naruto"], ["dog1", "Ichigo"],
  ["zenetsu2", "Zenitsu"], ["zoro2", "Zoro"], ["greenery1", "Summer hill"], ["myst1", "Muichiro"],
  ["hells-paradise1", "Gabimaru"], ["kilua1", "Killua"], ["reading1", "Reading"], ["robin1", "Robin"],
  ["doflamingo1", "Doflamingo"], ["shanks1", "Shanks"], ["luffy5", "Luffy"], ["nagi1", "Nagi"],
  ["mikey1", "Mikey"], ["kakushibo1", "Kokushibo"], ["levi1", "Levi"], ["luffy2", "Luffy"],
].map(([file, title]) => ({ image: `/demo/arc/${file}.webp`, title, href: "#" }));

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
  "card-orbit": (
    <div className={center}>
      <CardOrbit images={orbitImages}>
        <TMonogram />
      </CardOrbit>
    </div>
  ),
  "project-stack": (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-8 sm:py-12">
      <ProjectStack projects={projects} top={24} />
    </div>
  ),
  "unfolding-ring": (
    <UnfoldingRing items={ringItems} hint="Twenty legends, one wheel.">
      <h1 className="text-[clamp(2rem,4.2vw,3rem)] leading-none font-semibold tracking-[-0.025em] text-balance text-foreground">
        Every colour has a{" "}
        <span className="bg-[linear-gradient(100deg,#fcd34d,#f97316_55%,#dc2626)] bg-clip-text text-transparent">
          legend.
        </span>
      </h1>
      <p className="mt-3 max-w-[32rem] text-base leading-[1.625] font-medium text-pretty text-muted-foreground">
        Twenty heroes, from Ace&apos;s red flames to Kokushibo&apos;s midnight black, set
        along one turning arc.
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        <a
          href="#"
          className="inline-flex h-10 items-center rounded-xl bg-foreground px-5 text-[13px] font-semibold text-background transition-opacity hover:opacity-85"
        >
          Explore the wheel
        </a>
        <a
          href="#"
          className="inline-flex h-10 items-center rounded-xl border border-border px-5 text-[13px] font-semibold text-foreground transition-colors hover:bg-surface"
        >
          Suggest a hero
        </a>
      </div>
    </UnfoldingRing>
  ),
  "process-line": <ProcessLine />,
  "project-showcase": (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-8 sm:py-16">
      <ProjectShowcase projects={projects} />
    </div>
  ),
};

// A component without a demo, or a demo without a component, fails the build.
const missing = allDocs.filter((doc) => !(doc.slug in previews)).map((doc) => doc.slug);
const stale = Object.keys(previews).filter((slug) => !allDocs.some((doc) => doc.slug === slug));
if (missing.length || stale.length)
  throw new Error(`Previews out of sync. Missing: ${missing.join(", ") || "none"}. Not in registry: ${stale.join(", ") || "none"}.`);
