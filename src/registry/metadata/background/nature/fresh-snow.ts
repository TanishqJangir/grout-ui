import type { ComponentDoc } from "@/registry/types";

export const freshSnow: ComponentDoc = {
  slug: "fresh-snow",
  name: "Fresh Snow",
  component: "FreshSnow",
  category: "Nature",
  description:
    "Snow that falls on a plain dark page and gathers, on the ground and on the boxes you choose. Sweep the ground clear with the cursor, roll the snow on a box into balls, and stack them into snowmen.",
  isNew: true,
  ownColours: true,
  demoContent: true,
  hint: "Turn on the demo content, press on the snow on the card to make a ball, and stack two or three",
  files: ["fresh-snow.tsx"],
  dependencies: [],
  requirements: "React and Tailwind CSS v4. No extra packages to install.",
  usage: {
    intro: "Import FreshSnow and put your page inside it. Wrap a box in SnowCatcher to let snow gather on it. Snow falls past everything else.",
    imports: `import { FreshSnow, SnowCatcher } from "@/components/ui/fresh-snow"`,
    example: `<FreshSnow className="grid min-h-dvh place-items-center">
  <SnowCatcher className="rounded-2xl bg-slate-900 p-10 text-white">
    Snow gathers on this card
  </SnowCatcher>
</FreshSnow>`,
  },
  usageNote:
    "Use white text and keep it above the snow bank. SnowCatcher is a div and takes the same props, so give it the look of your card. Leave some room above it for a snowman. It looks the same in light and dark mode.",
  props: [
    { name: "className", about: "Extra classes. Height sets the size of the scene; the width is always full." },
    { name: "children", about: "What to show in the scene. Snow gathers on each SnowCatcher in it." },
  ],
  notes: [
    "Snow on the ground is only swept away. Balls are made from the snow on a SnowCatcher, and can be put down anywhere.",
    "Snow slides where it is too steep, falls off the ends of a card and grows back with time.",
    "A ball starts as a crumb, swells as the snow is packed, and gets bigger and rounder as you draw it through the snow. Near its limit it cracks, and then it falls to powder.",
    "A small ball breaks when it falls some 130 pixels, a big one at about 90.",
    "Two balls on top of each other make a small snowman with ear muffs, and three a tall one with a scarf and a hat. A fourth makes the stack wobble, fall over and shatter, and so does a ball thrown at it.",
    "Drag a snowman by its lowest ball and it comes along, leaning back. Pull too hard and the rest topples over.",
    "The cursor is an open hand where there is snow to take, and a closed one while you hold some.",
    "With more than 14 loose balls, the oldest sinks back into the snow. Snowmen stay.",
    "Text inside a SnowCatcher cannot be selected, so that playing with the snow never marks it. Add select-text to a part that people should be able to copy.",
    "The snow lets clicks through, so buttons and links under it still work.",
    "On a touch screen, drag sideways to plough. Dragging up or down scrolls the page.",
    "It rests while it is off screen.",
    "With reduced motion the scene is a still picture, with the snow already lying.",
    "Decorative: the scene is hidden from assistive technology.",
  ],
};
