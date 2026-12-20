import type { ComponentDoc } from "@/registry/types";
import { plainRequirements } from "@/registry/constants";

export const petals: ComponentDoc = {
  slug: "petals",
  name: "Petals",
  component: "Petals",
  category: "Elements",
  description:
    "Petals that tumble down on the wind, small ones far away and big ones close by. Lay them over any section, in any colours.",
  isNew: true,
  hint: "Try the colours and sliders",
  files: ["petals.tsx"],
  dependencies: [],
  requirements: plainRequirements,
  usage: {
    intro: "Import Petals and drop it inside a box with position: relative.",
    imports: `import { Petals } from "@/components/ui/petals"`,
    example: `export function Hero() {
  return (
    <section className="relative h-dvh">
      <h1>Spring is here</h1>
      <Petals colors={["#f9a8c4", "#fbd0de"]} count={50} speed={0.8} size={30} />
    </section>
  )
}`,
  },
  usageNote:
    "Put it after your content to let petals fall in front, or before it to keep them behind. Without any props you get a few small red and yellow ones, falling slowly.",
  props: [
    { name: "colors", about: "The colours of the petals, used in turn. One or many, and any CSS colour works." },
    { name: "count", about: "How many petals there are. Around 20 is a light breeze, 80 a storm." },
    { name: "speed", about: "How fast they fall and tumble. At 1 a petal takes 11 to 20 seconds to cross the box, at 0.5 twice as long. Keep it above 0." },
    { name: "size", about: "How wide the nearest petals are, in pixels. The far ones are about a third of it." },
    { name: "className", about: "Extra classes for the box." },
  ],
  notes: [
    "It has no background, and the mouse goes through it, so buttons and links underneath still work.",
    "The near petals are bigger and fall faster than the far ones.",
    "It is CSS only, with no JavaScript in the browser, and it works in a server component.",
    "The distance they fall comes from their own box and not the window, so it also works in a small card.",
    "The petals are decoration and hidden from screen readers.",
    "With reduced motion they hang still in the air.",
  ],
};
