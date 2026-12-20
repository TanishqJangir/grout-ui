import { notFound } from "next/navigation";
import { componentHref, getComponentDoc, groupOf, library, type ComponentDoc, type LibraryKind } from "@/registry";
import { documentedProps, readAssets, readComponentSources } from "@/features/component-library/lib/component-source";
import { Installation } from "./documentation/installation";
import { Overview } from "./documentation/overview";
import { PropsTable } from "./documentation/props-table";
import { Usage } from "./documentation/usage";
import { Workspace } from "./workspace";

export async function ComponentDocView({
  params,
  kind = "component",
}: {
  params: Promise<{ category: string; slug: string }>;
  kind?: LibraryKind;
}) {
  const { category, slug } = await params;
  const lib = library(kind);
  const doc = getComponentDoc(`${lib.href}/${category}/${slug}`);
  if (!doc) notFound();

  const sources = readComponentSources(doc);
  const list = lib.items;
  const index = list.indexOf(doc);
  const link = (other?: ComponentDoc) => other && { name: other.name, href: componentHref(other) };

  return (
    <Workspace
      doc={{
        href: componentHref(doc),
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
        install: <Installation doc={doc} sources={sources} assets={readAssets(doc)} />,
        usage: <Usage doc={doc} />,
        props: <PropsTable name={doc.name} props={documentedProps(doc, sources)} />,
      }}
    />
  );
}
