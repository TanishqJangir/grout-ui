import { categories, sectionGroups, type Category } from "./categories";
import { unfoldingRing } from "./metadata/unfolding-ring";
import { processLineAbout } from "./metadata/process-line-about";
import { asciiBanner } from "./metadata/ascii-banner";
import { asciiCard } from "./metadata/ascii-card";
import { asciiClouds } from "./metadata/ascii-clouds";
import { asciiFlowTrail } from "./metadata/ascii-flow-trail";
import { projectShowcase } from "./metadata/project-showcase";
import { cardOrbit } from "./metadata/card-orbit";
import { stretchableIdCard } from "./metadata/stretchable-id-card";
import { projectStack } from "./metadata/project-stack";
import { pricingCards } from "./metadata/pricing-cards";
import { globeOrb } from "./metadata/globe-orb";
import { clutch } from "./metadata/clutch";
import type { ComponentDoc } from "./types";

export { categories, categoryDescriptions, sectionGroups, type Category } from "./categories";
export type { ComponentDoc, Prop } from "./types";

// The components. The library, search, the homepage and the preview route read
// from this list. Its order is the order of previous/next and of the tiles.
export const registry: ComponentDoc[] = [
  asciiBanner,
  asciiClouds,
  asciiFlowTrail,
  asciiCard,
  globeOrb,
  clutch,
  cardOrbit,
  stretchableIdCard,
  projectStack,
  pricingCards,
  projectShowcase,
  unfoldingRing,
];

// Whole page sections, shown under /section in the same order.
export const sections: ComponentDoc[] = [processLineAbout];

export const allDocs = [...registry, ...sections];

export const getComponentDoc = (slug: string) => allDocs.find((doc) => doc.slug === slug);

export const isSection = (doc: ComponentDoc) => sections.includes(doc);

export const componentsIn = (category: Category) =>
  registry.filter((doc) => doc.category === category);

export const componentHref = (doc: ComponentDoc) =>
  `${isSection(doc) ? "/section" : "/component"}/${doc.slug}`;

// The components and the sections share one library UI; this is what differs.
export type LibraryKind = "component" | "section";

export const libraryOf = (pathname: string): LibraryKind =>
  pathname.startsWith("/section") ? "section" : "component";

export function library(kind: LibraryKind) {
  const section = kind === "section";
  const items = section ? sections : registry;
  return {
    href: section ? "/section" : "/component",
    title: section ? "Sections" : "Components",
    groups: section ? (sectionGroups as readonly string[]) : (categories as readonly string[]),
    items,
    in: (group: string) => items.filter((doc) => doc.category === group),
  };
}
