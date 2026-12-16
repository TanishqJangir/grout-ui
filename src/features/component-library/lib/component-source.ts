import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ComponentDoc } from "@/registry";
import { readProps, type PropInfo } from "./read-props";

export type ComponentSource = { file: string; code: string };

// Read from disk so the code shown is always the code that runs.
export function readComponentSources(doc: ComponentDoc): ComponentSource[] {
  return doc.files.map((file) => ({
    file,
    code: readFileSync(join(process.cwd(), "src/registry/ui", file), "utf8"),
  }));
}

export type DocProp = PropInfo & { about: string };

// Types and defaults come from the source; only descriptions come from the registry.
// A prop without a description, or a description without a prop, fails the build.
export function documentedProps(doc: ComponentDoc, sources: ComponentSource[]): DocProp[] {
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
