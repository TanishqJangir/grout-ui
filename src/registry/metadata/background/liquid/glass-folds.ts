import type { ComponentDoc } from "@/registry/types";

export const glassFolds: ComponentDoc = {
  slug: "glass-folds",
  name: "Glass Folds",
  component: "GlassFolds",
  category: "Liquid",
  description:
    "Folds of dark liquid glass that slowly turn over, catching silver and blue light, with thin rainbow edges where they crease.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Give it a few seconds: the folds never repeat",
  files: ["glass-folds.tsx"],
  dependencies: [],
  requirements: "React, Tailwind CSS v4 and a browser with WebGL. No extra packages to install.",
  usage: {
    intro: "Import GlassFolds and put your hero inside it. The folds fill the whole width, at any shape of page.",
    imports: `import { GlassFolds } from "@/components/ui/glass-folds"`,
    example: `<GlassFolds className="grid min-h-dvh place-items-center">
  <h1 className="text-center text-6xl font-bold text-white mix-blend-difference">
    Your headline
  </h1>
</GlassFolds>`,
  },
  usageNote:
    "The folds pass behind your text and some are nearly white, so plain white text can get lost for a moment. mix-blend-difference keeps a headline readable; put small text on a dark panel. It looks the same in light and dark mode.",
  props: [
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "What to show on top of the scene, such as a headline and buttons." },
  ],
  notes: [
    "Drawn in code with WebGL. There is no video or picture to load. Without WebGL, a black background stays.",
    "It rests while it is off screen.",
    "With reduced motion the scene is a still picture.",
    "Decorative: the scene is hidden from assistive technology.",
  ],
};
