import type { ComponentDoc } from "@/registry/types";

export const glassDrops: ComponentDoc = {
  slug: "glass-drops",
  name: "Glass Drops",
  component: "GlassDrops",
  category: "Liquid",
  description:
    "Clear drops of liquid glass for behind a whole website. They drift, melt together and bend the light, in your brand colour, on a light or dark page.",
  isNew: true,
  demoContent: true,
  hint: "Move the cursor: a small drop follows it and melts into the others",
  files: ["glass-drops.tsx"],
  dependencies: [],
  requirements: "React, Tailwind CSS v4 and a browser with WebGL. No extra packages to install.",
  usage: {
    intro: "Import GlassDrops and wrap your page in it, for example in your layout. Set tint to your brand colour.",
    imports: `import { GlassDrops } from "@/components/ui/glass-drops"`,
    example: `<GlassDrops tint="#6a5cff">
  <header>...</header>
  <main>...</main>
  <footer>...</footer>
</GlassDrops>`,
  },
  usageNote:
    "It is light or dark with the page's color-scheme, so set color-scheme when your theme changes. Text inside gets a matching colour unless you give it your own. For a single section instead of the page, give it a height, such as h-96.",
  props: [
    { name: "tint", about: "The colour of the light behind the glass and along its rims. Any CSS colour." },
    { name: "className", about: "Extra classes. By default it is at least as tall as the window and grows with the page." },
    { name: "children", about: "Your page, or a section of it." },
  ],
  notes: [
    "On a long page the glass stays in the window while the content scrolls over it.",
    "Drawn in code with WebGL. There is no video or picture to load. Without WebGL, a plain background stays.",
    "It rests while it is off screen.",
    "With reduced motion the scene is a still picture.",
    "Decorative: the scene is hidden from assistive technology.",
  ],
};
