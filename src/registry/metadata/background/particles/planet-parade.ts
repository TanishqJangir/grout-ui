import type { ComponentDoc } from "@/registry/types";

export const planetParade: ComponentDoc = {
  slug: "planet-parade",
  name: "Planet Parade",
  component: "PlanetParade",
  category: "Particles",
  description:
    "The planets drift in a line over the burning rim of an enormous Sun, all drawn in dots that grow with the light.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Rest the cursor on a planet: it bursts into grains and gathers again",
  files: ["planet-parade.tsx"],
  dependencies: [],
  requirements: "React, Tailwind CSS v4 and a browser with WebGL. No extra packages to install.",
  usage: {
    intro: "Import PlanetParade and put your hero inside it. The Sun and the planets keep to the lower part, which leaves the top open for a headline.",
    imports: `import { PlanetParade } from "@/components/ui/planet-parade"`,
    example: `<PlanetParade className="flex min-h-dvh justify-center px-6 pt-24">
  <h1 className="text-center text-6xl font-bold text-white">Your headline</h1>
</PlanetParade>`,
  },
  usageNote: "Use white text and keep it in the top third, above the planets. It looks the same in light and dark mode.",
  props: [
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "What to show on top of the scene, such as a headline and buttons." },
  ],
  notes: [
    "Drawn in code with WebGL. There are no pictures or 3D models to load. Without WebGL, a plain dark background stays.",
    "The planets are in their order from the Sun. Sizes and distances are not to scale.",
    "It rests while it is off screen.",
    "With reduced motion the scene is a still picture.",
    "Decorative: the scene is hidden from assistive technology.",
  ],
};
