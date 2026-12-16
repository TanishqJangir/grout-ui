import type { ReactNode } from "react";
import type { ComponentDoc } from "@/registry";
import { TabLink } from "@/features/component-library/components/workspace";
import { Heading } from "./heading";

export function Overview({ doc }: { doc: ComponentDoc }) {
  const meta: [string, ReactNode][] = [
    ["Category", doc.category],
    ...(doc.isNew ? [["Status", "New"] as [string, ReactNode]] : []),
    [
      "Files",
      <span key="files" className="flex flex-col items-end gap-0.5 font-mono text-xs">
        {doc.files.map((file) => (
          <span key={file}>{file}</span>
        ))}
      </span>,
    ],
    ["Dependencies", doc.dependencies.length ? <span key="deps" className="font-mono text-xs">{doc.dependencies.join(", ")}</span> : "None"],
    ["Requires", "React, Tailwind CSS v4"],
    ["Props", doc.props.length],
  ];
  return (
    <div className="space-y-8 text-[13.5px]/6">
      <p className="text-pretty text-muted-foreground">{doc.description}</p>

      <dl className="divide-y divide-border rounded-lg border border-border">
        {meta.map(([term, value]) => (
          <div key={term} className="flex items-start justify-between gap-4 px-3.5 py-2.5 text-[13px]">
            <dt className="text-muted-foreground">{term}</dt>
            <dd className="text-right">{value}</dd>
          </div>
        ))}
      </dl>

      <section>
        <Heading>Behaviour and accessibility</Heading>
        <ul className="space-y-2 text-muted-foreground">
          {[doc.usageNote, ...doc.notes].map((note) => (
            <li key={note} className="flex gap-2.5">
              <span aria-hidden className="mt-2.5 size-1 shrink-0 rounded-full bg-muted-foreground/50" />
              {note}
            </li>
          ))}
        </ul>
      </section>

      <div className="flex flex-col items-start gap-2 border-t border-border pt-6">
        <TabLink tab="install">Install {doc.name}</TabLink>
        <TabLink tab="props">See all {doc.props.length} props</TabLink>
      </div>
    </div>
  );
}
