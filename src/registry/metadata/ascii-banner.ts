import { plainRequirements } from "@/registry/constants";
import type { ComponentDoc } from "@/registry/types";

export const asciiBanner: ComponentDoc = {
  slug: "ascii-banner",
  icon: "type",
  name: "ASCII Banner",
  component: "AsciiBanner",
  category: "Banners",
  description:
    "A word drawn in animated ASCII characters that ripple around the cursor.",
  isNew: true,
  hint: "Move your cursor over the letters",
  files: ["ascii-banner.tsx"],
  dependencies: [],
  requirements: plainRequirements,
  usage: {
    intro:
      "Import AsciiBanner and give it a word. The letters take the text color and font of their parent, so it follows your theme.",
    imports: `import { AsciiBanner } from "@/components/ui/ascii-banner"`,
    example: `<AsciiBanner word="HELLO" accentColor="#3b82f6" />`,
  },
  usageNote:
    "The letters use the text color and font of the page, so the banner follows your theme. You can change both with classes.",
  props: [
    {
      name: "word",
      about: "The text to draw. Short words read best.",
    },
    {
      name: "accentColor",
      about: "Any CSS color, used for the characters near the cursor.",
    },
    {
      name: "className",
      about:
        "Extra classes. Text color and font family change the letters, height changes the size.",
    },
  ],
  notes: [
    "Renders a canvas with role=\"img\" and the word as its accessible name.",
    "With reduced motion the banner draws a still frame and repaints only when the theme changes.",
  ],
};
