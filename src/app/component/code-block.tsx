import { useId } from "react";
import { CopyButton } from "./copy-button";
import { highlight } from "./highlight";

const fade =
  "absolute inset-x-0 bottom-0 flex cursor-pointer items-center justify-center bg-linear-to-b to-surface text-sm font-medium group-has-checked/code:hidden has-focus-visible:outline-2";

// With a title the block gets a file header. `collapsed` cuts long code short:
// "file" adds Expand and Collapse, "preview" adds a View Code button.
export function CodeBlock({
  code,
  title,
  collapsed,
  className = "rounded-[18px]",
}: {
  code: string;
  title?: string;
  collapsed?: "file" | "preview";
  className?: string;
}) {
  const id = useId();
  const height = {
    file: "max-h-[211px] overflow-hidden group-has-checked/code:max-h-none group-has-checked/code:overflow-x-auto",
    preview:
      "max-h-[107px] overflow-hidden group-has-checked/code:max-h-none group-has-checked/code:overflow-x-auto",
    none: "overflow-x-auto",
  }[collapsed ?? "none"];

  return (
    <figure
      className={`group/code relative overflow-hidden bg-surface text-sm ${className}`}
    >
      {title && (
        <figcaption className="flex h-[45px] items-center gap-2 border-b border-border pr-2 pl-4 font-mono text-foreground dark:text-muted-foreground">
          <span
            aria-hidden
            className="flex size-4 shrink-0 items-end justify-end bg-current"
          >
            <span className="pr-px font-sans text-[9px] leading-none font-bold text-surface">
              TS
            </span>
          </span>
          <span className="min-w-0 flex-1 truncate">{title}</span>
          {collapsed === "file" && (
            <>
              <label className="flex h-7 cursor-pointer items-center rounded-lg px-2 font-sans font-medium text-muted-foreground hover:bg-muted hover:text-foreground has-focus-visible:outline-2">
                <input
                  id={id}
                  type="checkbox"
                  aria-label="Show all code"
                  className="sr-only"
                />
                <span className="group-has-checked/code:hidden">Expand</span>
                <span className="hidden group-has-checked/code:inline">
                  Collapse
                </span>
              </label>
              <span className="h-4 w-px bg-border" />
            </>
          )}
          <CopyButton text={code} />
        </figcaption>
      )}
      {!title && (
        <div className="absolute top-2.5 right-2 z-10 rounded-lg bg-surface">
          <CopyButton text={code} />
        </div>
      )}
      <pre
        tabIndex={0}
        className={`py-3.5 font-mono leading-[24.5px] text-[#24292e] [scrollbar-width:thin] dark:text-[#e1e4e8] ${height}`}
      >
        <code className="block w-max min-w-full [counter-reset:line]">
          {code
            .trimEnd()
            .split("\n")
            .map((line, index) => (
              <span
                key={index}
                className="block min-h-[26.5px] py-px pr-4 [counter-increment:line] before:sticky before:left-0 before:inline-block before:w-16 before:bg-surface before:pr-6 before:text-right before:text-muted-foreground before:content-[counter(line)]"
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
      {collapsed === "file" && (
        <label htmlFor={id} className={`h-20 from-surface/70 text-muted-foreground ${fade}`}>
          Expand
        </label>
      )}
      {collapsed === "preview" && (
        <label className={`h-full from-transparent ${fade}`}>
          <input type="checkbox" className="sr-only" />
          <span className="flex h-8 items-center rounded-[10px] border border-border bg-background px-3 hover:bg-muted">
            View Code
          </span>
        </label>
      )}
    </figure>
  );
}
