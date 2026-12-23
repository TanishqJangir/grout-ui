import type { ComponentDoc } from "@/registry/types";

export const moonlitNap: ComponentDoc = {
  slug: "moonlit-nap",
  name: "Moonlit Nap",
  component: "MoonlitNap",
  category: "404 pages",
  description:
    "A 404 page at night: the moon stands in for the zero, and a ginger cat sleeps under it among swaying grass and fireflies. All of it is drawn in code.",
  isNew: true,
  ownColours: true,
  hint: "Move over the grass to draw the fireflies in",
  files: [
    "moonlit-nap/moonlit-nap.tsx",
    "moonlit-nap/moonlit-nap.module.css",
    "moonlit-nap/night.ts",
    "moonlit-nap/night-sound.ts",
  ],
  dependencies: ["@fontsource/instrument-serif"],
  requirements:
    "React, CSS modules and the Instrument Serif font package. Keep the four files together in one folder.",
  usage: {
    intro: "Import MoonlitNap and render it as your not-found page. In Next.js that is app/not-found.tsx.",
    imports: `import { MoonlitNap } from "@/components/ui/moonlit-nap/moonlit-nap"`,
    example: `export default function NotFound() {
  return (
    <main>
      <MoonlitNap homeHref="/" />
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
    "The sky, the grass and the cat are painted on a 2D canvas. There are no pictures to load.",
    "Grass near the cursor leans away from it, and fireflies drift towards it.",
    "The crickets and the music box are made in the browser when first switched on. They start off.",
    "It rests while off screen or in a hidden tab.",
    "With reduced motion it opens as a still picture, and the play button starts it.",
  ],
};
