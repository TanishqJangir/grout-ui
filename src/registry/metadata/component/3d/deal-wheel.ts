import type { ComponentDoc } from "@/registry/types";

export const dealWheel: ComponentDoc = {
  slug: "deal-wheel",
  name: "Deal Wheel",
  component: "DealWheel",
  category: "3D",
  description:
    "Photo cards fan out from the top to both sides, turning face up on the way. Then the fan lifts into a big tilted wheel that drifts on its own, and that you can drag, flick or step through.",
  isNew: true,
  hint: "Watch the deal, then drag the wheel",
  files: ["deal-wheel.tsx", "deal-wheel.module.css"],
  dependencies: [],
  requirements: "React and a bundler with CSS modules, such as Next.js or Vite. There are no packages to install.",
  usage: {
    intro: "Import DealWheel and its WheelCard type, list your cards, then render the wheel inside a positioned box with a height.",
    imports: `import { DealWheel, type WheelCard } from "@/components/ui/deal-wheel"`,
    example: `const cards: WheelCard[] = [
  { image: "/photos/lanterns.webp", title: "Paper lanterns", note: "Thu 5 Aug", tint: "#ff5a3c" },
  { image: "/photos/drums.webp", title: "Taiko drums", note: "Fri 6 Aug", tint: "#ff9d2e" },
  // about 34 in all, each with its own image
]

export function Photos() {
  return (
    <div className="relative h-dvh overflow-hidden">
      <DealWheel cards={cards} label="Our photos" onPick={(i) => console.log(cards[i].title)} />
    </div>
  )
}`,
  },
  usageNote:
    "The wheel fills its parent, which needs position: relative and a height. Cards draw past its edges, so hide the overflow or let them run out. About 34 cards close the wheel at the usual radius; for another number, set radius to about 30 times it.",
  props: [
    { name: "cards", about: "One card each: an image, a title, a small note and a tint for the ring around it. Images must differ, and 9:16 crops the least." },
    { name: "label", about: "The wheel's accessible name." },
    { name: "back", about: "What is on the back of the cards, seen while they are dealt. It fills the card. Plain dark blue without it." },
    { name: "radius", about: "The wheel's radius, before it is scaled to its box." },
    { name: "drift", about: "How fast it turns on its own, in degrees per second. Negative turns the other way, 0 stops it." },
    { name: "tip", about: "How far the wheel leans back, in degrees." },
    { name: "skip", about: "Set it to true to jump to the finished wheel." },
    { name: "onDeal", about: "Called on every frame of the deal with its progress, from 0 to 1. Good for a loading counter." },
    { name: "onLift", about: "Called once, when the fan starts to lift into the wheel." },
    { name: "onPick", about: "Called with a card's index when it is clicked, or chosen with Enter or Space." },
  ],
  notes: [
    "The deal follows the images as they load, and never waits longer than 8 seconds. One that fails to load counts as done.",
    "Drag, flick or scroll sideways to turn it. Scrolling up and down still scrolls the page.",
    "Over a card the wheel slows down, and the card shows its title and note.",
    "Tab reaches the card on top, and the left and right arrows walk along the wheel from there.",
    "It starts once 30% of it is on screen, and rests while it is off screen.",
    "It has no background, so the page behind shows through.",
    "With reduced motion it opens on the finished wheel, which only turns when you turn it.",
  ],
};
