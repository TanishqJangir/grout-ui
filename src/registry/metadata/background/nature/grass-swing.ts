import type { ComponentDoc } from "@/registry/types";

export const grassSwing: ComponentDoc = {
  slug: "grass-swing",
  name: "Grass Swing",
  component: "GrassSwing",
  category: "Nature",
  description:
    "A thick rope of grass hanging across a blue sky, with small white flowers along its top. The blades open around the cursor and close again behind it.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Move the cursor over the grass: the blades open around it",
  files: ["grass-swing.tsx"],
  dependencies: [],
  requirements: "React, Tailwind CSS v4 and a browser with WebGL 2. No extra packages to install.",
  usage: {
    intro: "Import GrassSwing and put your hero inside it. The sky above the grass leaves room for a headline.",
    imports: `import { GrassSwing } from "@/components/ui/grass-swing"`,
    example: `<GrassSwing className="min-h-dvh p-12 text-center">
  <h1 className="text-6xl font-bold text-white">Your headline</h1>
</GrassSwing>`,
  },
  usageNote: "Use white text and keep it in the upper half, in the sky. It looks the same in light and dark mode.",
  props: [
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "What to show on top of the scene, such as a headline and buttons." },
  ],
  notes: [
    "Up to 42,000 blades of grass, drawn in code with WebGL. There are no pictures or 3D models to load. Without WebGL 2, a plain blue sky stays.",
    "On a touch screen, drag a finger over the grass to open it.",
    "It rests while it is off screen.",
    "With reduced motion the scene is a still picture.",
    "Decorative: the scene is hidden from assistive technology.",
  ],
};
