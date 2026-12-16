import { plainRequirements } from "@/registry/constants";
import type { ComponentDoc } from "@/registry/types";

export const asciiClouds: ComponentDoc = {
  slug: "ascii-clouds",
  icon: "cloud",
  name: "ASCII Clouds",
  component: "AsciiClouds",
  category: "Backgrounds",
  description:
    "A sky of drifting ASCII clouds with a sun by day and a moon by night.",
  isNew: true,
  hint: "Hover the clouds, switch the preview theme for night",
  files: ["ascii-clouds.tsx"],
  dependencies: [],
  requirements: plainRequirements,
  usage: {
    intro:
      "Import AsciiClouds and set its height with a class. It fills the full width and switches to night when the page is dark.",
    imports: `import { AsciiClouds } from "@/components/ui/ascii-clouds"`,
    example: `<AsciiClouds className="h-64 rounded-lg" />`,
  },
  usageNote:
    "The sky turns to night when the page is in dark mode, following the data-theme attribute or the system setting. Move the cursor over the clouds to light them up.",
  props: [
    {
      name: "className",
      about:
        "Extra classes. Height sets the size of the sky; the width is always full.",
    },
  ],
  notes: [
    "Decorative: the canvas is hidden from assistive technology.",
    "With reduced motion the sky stays still.",
    "Exports a useNight() hook that reports whether the page is dark.",
  ],
};
