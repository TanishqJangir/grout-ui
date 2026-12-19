import { plainRequirements } from "@/registry/constants";
import type { ComponentDoc } from "@/registry/types";

export const clutch: ComponentDoc = {
  slug: "clutch",
  icon: "deck",
  name: "Clutch",
  component: "Clutch",
  category: "Cards",
  description:
    "A fanned deck of portrait cards to drag and flick through. Press the front one to turn it over to its data sheet.",
  isNew: true,
  hint: "Drag the deck, then click the front card to flip it",
  files: ["clutch.tsx"],
  dependencies: [],
  requirements: plainRequirements,
  usage: {
    intro:
      "Import Clutch and its ClutchItem type, describe your cards, then render the deck inside a box with a height.",
    imports: `import { Clutch, type ClutchItem } from "@/components/ui/clutch"`,
    example: `const items: ClutchItem[] = [
  {
    name: "Zoro",
    subtitle: "Pirate Hunter",
    image: "/portraits/zoro.webp",
    color: "#22a94f",
    facts: [
      ["series", "One Piece"],
      ["age", "21"],
    ],
    meter: { label: "height", value: 181, max: 200, unit: "cm" },
  },
  // one entry per card
]

export function Deck() {
  return (
    <div className="h-[600px]">
      <Clutch items={items} label="Heroes" />
    </div>
  )
}`,
  },
  usageNote:
    "The deck fills its parent and sizes the cards to fit, so the parent needs a height. Portrait images around 2:3 crop the least. About four facts fit on the back.",
  props: [
    {
      name: "items",
      about:
        "One card each: name, subtitle, image and color, plus the facts and the meter shown on the back.",
    },
    { name: "label", about: "The deck's accessible name." },
    { name: "className", about: "Extra classes for the stage." },
  ],
  notes: [
    "Arrow keys, Home and End move through the deck; Enter or Space turns the front card and Escape turns it back.",
    "Each card's color tints the glow behind the deck, the back of the card and its bar. The rest comes from the theme tokens, so it follows light and dark.",
    "With reduced motion the cards change place and turn over at once.",
  ],
};
