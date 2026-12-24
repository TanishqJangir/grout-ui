import { CollapsibleCode } from "./collapsible-code";
import { CopyButton } from "./copy-button";
import { highlight } from "@/lib/highlight";

// Highlighted code with line numbers. Code too long for the collapsed box can be expanded.
export function Code({ code, title }: { code: string; title: string }) {
  const lines = code.trimEnd().split("\n");
  const pre = (
    <pre
      tabIndex={0}
      aria-label={title}
      className="overflow-auto rounded-lg bg-surface py-3 font-mono text-[12.5px] leading-5 text-[#24292e] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground/40 dark:text-[#e1e4e8]"
    >
      <code className="block w-max min-w-full [counter-reset:line]">
        {lines.map((line, index) => (
          <span
            key={index}
            className="block min-h-5 pr-4 [counter-increment:line] before:sticky before:left-0 before:inline-block before:w-12 before:bg-surface before:pr-4 before:text-right before:text-muted-foreground/50 before:content-[counter(line)]"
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
  );
  return lines.length > 15 ? <CollapsibleCode>{pre}</CollapsibleCode> : pre;
}

// Code with its label and a copy button above it.
export function CodeBlock({ code, title }: { code: string; title: string }) {
  return (
    <figure>
      <figcaption className="flex items-center justify-between gap-3 pb-1.5 text-sm font-medium">
        {title}
        <CopyButton text={code} label={`Copy ${title.toLowerCase()}`} />
      </figcaption>
      <Code code={code} title={title} />
    </figure>
  );
}

export function FileIcon({ file }: { file: string }) {
  return file.endsWith(".css") ? <CssIcon /> : <TypeScriptIcon />;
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
