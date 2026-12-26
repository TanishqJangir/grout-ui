import type { ComponentDoc } from "@/registry/types";
import { plainRequirements } from "@/registry/constants";

export const snowfall: ComponentDoc = {
  slug: "snowfall",
  name: "Snowfall",
  component: "Snowfall",
  category: "Elements",
  description:
    "Real snow crystals that sway and turn as they fall, small faint ones far away and big ones close by. It has no background, so lay it over your own.",
  isNew: true,
  ownColours: true,
  hint: "Try the design, size and thickness",
  files: ["snowfall.tsx"],
  dependencies: [],
  requirements: plainRequirements,
  usage: {
    intro: "Import Snowfall and drop it inside a box with position: relative.",
    imports: `import { Snowfall } from "@/components/ui/snowfall"`,
    example: `export function Hero() {
  return (
    <section className="relative h-dvh bg-slate-900 text-white">
      <h1>Winter is here</h1>
      <Snowfall design="fern" size={36} thickness={2} />
    </section>
  )
}`,
  },
  usageNote:
    "Put it after your content to let snow fall in front, or before it to keep it behind. The snow is white, so on a light page pass a darker color.",
  props: [
    { name: "design", about: "The shape of the crystals: a branched star, a feathery fern, a plate with a hexagon in the middle, or all three mixed." },
    { name: "color", about: "The colour of the snow. Any CSS colour works." },
    { name: "count", about: "How many flakes there are. Around 40 is a light flurry, 200 heavy snow." },
    { name: "speed", about: "How fast they fall and sway. At 1 a flake takes 7 to 18 seconds to cross the box, at the default 0.45 about twice as long. Keep it above 0." },
    { name: "size", about: "How wide the nearest flakes are, in pixels. The far ones are about a third of it." },
    { name: "thickness", about: "How thick the lines of the nearest crystals are, in pixels. Raise it along with size: 0.5 suits a size of 8, and 1.5 a size of 28. The far ones get thinner with their size." },
    { name: "className", about: "Extra classes for the box." },
  ],
  notes: [
    "It has no background, and the mouse goes through it, so buttons and links underneath still work.",
    "The near flakes are bigger, brighter and fall faster than the far ones.",
    "It is CSS only, with no JavaScript in the browser, and it works in a server component.",
    "The distance they fall comes from their own box and not the window, so it also works in a small card.",
    "The snow is decoration and hidden from screen readers.",
    "With reduced motion it hangs still in the air.",
  ],
};
