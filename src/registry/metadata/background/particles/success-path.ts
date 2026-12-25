import type { ComponentDoc } from "@/registry/types";

export const successPath: ComponentDoc = {
  slug: "success-path",
  name: "Success Path",
  component: "SuccessPath",
  category: "Particles",
  description:
    "A road of light that winds up through the dark to a bright star, with one small person on their way there.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Move the cursor up the road: the person walks there and the road behind them turns to gold",
  files: ["success-path.tsx"],
  dependencies: [],
  requirements: "React, Tailwind CSS v4 and a browser with WebGL 2. No extra packages to install.",
  usage: {
    intro: "Import SuccessPath and put your hero inside it. The road climbs on the right, which leaves the dark at the top left open for a headline.",
    imports: `import { SuccessPath } from "@/components/ui/success-path"`,
    example: `<SuccessPath className="min-h-dvh p-12">
  <h1 className="max-w-md text-6xl font-bold text-white">Your headline</h1>
</SuccessPath>`,
  },
  usageNote: "Use white text and keep it at the top left. On a phone the whole top is open. It looks the same in light and dark mode.",
  props: [
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "What to show on top of the scene, such as a headline and buttons." },
  ],
  notes: [
    "Drawn in code with WebGL. There are no pictures or 3D models to load. Without WebGL 2, a plain dark background stays.",
    "The star flares up when the person gets to the end of the road.",
    "On a touch screen, tap where they should go.",
    "It rests while it is off screen.",
    "With reduced motion the scene is a still picture.",
    "Decorative: the scene is hidden from assistive technology.",
  ],
};
