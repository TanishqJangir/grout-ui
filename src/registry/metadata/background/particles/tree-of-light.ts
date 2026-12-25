import type { ComponentDoc } from "@/registry/types";

export const treeOfLight: ComponentDoc = {
  slug: "tree-of-light",
  name: "Tree of Light",
  component: "TreeOfLight",
  category: "Particles",
  description:
    "A tree of tiny lights in the middle of a wide disc of glowing rings, with one small person looking up at it.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Touch the tree with the cursor: it blossoms from that spot and its petals rain down",
  files: ["tree-of-light.tsx"],
  dependencies: [],
  requirements: "React, Tailwind CSS v4 and a browser with WebGL 2. No extra packages to install.",
  usage: {
    intro: "Import TreeOfLight and put your hero inside it. The tree stands in the middle, which leaves the dark on its left open for a headline.",
    imports: `import { TreeOfLight } from "@/components/ui/tree-of-light"`,
    example: `<TreeOfLight className="min-h-dvh p-12">
  <h1 className="max-w-sm text-5xl font-bold text-white">Your headline</h1>
</TreeOfLight>`,
  },
  usageNote: "Use white text and keep it at the top left, beside the tree. On a phone, keep it above the tree. It looks the same in light and dark mode.",
  props: [
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "What to show on top of the scene, such as a headline and buttons." },
  ],
  notes: [
    "Drawn in code with WebGL. There are no pictures or 3D models to load. Without WebGL 2, a plain dark background stays.",
    "The rings and the tree turn slowly, and now and then a leaf floats down.",
    "The blossom closes again when the cursor leaves the tree.",
    "It rests while it is off screen.",
    "With reduced motion the scene is a still picture.",
    "Decorative: the scene is hidden from assistive technology.",
  ],
};
