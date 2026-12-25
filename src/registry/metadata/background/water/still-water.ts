import type { ComponentDoc } from "@/registry/types";

export const stillWater: ComponentDoc = {
  slug: "still-water",
  name: "Still Water",
  component: "StillWater",
  category: "Water",
  description:
    "The calm surface of a liquid for behind a whole website. It takes your brand colour, follows light and dark mode, and ripples under the cursor.",
  isNew: true,
  demoContent: true,
  hint: "Move the cursor to leave ripples, and click for a bigger one",
  files: ["still-water.tsx"],
  dependencies: [],
  requirements: "React, Tailwind CSS v4 and a browser with WebGL. No extra packages to install.",
  usage: {
    intro: "Import StillWater and wrap your page in it, for example in your layout. Set tint to your brand colour.",
    imports: `import { StillWater } from "@/components/ui/still-water"`,
    example: `<StillWater tint="#3b6cff">
  <header>...</header>
  <main>...</main>
  <footer>...</footer>
</StillWater>`,
  },
  usageNote:
    "It is light or dark with the page's color-scheme, so set color-scheme when your theme changes. Text inside gets a matching colour unless you give it your own. For a single section instead of the page, give it a height, such as h-96.",
  props: [
    { name: "tint", about: "The colour of the light and shadows in the liquid. Any CSS colour." },
    { name: "className", about: "Extra classes. By default it is at least as tall as the window and grows with the page." },
    { name: "children", about: "Your page, or a section of it." },
  ],
  notes: [
    "On a long page the liquid stays in the window while the content scrolls over it.",
    "Drawn in code with WebGL. There is no video or picture to load. Without WebGL, a plain background stays.",
    "It rests while it is off screen.",
    "With reduced motion the scene is a still picture without ripples.",
    "Decorative: the scene is hidden from assistive technology.",
  ],
};
