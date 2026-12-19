import type { ComponentDoc } from "@/registry/types";

export const arcWave: ComponentDoc = {
  slug: "arc-wave",
  name: "Arc Wave",
  component: "ArcWave",
  category: "3D",
  description:
    "Team portraits on the inside of a slowly turning drum, bowing toward you at the edges. Drag or scroll to move it, hover a card to stop it and read the name and role.",
  isNew: true,
  hint: "Drag or scroll the drum, then hover a card",
  files: ["arc-wave.tsx"],
  dependencies: [],
  requirements: "React and Tailwind CSS v4, plus a cn helper at @/lib/utils. There are no other packages to install.",
  usage: {
    intro:
      "Import ArcWave and its ArcWavePerson type, list your people, then render the drum inside a box with a height.",
    imports: `import { ArcWave, type ArcWavePerson } from "@/components/ui/arc-wave"`,
    example: `const team: ArcWavePerson[] = [
  { id: "alex", name: "Alex Morgan", role: "Creative Director", image: "/team/alex.webp" },
  { id: "olivia", name: "Olivia Bennett", role: "Product Designer", image: "/team/olivia.webp" },
  // one entry per person
]

export function Team() {
  return (
    <div className="h-[600px]">
      <ArcWave people={team} label="Meet the team" />
    </div>
  )
}`,
  },
  usageNote:
    "The drum fills its parent and sizes the cards to fit, so the parent needs a height. It holds at least 20 cards: shorter lists repeat until they reach it. Portraits around 7:10 crop the least.",
  props: [
    { name: "people", about: "One card each: a unique id, name, role and image." },
    { name: "label", about: "The gallery's accessible name." },
    { name: "className", about: "Extra classes for the stage." },
  ],
  notes: [
    "Real CSS 3D: the cards sit on one cylinder and the camera looks out from just behind its axis, so the lean at the edges comes from perspective.",
    "Left alone it turns once in a little over two minutes. Hovering a card eases it to a stop; pressing stops it at once. A drag moves it with the pointer, and letting go throws it.",
    "An up or down wheel turns the drum and still scrolls the page, so it never traps the reader. A sideways one only turns the drum.",
    "On touch, swipe sideways to turn it and tap a card to stop it and read the name. Up and down swipes scroll the page.",
    "Focus it and use the left and right arrow keys to bring each person to the middle.",
    "It has no background of its own, and the cards dim by fading towards the page, so it follows light and dark. It looks its best on black.",
    "It only runs while on screen. With reduced motion it stays still until you move it.",
  ],
};
