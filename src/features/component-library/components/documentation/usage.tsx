import { CodeBlock } from "@/components/ui/code-block";
import type { ComponentDoc } from "@/registry";

export function Usage({ doc }: { doc: ComponentDoc }) {
  return (
    <div className="text-sm/6">
      <p className="mb-6 text-pretty text-muted-foreground">{doc.usage.intro}</p>
      <div className="space-y-7">
        <CodeBlock title="Import" code={doc.usage.imports} />
        <CodeBlock title="Example" code={doc.usage.example} />
      </div>
    </div>
  );
}
