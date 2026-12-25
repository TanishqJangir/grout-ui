import type { ComponentDoc } from "@/registry/types";

export const starFalls: ComponentDoc = {
  slug: "star-falls",
  name: "Star Falls",
  component: "StarFalls",
  category: "Particles",
  description:
    "The Milky Way pours over a dark cliff as a waterfall of blue light, into a lake where a man stands in a small boat with a lantern.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Hold the cursor in the falls: the light splashes off it, parts and closes again further down",
  files: ["star-falls.tsx"],
  dependencies: [],
  requirements: "React, Tailwind CSS v4 and a browser with WebGL 2. No extra packages to install.",
  usage: {
    intro: "Import StarFalls and put your hero inside it. The falls are on the right, which leaves the dark on the left open for a headline.",
    imports: `import { StarFalls } from "@/components/ui/star-falls"`,
    example: `<StarFalls className="min-h-dvh p-12">
  <h1 className="max-w-md text-6xl font-bold text-white">Your headline</h1>
</StarFalls>`,
  },
  usageNote: "Use white text and keep it on the left. On a phone, keep it at the top. It looks the same in light and dark mode.",
  props: [
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "What to show on top of the scene, such as a headline and buttons." },
  ],
  notes: [
    "Drawn in code with WebGL. There are no pictures or 3D models to load. Without WebGL 2, a plain dark background stays.",
    "The gap runs down with the water, so it bends when you move the cursor sideways. On the lake the cursor makes rings and rocks the boat; over the cliff and sky it is a soft light.",
    "On a touch screen, touch the falls to part them.",
    "It rests while it is off screen.",
    "With reduced motion the scene is a still picture.",
    "Decorative: the scene is hidden from assistive technology.",
  ],
};
