import type { ComponentDoc } from "@/registry/types";

export const nightFlight: ComponentDoc = {
  slug: "night-flight",
  name: "Night Flight",
  component: "NightFlight",
  category: "City",
  description:
    "A slow flight over a sleeping city, with traffic on the avenues and a few late offices. Buildings wake up under the cursor, floor by floor.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Move the cursor over the buildings: their lights climb up from the street, then go out one by one",
  files: ["night-flight.tsx"],
  dependencies: [],
  requirements: "React, Tailwind CSS v4 and a browser with WebGL 2. No extra packages to install.",
  usage: {
    intro: "Import NightFlight and put your hero inside it. The upper half is open sky, which leaves room for a headline.",
    imports: `import { NightFlight } from "@/components/ui/night-flight"`,
    example: `<NightFlight className="min-h-dvh p-12 text-center">
  <h1 className="text-6xl font-bold text-white">Your headline</h1>
</NightFlight>`,
  },
  usageNote: "Use white text and keep it at the top, in the sky. It looks the same in light and dark mode.",
  props: [
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "What to show on top of the scene, such as a headline and buttons." },
  ],
  notes: [
    "A real 3D city, drawn in code with WebGL. There are no pictures or 3D models to load. Without WebGL 2, a plain dark background stays.",
    "The flight never ends: what passes behind you comes back in the haze far ahead.",
    "On a touch screen, touch the buildings to wake them. Now and then one wakes by itself.",
    "It rests while it is off screen.",
    "With reduced motion the scene is a still picture.",
    "Decorative: the scene is hidden from assistive technology.",
  ],
};
