import type { ComponentDoc } from "@/registry/types";

export const marsPlain: ComponentDoc = {
  slug: "mars-plain",
  name: "Mars Plain",
  component: "MarsPlain",
  category: "Space",
  description:
    "A red plain on Mars at dusk, with a cliff on the right and mountains in the haze. Sand creeps over the ground and dust devils wander past.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Give it a few seconds: sand blows over the plain and dust devils cross it",
  files: ["mars-plain.tsx"],
  dependencies: [],
  requirements: "React, Tailwind CSS v4 and a browser with WebGL 2. No extra packages to install.",
  usage: {
    intro: "Import MarsPlain and put your hero inside it. The ground gets dark towards the bottom, which leaves room for a large headline there.",
    imports: `import { MarsPlain } from "@/components/ui/mars-plain"`,
    example: `<MarsPlain className="flex min-h-dvh items-end p-12">
  <h1 className="text-8xl font-bold text-white">Your headline</h1>
</MarsPlain>`,
  },
  usageNote: "Use white text and keep it at the bottom left, or at the very top. It looks the same in light and dark mode.",
  props: [
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "What to show on top of the scene, such as a headline and buttons." },
  ],
  notes: [
    "Real 3D ground, drawn in code with WebGL. There are no pictures or 3D models to load. Without WebGL 2, the plain colours of the scene stay.",
    "The land is worked out once, in the first two seconds or so, and fades in. After that only the sky and the dust are drawn again.",
    "It rests while it is off screen.",
    "With reduced motion the scene is a still picture.",
    "Decorative: the scene is hidden from assistive technology.",
  ],
};
