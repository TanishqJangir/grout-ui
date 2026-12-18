import type { Category } from "./categories";
import { unfoldingRing } from "./metadata/unfolding-ring";
import { asciiBanner } from "./metadata/ascii-banner";
import { asciiCard } from "./metadata/ascii-card";
import { asciiClouds } from "./metadata/ascii-clouds";
import { asciiFlowTrail } from "./metadata/ascii-flow-trail";
import { projectShowcase } from "./metadata/project-showcase";
import { cardOrbit } from "./metadata/card-orbit";
import { projectStack } from "./metadata/project-stack";
import type { ComponentDoc } from "./types";

export { categories, categoryDescriptions, type Category } from "./categories";
export type { ComponentDoc, Prop } from "./types";

// Every doc view, the sidebar, search, the homepage and the preview route read
// from this list. Its order is the order of previous/next and of the tiles.
export const registry: ComponentDoc[] = [
  asciiBanner,
  asciiClouds,
  asciiFlowTrail,
  asciiCard,
  cardOrbit,
  projectStack,
  projectShowcase,
  unfoldingRing,
];

export const getComponentDoc = (slug: string) => registry.find((doc) => doc.slug === slug);

export const componentsIn = (category: Category) =>
  registry.filter((doc) => doc.category === category);

export const componentHref = (doc: ComponentDoc) => `/component/${doc.slug}`;
