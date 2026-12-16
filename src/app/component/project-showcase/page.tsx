import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import { ProjectShowcase } from "@/components/ui/project-showcase";
import { CodeBlock } from "../code-block";
import { components } from "../data";
import { PageHeader } from "../page-header";
import { ThemeToggle } from "../theme-toggle";
import { Toc } from "../toc";

const description =
  "An editorial index of projects: one big row each, opening in place to show the screenshot and links.";

export const metadata: Metadata = {
  title: "Project Showcase - Grout UI",
  description,
};

const toc = [
  { name: "Installation", href: "#installation" },
  { name: "Usage", href: "#usage" },
  { name: "Props", href: "#props" },
];

// Dummy projects and links, for the preview only.
const projects = [
  {
    title: "Orbit",
    kind: "Personal project",
    description:
      "A tiny dashboard for watching satellites pass overhead, with alerts before each flyover.",
    image: "/demo/orbit.svg",
    tags: ["React", "TypeScript", "WebGL"],
    href: "https://example.com",
    codeUrl: "https://example.com",
    demoUrl: "https://example.com",
  },
  {
    title: "Ledger",
    kind: "Client work",
    description:
      "Invoices, expenses and tax totals for a small studio, in one calm screen.",
    image: "/demo/ledger.svg",
    tags: ["Next.js", "Postgres", "Stripe"],
    href: "https://example.com",
  },
  {
    title: "Canvas",
    kind: "Personal project",
    description:
      "A shared whiteboard where every stroke syncs live between everyone in the room.",
    image: "/demo/canvas.svg",
    tags: ["SvelteKit", "WebSockets", "Redis"],
    href: "https://example.com",
    codeUrl: "https://example.com",
  },
  {
    title: "Harbor",
    kind: "Client work",
    description:
      "A booking site for a marina: berths, dates and payments without a phone call.",
    image: "/demo/harbor.svg",
    tags: ["Astro", "Tailwind CSS", "Supabase"],
    href: "https://example.com",
    demoUrl: "https://example.com",
  },
];

const demo = `import { ProjectShowcase } from "@/components/ui/project-showcase";

const projects = [
  {
    title: "Orbit",
    kind: "Personal project",
    description: "A tiny dashboard for watching satellites pass overhead.",
    image: "/demo/orbit.svg",
    tags: ["React", "TypeScript", "WebGL"],
    href: "https://example.com",
    codeUrl: "https://example.com",
  },
  // ...more projects
];

export default function Demo() {
  return <ProjectShowcase projects={projects} />;
}`;

const usage = `<ProjectShowcase projects={projects} accentColor="#f97316" />`;

const props = [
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
];

const h2 = "mt-12 scroll-mt-24 text-[18.75px]/[26.25px] font-semibold";

export default function ProjectShowcasePage() {
  // Read from disk so the code shown here is always the code that runs.
  const source = readFileSync(
    join(process.cwd(), "src/components/ui/project-showcase.tsx"),
    "utf8",
  );
  const steps = [
    {
      title: "Check that your project uses React and Tailwind CSS v4.",
      body: (
        <p className="text-muted-foreground">
          There are no other packages to install.
        </p>
      ),
    },
    {
      title: "Create this file and paste the code into it.",
      body: (
        <CodeBlock
          title="components/ui/project-showcase.tsx"
          code={source}
          collapsed="file"
        />
      ),
    },
    {
      title: "Import it where you need it, and match the path to your project.",
      body: <CodeBlock title="demo.tsx" code={demo} />,
    },
  ];

  return (
    <>
      <main className="min-w-0 flex-1 px-4 pt-6 pb-20 text-[15px]/[26.25px] lg:pt-12">
        <div className="mx-auto max-w-160">
          <PageHeader
            title="Project Showcase"
            description={description}
            previous={components[4]}
            next={components[6]}
          />

          <div className="mt-8 overflow-hidden rounded-[18px] border border-border">
            <div className="p-6 sm:p-10">
              <div className="mb-4 flex items-center justify-end gap-2 text-sm text-muted-foreground">
                Click a project to open it
                <ThemeToggle />
              </div>
              <ProjectShowcase projects={projects} />
            </div>
            <CodeBlock
              code={demo}
              collapsed="preview"
              className="border-t border-border"
            />
          </div>

          <h2 id="installation" className={h2}>
            Installation
          </h2>
          <div className="group">
            <fieldset className="mt-5 flex gap-6 text-base font-medium">
              <legend className="sr-only">Installation method</legend>
              {["Command", "Manual"].map((method) => (
                <label
                  key={method}
                  className="cursor-pointer border-b-2 border-transparent pb-1 text-muted-foreground has-checked:border-foreground has-checked:text-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-4"
                >
                  <input
                    type="radio"
                    name="install-method"
                    value={method}
                    defaultChecked={method === "Manual"}
                    className="sr-only"
                  />
                  {method}
                </label>
              ))}
            </fieldset>

            <p className="mt-6 hidden rounded-[18px] bg-surface p-6 text-muted-foreground group-has-[[value=Command]:checked]:block">
              Coming soon. Use the manual steps for now.
            </p>

            <ol className="mt-6 hidden group-has-[[value=Manual]:checked]:block">
              {steps.map((step, index) => (
                <li
                  key={step.title}
                  className="relative pb-8 pl-12 before:absolute before:top-9 before:bottom-1 before:left-4 before:w-px before:bg-border last:pb-0"
                >
                  <span
                    aria-hidden
                    className="absolute top-0 left-0.5 flex size-7 items-center justify-center rounded-full bg-muted text-sm font-medium"
                  >
                    {index + 1}
                  </span>
                  <h3 className="mb-4">{step.title}</h3>
                  {step.body}
                </li>
              ))}
            </ol>
          </div>

          <h2 id="usage" className={h2}>
            Usage
          </h2>
          <p className="mt-4 mb-6">
            Click a row to open it in place and show the whole screenshot, the
            description, tags and links; click again to close it. One row is
            open at a time, and the first starts open. Closed rows stay out of
            the tab order. It takes the same projects array as Project Stack,
            so you can switch between the two. Colors follow the page theme.
          </p>
          <CodeBlock code={usage} />

          <h2 id="props" className={h2}>
            Props
          </h2>
          <div className="mt-6 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border">
                  {["Prop", "Type", "Default", "Description"].map((name) => (
                    <th key={name} className="py-2 pr-4 font-medium">
                      {name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {props.map((prop) => (
                  <tr
                    key={prop.name}
                    className="border-b border-border align-top"
                  >
                    <td className="py-2 pr-4 font-mono">{prop.name}</td>
                    <td className="py-2 pr-4 font-mono text-muted-foreground">
                      {prop.type}
                    </td>
                    <td className="py-2 pr-4 font-mono text-muted-foreground">
                      {prop.fallback}
                    </td>
                    <td className="py-2 text-muted-foreground">{prop.about}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      <Toc items={toc} />
    </>
  );
}
