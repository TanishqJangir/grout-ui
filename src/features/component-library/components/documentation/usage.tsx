import { CodeBlock } from "@/components/ui/code-block";
import type { ComponentDoc } from "@/registry";
import { Heading } from "./heading";

export function Usage({ doc }: { doc: ComponentDoc }) {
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
