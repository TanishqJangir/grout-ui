import { plainRequirements } from "@/registry/constants";
import type { ComponentDoc } from "@/registry/types";

export const projectStack: ComponentDoc = {
  slug: "project-stack",
  icon: "layers",
  name: "Project Stack",
  component: "ProjectStack",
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
      about:
        "One card each: title, description, image, tags and href, plus optional kind, codeUrl and demoUrl.",
    },
    {
      name: "top",
      about:
        "Pixels from the top of the scroll container (the page, or a box with overflow-y-auto) where the first card sticks.",
    },
    {
      name: "accentColor",
      about: "Any CSS color, for the number, the main button and the ASCII scanline.",
    },
  ],
  notes: [
    "With reduced motion the screenshots show at once instead of decoding, and cards do not scale as they stack.",
  ],
};
