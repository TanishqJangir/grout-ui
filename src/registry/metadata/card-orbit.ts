import { plainRequirements } from "@/registry/constants";
import type { ComponentDoc } from "@/registry/types";

export const cardOrbit: ComponentDoc = {
  slug: "card-orbit",
  icon: "orbit",
  name: "Card Orbit",
  component: "CardOrbit",
  category: "Elements",
  description:
    "A tiny ring of cards drifting around your mark. Hover it and they fill with your projects as the ring speeds up.",
  isNew: true,
  hint: "Hover or tab to the ring to spin it",
  files: ["card-orbit.tsx"],
  dependencies: [],
  requirements: plainRequirements,
  usage: {
    intro:
      "Import CardOrbit, pass the screenshots to show on the cards, and place it, for example in the corner of a project page as a way back to all of them.",
    imports: `import { CardOrbit } from "@/components/ui/card-orbit"`,
    example: `export function BackToWork() {
  return (
    <CardOrbit
      images={["/projects/orbit.png", "/projects/ledger.png"]}
      label="All work"
      onClick={() => history.back()}
      className="fixed bottom-4 left-4"
    >
      <Logo className="size-5" />
    </CardOrbit>
  )
}`,
  },
  usageNote:
    "There are always 16 cards; the images repeat to fill them. Use small images, since each card is only a few pixels wide.",
  props: [
    { name: "images", about: "Image URLs shown on the cards on hover, repeated to fill all 16." },
    { name: "label", about: "The button's accessible name and the tooltip beside it." },
    { name: "onClick", about: "Runs when the ring is clicked." },
    { name: "children", about: "The mark in the centre, which spins on hover. A dot by default." },
    { name: "className", about: "Extra classes for the button, such as its position." },
  ],
  notes: [
    "It renders a button, so it is reachable by keyboard; keyboard focus spins it the same as a hover.",
    "With reduced motion the ring stands still and does not scale up; the images still fade in.",
    "Colours come from currentColor and the background token, so it follows the theme.",
  ],
};
