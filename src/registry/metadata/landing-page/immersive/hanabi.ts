import type { ComponentDoc } from "@/registry/types";

export const hanabi: ComponentDoc = {
  slug: "hanabi",
  name: "Hanabi",
  component: "Hanabi",
  category: "Immersive",
  description:
    "A landing page for a Japanese summer festival by a river. Photos fan out into a ring and lift into a wheel over the sunset, lanterns switch between the five nights, and it ends under fireworks you set off yourself.",
  isNew: true,
  ownColours: true,
  hint: "Watch the deal, drag the wheel, then scroll to the fireworks",
  files: [
    "hanabi/hanabi.tsx",
    "hanabi/hanabi.module.css",
    "hanabi/festival.ts",
    "hanabi/opening.tsx",
    "hanabi/opening.module.css",
    "deal-wheel.tsx",
    "deal-wheel.module.css",
    "hanabi/programme.tsx",
    "hanabi/programme.module.css",
    "hanabi/stalls.tsx",
    "hanabi/stalls.module.css",
    "hanabi/tickets.tsx",
    "hanabi/tickets.module.css",
    "hanabi/fireworks.tsx",
    "hanabi/burst.tsx",
  ],
  assets: "demo/hanabi",
  dependencies: ["@fontsource/reggae-one", "@fontsource/zen-maru-gothic"],
  requirements:
    "Next.js, React 19 and Tailwind CSS v4, and the Reggae One and Zen Maru Gothic font packages. Keep the hanabi folder and the two deal-wheel files side by side.",
  usage: {
    intro: "Import Hanabi and render it as the whole page.",
    imports: `import { Hanabi } from "@/components/ui/hanabi/hanabi"`,
    example: `export default function Page() {
  return (
    <main>
      <Hanabi />
    </main>
  )
}`,
  },
  usageNote:
    "The nights, the photos and the prices are in festival.ts, the food is in stalls.tsx, and the rest of the text is in hanabi.tsx. Pictures load from public/demo/hanabi, and photos.txt there lists where each photo is from. The ticket form only prints a ticket on screen, so connect your own checkout to it.",
  props: [],
  notes: [
    "The deal follows the photos as they load, and never waits longer than 8 seconds. Escape, Tab or the Skip intro button ends the intro.",
    "Drag, flick or scroll sideways to turn the wheel. It slows down under the cursor, and a card opens its night in the programme. With the keyboard, Tab reaches the wheel and the left and right arrows walk along it.",
    "DealWheel and Fireworks work on their own. The wheel is also in the 3D components, as Deal Wheel.",
    "Press the sky at the end to send up a firework where you pressed.",
    "The wheel and the fireworks rest while they are off screen.",
    "Its colours are fixed, so it looks the same in light and dark.",
    "With reduced motion there is no intro, the wheel only turns when you turn it, and the fireworks are held still.",
  ],
};
