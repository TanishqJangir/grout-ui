import { notFound } from "next/navigation";
import { componentHref, getComponentDoc, groupOf, kindOf, library, type ComponentDoc, type LibraryKind } from "@/registry";
import { documentedProps, readComponentSources } from "@/features/component-library/lib/component-source";
import { Installation } from "./documentation/installation";
import { Overview } from "./documentation/overview";
import { PropsTable } from "./documentation/props-table";
import { Usage } from "./documentation/usage";
import { Workspace } from "./workspace";

export async function ComponentDocView({
  params,
  kind = "component",
}: {
  params: Promise<{ slug: string }>;
  kind?: LibraryKind;
}) {
  const { slug } = await params;
  const doc = getComponentDoc(slug);
  // Each doc is only served under its own library: a section under /section, and so on.
  if (!doc || kindOf(doc) !== kind) notFound();

  const sources = readComponentSources(doc);
  const list = library(kind).items;
  const index = list.indexOf(doc);
  const link = (other?: ComponentDoc) => other && { name: other.name, href: componentHref(other) };

  return (
    <Workspace
      doc={{
        slug: doc.slug,
        name: doc.name,
        category: { name: doc.category, href: groupOf(doc).href },
        description: doc.description,
        hint: doc.hint,
        isNew: doc.isNew,
        ownColours: doc.ownColours,
      }}
      previous={link(list[index - 1])}
      next={link(list[index + 1])}
      sections={{
        overview: <Overview doc={doc} />,
        install: <Installation doc={doc} sources={sources} />,
        usage: <Usage doc={doc} />,
        props: <PropsTable name={doc.name} props={documentedProps(doc, sources)} />,
      }}
    />
  );
}
