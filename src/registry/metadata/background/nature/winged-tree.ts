import type { ComponentDoc } from "@/registry/types";

export const wingedTree: ComponentDoc = {
  slug: "winged-tree",
  name: "Winged Tree",
  component: "WingedTree",
  category: "Nature",
  description:
    "A white blossom tree on a floating, mossy rock, with the thin wings of an insect behind it. It sways in pale light and lets its petals fall.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Give it a few seconds: the wings beat slowly and petals fall",
  files: ["winged-tree.tsx"],
  dependencies: [],
  requirements: "React, Tailwind CSS v4 and a browser with WebGL 2. No extra packages to install.",
  usage: {
    intro: "Import WingedTree and put your hero inside it. The tree stands in the middle, with room for a headline above it.",
    imports: `import { WingedTree } from "@/components/ui/winged-tree"`,
    example: `<WingedTree className="min-h-dvh p-12 text-center">
  <h1 className="text-5xl text-[#1d0f33]">Your headline</h1>
</WingedTree>`,
  },
  usageNote: "Use dark text and keep it in the top quarter, above the crown. It looks the same in light and dark mode.",
  props: [
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "What to show on top of the scene, such as a headline and buttons." },
  ],
  notes: [
    "A real 3D tree with thousands of petals, drawn in code with WebGL. There are no pictures or 3D models to load. Without WebGL 2, a plain pale background stays.",
    "It rests while it is off screen.",
    "With reduced motion the scene is a still picture.",
    "Decorative: the scene is hidden from assistive technology.",
  ],
};
