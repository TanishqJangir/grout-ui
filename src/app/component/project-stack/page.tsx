import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import { ProjectStack } from "@/components/ui/project-stack";
import { CodeBlock } from "../code-block";
import { components } from "../data";
import { PageHeader } from "../page-header";
import { ThemeToggle } from "../theme-toggle";
import { Toc } from "../toc";

const description =
  "A deck of project cards that stack as you scroll, with screenshots that decode from ASCII.";

export const metadata: Metadata = {
  title: "Project Stack - Grout UI",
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

const demo = `import { ProjectStack } from "@/components/ui/project-stack";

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
  return <ProjectStack projects={projects} />;
}`;

const usage = `<ProjectStack
  projects={projects}
  top={88} // on the page: clear a 64px sticky header
  accentColor="#f97316"
/>`;

const props = [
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
];

const h2 = "mt-12 scroll-mt-24 text-[18.75px]/[26.25px] font-semibold";

export default function ProjectStackPage() {
  // Read from disk so the code shown here is always the code that runs.
  const source = readFileSync(
    join(process.cwd(), "src/components/ui/project-stack.tsx"),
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
          title="components/ui/project-stack.tsx"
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
            title="Project Stack"
            description={description}
            previous={components[3]}
            next={components[5]}
          />

          <div className="mt-8 overflow-hidden rounded-[18px] border border-border">
            {/* Its own scroll box, so the deck scrolls apart from the page. */}
            <div className="h-[42rem] overflow-y-auto overscroll-contain p-6 sm:p-10">
              <div className="mb-4 flex items-center justify-end gap-2 text-sm text-muted-foreground">
                Scroll down to stack the cards
                <ThemeToggle />
              </div>
              <ProjectStack projects={projects} top={16} />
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
            Each card sticks as you scroll while the next slides over it, and
            the ones underneath shrink and dim. Screenshots decode from ASCII the
            first time they scroll into view; hover a card to run the scanline
            again. Colors follow the page theme. Put it in a fixed-height box
            with overflow-y-auto to scroll the deck on its own, as in the
            preview above.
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
