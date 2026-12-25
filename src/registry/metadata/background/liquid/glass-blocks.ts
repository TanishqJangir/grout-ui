import type { ComponentDoc } from "@/registry/types";

export const glassBlocks: ComponentDoc = {
  slug: "glass-blocks",
  name: "Glass Blocks",
  component: "GlassBlocks",
  category: "Liquid",
  description:
    "A sunset over a bay, hidden behind a wall of thick glass blocks. The blocks around the cursor turn clear, so you can look through and find the boat.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Move the cursor: the glass turns clear and shows the bay behind it",
  files: ["glass-blocks.tsx"],
  dependencies: [],
  requirements: "React, Tailwind CSS v4 and a browser with WebGL 2. No extra packages to install.",
  usage: {
    intro: "Import GlassBlocks and put your hero inside it. The sun is low, which leaves the top dark for a headline.",
    imports: `import { GlassBlocks } from "@/components/ui/glass-blocks"`,
    example: `<GlassBlocks className="min-h-dvh p-12 text-center">
  <h1 className="text-6xl font-bold text-white">Your headline</h1>
</GlassBlocks>`,
  },
  usageNote: "Use white text and keep it in the upper half, above the sun. It looks the same in light and dark mode.",
  props: [
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "What to show on top of the scene, such as a headline and buttons." },
  ],
  notes: [
    "Drawn in code with WebGL. There are no pictures or videos to load. Without WebGL 2, a plain dark background stays.",
    "On a touch screen, drag a finger over the wall. Without a cursor, the clear blocks follow the boat.",
    "It rests while it is off screen.",
    "With reduced motion the scene is a still picture.",
    "Decorative: the scene is hidden from assistive technology.",
  ],
};
