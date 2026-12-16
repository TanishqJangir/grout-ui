import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { notFound } from "next/navigation";
import { CodeBlock } from "../code-block";
import { InstallCommand } from "../install-command";
import { InstallTabs } from "../install-tabs";
import { readProps, type PropInfo } from "../read-props";
import { docs, getDoc, hrefOf, type ComponentDoc } from "../data";
import { TabLink, Workspace, WorkspaceSkeleton } from "../workspace";

export function generateStaticParams() {
  return docs.map((doc) => ({ slug: doc.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/component/[slug]">): Promise<Metadata> {
  const doc = getDoc((await params).slug);
  if (!doc) return {};
  return { title: `${doc.name} - Grout UI`, description: doc.description };
}

function Heading({ children }: { children: ReactNode }) {
  return <h3 className="mb-3 text-[13px] font-medium">{children}</h3>;
}

function Overview({ doc }: { doc: ComponentDoc }) {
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

function Install({ doc, sources }: { doc: ComponentDoc; sources: { file: string; code: string }[] }) {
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

function Usage({ doc }: { doc: ComponentDoc }) {
  return (
    <div className="text-[13.5px]/6">
      <Heading>Usage</Heading>
      <p className="mb-4 text-pretty text-muted-foreground">{doc.usage.intro}</p>
      <div className="space-y-3">
        <CodeBlock title="Import" code={doc.usage.imports} />
        <CodeBlock title="Example" code={doc.usage.example} collapsible />
      </div>
    </div>
  );
}

type DocProp = PropInfo & { about: string };

// Types and defaults come from the source; only descriptions come from data.ts.
// A prop without a description, or a description without a prop, fails the build.
function documentedProps(doc: ComponentDoc, sources: { code: string }[]): DocProp[] {
  const source = sources.find(({ code }) => code.includes(`function ${doc.component}(`));
  if (!source) throw new Error(`${doc.slug}: no file defines ${doc.component}`);
  const props = readProps(source.code, doc.component);
  const about = new Map(doc.props.map((prop) => [prop.name, prop.about]));
  const missing = props.filter((prop) => !about.has(prop.name)).map((prop) => prop.name);
  const stale = doc.props.filter((prop) => !props.some((p) => p.name === prop.name)).map((prop) => prop.name);
  if (missing.length || stale.length)
    throw new Error(`${doc.slug} props out of sync. Undocumented: ${missing.join(", ") || "none"}. Not in source: ${stale.join(", ") || "none"}.`);
  return props.map((prop) => ({ ...prop, about: about.get(prop.name)! }));
}

function Props({ name, props }: { name: string; props: DocProp[] }) {
  return (
    <div>
      <Heading>Props</Heading>
      <p className="mb-4 text-[13px] text-muted-foreground">{name} props</p>
      <div className="overflow-hidden rounded-lg border border-border">
        <table className="w-full table-fixed border-collapse text-left">
          <colgroup>
            <col className="w-[33%]" />
            <col className="w-[37%]" />
            <col />
          </colgroup>
          <thead className="bg-surface">
            <tr className="text-xs text-muted-foreground">
              <th scope="col" className="py-2 pr-3 pl-3.5 font-medium">Prop</th>
              <th scope="col" className="py-2 pr-3 font-medium">Type</th>
              <th scope="col" className="py-2 pr-3.5 font-medium">Default</th>
            </tr>
          </thead>
          {props.map((prop) => (
            <tbody key={prop.name} className="border-t border-border align-top">
              <tr>
                <th scope="row" className="pt-3 pr-3 pl-3.5 font-mono text-[12.5px] leading-5 font-medium break-words">
                  {prop.name}
                </th>
                <td className="pt-3 pr-3 font-mono text-[12px] leading-5 break-words text-[#005cc5] dark:text-[#79b8ff]">
                  {/* Union members stay whole; lines break only before a pipe. */}
                  {prop.type.split(" | ").map((part, i) => (
                    <span key={i} className="whitespace-nowrap">
                      {i > 0 && " "}
                      {i > 0 && <span className="text-muted-foreground">| </span>}
                      {part}
                    </span>
                  ))}
                </td>
                <td className="pt-3 pr-3.5 leading-5 break-words">
                  {prop.required ? (
                    <span className="inline-flex rounded-full bg-amber-500/10 px-1.5 text-[10.5px] leading-[18px] font-medium text-amber-700 ring-1 ring-amber-600/20 ring-inset dark:text-amber-400">
                      Required
                    </span>
                  ) : prop.fallback === undefined ? (
                    <span aria-label="No default" className="text-muted-foreground">—</span>
                  ) : (
                    <code className="rounded border border-border bg-surface px-1 py-px font-mono text-[11.5px] [box-decoration-break:clone] text-[#032f62] dark:text-[#9ecbff]">
                      {prop.fallback}
                    </code>
                  )}
                </td>
              </tr>
              <tr>
                <td colSpan={3} className="px-3.5 pt-1.5 pb-3.5 text-[13px]/5.5 text-pretty text-muted-foreground">
                  {prop.about}
                </td>
              </tr>
            </tbody>
          ))}
        </table>
      </div>
    </div>
  );
}

export default function ComponentDocPage({
  params,
}: PageProps<"/component/[slug]">) {
  // The param is read inside Suspense so every doc shares one prefetched shell.
  return (
    <Suspense fallback={<WorkspaceSkeleton />}>
      <ComponentDoc params={params} />
    </Suspense>
  );
}

async function ComponentDoc({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const doc = getDoc(slug);
  if (!doc) notFound();

  // Read from disk so the code shown is always the code that runs.
  const sources = doc.files.map((file) => ({
    file,
    code: readFileSync(join(process.cwd(), "src/components/ui", file), "utf8"),
  }));
  const index = docs.indexOf(doc);
  const link = (other?: ComponentDoc) => other && { name: other.name, href: hrefOf(other) };

  return (
    <Workspace
      doc={{
        slug: doc.slug,
        name: doc.name,
        category: doc.category,
        description: doc.description,
        hint: doc.hint,
        isNew: doc.isNew,
      }}
      previous={link(docs[index - 1])}
      next={link(docs[index + 1])}
      sections={{
        overview: <Overview doc={doc} />,
        install: <Install doc={doc} sources={sources} />,
        usage: <Usage doc={doc} />,
        props: <Props name={doc.name} props={documentedProps(doc, sources)} />,
      }}
    />
  );
}
