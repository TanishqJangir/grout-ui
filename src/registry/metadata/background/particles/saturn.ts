import { plainRequirements } from "@/registry/constants";
import type { ComponentDoc } from "@/registry/types";

export const saturn: ComponentDoc = {
  slug: "saturn",
  name: "Saturn",
  component: "Saturn",
  category: "Particles",
  description:
    "Saturn and its rings, made of thousands of slowly turning grains over a quiet star field. Grains near the cursor glow softly towards white.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Move the cursor over the rings to light them up",
  files: ["saturn.tsx"],
  dependencies: [],
  requirements: plainRequirements,
  usage: {
    intro:
      "Import Saturn and put your hero inside it. On a wide page the planet sits to the right, which leaves the left side open for a headline.",
    imports: `import { Saturn } from "@/components/ui/saturn"`,
    example: `<Saturn className="flex min-h-dvh items-center p-12">
  <h1 className="max-w-md text-6xl font-bold text-white">Your headline</h1>
</Saturn>`,
  },
  usageNote:
    "White text reads well on the left. On a tall, narrow page the planet moves to the top, so put the text at the bottom there. It looks the same in light and dark mode.",
  props: [
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "What to show on top of the scene, such as a headline and buttons." },
  ],
  notes: [
    "Painted on 2D canvases. There are no pictures to load.",
    "The rings cast their shadow on the planet, and the planet on the rings.",
    "It rests while it is off screen.",
    "With reduced motion the scene is a still picture, and the cursor still lights the grains.",
    "Decorative: the scene is hidden from assistive technology.",
  ],
};
