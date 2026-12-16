import type { IconName } from "./icons";

// One entry per component. Every doc view, the sidebar, search and the
// preview route read from here, so a new component is one new entry.

export type Prop = {
  name: string;
  type: string;
  fallback: string;
  about: string;
};

export type ComponentDoc = {
  slug: string;
  name: string;
  category: (typeof categories)[number];
  description: string;
  isNew: boolean;
  // Stands in for the name when the sidebar is collapsed.
  icon: IconName;
  // How to interact with the live preview, shown in the toolbar.
  hint: string;
  // Files under src/components/ui, in install order.
  files: string[];
  // npm packages the files import, beyond React and Tailwind. Drives the
  // install command; leave empty when there are none.
  dependencies: string[];
  requirements: string;
  // Two blocks in the Usage tab: what to import, then how to render it.
  usage: { intro: string; imports: string; example: string };
  usageNote: string;
  props: Prop[];
  // Behaviour, theming and accessibility facts taken from the source.
  notes: string[];
};

export const categories = ["Effects", "Backgrounds", "Cards", "Sections"] as const;

const plainRequirements =
  "React and Tailwind CSS v4. There are no other packages to install.";

export const docs: ComponentDoc[] = [
  {
    slug: "ascii-banner",
    icon: "type",
    name: "ASCII Banner",
    category: "Effects",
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
        type: "string",
        fallback: "required",
        about: "The text to draw. Short words read best.",
      },
      {
        name: "accentColor",
        type: "string",
        fallback: '"#ff6b35"',
        about: "Any CSS color, used for the characters near the cursor.",
      },
      {
        name: "className",
        type: "string",
        fallback: '""',
        about:
          "Extra classes. Text color and font family change the letters, height changes the size.",
      },
    ],
    notes: [
      "Renders a canvas with role=\"img\" and the word as its accessible name.",
      "With reduced motion the banner draws a still frame and repaints only when the theme changes.",
    ],
  },
  {
    slug: "ascii-clouds",
    icon: "cloud",
    name: "ASCII Clouds",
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
        type: "string",
        fallback: '"h-36 sm:h-48"',
        about:
          "Extra classes. Height sets the size of the sky; the width is always full.",
      },
    ],
    notes: [
      "Decorative: the canvas is hidden from assistive technology.",
      "With reduced motion the sky stays still.",
      "Exports a useNight() hook that reports whether the page is dark.",
    ],
  },
  {
    slug: "ascii-flow-trail",
    icon: "waves",
    name: "ASCII Flow Trail",
    category: "Effects",
    description: "A trail of dithered ASCII glyphs that follows the cursor.",
    isNew: true,
    hint: "Move your cursor across the canvas to draw",
    files: ["ascii-flow-trail.tsx"],
    dependencies: [],
    requirements: plainRequirements,
    usage: {
      intro:
        "Import AsciiFlowTrail and place it where the cursor should draw. Every prop is optional; without a tint the trail uses the text color.",
      imports: `import { AsciiFlowTrail } from "@/components/ui/ascii-flow-trail"`,
      example: `<AsciiFlowTrail
  glyphSet={2}
  tint="#3b82f6"
  trackMouse={40}
  className="h-96"
/>`,
    },
    usageNote:
      "Move the cursor over the canvas to draw. Without a tint the trail uses the text color, so it follows your theme. Lower trackMouse to let the trail wander on its own.",
    props: [
      {
        name: "glyphSet",
        type: "0 | 1 | 2 | 3 | 4",
        fallback: "3",
        about:
          "Glyphs and dithering: halftone dots, halftone square, Bayer, Floyd-Steinberg, Atkinson.",
      },
      { name: "scale", type: "number", fallback: "24", about: "Glyph size, 0 to 100. Never smaller than 6px." },
      { name: "gamma", type: "number", fallback: "0", about: "Brightness curve, -1 to 1." },
      { name: "opacity", type: "number", fallback: "100", about: "Overall visibility, 0 to 100." },
      {
        name: "monochrome",
        type: "boolean",
        fallback: "true",
        about: "Draw in the tint only. When false, colorMix blends white with the tint.",
      },
      { name: "invertOrder", type: "boolean", fallback: "true", about: "Reverse the glyph ramp." },
      {
        name: "blendMode",
        type: '"Normal" | "Add" | "Screen" | "Multiply" | "Difference"',
        fallback: '"Normal"',
        about: "How the glyphs blend with each other.",
      },
      { name: "radius", type: "number", fallback: "20", about: "Brush size, 0 to 100." },
      { name: "strength", type: "number", fallback: "82", about: "Brush strength, 0 to 100." },
      { name: "turbulence", type: "number", fallback: "100", about: "Wobble in the trail, 0 to 100." },
      { name: "tint", type: "string", fallback: "text color", about: "Any CSS color for the trail." },
      {
        name: "colorMix",
        type: "number",
        fallback: "100",
        about: "Blend between white and the tint when monochrome is false.",
      },
      { name: "tail", type: "number", fallback: "100", about: "Trail length, 0 to 100." },
      {
        name: "trailBlend",
        type: '"Normal" | "Add" | "Screen" | "Multiply" | "Difference"',
        fallback: '"Screen"',
        about: "How points along the trail combine.",
      },
      {
        name: "trackMouse",
        type: "number",
        fallback: "100",
        about: "How closely the trail follows the cursor. Lower values move on their own.",
      },
      { name: "momentum", type: "number", fallback: "42", about: "Smoothness of the trail movement, 0 to 100." },
      {
        name: "className",
        type: "string",
        fallback: '""',
        about: "Extra classes. Height sets the size; the default is h-75.",
      },
    ],
    notes: ["Decorative: the canvas is hidden from assistive technology."],
  },
  {
    slug: "ascii-card",
    icon: "ticket",
    name: "ASCII Card",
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
        type: "string[]",
        fallback: '["HELLO", "NAMASTE", "HOLA", "BONJOUR", "CIAO"]',
        about:
          "Words to cycle through. Only the letters A B C E H I J K L M N O R S T U are drawn.",
      },
      {
        name: "hold",
        type: "string",
        fallback: "undefined",
        about: "Morph to this word and stay on it, e.g. THANKS after a form is sent.",
      },
      {
        name: "topLeft / topRight / bottomLeft / bottomRight",
        type: "ReactNode",
        fallback: "undefined",
        about: "Small labels in the corners of the sky. bottomRight hides on small screens.",
      },
      { name: "children", type: "ReactNode", fallback: "undefined", about: "The card body, below the tear line." },
      { name: "className", type: "string", fallback: '""', about: "Extra classes for the outer card." },
    ],
    notes: [
      "The animated letters are decorative and hidden from assistive technology.",
      "The bottomLeft label is a polite live region, so changes to it are announced.",
      "With reduced motion the letters stop following the cursor.",
    ],
  },
  {
    slug: "project-stack",
    icon: "layers",
    name: "Project Stack",
    category: "Sections",
    description:
      "A deck of project cards that stack as you scroll, with screenshots that decode from ASCII.",
    isNew: true,
    hint: "Scroll inside the preview to stack the cards",
    files: ["project-stack.tsx"],
    dependencies: [],
    requirements: plainRequirements,
    usage: {
      intro:
        "Import ProjectStack and its StackProject type, describe your projects, then render the deck. Set top to clear any sticky header.",
      imports: `import {
  ProjectStack,
  type StackProject,
} from "@/components/ui/project-stack"`,
      example: `const projects: StackProject[] = [
  {
    title: "Orbit",
    kind: "Personal project",
    description: "A tiny dashboard for watching satellites pass overhead.",
    image: "/projects/orbit.png",
    tags: ["React", "TypeScript", "WebGL"],
    href: "https://example.com",
    codeUrl: "https://github.com/you/orbit",
  },
  {
    title: "Ledger",
    description: "Invoices, expenses and tax totals in one calm screen.",
    image: "/projects/ledger.png",
    tags: ["Next.js", "Postgres"],
    href: "https://example.com",
  },
]

export function Projects() {
  return <ProjectStack projects={projects} top={88} accentColor="#f97316" />
}`,
    },
    usageNote:
      "Cards stick one after another as the page scrolls. Set top to clear any sticky header. It takes the same projects array as Project Showcase, so you can switch between the two.",
    props: [
      {
        name: "projects",
        type: "StackProject[]",
        fallback: "required",
        about:
          "One card each: title, description, image, tags and href, plus optional kind, codeUrl and demoUrl.",
      },
      {
        name: "top",
        type: "number",
        fallback: "40",
        about:
          "Pixels from the top of the scroll container (the page, or a box with overflow-y-auto) where the first card sticks.",
      },
      {
        name: "accentColor",
        type: "string",
        fallback: '"#3b82f6"',
        about: "Any CSS color, for the number, the main button and the ASCII scanline.",
      },
    ],
    notes: [
      "With reduced motion the screenshots show at once instead of decoding, and cards do not scale as they stack.",
    ],
  },
  {
    slug: "project-showcase",
    icon: "rows",
    name: "Project Showcase",
    category: "Sections",
    description:
      "An editorial index of projects: one big row each, opening in place to show the screenshot and links.",
    isNew: true,
    hint: "Click a row to open it",
    files: ["project-showcase.tsx"],
    dependencies: [],
    requirements: plainRequirements,
    usage: {
      intro:
        "Import ProjectShowcase and its ShowcaseProject type, describe your projects, then render the list. It takes the same data as Project Stack.",
      imports: `import {
  ProjectShowcase,
  type ShowcaseProject,
} from "@/components/ui/project-showcase"`,
      example: `const projects: ShowcaseProject[] = [
  {
    title: "Orbit",
    kind: "Personal project",
    description: "A tiny dashboard for watching satellites pass overhead.",
    image: "/projects/orbit.png",
    tags: ["React", "TypeScript", "WebGL"],
    href: "https://example.com",
    codeUrl: "https://github.com/you/orbit",
  },
  {
    title: "Ledger",
    description: "Invoices, expenses and tax totals in one calm screen.",
    image: "/projects/ledger.png",
    tags: ["Next.js", "Postgres"],
    href: "https://example.com",
  },
]

export function Projects() {
  return <ProjectShowcase projects={projects} accentColor="#f97316" />
}`,
    },
    usageNote:
      "Click a row to open it in place and show the whole screenshot, the description, tags and links; click again to close it. One row is open at a time, and the first starts open. Colors follow the page theme.",
    props: [
      {
        name: "projects",
        type: "ShowcaseProject[]",
        fallback: "required",
        about:
          "One row each: title, description, image, tags and href, plus optional kind, codeUrl and demoUrl.",
      },
      {
        name: "accentColor",
        type: "string",
        fallback: '"#3b82f6"',
        about: "Any CSS color, for the open number and the Live site button.",
      },
    ],
    notes: [
      "Each row is a button with aria-expanded and aria-controls pointing at its panel.",
      "Closed rows are inert, so their links stay out of the tab order.",
      "Transitions turn off with reduced motion.",
    ],
  },
];

export const getDoc = (slug: string) => docs.find((doc) => doc.slug === slug);

export const hrefOf = (doc: ComponentDoc) => `/component/${doc.slug}`;
