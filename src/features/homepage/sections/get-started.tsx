import Link from "next/link";
import { CodeBlock } from "@/components/ui/code-block";
import { Icon } from "@/components/ui/icons";
import { componentHref, registry, type ComponentDoc } from "@/registry";
import { Arrow } from "@/features/homepage/components/buttons";
import { Eyebrow } from "@/features/homepage/components/section";

// Indents a usage example into the body of a component, the way it would
// sit in a real file.
function pageCode(doc: ComponentDoc) {
  const example = doc.usage.example.trim();
  const body = example.includes("\n")
    ? `  return (\n${example.replace(/^/gm, "    ")}\n  )`
    : `  return ${example}`;
  return `${doc.usage.imports}\n\nexport default function Page() {\n${body}\n}`;
}

export function GetStarted() {
  // The first component whose example renders on its own, without data to set up.
  const doc = registry.find((d) => !d.usage.example.includes("const ")) ?? registry[0];
  const file = doc.files[doc.files.length - 1];
  const steps = [
    {
      title: "Explore",
      body: `Open any of the ${registry.length} components, try it live, flip its theme and read the props before you commit.`,
      link: { href: "/component", label: "Open the library" },
    },
    {
      title: "Install",
      body: "Copy the source into src/components/ui. Each component lists its files in install order. A one-command CLI is in development.",
      link: { href: componentHref(doc), label: `Install ${doc.name}` },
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
          <Link href={componentHref(doc)} className="font-medium text-foreground underline-offset-4 hover:underline">
            Full install steps
          </Link>
        </p>
      </div>
    </div>
  );
}
