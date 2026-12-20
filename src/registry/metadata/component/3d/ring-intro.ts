import type { ComponentDoc } from "@/registry/types";

export const ringIntro: ComponentDoc = {
  slug: "ring-intro",
  name: "Ring Intro",
  component: "RingIntro",
  category: "3D",
  description:
    "An opening for your page. Portraits are dealt one by one into a tilted ring while a counter follows their loading to 100%. Then the camera dives inside and the ring keeps turning around you.",
  isNew: true,
  hint: "Watch the intro, then hover the cards",
  files: ["ring-intro.tsx"],
  dependencies: ["@fontsource/instrument-serif"],
  requirements: "React and Tailwind CSS v4, plus the Instrument Serif font package for the name.",
  usage: {
    intro: "Import RingIntro, list your images, pass a name, and render it inside a box with a height.",
    imports: `import { RingIntro } from "@/components/ui/ring-intro"`,
    example: `const images = ["/portraits/one.webp", "/portraits/two.webp" /* about fifteen */]

export function Hero() {
  return (
    <div className="h-dvh">
      <RingIntro images={images} name="Tanishq Jangir" />
    </div>
  )
}`,
  },
  usageNote:
    "It has no background: the page behind shows through, and the name and counter take its text colour. Change the words \"Loading portraits\" in the markup.",
  props: [
    { name: "images", about: "One image per card, dealt in this order. The ring is sized for about fifteen. Around 9:16 crops the least." },
    { name: "name", about: "The name at the top left. Its letters swing up one after another, then it shrinks into the corner. Longer names get smaller letters." },
    { name: "className", about: "Extra classes for the box." },
  ],
  notes: [
    "The counter shows real loading: how many of the images are in. With cached images it runs to 100% in about a second.",
    "The cards start once half the images are in, and the camera waits for all of them, but never longer than 8 seconds. One that fails to load counts as done.",
    "It plays once, each time it is mounted. After that the ring turns once every 20 seconds and leans with the mouse. It rests while it is off screen.",
    "With the mouse on a portrait, the ring eases down to a quarter of its speed. It never stops, and the gaps between portraits do not slow it.",
    "Sizes come from its own box and not the window, so it also works in a smaller frame. Tall boxes get a larger ring.",
    "The ring and the counter are decoration and hidden from screen readers. The name is read as one piece.",
    "With reduced motion it opens on the finished ring and stays still.",
  ],
};
