import type { ComponentDoc } from "@/registry/types";

export const ghosted: ComponentDoc = {
  slug: "ghosted",
  name: "Ghosted",
  component: "Ghosted",
  category: "404 pages",
  description:
    "A 404 page at night: a shy little ghost with a lantern floats over a sleeping meadow, waking the colours as it goes, with two smaller ones close behind. All of it is drawn in code.",
  isNew: true,
  ownColours: true,
  hint: "Lead the ghost with your cursor, get too close, then click",
  files: ["ghosted/ghosted.tsx", "ghosted/ghosted.module.css", "ghosted/meadow.ts", "ghosted/lullaby.ts"],
  dependencies: ["@fontsource/dela-gothic-one", "@fontsource/zen-maru-gothic"],
  requirements:
    "React, CSS modules and two font packages, Dela Gothic One and Zen Maru Gothic. Keep the four files together in one folder.",
  usage: {
    intro: "Import Ghosted and render it as your not-found page. In Next.js that is app/not-found.tsx.",
    imports: `import { Ghosted } from "@/components/ui/ghosted/ghosted"`,
    example: `export default function NotFound() {
  return (
    <main>
      <Ghosted homeHref="/" />
    </main>
  )
}`,
  },
  usageNote: "It fills the width of its parent and is as tall as the window.",
  props: [
    { name: "homeHref", about: "Where the link goes." },
    { name: "message", about: "The line under the 404." },
    { name: "homeLabel", about: "The text of the link." },
  ],
  notes: [
    "The meadow and the ghosts are painted on a 2D canvas. There are no pictures to load.",
    "The ghost follows the cursor but keeps its distance. Come too close and it turns shy. Click and all three jump.",
    "Grass and flowers take their colours where the lantern falls on them.",
    "The music box and the crickets are made in the browser when first switched on. They start off.",
    "It rests while off screen or in a hidden tab.",
    "With reduced motion it opens as a still picture, and the play button starts it.",
  ],
};
