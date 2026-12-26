import {
  backgroundGroupDescriptions,
  categoryDescriptions,
  landingPageGroupDescriptions,
  sectionGroupDescriptions,
  type Category,
} from "./categories";
import { unfoldingRing } from "./metadata/section/hero/unfolding-ring";
import { processLineAbout } from "./metadata/section/process/process-line-about";
import { takingANap } from "./metadata/section/404-pages/taking-a-nap";
import { ghosted } from "./metadata/section/404-pages/ghosted";
import { asciiBanner } from "./metadata/component/banners/ascii-banner";
import { asciiCard } from "./metadata/component/cards/ascii-card";
import { asciiClouds } from "./metadata/component/banners/ascii-clouds";
import { asciiSky } from "./metadata/background/ascii/ascii-sky";
import { koiPond } from "./metadata/background/pixel-art/koi-pond";
import { seaTrain } from "./metadata/background/pixel-art/sea-train";
import { catMeadow } from "./metadata/background/painted/cat-meadow";
import { ghostMeadow } from "./metadata/background/painted/ghost-meadow";
import { saturn } from "./metadata/background/particles/saturn";
import { ringFlyby } from "./metadata/background/particles/ring-flyby";
import { solarSystem } from "./metadata/background/particles/solar-system";
import { planetParade } from "./metadata/background/particles/planet-parade";
import { treeOfLight } from "./metadata/background/particles/tree-of-light";
import { saturnRings } from "./metadata/background/particles/saturn-rings";
import { saturnEdge } from "./metadata/background/particles/saturn-edge";
import { successPath } from "./metadata/background/particles/success-path";
import { starFalls } from "./metadata/background/particles/star-falls";
import { glassFolds } from "./metadata/background/liquid/glass-folds";
import { glassWisps } from "./metadata/background/liquid/glass-wisps";
import { glassLoop } from "./metadata/background/liquid/glass-loop";
import { flutedGlass } from "./metadata/background/liquid/fluted-glass";
import { glassBlocks } from "./metadata/background/liquid/glass-blocks";
import { glassRings } from "./metadata/background/liquid/glass-rings";
import { ferrofluid } from "./metadata/background/liquid/ferrofluid";
import { glassDrops } from "./metadata/background/liquid/glass-drops";
import { inkFlow } from "./metadata/background/liquid/ink-flow";
import { stillWater } from "./metadata/background/water/still-water";
import { nightFlight } from "./metadata/background/city/night-flight";
import { grassSwing } from "./metadata/background/nature/grass-swing";
import { wingedTree } from "./metadata/background/nature/winged-tree";
import { freshSnow } from "./metadata/background/nature/fresh-snow";
import { duneDusk } from "./metadata/background/nature/dune-dusk";
import { marsPlain } from "./metadata/background/space/mars-plain";
import { asciiFlowTrail } from "./metadata/component/effects/ascii-flow-trail";
import { projectShowcase } from "./metadata/component/sections/project-showcase";
import { cardOrbit } from "./metadata/component/elements/card-orbit";
import { stretchableIdCard } from "./metadata/component/cards/stretchable-id-card";
import { projectStack } from "./metadata/component/sections/project-stack";
import { pricingCards } from "./metadata/component/cards/pricing-cards";
import { globeOrb } from "./metadata/component/elements/globe-orb";
import { petals } from "./metadata/component/elements/petals";
import { snowfall } from "./metadata/component/elements/snowfall";
import { clutch } from "./metadata/component/cards/clutch";
import { arcWave } from "./metadata/component/3d/arc-wave";
import { reelSlider } from "./metadata/component/3d/reel-slider";
import { ringIntro } from "./metadata/component/3d/ring-intro";
import { dealWheel } from "./metadata/component/3d/deal-wheel";
import { hanabi } from "./metadata/landing-page/immersive/hanabi";
import { nanairo } from "./metadata/landing-page/immersive/nanairo";
import type { ComponentDoc } from "./types";

export { categories, categoryDescriptions, type Category } from "./categories";
export type { ComponentDoc, Prop } from "./types";

// The components. The library, search, the homepage and the preview route read
// from this list. Its order is the order of previous/next and of the tiles.
// To add one: its metadata file at metadata/<library>/<category>/<slug>.ts, a line
// here, and its demo in previews.tsx. Its card runs that demo; framing.ts can bring it closer.
export const registry: ComponentDoc[] = [
  asciiBanner,
  asciiClouds,
  asciiFlowTrail,
  asciiCard,
  globeOrb,
  petals,
  snowfall,
  clutch,
  cardOrbit,
  stretchableIdCard,
  projectStack,
  pricingCards,
  arcWave,
  reelSlider,
  ringIntro,
  dealWheel,
  projectShowcase,
];

// Backgrounds, shown under /background in the same order.
export const backgrounds: ComponentDoc[] = [seaTrain, koiPond, asciiSky, catMeadow, ghostMeadow, saturn, ringFlyby, solarSystem, planetParade, treeOfLight, saturnRings, saturnEdge, successPath, starFalls, glassFolds, glassWisps, glassLoop, flutedGlass, glassRings, glassBlocks, ferrofluid, glassDrops, inkFlow, stillWater, nightFlight, grassSwing, wingedTree, freshSnow, duneDusk, marsPlain];

// Whole page sections, shown under /section in the same order.
export const sections: ComponentDoc[] = [unfoldingRing, processLineAbout, takingANap, ghosted];

// Full landing pages, shown under /landing-page in the same order.
export const landingPages: ComponentDoc[] = [hanabi, nanairo];

export const allDocs = [...registry, ...backgrounds, ...sections, ...landingPages];

export const getComponentDoc = (href: string) => allDocs.find((doc) => componentHref(doc) === href);

export const componentsIn = (category: Category) =>
  registry.filter((doc) => doc.category === category);

// A doc's identity everywhere: its demo, framing and preview are all found by it.
// A slug alone is only unique within its category.
export const componentHref = (doc: ComponentDoc) => `${groupOf(doc).href}/${doc.slug}`;

// The components, backgrounds, sections and landing pages share one library UI; this is what differs.
export type LibraryKind = "component" | "background" | "section" | "landing page";

export const libraryOf = (pathname: string): LibraryKind =>
  pathname.startsWith("/landing-page")
    ? "landing page"
    : pathname.startsWith("/section")
      ? "section"
      : pathname.startsWith("/background")
        ? "background"
        : "component";

export type LibraryGroup = {
  name: string;
  slug: string;
  description: string;
  href: string;
  items: ComponentDoc[];
};

function buildLibrary(
  href: string,
  title: string,
  items: ComponentDoc[],
  descriptions: Record<string, string>,
) {
  const groups: LibraryGroup[] = Object.entries(descriptions)
    .map(([name, description]) => {
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      return {
        name,
        slug,
        description,
        href: `${href}/${slug}`,
        items: items.filter((doc) => doc.category === name),
      };
    })
    // A category gets its pages and links with its first component.
    .filter((group) => group.items.length > 0);
  return { href, title, items, groups };
}

const libraries = {
  component: buildLibrary("/component", "Components", registry, categoryDescriptions),
  background: buildLibrary("/background", "Backgrounds", backgrounds, backgroundGroupDescriptions),
  section: buildLibrary("/section", "Sections", sections, sectionGroupDescriptions),
  "landing page": buildLibrary("/landing-page", "Landing pages", landingPages, landingPageGroupDescriptions),
};

export const library = (kind: LibraryKind) => libraries[kind];

export const allGroups = Object.values(libraries).flatMap((lib) => lib.groups);

export const groupOf = (doc: ComponentDoc) =>
  allGroups.find((group) => group.items.includes(doc))!;
