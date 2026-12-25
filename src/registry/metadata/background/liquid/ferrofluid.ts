import type { ComponentDoc } from "@/registry/types";

export const ferrofluid: ComponentDoc = {
  slug: "ferrofluid",
  name: "Ferrofluid",
  component: "Ferrofluid",
  category: "Liquid",
  description:
    "A pool of black magnetic liquid under a burning orange sky. Hidden magnets pull it up into crowns of glossy spikes that melt back as they pass.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Sweep the cursor across the pool: it pulls up a long ridge of spikes",
  files: ["ferrofluid.tsx"],
  dependencies: [],
  requirements: "React, Tailwind CSS v4 and a browser with WebGL. No extra packages to install.",
  usage: {
    intro: "Import Ferrofluid and put your hero inside it. The liquid stays low, which leaves the sky open for a headline.",
    imports: `import { Ferrofluid } from "@/components/ui/ferrofluid"`,
    example: `<Ferrofluid className="flex min-h-dvh justify-center px-6 pt-24">
  <h1 className="text-center text-6xl font-bold text-[#1c0508]">Your headline</h1>
</Ferrofluid>`,
  },
  usageNote: "Use near-black text and keep it in the top third, above the spikes. It looks the same in light and dark mode.",
  props: [
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "What to show on top of the scene, such as a headline and buttons." },
  ],
  notes: [
    "Drawn in code with WebGL. There are no pictures or 3D models to load. Without WebGL, a plain orange background stays.",
    "It rests while it is off screen.",
    "With reduced motion the scene is a still picture.",
    "Decorative: the scene is hidden from assistive technology.",
  ],
};
