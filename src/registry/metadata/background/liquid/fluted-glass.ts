import type { ComponentDoc } from "@/registry/types";

export const flutedGlass: ComponentDoc = {
  slug: "fluted-glass",
  name: "Fluted Glass",
  component: "FlutedGlass",
  category: "Liquid",
  description:
    "A dark pane of ribbed glass with slow warm and cool light behind it. Every rib is a lens that slices and flips the light.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Move the cursor to bend the ribs and bring the light closer",
  files: ["fluted-glass.tsx"],
  dependencies: [],
  requirements: "React, Tailwind CSS v4 and a browser with WebGL. No extra packages to install.",
  usage: {
    intro: "Import FlutedGlass and put your hero inside it. The light stays low, which leaves the top dark for a headline.",
    imports: `import { FlutedGlass } from "@/components/ui/fluted-glass"`,
    example: `<FlutedGlass className="flex min-h-dvh justify-center px-6 pt-32">
  <h1 className="text-center text-6xl font-bold text-white">Your headline</h1>
</FlutedGlass>`,
  },
  usageNote: "Use white text and keep it in the upper half, away from the brightest light. It looks the same in light and dark mode.",
  props: [
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "What to show on top of the scene, such as a headline and buttons." },
  ],
  notes: [
    "Drawn in code with WebGL. There are no pictures or videos to load. Without WebGL, a plain dark background stays.",
    "It rests while it is off screen.",
    "With reduced motion the scene is a still picture.",
    "Decorative: the scene is hidden from assistive technology.",
  ],
};
