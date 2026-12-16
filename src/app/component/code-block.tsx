import { useId } from "react";
import { CopyButton } from "./copy-button";
import { highlight } from "./highlight";

// With a title the block gets a file header. `collapsible` cuts long code
// short behind an Expand toggle; it is pure CSS, so this stays a server component.
export function CodeBlock({
  code,
  title,
  collapsible,
}: {
  code: string;
  title?: string;
  collapsible?: boolean;
}) {
  const id = useId();
  const lines = code.trimEnd().split("\n");
  const collapse = collapsible && lines.length > 12;

  return (
    <figure className="group/code relative overflow-hidden rounded-lg border border-border bg-surface text-[12.5px]">
      {title ? (
        <figcaption className="flex h-9 items-center gap-2 border-b border-border pr-1 pl-3 font-mono text-xs text-muted-foreground">
          <span className="min-w-0 flex-1 truncate">{title}</span>
          {collapse && (
            <label className="flex h-7 cursor-pointer items-center rounded-md px-2 font-sans font-medium hover:bg-accent hover:text-foreground has-focus-visible:outline-2">
              <input id={id} type="checkbox" className="sr-only" />
              <span className="group-has-checked/code:hidden">Expand</span>
              <span className="hidden group-has-checked/code:inline">
                Collapse
              </span>
            </label>
          )}
          <CopyButton text={code} />
        </figcaption>
      ) : (
        <div className="absolute top-1.5 right-1.5 z-10 rounded-md bg-surface">
          <CopyButton text={code} />
        </div>
      )}
      <pre
        tabIndex={0}
        aria-label={title ?? "Code"}
        className={`py-3 font-mono leading-5 text-[#24292e] [scrollbar-width:thin] focus-visible:outline-none dark:text-[#e1e4e8] ${
          collapse
            ? "max-h-64 overflow-hidden group-has-checked/code:max-h-none group-has-checked/code:overflow-x-auto"
            : "overflow-x-auto"
        }`}
      >
        <code className="block w-max min-w-full [counter-reset:line]">
          {lines.map((line, index) => (
            <span
              key={index}
              className="block min-h-5 pr-4 [counter-increment:line] before:sticky before:left-0 before:inline-block before:w-10 before:bg-surface before:pr-4 before:text-right before:text-muted-foreground/50 before:content-[counter(line)]"
            >
              {highlight(line).map((token, i) => (
                <span key={i} className={token.color}>
                  {token.text}
                </span>
              ))}
            </span>
          ))}
        </code>
      </pre>
      {collapse && (
        <label
          htmlFor={id}
          className="absolute inset-x-0 bottom-0 flex h-20 cursor-pointer items-end justify-center bg-linear-to-b from-transparent to-surface pb-3 text-xs font-medium text-muted-foreground hover:text-foreground group-has-checked/code:hidden"
        >
          Show all {lines.length} lines
        </label>
      )}
    </figure>
  );
}
