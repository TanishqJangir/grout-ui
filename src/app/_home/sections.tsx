import Link from "next/link";
import { AsciiFlowTrail } from "@/components/ui/ascii-flow-trail";
import { CodeBlock } from "../component/code-block";
import { docs, hrefOf } from "../component/data";
import { Icon } from "../component/icons";
import { Arrow, Eyebrow, primaryButton, secondaryButton } from "./chrome";

export function Principles() {
  const extras = [...new Set(docs.flatMap((doc) => doc.dependencies))];
  const principles = [
    {
      title: "The source is the package",
      body: "Each component is a plain .tsx file you copy into your project. Read it, change it, delete half of it. Nothing to update around.",
      tag: "src/components/ui/*.tsx",
    },
    extras.length === 0
      ? {
          title: "Nothing else to install",
          body: "Every component runs on React and Tailwind CSS v4 alone. No animation library, no canvas library, no theme provider.",
          tag: "dependencies: []",
        }
      : {
          title: "Few dependencies",
          body: `Beyond React and Tailwind CSS v4, the library uses ${extras.join(", ")}.`,
          tag: `dependencies: ${extras.length}`,
        },
    {
      title: "Follows your theme",
      body: "Light and dark come from the page: a data-theme attribute on <html>, or the system setting when there is none.",
      tag: 'data-theme="dark"',
    },
    {
      title: "Docs that cannot drift",
      body: "Prop names, types, defaults and required flags in the API reference are read from the component source itself.",
      tag: "props ← source",
    },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12">
      <div className="reveal px-5 py-14 sm:px-10 sm:py-20 lg:col-span-5 lg:border-r lg:border-border">
        <div className="lg:sticky lg:top-24">
          <Eyebrow index="03">Principles</Eyebrow>
          <h2 className="mt-5 text-4xl leading-[1.02] font-semibold tracking-[-0.035em] text-balance sm:text-5xl">
            Copy the file.
            <br />
            <span className="text-muted-foreground">Keep the control.</span>
          </h2>
          <p className="mt-5 max-w-sm text-[15px]/7 text-pretty text-muted-foreground">
            Grout UI is not a dependency you wait on. It is a set of components
            you take, read and bend to your design.
          </p>
        </div>
      </div>
      <ol className="lg:col-span-7">
        {principles.map((p, i) => (
          <li
            key={p.title}
            className="reveal group grid gap-x-6 gap-y-2 border-t border-border px-5 py-8 first:border-t-0 max-lg:first:border-t sm:grid-cols-[3rem_1fr] sm:px-10 sm:py-10"
          >
            <span className="font-mono text-sm text-muted-foreground transition-colors group-hover:text-brand">
              {String(i + 1).padStart(2, "0")}
            </span>
            <div>
              <h3 className="text-xl font-semibold tracking-tight">{p.title}</h3>
              <p className="mt-2 max-w-lg text-[14.5px]/6.5 text-pretty text-muted-foreground">{p.body}</p>
              <code className="mt-4 inline-block rounded-md border border-border bg-surface px-2 py-1 font-mono text-[11.5px] text-muted-foreground">
                {p.tag}
              </code>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

// Indents a usage example into the body of a component, the way it would
// sit in a real file.
function pageCode(doc: (typeof docs)[number]) {
  const example = doc.usage.example.trim();
  const body = example.includes("\n")
    ? `  return (\n${example.replace(/^/gm, "    ")}\n  )`
    : `  return ${example}`;
  return `${doc.usage.imports}\n\nexport default function Page() {\n${body}\n}`;
}

export function GetStarted() {
  // The first component whose example renders on its own, without data to set up.
  const doc = docs.find((d) => !d.usage.example.includes("const ")) ?? docs[0];
  const file = doc.files[doc.files.length - 1];
  const steps = [
    {
      title: "Explore",
      body: `Open any of the ${docs.length} components, try it live, flip its theme and read the props before you commit.`,
      link: { href: "/component", label: "Open the library" },
    },
    {
      title: "Install",
      body: "Copy the source into src/components/ui. Each component lists its files in install order. A one-command CLI is in development.",
      link: { href: `${hrefOf(doc)}`, label: `Install ${doc.name}` },
    },
    {
      title: "Make it yours",
      body: "Import it, pass props, change the classes. It is your code now, so the next edit needs no permission.",
    },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12">
      <div className="px-5 pt-14 sm:px-10 sm:pt-20 lg:col-span-5 lg:border-r lg:border-border lg:pb-20">
        <div className="reveal">
          <Eyebrow index="04">Get started</Eyebrow>
          <h2 className="mt-5 text-4xl leading-[1.02] font-semibold tracking-[-0.035em] text-balance sm:text-5xl">
            Three steps, no setup.
          </h2>
        </div>
        <ol className="mt-10 space-y-8">
          {steps.map((step, i) => (
            <li key={step.title} className="reveal relative pl-12">
              <span className="absolute top-0 left-0 flex size-8 items-center justify-center rounded-full border border-border bg-background font-mono text-xs text-muted-foreground">
                {String(i + 1).padStart(2, "0")}
              </span>
              {i < steps.length - 1 && (
                <span aria-hidden className="absolute top-10 bottom-[-1.5rem] left-4 w-px bg-border" />
              )}
              <h3 className="pt-1 text-base font-semibold tracking-tight">{step.title}</h3>
              <p className="mt-1.5 text-[14px]/6 text-pretty text-muted-foreground">{step.body}</p>
              {step.link && (
                <Link
                  href={step.link.href}
                  className="group mt-2.5 inline-flex items-center gap-1.5 text-[13px] font-medium underline-offset-4 hover:underline"
                >
                  {step.link.label}
                  <Arrow />
                </Link>
              )}
            </li>
          ))}
        </ol>
      </div>

      <div className="reveal flex flex-col gap-4 px-5 py-14 sm:px-10 sm:py-20 lg:col-span-7">
        <div className="overflow-hidden rounded-lg border border-border bg-surface">
          <div className="flex h-9 items-center gap-4 border-b border-border px-3 text-[13px]">
            <span className="relative flex h-full items-center font-medium after:absolute after:inset-x-0 after:-bottom-px after:h-px after:bg-foreground">
              Manual
            </span>
            <span className="flex items-center gap-1.5 text-muted-foreground">
              CLI
              <span className="rounded-full border border-border px-1.5 text-[10px] leading-4 font-medium">
                Soon
              </span>
            </span>
            <span className="ml-auto flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
              <Icon name="terminal" className="size-3" />
              {doc.dependencies.length ? doc.dependencies.join(" ") : "no packages"}
            </span>
          </div>
          <pre
            aria-label={`Where ${doc.name} goes`}
            className="overflow-x-auto px-4 py-3.5 font-mono text-[12.5px] leading-6 text-muted-foreground"
          >
            {"src/\n└─ components/\n   └─ ui/\n"}
            {doc.files.map((f, i) => (
              <span key={f} className={f === file ? "text-foreground" : undefined}>
                {`      ${i === doc.files.length - 1 ? "└─" : "├─"} ${f}`}
                {f === file && <span className="text-brand">{"  ← copy"}</span>}
                {"\n"}
              </span>
            ))}
          </pre>
        </div>
        <CodeBlock code={pageCode(doc)} title="app/page.tsx" />
        <p className="text-[13px]/6 text-muted-foreground">
          {doc.requirements}{" "}
          <Link href={hrefOf(doc)} className="font-medium text-foreground underline-offset-4 hover:underline">
            Full install steps
          </Link>
        </p>
      </div>
    </div>
  );
}

export function Outro() {
  return (
    <div className="relative isolate overflow-hidden">
      <AsciiFlowTrail
        className="absolute! inset-0 h-full! text-muted-foreground"
        opacity={55}
        trackMouse={55}
      />
      <div className="pointer-events-none relative flex min-h-[440px] flex-col items-center justify-center px-5 py-20 text-center sm:min-h-[520px]">
        <p className="font-mono text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
          Draw on this tile
        </p>
        <h2 className="mt-5 max-w-3xl text-[clamp(2.4rem,6vw,4.75rem)] leading-[0.95] font-semibold tracking-[-0.045em] text-balance">
          Set the first tile.
        </h2>
        <p className="mt-5 max-w-md text-[15px]/7 text-pretty text-muted-foreground">
          Pick a component, copy one file and build the rest of the wall around it.
        </p>
        <div className="pointer-events-auto mt-8 flex flex-wrap justify-center gap-2.5">
          <Link href="/component" className={primaryButton}>
            Explore components
            <Arrow />
          </Link>
          <a href="#top" className={secondaryButton}>
            Back to top
          </a>
        </div>
      </div>
    </div>
  );
}
