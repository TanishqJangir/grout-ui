import type { ComponentDoc } from "@/registry/types";

export const asciiCard: ComponentDoc = {
  slug: "ascii-card",
  icon: "ticket",
  name: "ASCII Card",
  component: "AsciiCard",
  category: "Cards",
  description:
    "A ticket-style card with big ASCII words morphing over a cloudy sky.",
  isNew: true,
  hint: "Hover the letters, switch the preview theme for night",
  files: ["ascii-clouds.tsx", "ascii-card.tsx"],
  dependencies: [],
  requirements:
    "React and Tailwind CSS v4. It imports ASCII Clouds from the same folder, so add both files.",
  usage: {
    intro:
      "Import AsciiCard and pass your content as children; it sits below the tear line. The corner labels and words are optional.",
    imports: `import { AsciiCard } from "@/components/ui/ascii-card"`,
    example: `<AsciiCard
  words={["HELLO", "HOLA", "CIAO"]}
  topLeft="To · Grout UI"
  topRight="9:41 IST"
  bottomLeft="Say hello"
  bottomRight="Straight to my inbox"
>
  <p className="py-4 text-sm">Anything you put here sits below the tear line.</p>
</AsciiCard>`,
  },
  usageNote:
    "The sky turns to night when the page is in dark mode, following the data-theme attribute or the system setting. The words cycle every few seconds; set hold to stop on one. Move the cursor over the letters to light them up.",
  props: [
    {
      name: "words",
      about:
        "Words to cycle through. Only the letters A B C E H I J K L M N O R S T U are drawn.",
    },
    {
      name: "hold",
      about: "Morph to this word and stay on it, e.g. THANKS after a form is sent.",
    },
    { name: "topLeft", about: "Small label in the top-left corner of the sky." },
    { name: "topRight", about: "Small label in the top-right corner of the sky." },
    { name: "bottomLeft", about: "Small label in the bottom-left corner of the sky. Changes to it are announced." },
    { name: "bottomRight", about: "Small label in the bottom-right corner of the sky. Hidden on small screens." },
    { name: "children", about: "The card body, below the tear line." },
    { name: "className", about: "Extra classes for the outer card." },
  ],
  notes: [
    "The animated letters are decorative and hidden from assistive technology.",
    "The bottomLeft label is a polite live region, so changes to it are announced.",
    "With reduced motion the letters stop following the cursor.",
  ],
};
