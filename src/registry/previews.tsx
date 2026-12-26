import type { ReactNode } from "react";
import { UnfoldingRing } from "./ui/unfolding-ring";
import { ProcessLineAbout } from "./ui/process-line-about";
import { TakingANap } from "./ui/taking-a-nap/taking-a-nap";
import { Ghosted } from "./ui/ghosted/ghosted";
import { CatMeadow } from "./ui/taking-a-nap/cat-meadow";
import { GhostMeadow } from "./ui/ghosted/ghost-meadow";
import { Saturn } from "./ui/saturn";
import { RingFlyby } from "./ui/ring-flyby";
import { PlanetParade } from "./ui/planet-parade";
import { SolarSystem } from "./ui/solar-system";
import { TreeOfLight } from "./ui/tree-of-light";
import { SaturnRings } from "./ui/saturn-rings";
import { SaturnEdge } from "./ui/saturn-edge";
import { SuccessPath } from "./ui/success-path";
import { StarFalls } from "./ui/star-falls";
import { NightFlight } from "./ui/night-flight";
import { GrassSwing } from "./ui/grass-swing";
import { WingedTree } from "./ui/winged-tree";
import { FreshSnow } from "./ui/fresh-snow";
import { DuneDusk } from "./ui/dune-dusk";
import { MarsPlain } from "./ui/mars-plain";
import { GlassFolds } from "./ui/glass-folds";
import { GlassWisps } from "./ui/glass-wisps";
import { GlassLoop } from "./ui/glass-loop";
import { FlutedGlass } from "./ui/fluted-glass";
import { GlassRings } from "./ui/glass-rings";
import { GlassBlocks } from "./ui/glass-blocks";
import { Ferrofluid } from "./ui/ferrofluid";
import { StillWater } from "./ui/still-water";
import { GlassDrops } from "./ui/glass-drops";
import { InkFlow } from "./ui/ink-flow";
import {
  AlbumSite,
  ArtWeekSite,
  ConferenceSite,
  DesertCampSite,
  FamilyTreeSite,
  HoneySite,
  HotelSite,
  HutSite,
  JewellerSite,
  LateRadioSite,
  MarsCrewSite,
  MeadowSeedSite,
  MentorSite,
  NightBoatSite,
  NotesSite,
  ObservatorySite,
  OpenAirTheatreSite,
  PerfumeSite,
  PlanetariumSite,
  RailwaySite,
  SpaceLetterSite,
  SpeakerSite,
  StudioSite,
  TeaHouseSite,
  TerminalSite,
  TravelSite,
  TurntableSite,
  WalletSite,
} from "./background-sites";
import { TOOLS } from "./about-tools";
import { AsciiBanner } from "./ui/ascii-banner";
import { AsciiCard } from "./ui/ascii-card";
import { AsciiClouds } from "./ui/ascii-clouds";
import { KoiPond } from "./ui/koi-pond";
import { SeaTrain } from "./ui/sea-train";
import { AsciiFlowTrail } from "./ui/ascii-flow-trail";
import { CardOrbit } from "./ui/card-orbit";
import { StretchableIdCard } from "./ui/stretchable-id-card";
import { ProjectShowcase } from "./ui/project-showcase";
import { ProjectStack } from "./ui/project-stack";
import { PricingCards, type PricingPlan } from "./ui/pricing-cards";
import { GlobeOrb } from "./ui/globe-orb";
import { Clutch, type ClutchItem } from "./ui/clutch";
import { ArcWave } from "./ui/arc-wave";
import { ReelSlider, type Reel } from "./ui/reel-slider";
import { RingIntro } from "./ui/ring-intro";
import { DealWheel } from "./ui/deal-wheel";
import { CARDS } from "./ui/hanabi/festival";
import { Hanabi } from "./ui/hanabi/hanabi";
import { Nanairo } from "./ui/nanairo/nanairo";
import { DemoContent } from "./demo-content";
import { Playground, type Control } from "./playground";
import { AsciiSky } from "./ui/ascii-sky";
import { PetalsDemo } from "./petals-demo";
import { SnowfallDemo } from "./snowfall-demo";
import { arcWaveTeam } from "./arc-wave-team";
import { allDocs, componentHref } from "@/registry";

// The live demo of each component, by its URL, rendered alone under /preview
// inside the docs iframe and the homepage tiles. Kept apart from the metadata so only the
// preview route imports the components themselves.

// Made-up projects with real-sounding details, for the preview only. The
// images are landscape samples cropped to 16:9 (public/demo/projects).
const projects = [
  {
    title: "Grand Line",
    kind: "Personal project",
    description:
      "A trip planner that turns a rough route into day-by-day legs, with ferry times, weather and maps that work offline.",
    image: "/demo/projects/grand-line.webp",
    tags: ["Next.js", "Mapbox GL", "PWA"],
    href: "https://example.com",
    codeUrl: "https://example.com",
    demoUrl: "https://example.com",
  },
  {
    title: "Verdict",
    kind: "Open source",
    description:
      "A review bot for pull requests: it reads the diff, flags the risky changes and explains each one in plain words.",
    image: "/demo/projects/verdict.webp",
    tags: ["TypeScript", "Node.js", "GitHub API"],
    href: "https://example.com",
    codeUrl: "https://example.com",
  },
  {
    title: "Chart Room",
    kind: "Client work",
    description:
      "A shared map desk for a sailing school, where instructors sketch routes and students see every change live.",
    image: "/demo/projects/chart-room.webp",
    tags: ["React", "Canvas", "WebSockets"],
    href: "https://example.com",
    demoUrl: "https://example.com",
  },
  {
    title: "Ember",
    kind: "Client work",
    description:
      "An incident board that lights up when error rates spike, groups the alerts and pages whoever is on call.",
    image: "/demo/projects/ember.webp",
    tags: ["Go", "Postgres", "Grafana"],
    href: "https://example.com",
  },
  {
    title: "Summit Log",
    kind: "Personal project",
    description:
      "A hiking journal that records elevation and campsites with no signal, then syncs the trip once you are back online.",
    image: "/demo/projects/summit-log.webp",
    tags: ["React Native", "Expo", "SQLite"],
    href: "https://example.com",
    demoUrl: "https://example.com",
  },
  {
    title: "Blink",
    kind: "Open source",
    description:
      "An image service at the edge that resizes and converts on the fly, answering most requests in under 50 ms.",
    image: "/demo/projects/blink.webp",
    tags: ["Rust", "WebAssembly", "Cloudflare Workers"],
    href: "https://example.com",
    codeUrl: "https://example.com",
    demoUrl: "https://example.com",
  },
];

// Sixteen of the Unfolding Ring's portraits, in the same colour-wheel order,
// as 48px thumbnails. The "T" monogram is tanishq's. Preview only; the
// component itself ships neither.
const orbitImages = [
  "ace3", "mikasa1", "naruto1", "dog1", "zenetsu2", "zoro2", "myst1", "hells-paradise1",
  "kilua1", "reading1", "robin1", "doflamingo1", "shanks1", "mikey1", "levi1", "luffy2",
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

// Ten of the larger portrait samples, uncropped (public/demo/reel-slider) and ordered
// so neighbours contrast, the last and first included. Preview only.
const reels: Reel[] = [
  ["Luffy", "luffy"], ["Zoro", "zoro", "50% 45%"], ["Nami", "nami"], ["Killua", "killua"],
  ["Madara", "madara"], ["Shanks", "shanks"], ["Sanji", "sanji", "50% 100%"],
  ["Summer hill", "summer-hill", "60% 50%"], ["Doflamingo", "doflamingo", "50% 20%"], ["Kenpachi", "kenpachi"],
].map(([title, file, focus]) => ({ title, image: `/demo/reel-slider/${file}.webp`, focus }));

// Fifteen portraits for Ring Intro, cropped to the card's shape (public/demo/ring-intro)
// and ordered so light and dark ones alternate. Preview only.
const introImages = [
  "itachi", "naruto", "robin", "goku", "jinwoo", "nami", "kenpachi", "rengoku",
  "garp", "levi", "myst", "madara", "igris", "zenitsu", "mikey",
].map((name) => `/demo/ring-intro/${name}.webp`);

// Seven of the same portraits for Clutch, red round to purple, each with a
// colour picked from its own artwork. Preview only.
const clutchItems: ClutchItem[] = [
  {
    name: "Ace",
    subtitle: "Fire Fist",
    image: "/demo/arc/ace3.webp",
    color: "#e5322d",
    facts: [["series", "One Piece"], ["age", "20"], ["power", "Flame-Flame Fruit"], ["crew", "Whitebeard Pirates"]],
    meter: { label: "height", value: 185, max: 200, unit: "cm" },
  },
  {
    name: "Naruto",
    subtitle: "Nine-Tails' host",
    image: "/demo/arc/naruto1.webp",
    color: "#f58a1f",
    facts: [["series", "Naruto"], ["age", "16"], ["power", "Rasengan"], ["crew", "Team 7"]],
    meter: { label: "height", value: 166, max: 200, unit: "cm" },
  },
  {
    name: "Zenitsu",
    subtitle: "Thunder Breather",
    image: "/demo/arc/zenetsu2.webp",
    color: "#eab308",
    facts: [["series", "Demon Slayer"], ["age", "16"], ["power", "Thunder Breathing"], ["crew", "Demon Slayer Corps"]],
    meter: { label: "height", value: 164.5, max: 200, unit: "cm" },
  },
  {
    name: "Zoro",
    subtitle: "Pirate Hunter",
    image: "/demo/arc/zoro2.webp",
    color: "#22a94f",
    facts: [["series", "One Piece"], ["age", "21"], ["power", "Three Sword Style"], ["crew", "Straw Hat Pirates"]],
    meter: { label: "height", value: 181, max: 200, unit: "cm" },
  },
  {
    name: "Muichiro",
    subtitle: "Mist Hashira",
    image: "/demo/arc/myst1.webp",
    color: "#0d9aa6",
    facts: [["series", "Demon Slayer"], ["age", "14"], ["power", "Mist Breathing"], ["crew", "Demon Slayer Corps"]],
    meter: { label: "height", value: 160, max: 200, unit: "cm" },
  },
  {
    name: "Killua",
    subtitle: "Zoldyck heir",
    image: "/demo/arc/kilua1.webp",
    color: "#5b8def",
    facts: [["series", "Hunter × Hunter"], ["age", "12"], ["power", "Lightning Nen"], ["crew", "Zoldyck family"]],
    meter: { label: "height", value: 158, max: 200, unit: "cm" },
  },
  {
    name: "Robin",
    subtitle: "Devil Child",
    image: "/demo/arc/robin1.webp",
    color: "#8b6cd9",
    facts: [["series", "One Piece"], ["age", "30"], ["power", "Flower-Flower Fruit"], ["crew", "Straw Hat Pirates"]],
    meter: { label: "height", value: 188, max: 200, unit: "cm" },
  },
];

// The About half of Process Line + About. Preview only.
const aboutWords = ["Luffy", "an AI Engineer"];
const aboutSocials = [
  {
    label: "X",
    href: "https://x.com/Tanishq_Jangir",
    fill: true,
    d: "M17.75 3h3.07l-6.71 7.67L22 21h-6.18l-4.84-6.33L5.44 21H2.37l7.18-8.2L2 3h6.33l4.38 5.79L17.75 3Zm-1.08 16.2h1.7L7.4 4.73H5.58L16.67 19.2Z",
  },
  {
    label: "Instagram",
    href: "https://www.instagram.com/tanishq__dev",
    d: "M8 3h8a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5Zm4 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm5.5-2.5h.01",
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/tanishq-jangir-b17b0725a",
    fill: true,
    d: "M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4v11H3v-11Zm7 0h3.8v1.6h.06c.53-1 1.84-2.06 3.79-2.06 4.05 0 4.8 2.66 4.8 6.12v5.34h-4v-4.74c0-1.13-.02-2.59-1.58-2.59-1.58 0-1.82 1.23-1.82 2.49v4.84h-4v-11Z",
  },
  {
    label: "GitHub",
    href: "https://github.com/TanishqJangir",
    d: "M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.4 5.4 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4M9 18c-4.51 2-5-2-7-2",
  },
];

// core-me's three plans, for the preview only.
const pricingPlans: PricingPlan[] = [
  {
    name: "Launch",
    description:
      "For founders, creators and personal brands. A premium one-page website that helps you stand out online.",
    price: "$1119",
    priceNote: "starting price",
    button: "Start your project",
    href: "#",
    featured: false,
    details: ["Typical delivery: 7 to 10 days", "2 refinement rounds included"],
    features: [
      { icon: "browser", text: "1 custom landing page" },
      { icon: "target-arrow", text: "Custom conversion-focused design" },
      { icon: "brand-nextjs", text: "Next.js / React development" },
      { icon: "device-mobile", text: "Mobile responsive" },
      { icon: "seo", text: "SEO-ready setup" },
      { icon: "forms", text: "Lead capture & contact forms" },
      { icon: "rocket", text: "Deployment included" },
      { icon: "lifebuoy", text: "14-day launch support" },
    ],
    plus: "",
    addOn: "Extra page $200",
  },
  {
    name: "Startup",
    description:
      "Perfect for SaaS, AI startups and growing businesses. Everything in Launch, plus everything needed for a real company website.",
    price: "$2999",
    priceNote: "starting price",
    button: "Build with me",
    href: "#",
    featured: true,
    details: ["Typical delivery: 2 to 4 weeks", "3 refinement rounds included"],
    features: [
      { icon: "files", text: "4 to 6 custom pages" },
      { icon: "components", text: "Custom design system" },
      { icon: "database", text: "CMS integration" },
      { icon: "article", text: "Blog setup" },
      { icon: "sparkles", text: "Animations & interactions" },
      { icon: "user-plus", text: "Lead generation workflows" },
      { icon: "chart-line", text: "Analytics & conversion tracking" },
      { icon: "world-search", text: "Built for search visibility" },
      { icon: "layout-grid", text: "Conversion-optimized layouts" },
      { icon: "headset", text: "Priority support" },
    ],
    plus: "Everything in Launch",
    addOn: "Extra page $300",
  },
  {
    name: "Enterprise",
    description:
      "For companies that need a polished digital presence. Built around your product, marketing and engineering teams.",
    price: "Custom",
    priceNote: "Custom scope & pricing",
    button: "Talk to me",
    href: "#",
    featured: false,
    details: [],
    features: [
      { icon: "bulb", text: "Unlimited discovery sessions" },
      { icon: "messages", text: "Dedicated project channel" },
      { icon: "components", text: "Custom design system" },
      { icon: "language", text: "Multi-language support" },
      { icon: "wand", text: "Advanced motion & interactions" },
      { icon: "sitemap", text: "Marketing website architecture" },
      { icon: "layout-dashboard", text: "Product & dashboard design" },
      { icon: "stack-2", text: "CMS & content workflows" },
      { icon: "trending-up", text: "Enterprise SEO strategy" },
      { icon: "users-group", text: "Stakeholder collaboration" },
      { icon: "bolt", text: "Priority delivery" },
      { icon: "heart-handshake", text: "Dedicated launch partnership" },
    ],
    plus: "",
    addOn: "",
  },
]


const percent: Control = { type: "range", min: 0, max: 100 };
const blends: [string, string][] = ["Normal", "Add", "Screen", "Multiply", "Difference"].map((name) => [name, name]);

const center = "flex min-h-dvh w-full items-center justify-center p-6 sm:p-12";

const inks = [
  { name: "Paintbox", colors: ["#2457ff", "#00b981", "#ff2e88", "#ff8a1f"] },
  { name: "Lagoon", colors: ["#0a5cff", "#00c2d1", "#12b76a", "#7a5cff"] },
  { name: "Sunset", colors: ["#ff3d5a", "#ff9d1f", "#8b2eff", "#ff5fb0"] },
];

// Only components and backgrounds get a Playground: sections and landing pages show no props bar.
export const previews: Record<string, ReactNode> = {
  "/component/banners/ascii-banner": (
    <div className={center}>
      <div className="w-full max-w-3xl">
        <Playground
          of={AsciiBanner}
          props={{ word: "GROUT" }}
          controls={{ word: { type: "text" }, accentColor: { type: "color", label: "Accent", value: "#ff6b35" } }}
        />
      </div>
    </div>
  ),
  "/component/banners/ascii-clouds": (
    <div className={center}>
      <AsciiClouds className="h-56 max-w-4xl rounded-xl sm:h-72" />
    </div>
  ),
  "/background/pixel-art/sea-train": (
    <Playground
      of={SeaTrain}
      props={{ className: "min-h-dvh", children: <DemoContent content={<RailwaySite />} /> }}
      controls={{
        theme: {
          type: "select",
          value: "dusk",
          options: [
            ["dawn", "Dawn"],
            ["day", "Day"],
            ["dusk", "Dusk"],
            ["night", "Night"],
            ["rain", "Rain"],
          ],
        },
        clouds: { type: "toggle", value: true },
        speed: { type: "range", min: 0, max: 3, step: 0.1, value: 1 },
        pixelSize: { type: "range", label: "Pixel size", min: 2, max: 10, value: 3 },
      }}
    />
  ),
  "/background/pixel-art/koi-pond": (
    <div className="relative">
      <Playground
        of={KoiPond}
        props={{ className: "h-dvh" }}
        controls={{
          speed: { type: "range", min: 0, max: 3, step: 0.1, value: 1 },
          pixelSize: { type: "range", label: "Pixel size", min: 2, max: 10, value: 4 },
          startle: { type: "toggle", label: "Startle on click", value: true },
        }}
      />
      {/* The pond takes no children, so this lies over it and lets clicks through to the water. */}
      <div className="pointer-events-none absolute inset-0">
        <DemoContent content={<TeaHouseSite />} />
      </div>
    </div>
  ),
  "/background/ascii/ascii-sky": (
    <Playground
      of={AsciiSky}
      props={{ className: "min-h-dvh", children: <DemoContent content={<TerminalSite />} /> }}
      controls={{
        theme: {
          type: "select",
          value: "auto",
          options: [
            ["auto", "Match the page"],
            ["day", "Day"],
            ["dusk", "Dusk"],
            ["night", "Night"],
          ],
        },
        speed: { type: "range", min: 0, max: 3, step: 0.1, value: 1 },
        cellSize: { type: "range", label: "Character size", min: 5, max: 16, value: 7 },
      }}
    />
  ),
  "/background/painted/cat-meadow": (
    <DemoContent content={<TakingANap />}>
      <CatMeadow className="h-dvh" />
    </DemoContent>
  ),
  "/background/painted/ghost-meadow": (
    <DemoContent content={<Ghosted />}>
      <GhostMeadow className="h-dvh" />
    </DemoContent>
  ),
  "/background/particles/saturn": (
    <Saturn className="min-h-dvh">
      <DemoContent content={<ObservatorySite />} />
    </Saturn>
  ),
  "/background/particles/ring-flyby": (
    <RingFlyby className="min-h-dvh">
      <DemoContent content={<PlanetariumSite />} />
    </RingFlyby>
  ),
  "/background/particles/solar-system": (
    <SolarSystem className="min-h-dvh">
      <DemoContent content={<SpaceLetterSite />} />
    </SolarSystem>
  ),
  "/background/particles/planet-parade": (
    <PlanetParade className="min-h-dvh">
      <DemoContent content={<TravelSite />} />
    </PlanetParade>
  ),
  "/background/particles/tree-of-light": (
    <TreeOfLight className="min-h-dvh">
      <DemoContent content={<FamilyTreeSite />} />
    </TreeOfLight>
  ),
  "/background/particles/saturn-rings": (
    <SaturnRings className="min-h-dvh">
      <DemoContent content={<JewellerSite />} />
    </SaturnRings>
  ),
  "/background/particles/saturn-edge": (
    <SaturnEdge className="min-h-dvh">
      <DemoContent content={<TurntableSite />} />
    </SaturnEdge>
  ),
  "/background/particles/success-path": (
    <SuccessPath className="min-h-dvh">
      <DemoContent content={<MentorSite />} />
    </SuccessPath>
  ),
  "/background/particles/star-falls": (
    <StarFalls className="min-h-dvh">
      <DemoContent content={<NightBoatSite />} />
    </StarFalls>
  ),
  "/background/city/night-flight": (
    <NightFlight className="min-h-dvh">
      <DemoContent content={<LateRadioSite />} />
    </NightFlight>
  ),
  "/background/nature/grass-swing": (
    <GrassSwing className="min-h-dvh">
      <DemoContent content={<MeadowSeedSite />} />
    </GrassSwing>
  ),
  "/background/nature/winged-tree": (
    <WingedTree className="min-h-dvh">
      <DemoContent content={<HoneySite />} />
    </WingedTree>
  ),
  "/background/nature/fresh-snow": (
    <FreshSnow className="h-dvh">
      <DemoContent content={<HutSite />} />
    </FreshSnow>
  ),
  "/background/nature/dune-dusk": (
    <DuneDusk className="min-h-dvh">
      <DemoContent content={<DesertCampSite />} />
    </DuneDusk>
  ),
  "/background/space/mars-plain": (
    <MarsPlain className="min-h-dvh">
      <DemoContent content={<MarsCrewSite />} />
    </MarsPlain>
  ),
  "/background/liquid/glass-folds": (
    <GlassFolds className="min-h-dvh">
      <DemoContent content={<PerfumeSite />} />
    </GlassFolds>
  ),
  "/background/liquid/glass-wisps": (
    <GlassWisps className="min-h-dvh">
      <DemoContent content={<AlbumSite />} />
    </GlassWisps>
  ),
  "/background/liquid/glass-loop": (
    <GlassLoop className="min-h-dvh">
      <DemoContent content={<StudioSite />} />
    </GlassLoop>
  ),
  "/background/liquid/fluted-glass": (
    <FlutedGlass className="min-h-dvh">
      <DemoContent content={<ConferenceSite />} />
    </FlutedGlass>
  ),
  "/background/liquid/glass-rings": (
    <GlassRings className="min-h-dvh">
      <DemoContent content={<OpenAirTheatreSite />} />
    </GlassRings>
  ),
  "/background/liquid/glass-blocks": (
    <GlassBlocks className="min-h-dvh">
      <DemoContent content={<HotelSite />} />
    </GlassBlocks>
  ),
  "/background/liquid/ferrofluid": (
    <Ferrofluid className="min-h-dvh">
      <DemoContent content={<SpeakerSite />} />
    </Ferrofluid>
  ),
  "/background/liquid/glass-drops": (
    <Playground
      of={GlassDrops}
      props={{ children: <DemoContent content={<WalletSite />} /> }}
      controls={{ tint: { type: "color", value: "#6a5cff" } }}
    />
  ),
  "/background/liquid/ink-flow": (
    <Playground
      of={InkFlow}
      props={{ children: <DemoContent content={<ArtWeekSite />} />, colors: inks[0].colors }}
      controls={{ colors: { type: "colors", palettes: inks } }}
    />
  ),
  "/background/water/still-water": (
    <Playground
      of={StillWater}
      props={{ children: <DemoContent content={<NotesSite />} /> }}
      controls={{ tint: { type: "color", value: "#3b6cff" } }}
    />
  ),
  "/component/effects/ascii-flow-trail": (
    <Playground
      of={AsciiFlowTrail}
      props={{ className: "h-dvh! cursor-crosshair" }}
      controls={{
        glyphSet: {
          type: "select",
          label: "Glyphs",
          value: 3,
          options: [[0, "Dots"], [1, "Squares"], [2, "Bayer"], [3, "Floyd-Steinberg"], [4, "Atkinson"]],
        },
        scale: { ...percent, value: 24 },
        radius: { ...percent, value: 20 },
        strength: { ...percent, value: 82 },
        turbulence: { ...percent, value: 100 },
        tail: { ...percent, value: 100 },
        momentum: { ...percent, value: 42 },
        trackMouse: { ...percent, label: "Track mouse", value: 100 },
        opacity: { ...percent, value: 100 },
        gamma: { type: "range", min: -1, max: 1, step: 0.05, value: 0 },
        tint: { type: "color" },
        monochrome: { type: "toggle", value: true },
        colorMix: { ...percent, label: "Colour mix", value: 100 },
        invertOrder: { type: "toggle", label: "Invert", value: true },
        blendMode: { type: "select", label: "Blend", value: "Normal", options: blends },
        trailBlend: { type: "select", label: "Trail blend", value: "Screen", options: blends },
      }}
    />
  ),
  "/component/cards/ascii-card": (
    <div className={center}>
      <Playground
        of={AsciiCard}
        props={{
          words: ["HELLO", "NAMASTE", "HOLA", "BONJOUR", "CIAO"],
          className: "w-full max-w-xl",
          topLeft: "To · Grout UI",
          topRight: "9:41 IST",
          bottomLeft: "Say hello",
          bottomRight: "Straight to my inbox",
          children: (
            <p className="py-4 text-sm text-muted-foreground">
              Anything you put here sits below the tear line.
            </p>
          ),
        }}
        controls={{
          words: { type: "words" },
          hold: { type: "text", optional: true },
          topLeft: { type: "text", label: "Top left" },
          topRight: { type: "text", label: "Top right" },
          bottomLeft: { type: "text", label: "Bottom left" },
          bottomRight: { type: "text", label: "Bottom right" },
        }}
      />
    </div>
  ),
  // href="#" keeps a click inside the preview.
  // The orb pins itself bottom-left at 9 units wide; the wrapper makes it 14 and moves it to
  // the middle without touching its code (it measures itself, so the shader follows).
  "/component/elements/globe-orb": (
    <div className="min-h-dvh w-full [&>button:first-child]:bottom-[calc(50%-7*var(--r))] [&>button:first-child]:left-[calc(50%-7*var(--r))] [&>button:first-child]:w-[calc(14*var(--r))]">
      <Playground
        of={GlobeOrb}
        props={{ href: "#" }}
        controls={{
          speed: { type: "range", min: -60, max: 60, step: 0.5, value: 2.5 },
          hoverSpeed: { type: "range", label: "Hover speed", min: -600, max: 600, step: 10, value: 480 },
          spinLogo: { type: "toggle", label: "Spin logo", value: true },
        }}
      />
    </div>
  ),
  "/component/cards/clutch": (
    <div className="h-dvh">
      <Playground
        of={Clutch}
        props={{ items: clutchItems, label: "Seven anime heroes" }}
        controls={{ items: { type: "items", label: "Cards", min: 1 } }}
      />
    </div>
  ),
  "/component/3d/arc-wave": (
    <div className="h-dvh">
      <Playground
        of={ArcWave}
        props={{ people: arcWaveTeam, label: "Twenty anime portraits" }}
        controls={{
          people: { type: "items", min: 1 },
          speed: { type: "range", min: -30, max: 30, step: 0.1, value: 2.7 },
          glide: { type: "range", min: 0, max: 4, step: 0.01, value: 0.41 },
          maxSpeed: { type: "range", label: "Max speed", min: 20, max: 600, step: 10, value: 140 },
        }}
      />
    </div>
  ),
  "/component/3d/reel-slider": (
    <div className="h-dvh">
      <Playground
        of={ReelSlider}
        props={{ reels, label: "Ten anime portraits" }}
        controls={{ reels: { type: "items", min: 1 } }}
      />
    </div>
  ),
  "/component/elements/petals": <PetalsDemo />,
  "/component/elements/snowfall": <SnowfallDemo />,
  "/component/3d/ring-intro": (
    <div className="h-dvh">
      <Playground
        of={RingIntro}
        props={{ images: introImages, name: "Tanishq Jangir" }}
        controls={{ name: { type: "text" }, images: { type: "items", min: 8, replay: true } }}
      />
    </div>
  ),
  // Hanabi's own cards: 34 photos, enough to close the wheel.
  "/component/3d/deal-wheel": (
    <div className="relative h-dvh overflow-hidden">
      <Playground
        of={DealWheel}
        props={{ cards: CARDS, label: "A summer festival in photos" }}
        controls={{
          cards: { type: "items", min: 1 },
          radius: { type: "range", min: 600, max: 1600, step: 10, value: 1010 },
          drift: { type: "range", min: -40, max: 40, value: 7 },
          tip: { type: "range", label: "Tilt", min: 0, max: 40, value: 12 },
        }}
      />
    </div>
  ),
  "/landing-page/immersive/hanabi": <Hanabi />,
  "/landing-page/immersive/nanairo": <Nanairo />,
  "/component/elements/card-orbit": (
    <div className={center}>
      <Playground
        of={CardOrbit}
        props={{ images: orbitImages, label: "All work", children: <TMonogram /> }}
        controls={{ label: { type: "text" } }}
      />
    </div>
  ),
  "/component/cards/stretchable-id-card": (
    <div className="flex min-h-dvh w-full justify-center px-6">
      <Playground
        of={StretchableIdCard}
        props={{
          className: "max-w-2xl",
          photo: "/sample/portrait/red/luffy-honcok2.webp",
          mark: "/demo/about/logo-white.svg",
          alt: "Luffy's ID badge",
        }}
        controls={{
          gravity: {
            type: "select",
            value: "snappy",
            options: [["floaty", "Floaty"], ["natural", "Natural"], ["snappy", "Snappy"], ["heavy", "Heavy"]],
          },
        }}
      />
    </div>
  ),
  // No bottom padding: the deck ends in its own spacer, and padding below it
  // would stop the last card short of its place in a short frame.
  "/component/sections/project-stack": (
    <div className="mx-auto w-full max-w-4xl px-4 pt-8 sm:px-8 sm:pt-12">
      <Playground
        of={ProjectStack}
        props={{ projects, top: 24 }}
        controls={{
          projects: { type: "items", min: 1 },
          top: { type: "range", min: 0, max: 120 },
          accentColor: { type: "color", label: "Accent", value: "#3b82f6" },
        }}
      />
    </div>
  ),
  "/section/hero/unfolding-ring": (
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
  "/section/process/process-line-about": (
    <ProcessLineAbout
      name="Luffy"
      words={aboutWords}
      role="AI Engineer"
      bio="I design and build thoughtful digital products for startups and brands, working directly with clients from the first call to launch day, with clean code and careful attention to every detail."
      photo="/sample/portrait/red/luffy-honcok2.webp"
      mark="/demo/about/logo-white.svg"
      socials={aboutSocials}
      tools={TOOLS}
    />
  ),
  "/section/404-pages/taking-a-nap": <TakingANap />,
  "/section/404-pages/ghosted": <Ghosted />,
  "/component/sections/project-showcase": (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-8 sm:py-16">
      <Playground
        of={ProjectShowcase}
        props={{ projects }}
        controls={{
          projects: { type: "items", min: 1 },
          accentColor: { type: "color", label: "Accent", value: "#3b82f6" },
        }}
      />
    </div>
  ),
  "/component/cards/pricing-cards": (
    <div className="mx-auto w-full max-w-7xl px-5 py-16 sm:px-8 sm:py-24">
      <PricingCards plans={pricingPlans} />
    </div>
  ),
};

// A component without a demo, a demo without a component, or a name used twice in
// one category fails the build.
const hrefs = allDocs.map(componentHref);
const missing = hrefs.filter((href) => !(href in previews));
const stale = Object.keys(previews).filter((href) => !hrefs.includes(href));
const repeated = hrefs.filter((href, index) => hrefs.indexOf(href) !== index);
if (missing.length || stale.length || repeated.length)
  throw new Error(
    `Previews out of sync. Missing: ${missing.join(", ") || "none"}. Not in registry: ${stale.join(", ") || "none"}. Used twice: ${repeated.join(", ") || "none"}.`,
  );
