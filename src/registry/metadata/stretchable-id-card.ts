import type { ComponentDoc } from "@/registry/types";

export const stretchableIdCard: ComponentDoc = {
  slug: "stretchable-id-card",
  icon: "badge",
  name: "Stretchable ID Card",
  component: "StretchableIdCard",
  category: "Cards",
  description:
    "A photo ID card on a lanyard that hangs from the top of its box. Grab it and fling it anywhere on the screen: the strap stretches and the card swings back on real physics.",
  isNew: true,
  hint: "Drag the badge and let go",
  files: ["stretchable-id-card.tsx", "lanyard-3d.ts"],
  dependencies: ["three", "@dimforge/rapier3d-compat@0.19.2"],
  requirements:
    "React and Tailwind CSS v4, plus three and Rapier for the physics. Keep both files side by side: the 3D badge is loaded from ./lanyard-3d only when it comes near the screen.",
  usage: {
    intro:
      "Import StretchableIdCard and pass a portrait for the front of the card and a white logo for the strap and the back.",
    imports: `import { StretchableIdCard } from "@/components/ui/stretchable-id-card"`,
    example: `export function Badge() {
  return <StretchableIdCard photo="/me.webp" mark="/logo-white.svg" alt="Ada's ID badge" />
}`,
  },
  usageNote:
    "The box is 640px tall and fills the width it is given; the strap hangs from the middle of its top edge, so put the box at the top of a section or card and the lanyard seems to come from above it. While dragged, the badge can go anywhere on the screen.",
  props: [
    { name: "photo", about: "Portrait on the front of the card. A tall image fits best." },
    { name: "mark", about: "A logo for dark backgrounds, printed along the strap and in the middle of the back of the card." },
    { name: "alt", about: "Describes the badge for screen readers." },
    { name: "className", about: "Classes for the box the badge hangs in." },
  ],
  notes: [
    "With WebGL the card is a 3D physics badge on a three-link strap: drag it with a mouse, pen or finger, and it swings, turns and settles facing front. A drag on the card never scrolls the page.",
    "The first time it comes into view, the card drops in on its strap and swings into place.",
    "It only loads its 3D engine when it comes within 400px of the screen, and only runs while in view; once it has settled it stops drawing.",
    "Without WebGL, and with reduced motion, it shows the same badge drawn flat and still.",
  ],
};
