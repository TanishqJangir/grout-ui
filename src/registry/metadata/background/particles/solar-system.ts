import type { ComponentDoc } from "@/registry/types";

export const solarSystem: ComponentDoc = {
  slug: "solar-system",
  name: "Solar System",
  component: "SolarSystem",
  category: "Particles",
  description:
    "The Sun and its eight planets, built from about a hundred thousand grains of light, with glowing orbits, an asteroid belt and Saturn's rings.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Move the cursor to tip the view and scatter the grains",
  files: ["solar-system.tsx"],
  dependencies: [],
  requirements: "React, Tailwind CSS v4 and a browser with WebGL. No extra packages to install.",
  usage: {
    intro: "Import SolarSystem and put your hero inside it. The planets keep to the lower part, which leaves the sky above open for a headline.",
    imports: `import { SolarSystem } from "@/components/ui/solar-system"`,
    example: `<SolarSystem className="flex min-h-dvh justify-center px-6 pt-24">
  <h1 className="text-center text-6xl font-bold text-white">Your headline</h1>
</SolarSystem>`,
  },
  usageNote: "Use white text and keep it in the top third, above the Sun. It looks the same in light and dark mode.",
  props: [
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "What to show on top of the scene, such as a headline and buttons." },
  ],
  notes: [
    "Drawn in code with WebGL. There are no pictures or 3D models to load. Without WebGL, a plain dark background stays.",
    "The order of the planets and their tilts are real. Sizes, distances and speeds are not to scale.",
    "It rests while it is off screen.",
    "With reduced motion the scene is a still picture.",
    "Decorative: the scene is hidden from assistive technology.",
  ],
};
