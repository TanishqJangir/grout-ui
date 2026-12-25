import { plainRequirements } from "@/registry/constants";
import type { ComponentDoc } from "@/registry/types";

export const koiPond: ComponentDoc = {
  slug: "koi-pond",
  name: "Koi Pond",
  component: "KoiPond",
  category: "Pixel art",
  description:
    "A pixel-art garden pond with a waterfall and five koi that swim around each other. All of it is drawn in code.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Click the water for ripples, or a koi to startle it",
  files: ["koi-pond.tsx"],
  dependencies: [],
  requirements: plainRequirements,
  usage: {
    intro:
      "Import KoiPond and set its height with a class. It fills the full width, and the garden is laid out to fit any shape.",
    imports: `import { KoiPond } from "@/components/ui/koi-pond"`,
    example: `<KoiPond className="h-96 rounded-xl" />`,
  },
  usageNote:
    "Click or tap the water to send out ripples, or a koi to make it dart away. The pond has its own colours and looks the same in light and dark mode.",
  props: [
    {
      name: "className",
      about: "Extra classes. Height sets the size of the pond; the width is always full.",
    },
    { name: "speed", about: "How fast everything moves. 1 is normal, 0 stops it." },
    { name: "pixelSize", about: "Size of one square pixel of the art, in CSS pixels." },
    { name: "startle", about: "Whether a koi darts away when it is clicked." },
  ],
  notes: [
    "Uses WebGL. Without it, the pond is a plain green box.",
    "It rests while it is off screen.",
    "With reduced motion the pond is a still picture.",
    "Screen readers get one short description of the scene.",
  ],
};
