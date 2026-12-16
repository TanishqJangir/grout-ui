import { notFound } from "next/navigation";
import { componentHref, getComponentDoc, registry, type ComponentDoc } from "@/registry";
import { documentedProps, readComponentSources } from "@/features/component-library/lib/component-source";
import { Installation } from "./documentation/installation";
import { Overview } from "./documentation/overview";
import { PropsTable } from "./documentation/props-table";
import { Usage } from "./documentation/usage";
import { Workspace } from "./workspace";

export async function ComponentDocView({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const doc = getComponentDoc(slug);
  if (!doc) notFound();

  const sources = readComponentSources(doc);
  const index = registry.indexOf(doc);
  const link = (other?: ComponentDoc) => other && { name: other.name, href: componentHref(other) };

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
      previous={link(registry[index - 1])}
      next={link(registry[index + 1])}
      sections={{
        overview: <Overview doc={doc} />,
        install: <Installation doc={doc} sources={sources} />,
        usage: <Usage doc={doc} />,
        props: <PropsTable name={doc.name} props={documentedProps(doc, sources)} />,
      }}
    />
  );
}
