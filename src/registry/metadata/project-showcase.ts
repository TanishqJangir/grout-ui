import { plainRequirements } from "@/registry/constants";
import type { ComponentDoc } from "@/registry/types";

export const projectShowcase: ComponentDoc = {
  slug: "project-showcase",
  icon: "rows",
  name: "Project Showcase",
  component: "ProjectShowcase",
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
    "Click a row to open it in place and show the whole screenshot, the description, tags and links; click again to close it. One row is open at a time, and all rows start closed. Colors follow the page theme.",
  props: [
    {
      name: "projects",
      about:
        "One row each: title, description, image, tags and href, plus optional kind, codeUrl and demoUrl.",
    },
    {
      name: "accentColor",
      about: "Any CSS color, for the open number and the Live site button.",
    },
  ],
  notes: [
    "Each row is a button with aria-expanded and aria-controls pointing at its panel.",
    "Closed rows are inert, so their links stay out of the tab order.",
    "Transitions turn off with reduced motion.",
  ],
};
