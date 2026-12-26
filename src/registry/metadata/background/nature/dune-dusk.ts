import type { ComponentDoc } from "@/registry/types";

export const duneDusk: ComponentDoc = {
  slug: "dune-dusk",
  name: "Dune Dusk",
  component: "DuneDusk",
  category: "Nature",
  description:
    "A desert at dusk, with travellers on a high dune and their car on the ridge. The wind moves the sand, birds pass over, and one of them walks between the car and the others.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Move the cursor over the sand: it stirs up dust that the wind carries off",
  files: ["dune-dusk.tsx"],
  assets: "demo/dune-dusk",
  dependencies: [],
  requirements: "React, Tailwind CSS v4 and a browser with WebGL 2. No extra packages to install.",
  usage: {
    intro: "Import DuneDusk and put your hero inside it. The dunes lie along the bottom, which leaves the whole sky for your content.",
    imports: `import { DuneDusk } from "@/components/ui/dune-dusk"`,
    example: `<DuneDusk className="min-h-dvh px-6 pt-32 text-center">
  <h1 className="text-7xl text-[#0b2536]">Your headline</h1>
</DuneDusk>`,
  },
  usageNote: "Use dark text and keep it in the upper two thirds, in the sky. It looks the same in light and dark mode.",
  props: [
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "What to show on top of the scene, such as a headline and buttons." },
  ],
  notes: [
    "The land, the people and the car are one picture, rendered in 3D for this scene. The sky, the wind in the sand, the birds and the one who walks are drawn live with WebGL and canvas. Without WebGL 2, the picture stays.",
    "On a touch screen, drag a finger across the sand.",
    "It rests while it is off screen.",
    "With reduced motion the scene is a still picture.",
    "Decorative: the scene is hidden from assistive technology.",
  ],
};
