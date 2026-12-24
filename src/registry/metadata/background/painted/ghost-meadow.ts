import type { ComponentDoc } from "@/registry/types";

export const ghostMeadow: ComponentDoc = {
  slug: "ghost-meadow",
  name: "Ghost Meadow",
  component: "GhostMeadow",
  category: "Painted",
  description:
    "A shy little ghost with a lantern floats over a sleeping meadow, waking the colours as it goes, with two smaller ones close behind. All of it is drawn in code.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Lead the ghost with your cursor, get too close, then click",
  files: ["ghosted/ghost-meadow.tsx", "ghosted/meadow.ts"],
  dependencies: [],
  requirements:
    "React and Tailwind CSS v4. There are no other packages to install. Keep the two files together in one folder.",
  usage: {
    intro:
      "Import GhostMeadow and put your hero inside it. The night sky keeps the top of the scene calm for a headline.",
    imports: `import { GhostMeadow } from "@/components/ui/ghosted/ghost-meadow"`,
    example: `<GhostMeadow className="min-h-dvh">
  <h1 className="pointer-events-none pt-32 text-center text-6xl font-bold text-white">
    Your headline
  </h1>
</GhostMeadow>`,
  },
  usageNote:
    "White text reads well on the sky. Content on top catches the cursor, so give plain text pointer-events-none to let the ghost follow through it.",
  props: [
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "What to show on top of the scene, such as a headline and buttons." },
  ],
  notes: [
    "The background of the Ghosted 404 page, without its text and buttons.",
    "Painted on a 2D canvas. There are no pictures to load.",
    "The ghost follows the cursor but keeps its distance. Come too close and it turns shy. Click and all three jump.",
    "It rests while off screen or in a hidden tab.",
    "With reduced motion the scene is a still picture.",
    "Screen readers get one short description of the scene.",
  ],
};
