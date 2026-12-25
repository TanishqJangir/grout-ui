import type { ComponentDoc } from "@/registry/types";

export const glassWisps: ComponentDoc = {
  slug: "glass-wisps",
  name: "Glass Wisps",
  component: "GlassWisps",
  category: "Liquid",
  description:
    "A few pieces of liquid glass that surface from the dark, bend into ovals and hooks in silver and blue, and sink back.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Give it a few seconds: the glass comes and goes",
  files: ["glass-wisps.tsx"],
  dependencies: [],
  requirements: "React, Tailwind CSS v4 and a browser with WebGL. No extra packages to install.",
  usage: {
    intro: "Import GlassWisps and put your hero inside it. Most of the picture stays black, with a few pieces of glass drifting through it.",
    imports: `import { GlassWisps } from "@/components/ui/glass-wisps"`,
    example: `<GlassWisps className="grid min-h-dvh place-items-center">
  <h1 className="text-center text-6xl font-bold text-white mix-blend-difference">
    Your headline
  </h1>
</GlassWisps>`,
  },
  usageNote:
    "The glass passes behind your text and some of it is nearly white, so plain white text can get lost for a moment. mix-blend-difference keeps a headline readable; put small text on a dark panel. It looks the same in light and dark mode.",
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
