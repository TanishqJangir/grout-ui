import type { ComponentDoc } from "@/registry/types";

export const glassLoop: ComponentDoc = {
  slug: "glass-loop",
  name: "Glass Loop",
  component: "GlassLoop",
  category: "Liquid",
  description:
    "A loop of liquid glass that twists around itself in a white studio, swelling and thinning as it flows, and splits the light into blue, pink and amber.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Move the cursor to tilt the glass",
  files: ["glass-loop.tsx"],
  dependencies: [],
  requirements: "React, Tailwind CSS v4 and a browser with WebGL. No extra packages to install.",
  usage: {
    intro:
      "Import GlassLoop and put your hero inside it. On a wide page the loop sits to the right, which leaves the left side open for a headline.",
    imports: `import { GlassLoop } from "@/components/ui/glass-loop"`,
    example: `<GlassLoop className="flex min-h-dvh items-center p-12">
  <h1 className="max-w-md text-6xl font-bold text-[#17142b]">Your headline</h1>
</GlassLoop>`,
  },
  usageNote:
    "Dark text reads well on the left. On a tall, narrow page the loop moves to the top, so put the text at the bottom there. It looks the same in light and dark mode.",
  props: [
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "What to show on top of the scene, such as a headline and buttons." },
  ],
  notes: [
    "Drawn in code with WebGL: light is followed into the glass and out again. There are no pictures or 3D models to load. Without WebGL, a plain pale background stays.",
    "It rests while it is off screen.",
    "With reduced motion the scene is a still picture.",
    "Decorative: the scene is hidden from assistive technology.",
  ],
};
