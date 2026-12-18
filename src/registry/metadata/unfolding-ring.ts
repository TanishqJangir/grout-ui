import { plainRequirements } from "@/registry/constants";
import type { ComponentDoc } from "@/registry/types";

export const unfoldingRing: ComponentDoc = {
  slug: "unfolding-ring",
  icon: "arc",
  name: "Unfolding Ring",
  component: "UnfoldingRing",
  category: "Sections",
  description:
    "A ring of portrait cards that unrolls into a wide arc as you scroll, then walks the cards along it.",
  isNew: true,
  hint: "Scroll to open the ring, then click a card to zoom",
  files: ["unfolding-ring.tsx"],
  dependencies: [],
  requirements: plainRequirements,
  usage: {
    intro:
      "Import UnfoldingRing and its RingItem type, list your images, and pass a heading as children. It fades in once the ring has opened.",
    imports: `import { UnfoldingRing, type RingItem } from "@/components/ui/unfolding-ring"`,
    example: `const items: RingItem[] = [
  { image: "/work/orbit.png", title: "Orbit dashboard", href: "/work/orbit" },
  { image: "/work/ledger.png", title: "Ledger app", href: "/work/ledger" },
]

export function Work() {
  return (
    <UnfoldingRing items={items} hint="Scroll to explore the work">
      <h1 className="text-5xl font-extrabold">Things I've built.</h1>
    </UnfoldingRing>
  )
}`,
  },
  usageNote:
    "The section is 6.5 screens tall and pins its stage while the page scrolls through it. With fewer than 14 items they repeat, so the ring has no gaps.",
  props: [
    {
      name: "items",
      about:
        "One card each: image, title (the image's alt text) and href. Every card is a portrait, so tall images fit best.",
    },
    { name: "hint", about: "Text in the middle of the closed ring, faded out as it opens." },
    {
      name: "zoomOnClick",
      about:
        "Whether clicking a card grows its image to fill the screen. Set it to false to make each card a plain link to its href instead.",
    },
    { name: "children", about: "A heading shown above the arc once the ring has opened." },
  ],
  notes: [
    "The cards follow the scroll through a spring, so they glide and coast to a stop.",
    "Once the ring has opened, clicking a card (unless zoomOnClick is false) grows its image to fill the screen. Close, Esc or a click outside flies it back into its card. While the ring is closed the cards cannot be clicked.",
    "The Open button in the zoomed view is a placeholder: wire it to your own action.",
    "Every card is a real link, so it can be tabbed to and Ctrl or Cmd clicked to open in a new tab.",
    "With reduced motion the section does not pin: it shows the opened arc and the heading at once.",
  ],
};
