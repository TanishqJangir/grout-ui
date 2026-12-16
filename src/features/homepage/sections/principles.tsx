import { registry } from "@/registry";
import { Eyebrow } from "@/features/homepage/components/section";

export function Principles() {
  const extras = [...new Set(registry.flatMap((doc) => doc.dependencies))];
  const principles = [
    {
      title: "The source is the package",
      body: "Each component is a plain .tsx file you copy into your project. Read it, change it, delete half of it. Nothing to update around.",
      tag: "src/components/ui/*.tsx",
    },
    extras.length === 0
      ? {
          title: "Nothing else to install",
          body: "Every component runs on React and Tailwind CSS v4 alone. No animation library, no canvas library, no theme provider.",
          tag: "dependencies: []",
        }
      : {
          title: "Few dependencies",
          body: `Beyond React and Tailwind CSS v4, the library uses ${extras.join(", ")}.`,
          tag: `dependencies: ${extras.length}`,
        },
    {
      title: "Follows your theme",
      body: "Light and dark come from the page: a data-theme attribute on <html>, or the system setting when there is none.",
      tag: 'data-theme="dark"',
    },
    {
      title: "Docs that cannot drift",
      body: "Prop names, types, defaults and required flags in the API reference are read from the component source itself.",
      tag: "props ← source",
    },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12">
      <div className="reveal px-5 py-14 sm:px-10 sm:py-20 lg:col-span-5 lg:border-r lg:border-border">
        <div className="lg:sticky lg:top-24">
          <Eyebrow index="03">Principles</Eyebrow>
          <h2 className="mt-5 text-4xl leading-[1.02] font-semibold tracking-[-0.035em] text-balance sm:text-5xl">
            Copy the file.
            <br />
            <span className="text-muted-foreground">Keep the control.</span>
          </h2>
          <p className="mt-5 max-w-sm text-[15px]/7 text-pretty text-muted-foreground">
            Grout UI is not a dependency you wait on. It is a set of components
            you take, read and bend to your design.
          </p>
        </div>
      </div>
      <ol className="lg:col-span-7">
        {principles.map((p, i) => (
          <li
            key={p.title}
            className="reveal group grid gap-x-6 gap-y-2 border-t border-border px-5 py-8 first:border-t-0 max-lg:first:border-t sm:grid-cols-[3rem_1fr] sm:px-10 sm:py-10"
          >
            <span className="font-mono text-sm text-muted-foreground transition-colors group-hover:text-brand">
              {String(i + 1).padStart(2, "0")}
            </span>
            <div>
              <h3 className="text-xl font-semibold tracking-tight">{p.title}</h3>
              <p className="mt-2 max-w-lg text-[14.5px]/6.5 text-pretty text-muted-foreground">{p.body}</p>
              <code className="mt-4 inline-block rounded-md border border-border bg-surface px-2 py-1 font-mono text-[11.5px] text-muted-foreground">
                {p.tag}
              </code>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
