// How a component sits in its gallery card, for the still and the live preview
// alike. Only for those the plain shot does not flatter. No imports here:
// scripts/thumbnails.mjs loads this file directly.
export type Framing = {
  // Width of the page the component is laid out on, in pixels.
  page?: number;
  // Closer into the page, for components that are small on it.
  zoom?: number;
  // Moves the view off centre, in page pixels. Only as far as `zoom` leaves room.
  x?: number;
  y?: number;
  // How far down the page to start.
  scroll?: number;
  // For the still: milliseconds to wait, when the entrance runs past the usual 4 seconds.
  settle?: number;
  // For the still: draw across the page with the cursor first.
  stroke?: boolean;
};

// By the component's URL.
const framing: Record<string, Framing> = {
  "/component/banners/ascii-banner": { zoom: 1.12 },
  "/component/cards/ascii-card": { zoom: 1.5 },
  "/component/effects/ascii-flow-trail": { stroke: true },
  "/component/backgrounds/ascii-clouds": { page: 640 },
  "/component/backgrounds/koi-pond": { page: 1280 },
  "/component/cards/clutch": { zoom: 1.15, x: 60 },
  "/component/elements/globe-orb": { zoom: 5.5 },
  "/component/elements/petals": { page: 480 },
  "/component/elements/card-orbit": { zoom: 3 },
  "/component/cards/stretchable-id-card": { zoom: 1.25, y: 60 },
  "/component/cards/pricing-cards": { page: 1040 },
  "/component/sections/project-stack": { page: 768 },
  "/component/sections/project-showcase": { page: 640 },
  "/section/process/process-line-about": { page: 1440, scroll: 900 },
  "/component/3d/ring-intro": { page: 1440, settle: 7000 },
  "/component/3d/deal-wheel": { page: 1440, settle: 9000 },
  "/landing-page/immersive/hanabi": { page: 1440, settle: 9000 },
  "/landing-page/immersive/nanairo": { page: 1440, settle: 8000 },
};

// Cards are 16:10.
export function framingOf(href: string) {
  const { page = 960, zoom = 1, x = 0, y = 0, scroll = 0, settle = 4000, stroke = false } = framing[href] ?? {};
  return { width: page, height: page * 0.625, zoom, x, y, scroll, settle, stroke };
}
