import type { ComponentDoc } from "@/registry/types";

export const saturnEdge: ComponentDoc = {
  slug: "saturn-edge",
  name: "Saturn Edge",
  component: "SaturnEdge",
  category: "Particles",
  description:
    "Half of Saturn's rings, dead level: white ice grains stream round a bright turn in the middle and run off flat to the right.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Move the cursor over the rings and the grains light up in bright white",
  files: ["saturn-edge.tsx"],
  dependencies: [],
  requirements: "React, Tailwind CSS v4 and a browser with WebGL 2. No extra packages to install.",
  usage: {
    intro: "Import SaturnEdge and put your hero inside it. The picture darkens towards the bottom, which leaves room there for a headline.",
    imports: `import { SaturnEdge } from "@/components/ui/saturn-edge"`,
    example: `<SaturnEdge className="flex min-h-dvh items-end p-12">
  <h1 className="max-w-md text-6xl font-bold text-white">Your headline</h1>
</SaturnEdge>`,
  },
  usageNote: "Use white text and keep it at the bottom left. It looks the same in light and dark mode.",
  props: [
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "What to show on top of the scene, such as a headline and buttons." },
  ],
  notes: [
    "Drawn in code with WebGL. There are no pictures or 3D models to load. Without WebGL 2, a plain dark background stays.",
    "Shooting stars cross the open sky now and then.",
    "It rests while it is off screen.",
    "With reduced motion the scene is a still picture, and the cursor still lights the grains.",
    "Decorative: the scene is hidden from assistive technology.",
  ],
};
