import type { ComponentDoc } from "@/registry/types";

export const processLineAbout: ComponentDoc = {
  slug: "process-line-about",
  icon: "route",
  name: "Process Line + About",
  component: "ProcessLineAbout",
  category: "Process",
  description:
    "A thick line draws itself through six illustrated steps as you scroll, then loops into the About section and drops a hanging badge you can drag.",
  isNew: true,
  hint: "Scroll to draw the line, then drag the badge",
  files: ["process-line-about.tsx", "lanyard-3d.ts"],
  dependencies: ["three", "@dimforge/rapier3d-compat@0.19.2"],
  requirements:
    "React and Tailwind CSS v4, plus three and Rapier for the 3D badge. Keep both files side by side: the badge is loaded from ./lanyard-3d only when it comes near the screen.",
  usage: {
    intro:
      "Import ProcessLineAbout and pass the About details: your name, the words the typewriter cycles through, a portrait for the badge, a white logo mark for its strap and back, your socials and your tools.",
    imports: `import { ProcessLineAbout, type AboutSocial, type AboutTool } from "@/components/ui/process-line-about"`,
    example: `const socials: AboutSocial[] = [
  { label: "GitHub", href: "https://github.com/you", d: "M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5..." },
]

const tools: AboutTool[] = [
  { name: "React", color: "#61DAFB", d: "M14.23 12.004a2.236 2.236 0 0 1..." },
]

export function Story() {
  return (
    <ProcessLineAbout
      name="Ada"
      words={["Ada", "a product designer"]}
      role="Product Designer"
      bio="I design and build calm, careful products."
      photo="/me.webp"
      mark="/logo-white.svg"
      socials={socials}
      tools={tools}
      bookHref="/contact"
      workHref="/work"
    />
  )
}`,
  },
  usageNote:
    "The line follows the window's scroll, so the section belongs in the normal page flow, not inside its own scrolling box. It spans the full width of its parent. Keep the words array outside the component (or memoised), or the typewriter restarts on every render.",
  props: [
    { name: "name", about: "Your name, read out as \"Hello, I'm …\" and used in the badge photo's alt text." },
    { name: "words", about: "What the typewriter after \"I'm\" cycles through. The first one shows first and holds longest." },
    { name: "role", about: "The line under the heading." },
    { name: "bio", about: "A short paragraph about you." },
    { name: "photo", about: "Portrait on the front of the badge card. A tall image fits best." },
    { name: "mark", about: "A white logo, printed on the strap and on the back of the card." },
    {
      name: "socials",
      about:
        "One round button each: label, href and a 24×24 icon path d. Set fill for solid icons; without it the path is drawn as a stroke.",
    },
    { name: "tools", about: "The \"Tools I use\" marquee: name, a 24×24 icon path d, and the colour it turns on hover." },
    { name: "bookHref", about: "Where \"Book a free call\" goes." },
    { name: "workHref", about: "Where \"See my work\" goes." },
    { name: "children", about: "Replaces the built-in process heading (\"From idea to launch, step by step.\") and its subline." },
  ],
  notes: [
    "Above 1100px the line follows a hand-drawn path, with a small loop between UX and UI. From 1024 to 1100px it wiggles down a vertical list; on touch and small screens it enters from the left edge and snakes through the icons.",
    "Each step's icon pops in and plays its own animation the moment the line reaches it, then its number, title and text rise in.",
    "After the last step the line loops over the About section. When it crosses the badge column it threads a metal ring, and the badge drops from it on its strap.",
    "With WebGL the badge is a 3D physics lanyard: drag it with a mouse, pen or finger and it swings back. It only loads when the section comes within 400px of the screen, and only runs while in view. Without WebGL it is a 2D badge that swings in once.",
    "The typewriter pauses while off screen and starts over from the first word when it comes back.",
    "The tools marquee pauses on hover, on focus and while off screen.",
    "The red follows light and dark mode, the 3D line through the ring included.",
    "With reduced motion the whole line and every step show at once, the badge stays 2D and still, and the tools sit in a wrapped grid.",
  ],
};
