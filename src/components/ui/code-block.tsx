import { useId } from "react";
import { CopyButton } from "./copy-button";
import { highlight } from "@/lib/highlight";

// Every block has the same header: language icon, label or file path, then
// Expand (long code only) and Copy. Expand is pure CSS, so this stays a server component.
export function CodeBlock({
  code,
  title,
  collapsible,
}: {
  code: string;
  title: string;
  collapsible?: boolean;
}) {
  const id = useId();
  const lines = code.trimEnd().split("\n");
  const collapse = collapsible && lines.length > 12;

  return (
    <figure className="group/code relative overflow-hidden rounded-xl bg-surface ring-1 ring-border ring-inset text-[12.5px]">
      <figcaption className="flex h-11 items-center gap-2 border-b border-border pr-2 pl-4 font-mono text-xs text-muted-foreground">
          {title.endsWith(".css") ? <CssIcon /> : <TypeScriptIcon />}
          {/* Truncates from the start, so a long path still shows its file name. */}
          <span className="min-w-0 flex-1 truncate text-left [direction:rtl]" title={title}>
            <bdi dir="ltr">{title}</bdi>
          </span>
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
      <pre
        tabIndex={0}
        aria-label={title}
        className={`py-3 font-mono leading-5 text-[#24292e] focus-visible:outline-none dark:text-[#e1e4e8] ${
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

function CssIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-label="CSS" role="img" className="size-3.5 shrink-0">
      <rect width="16" height="16" rx="3" fill="#663399" />
      <path d="M6.2 4 5 12M11 4 9.8 12M4 6.5h8M3.6 9.5h8" stroke="#fff" strokeWidth="1.2" />
    </svg>
  );
}

function TypeScriptIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-label="TypeScript" role="img" className="size-3.5 shrink-0">
      <rect width="16" height="16" rx="3" fill="#3178c6" />
      <path
        fill="#fff"
        d="M9.2 8.1h-1.7V13H6.2V8.1H4.5V7h4.7v1.1Zm.4 4.5v-1.3c.5.4 1.1.6 1.7.6.6 0 .9-.2.9-.6 0-.3-.3-.5-.9-.8-1.1-.4-1.6-1-1.6-1.8 0-.5.2-1 .6-1.3.4-.3 1-.5 1.6-.5.5 0 1 .1 1.4.2v1.2c-.4-.3-.9-.4-1.4-.4-.5 0-.8.2-.8.5 0 .3.3.5.9.8 1.2.4 1.7 1 1.7 1.8 0 1.2-.8 1.8-2.4 1.8-.6 0-1.2-.1-1.7-.3Z"
      />
    </svg>
  );
}
