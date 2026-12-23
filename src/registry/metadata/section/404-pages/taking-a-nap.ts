import type { ComponentDoc } from "@/registry/types";

export const takingANap: ComponentDoc = {
  slug: "taking-a-nap",
  name: "Taking a Nap",
  component: "TakingANap",
  category: "404 pages",
  description:
    "A 404 page by Palak Sharma: a calico cat fast asleep on a sunny meadow, with grass that sways and a purr you can switch on. All of it is drawn in code.",
  isNew: true,
  ownColours: true,
  hint: "Brush the grass, then turn on the music and the purring",
  files: [
    "taking-a-nap/taking-a-nap.tsx",
    "taking-a-nap/taking-a-nap.module.css",
    "taking-a-nap/meadow.ts",
    "taking-a-nap/sound.ts",
  ],
  dependencies: [],
  requirements:
    "React and CSS modules. There are no other packages to install. Keep the four files together in one folder.",
  usage: {
    intro: "Import TakingANap and render it as your not-found page. In Next.js that is app/not-found.tsx.",
    imports: `import { TakingANap } from "@/components/ui/taking-a-nap/taking-a-nap"`,
    example: `export default function NotFound() {
  return (
    <main>
      <TakingANap homeHref="/" />
    </main>
  )
}`,
  },
  usageNote: "It fills the width of its parent and is as tall as the window.",
  props: [{ name: "homeHref", about: "Where \"Back home\" goes." }],
  notes: [
    "Designed and first built by Palak Sharma (palakonweb.in).",
    "The meadow and the cat are painted on a 2D canvas. There are no pictures to load.",
    "Grass near the cursor leans away from it.",
    "The music and the purring are made in the browser when first switched on. Both start off.",
    "It rests while the tab is hidden.",
    "With reduced motion it opens as a still picture, and the play button starts it.",
  ],
};
