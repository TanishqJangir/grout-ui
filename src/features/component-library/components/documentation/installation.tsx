import type { ReactNode } from "react";
import { CodeBlock } from "@/components/ui/code-block";
import type { ComponentDoc } from "@/registry";
import type { ComponentSource } from "@/features/component-library/lib/component-source";
import { InstallCommand } from "./install-command";
import { InstallTabs } from "./install-tabs";

const path = "font-mono text-[12.5px] break-all text-foreground";
const link = "underline-offset-4 hover:underline focus-visible:underline";

// Paths drawn as folders with their files inside. `linkOf` says where a file's name leads.
function FileTree({ root, files, linkOf }: { root: string; files: string[]; linkOf: (file: string) => ReactNode }) {
  const folderOf = (file: string) => file.slice(0, file.lastIndexOf("/") + 1);
  const folders = [...new Set(files.map(folderOf))];
  return (
    <div className="space-y-2 rounded-lg border border-border bg-surface px-3.5 py-3 font-mono text-[12.5px] leading-6">
      {folders.map((folder) => (
        <div key={folder}>
          <p className="break-all text-muted-foreground">{root + folder}</p>
          <ul className="ml-1.5 border-l border-border pl-3.5">
            {files.filter((file) => folderOf(file) === folder).map((file) => (
              <li key={file}>{linkOf(file)}</li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

const nameOf = (file: string) => file.slice(file.lastIndexOf("/") + 1);

export function Installation({
  doc,
  sources,
  assets,
}: {
  doc: ComponentDoc;
  sources: ComponentSource[];
  assets: string[];
}) {
  const many = sources.length > 1;
  const steps: { title: string; body: ReactNode }[] = [
    {
      title: "Check the requirements.",
      body: <p className="text-muted-foreground">{doc.requirements}</p>,
    },
    ...(doc.dependencies.length
      ? [
          {
            title: "Install the following dependencies.",
            body: <InstallCommand packages={doc.dependencies} />,
          },
        ]
      : []),
    {
      title: many ? `Create these ${sources.length} files.` : "Create this file.",
      body: (
        <div className="space-y-6">
          <div className="space-y-3">
            <p className="text-muted-foreground">
              {many ? "Each one has its own code below, under its name. " : ""}If your project has a{" "}
              <code className={path}>src</code> folder, <code className={path}>components</code> goes inside it.
            </p>
            {many && (
              <FileTree
                root="components/ui/"
                files={sources.map(({ file }) => file)}
                linkOf={(file) => (
                  <a href={`#file-${file}`} className={link}>
                    {nameOf(file)}
                  </a>
                )}
              />
            )}
          </div>
          {sources.map(({ file, code }, i) => (
            <div key={file} id={`file-${file}`} className="scroll-mt-4 space-y-2">
              <p className="text-muted-foreground">
                {many && `File ${i + 1} of ${sources.length}: `}
                <code className={path}>components/ui/{file}</code>
              </p>
              <CodeBlock title={nameOf(file)} code={code} collapsible />
            </div>
          ))}
        </div>
      ),
    },
    ...(assets.length
      ? [
          {
            title: "Add the pictures.",
            body: (
              <div className="space-y-3">
                <p className="text-muted-foreground">
                  The code loads these {assets.length} pictures. Click one to download it, and save it in the folder
                  shown above it.
                </p>
                <FileTree
                  root="public/"
                  files={assets}
                  linkOf={(file) => (
                    <a href={`/${file}`} download className={link}>
                      {nameOf(file)}
                    </a>
                  )}
                />
              </div>
            ),
          },
        ]
      : []),
    {
      title: "Update the import paths to match your project setup.",
      body: (
        <p className="text-muted-foreground">
          The examples import from <code className="font-mono text-[12.5px] text-foreground">@/components/ui</code>.
        </p>
      ),
    },
  ];
  return (
    <InstallTabs
      name={doc.name}
      manual={
        <ol>
          {steps.map((step, index) => (
            <li
              key={step.title}
              className="relative pb-8 pl-9 before:absolute before:top-7 before:bottom-2 before:left-[11px] before:w-px before:bg-border last:pb-0 last:before:hidden"
            >
              <span
                aria-hidden
                className="absolute top-0 left-0 flex size-6 items-center justify-center rounded-full border border-border bg-background text-[11px] font-medium tabular-nums"
              >
                {index + 1}
              </span>
              <h4 className="mb-3 text-[13px] leading-6 font-medium">{step.title}</h4>
              {step.body}
            </li>
          ))}
        </ol>
      }
    />
  );
}
