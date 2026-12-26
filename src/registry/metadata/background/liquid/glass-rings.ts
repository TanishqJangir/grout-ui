import type { ComponentDoc } from "@/registry/types";

export const glassRings: ComponentDoc = {
  slug: "glass-rings",
  name: "Glass Rings",
  component: "GlassRings",
  category: "Liquid",
  description:
    "Ribbed glass pressed in rings, like the lens of a lighthouse, with green and coral light behind it. Every ring turns by itself and takes its slice of the light along.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Stroke the rings with the cursor: they turn with it, then slowly drift back",
  files: ["glass-rings.tsx"],
  dependencies: [],
  requirements: "React, Tailwind CSS v4 and a browser with WebGL 2. No extra packages to install.",
  usage: {
    intro: "Import GlassRings and put your hero inside it. The light rises from the bottom edge, which leaves the top dark for a headline.",
    imports: `import { GlassRings } from "@/components/ui/glass-rings"`,
    example: `<GlassRings className="min-h-dvh px-6 pt-24 text-center">
  <h1 className="text-6xl font-bold text-white">Your headline</h1>
</GlassRings>`,
  },
  usageNote: "Use white text and keep it in the upper third, above the light. It looks the same in light and dark mode.",
  props: [
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "What to show on top of the scene, such as a headline and buttons." },
  ],
  notes: [
    "Drawn in code with WebGL. There are no pictures or videos to load. Without WebGL 2, a plain dark background stays.",
    "On a touch screen, drag a finger across the rings.",
    "It rests while it is off screen.",
    "With reduced motion the scene is a still picture.",
    "Decorative: the scene is hidden from assistive technology.",
  ],
};
