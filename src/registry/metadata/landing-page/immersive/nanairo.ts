import type { ComponentDoc } from "@/registry/types";

export const nanairo: ComponentDoc = {
  slug: "nanairo",
  name: "Nanairo",
  component: "Nanairo",
  category: "Immersive",
  description:
    "A landing page for anime wallpapers, one colour for every day of the week. A ring of portraits opens it, then a phone walks through the seven days, and any picture opens as a lock screen.",
  isNew: true,
  ownColours: true,
  hint: "Watch the intro, hover the ring, then scroll",
  files: [
    "nanairo/nanairo.tsx",
    "nanairo/nanairo.module.css",
    "nanairo/animated-background.tsx",
    "nanairo/animated-background.module.css",
    "nanairo/week.ts",
    "nanairo/week-stage.tsx",
    "nanairo/week-stage.module.css",
    "nanairo/preview.tsx",
    "nanairo/preview.module.css",
    "nanairo/phone.tsx",
    "nanairo/phone.module.css",
    "nanairo/rainbow.tsx",
    "nanairo/rainbow.module.css",
  ],
  assets: "demo/nanairo",
  dependencies: ["@fontsource/dela-gothic-one", "lucide-react"],
  requirements:
    "Next.js, React 19 and Tailwind CSS v4, a cn helper at @/lib/utils, the Dela Gothic One font package and Lucide for the icons. Keep the files together in one folder.",
  usage: {
    intro: "Import Nanairo and render it as the whole page.",
    imports: `import { Nanairo } from "@/components/ui/nanairo/nanairo"`,
    example: `export default function Page() {
  return (
    <main>
      <Nanairo />
    </main>
  )
}`,
  },
  usageNote:
    "The days, their colours and their pictures are in week.ts, the ring's portraits are at the top of animated-background.tsx, and the rest of the text is in nanairo.tsx. Pictures load from public/demo/nanairo, so put your own there or change the paths.",
  props: [],
  notes: [
    "The cards start once half the pictures are in, and the camera waits for all of them, but never longer than 8 seconds. Scrolling is locked until the intro has played.",
    "With the mouse on a portrait, the ring eases down to a quarter of its speed. It never stops, and the gaps between portraits do not slow it.",
    "The week is pinned while it scrolls. Each day floods out from behind the phone, and the phone changes with it.",
    "Any picture opens as a lock screen with the visitor's own time on the clock. The left and right arrow keys move through them, and Escape closes it.",
    "\"Get today's wallpaper\" opens the first picture of the visitor's own weekday.",
    "The scroll effects use CSS scroll-driven animations. Browsers without them show everything in place.",
    "Its colours are fixed, so it looks the same in light and dark.",
    "With reduced motion there is no intro and no scroll lock, and the scene stays still.",
  ],
};
