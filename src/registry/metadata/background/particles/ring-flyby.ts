import type { ComponentDoc } from "@/registry/types";

export const ringFlyby: ComponentDoc = {
  slug: "ring-flyby",
  name: "Ring Flyby",
  component: "RingFlyby",
  category: "Particles",
  description:
    "One stretch of Saturn's rings, seen from just above: smooth bands of ice far off that break up into drifting grains close by.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Move the cursor over the ring: the grains rise and part around it",
  files: ["ring-flyby.tsx"],
  dependencies: [],
  requirements: "React, Tailwind CSS v4 and a browser with WebGL 2. No extra packages to install.",
  usage: {
    intro: "Import RingFlyby and put your hero inside it. The ring sweeps up from the bottom to the right edge, which leaves the sky at the top left open for a headline.",
    imports: `import { RingFlyby } from "@/components/ui/ring-flyby"`,
    example: `<RingFlyby className="min-h-dvh p-12">
  <h1 className="max-w-xl text-6xl font-bold text-white">Your headline</h1>
</RingFlyby>`,
  },
  usageNote: "Use white text and keep it at the top left, in the open sky. On a phone the whole top is open. It looks the same in light and dark mode.",
  props: [
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "What to show on top of the scene, such as a headline and buttons." },
  ],
  notes: [
    "Drawn in code with WebGL. There are no pictures or 3D models to load. Without WebGL 2, a plain dark background stays.",
    "The bands and gaps sit where they do in the real rings, and the inner grains go round faster.",
    "It rests while it is off screen.",
    "With reduced motion the scene is a still picture.",
    "Decorative: the scene is hidden from assistive technology.",
  ],
};
