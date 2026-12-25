import type { ComponentDoc } from "@/registry/types";

export const inkFlow: ComponentDoc = {
  slug: "ink-flow",
  name: "Ink Flow",
  component: "InkFlow",
  category: "Liquid",
  description:
    "Blue, green, pink and orange inks in a fluid that really flows, for behind a whole website. They fold and curl around each other, on a light or dark page.",
  isNew: true,
  demoContent: true,
  hint: "Move the cursor to stir the inks and leave more colour",
  files: ["ink-flow.tsx"],
  dependencies: [],
  requirements: "React, Tailwind CSS v4 and a browser with WebGL 2. No extra packages to install.",
  usage: {
    intro: "Import InkFlow and wrap your page in it, for example in your layout. Set colors to your own inks, or leave it out for blue, green, pink and orange.",
    imports: `import { InkFlow } from "@/components/ui/ink-flow"`,
    example: `<InkFlow colors={["#2457ff", "#00b981", "#ff2e88", "#ff8a1f"]}>
  <header>...</header>
  <main>...</main>
  <footer>...</footer>
</InkFlow>`,
  },
  usageNote:
    "It is light or dark with the page's color-scheme, so set color-scheme when your theme changes. Text inside gets a matching colour unless you give it your own. For a single section instead of the page, give it a height, such as h-96.",
  props: [
    { name: "colors", about: "The inks, up to four. Any CSS colours. A shorter list repeats." },
    { name: "className", about: "Extra classes. By default it is at least as tall as the window and grows with the page." },
    { name: "children", about: "Your page, or a section of it." },
  ],
  notes: [
    "On a long page the ink stays in the window while the content scrolls over it.",
    "A real fluid simulation, run on the graphics card. There is no video or picture to load. Without WebGL, a plain background stays.",
    "It rests while it is off screen.",
    "With reduced motion the scene is a still picture.",
    "Decorative: the scene is hidden from assistive technology.",
  ],
};
