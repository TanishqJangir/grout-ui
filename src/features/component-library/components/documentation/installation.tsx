import type { ReactNode } from "react";
import { CodeBlock } from "@/components/ui/code-block";
import type { ComponentDoc } from "@/registry";
import type { ComponentSource } from "@/features/component-library/lib/component-source";
import { InstallCommand } from "./install-command";
import { InstallTabs } from "./install-tabs";

export function Installation({ doc, sources }: { doc: ComponentDoc; sources: ComponentSource[] }) {
  const steps: { title: string; body: ReactNode }[] = [
    {
      title: "Check the requirements.",
      body: <p className="text-muted-foreground">{doc.requirements}</p>,
    },
    ...(doc.dependencies.length
      ? [
          {
            title: "Install the following dependencies.",
            body: <InstallCommand packages={doc.dependencies} />,
          },
        ]
      : []),
    {
      title: "Copy and paste the following code into your project.",
      body: (
        <div className="space-y-3">
          {sources.map(({ file, code }) => (
            <CodeBlock key={file} title={`components/ui/${file}`} code={code} collapsible />
          ))}
        </div>
      ),
    },
    {
      title: "Update the import paths to match your project setup.",
      body: (
        <p className="text-muted-foreground">
          The examples import from <code className="font-mono text-[12.5px] text-foreground">@/components/ui</code>.
        </p>
      ),
    },
  ];
  return (
    <InstallTabs
      name={doc.name}
      manual={
        <ol>
          {steps.map((step, index) => (
            <li
              key={step.title}
              className="relative pb-8 pl-9 before:absolute before:top-7 before:bottom-2 before:left-[11px] before:w-px before:bg-border last:pb-0 last:before:hidden"
            >
              <span
                aria-hidden
                className="absolute top-0 left-0 flex size-6 items-center justify-center rounded-full border border-border bg-background text-[11px] font-medium tabular-nums"
              >
                {index + 1}
              </span>
              <h4 className="mb-3 text-[13px] leading-6 font-medium">{step.title}</h4>
              {step.body}
            </li>
          ))}
        </ol>
      }
    />
  );
}
