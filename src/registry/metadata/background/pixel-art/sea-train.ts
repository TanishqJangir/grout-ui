import { plainRequirements } from "@/registry/constants";
import type { ComponentDoc } from "@/registry/types";

export const seaTrain: ComponentDoc = {
  slug: "sea-train",
  name: "Sea Train",
  component: "SeaTrain",
  category: "Pixel art",
  description:
    "A small train crosses a calm sea below misty mountains, at dawn, day, dusk, night or in the rain. All of it is drawn in code.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Try the five themes, from dawn to rain",
  files: ["sea-train.tsx"],
  dependencies: [],
  requirements: plainRequirements,
  usage: {
    intro:
      "Import SeaTrain and put your hero inside it. The sky keeps the top half calm, so a headline stays easy to read.",
    imports: `import { SeaTrain } from "@/components/ui/sea-train"`,
    example: `<SeaTrain theme="dusk" className="min-h-dvh">
  <h1 className="pt-40 text-center text-6xl font-bold text-white">
    Your headline
  </h1>
</SeaTrain>`,
  },
  usageNote:
    "Pick the theme that suits your brand. Changing it while the page is open slowly turns one into the other. White text reads well at dusk, at night and in the rain, and large white headings by day. Dawn is paler, so use dark text there.",
  props: [
    {
      name: "className",
      about: "Extra classes. Height sets the size of the scene; the width is always full.",
    },
    { name: "theme", about: "The time of day, or rain. It sets every colour and moves the sun or moon." },
    { name: "clouds", about: "Whether clouds drift by. Without them the sky is clear; rain keeps its dark ceiling." },
    { name: "speed", about: "How fast everything moves. 1 is normal, 0 stops it." },
    { name: "pixelSize", about: "Size of one square pixel of the art, in CSS pixels." },
    { name: "children", about: "What to show on top of the scene, such as a headline and buttons." },
  ],
  notes: [
    "Drawn on a plain 2D canvas, so it needs no WebGL. Smaller pixels mean more work on large screens.",
    "It rests while it is off screen.",
    "With reduced motion the scene is a still picture.",
    "Screen readers get one short description of the scene.",
  ],
};
