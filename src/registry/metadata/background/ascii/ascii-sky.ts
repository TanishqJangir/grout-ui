import type { ComponentDoc } from "@/registry/types";

export const asciiSky: ComponentDoc = {
  slug: "ascii-sky",
  name: "ASCII Sky",
  component: "AsciiSky",
  category: "ASCII",
  description:
    "Towering banks of cloud typed out in characters, by day, at dusk or under a crescent moon. The middle stays clear for your headline.",
  isNew: true,
  demoContent: true,
  hint: "Move the cursor to part the clouds, and try the dusk theme",
  files: ["ascii-sky.tsx"],
  dependencies: [],
  requirements: "React, Tailwind CSS v4 and a browser with WebGL. No extra packages to install.",
  usage: {
    intro:
      "Import AsciiSky and put your hero inside it. The clouds sit low in the middle and tall at the sides, so a centred headline lands on open sky.",
    imports: `import { AsciiSky } from "@/components/ui/ascii-sky"`,
    example: `<AsciiSky theme="dusk">
  <h1 className="pt-40 text-center text-6xl font-bold text-white">
    Your headline
  </h1>
</AsciiSky>`,
  },
  usageNote:
    "White text reads well on all three themes. Keep it in the upper two thirds, above the clouds. Left on auto, the sky is night when the page is in dark mode and day otherwise, following the data-theme attribute or the system setting.",
  props: [
    {
      name: "className",
      about: "Extra classes. Height sets the size of the sky; the width is always full.",
    },
    { name: "theme", about: "The time of day. auto follows the page's light or dark mode." },
    { name: "speed", about: "How fast the clouds drift and billow. 1 is normal, 0 stops them." },
    { name: "cellSize", about: "Width of one character, in CSS pixels. Smaller ones draw finer clouds." },
    { name: "children", about: "What to show on top of the sky, such as a headline and buttons." },
  ],
  notes: [
    "The clouds are drawn in code with WebGL. Without it, a plain blue background stays.",
    "Changing the theme while the page is open fades one sky into the other.",
    "The clouds part around the cursor, even under your content.",
    "It rests while it is off screen.",
    "With reduced motion the sky is a still picture.",
    "Decorative: the canvas is hidden from assistive technology.",
  ],
};
