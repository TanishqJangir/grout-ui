import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { notFound } from "next/navigation";
import { CodeBlock } from "../code-block";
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
    ["Dependencies", "None"],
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
        <TabLink tab="api">See all {doc.props.length} props</TabLink>
      </div>
    </div>
  );
}

function Install({ doc, sources }: { doc: ComponentDoc; sources: { file: string; code: string }[] }) {
  const steps: { title: string; body: ReactNode }[] = [
    {
      title: "Check the requirements",
      body: <p className="text-muted-foreground">{doc.requirements}</p>,
    },
    ...sources.map(({ file, code }) => ({
      title: `Create components/ui/${file}`,
      body: <CodeBlock title={file} code={code} collapsible />,
    })),
    {
      title: "Import it, matching the path to your project",
      body: <CodeBlock title="demo.tsx" code={doc.demo} />,
    },
  ];
  return (
    <div className="text-[13.5px]/6">
      <div className="mb-6 rounded-lg border border-border bg-surface px-3.5 py-3 text-[13px] text-muted-foreground">
        <span className="font-medium text-foreground">Manual installation.</span> Copy the
        source into your project; there is no CLI yet.
      </div>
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
            <h3 className="mb-3 text-[13px] leading-6 font-medium">{step.title}</h3>
            {step.body}
          </li>
        ))}
      </ol>
    </div>
  );
}

function Usage({ doc }: { doc: ComponentDoc }) {
  return (
    <div className="space-y-8 text-[13.5px]/6">
      <section>
        <Heading>Basic usage</Heading>
        <p className="mb-4 text-pretty text-muted-foreground">{doc.usageNote}</p>
        <CodeBlock code={doc.usage} />
      </section>
      <section>
        <Heading>Full example</Heading>
        <CodeBlock title="demo.tsx" code={doc.demo} />
      </section>
    </div>
  );
}

function Api({ doc }: { doc: ComponentDoc }) {
  return (
    <div>
      <Heading>Props</Heading>
      <ul className="divide-y divide-border border-y border-border">
        {doc.props.map((prop) => (
          <li key={prop.name} className="py-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <code className="font-mono text-[13px] font-medium">{prop.name}</code>
              {prop.fallback === "required" && (
                <span className="rounded bg-amber-500/10 px-1.5 py-px text-[10.5px] font-medium text-amber-700 dark:text-amber-400">
                  required
                </span>
              )}
            </div>
            <p className="mt-1.5 text-[13px]/5.5 text-pretty text-muted-foreground">{prop.about}</p>
            <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11.5px]">
              <div className="flex gap-1.5">
                <dt className="text-muted-foreground">type</dt>
                <dd className="text-[#005cc5] dark:text-[#79b8ff]">{prop.type}</dd>
              </div>
              {prop.fallback !== "required" && (
                <div className="flex gap-1.5">
                  <dt className="text-muted-foreground">default</dt>
                  <dd className="text-[#032f62] dark:text-[#9ecbff]">{prop.fallback}</dd>
                </div>
              )}
            </dl>
          </li>
        ))}
      </ul>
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
        api: <Api doc={doc} />,
      }}
    />
  );
}
