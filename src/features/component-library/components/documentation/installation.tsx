import type { ReactNode } from "react";
import { Code, FileIcon } from "@/components/ui/code-block";
import { CopyButton } from "@/components/ui/copy-button";
import { Icon } from "@/components/ui/icons";
import type { ComponentDoc } from "@/registry";
import type { ComponentSource } from "@/features/component-library/lib/component-source";
import { InstallCommand } from "./install-command";

const path = "font-mono text-[13px] break-all text-foreground";
const nameOf = (file: string) => file.slice(file.lastIndexOf("/") + 1);
const folderOf = (file: string) => file.slice(0, file.lastIndexOf("/") + 1);

// One line per file: its name opens the code, and Copy works without opening it.
function FileRow({ file, code, open }: ComponentSource & { open: boolean }) {
  return (
    <li className="relative">
      <details open={open} className="group">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2.5 rounded-md py-2 pr-20 focus-visible:outline-2 focus-visible:outline-foreground/40 [&::-webkit-details-marker]:hidden">
          <Icon
            name="chevronRight"
            className="size-3.5 text-muted-foreground transition-[rotate] duration-200 group-open:rotate-90"
          />
          <FileIcon file={file} />
          <span className="min-w-0 font-mono text-[13px]/5 break-words">{nameOf(file)}</span>
        </summary>
        <div className="pb-3">
          <Code code={code} title={file} />
        </div>
      </details>
      <CopyButton text={code} label={`Copy ${file}`} className="absolute top-1.5 right-0" />
    </li>
  );
}

// Each picture is its own download.
function Pictures({ files }: { files: string[] }) {
  return [...new Set(files.map(folderOf))].map((folder) => (
    <div key={folder} className="mt-4">
      <p className={path}>public/{folder}</p>
      <ul className="mt-2 grid grid-cols-5 gap-2">
        {files.filter((file) => folderOf(file) === folder).map((file) => (
          <li key={file}>
            <a
              href={`/${file}`}
              download
              title={nameOf(file)}
              aria-label={`Download ${nameOf(file)}`}
              className="flex aspect-square items-center justify-center overflow-hidden rounded-md bg-surface transition-opacity duration-150 hover:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
            >
              {/\.(webp|png|jpe?g|svg|avif|gif)$/.test(file) ? (
                // eslint-disable-next-line @next/next/no-img-element -- the raw file is what gets downloaded
                <img src={`/${file}`} alt="" loading="lazy" className="size-full object-cover" />
              ) : (
                <span className="p-1 text-center font-mono text-[11px]/4 break-all text-muted-foreground">{nameOf(file)}</span>
              )}
            </a>
          </li>
        ))}
      </ul>
    </div>
  ));
}

export function Installation({
  doc,
  sources,
  assets,
}: {
  doc: ComponentDoc;
  sources: ComponentSource[];
  assets: string[];
}) {
  const folders = [...new Set(sources.map(({ file }) => folderOf(file)))];
  const steps: { title: string; body: ReactNode }[] = [
    ...(doc.dependencies.length
      ? [{ title: "Install the packages", body: <InstallCommand packages={doc.dependencies} /> }]
      : []),
    {
      title: sources.length > 1 ? `Copy these ${sources.length} files into your project` : "Copy this file into your project",
      body: folders.map((folder) => (
        <div key={folder} className="mb-4 last:mb-0">
          <p className="text-muted-foreground">
            Save {sources.length > 1 ? "them" : "it"} in <code className={path}>components/ui/{folder}</code>
          </p>
          <ul className="mt-2 divide-y divide-border">
            {sources.filter(({ file }) => folderOf(file) === folder).map((source) => (
              <FileRow key={source.file} {...source} open={sources.length === 1} />
            ))}
          </ul>
        </div>
      )),
    },
    ...(assets.length
      ? [
          {
            title: "Add the pictures",
            body: (
              <>
                <p className="text-pretty text-muted-foreground">
                  Click a picture to download it, and save it in the folder shown above it.
                </p>
                <Pictures files={assets} />
              </>
            ),
          },
        ]
      : []),
    {
      title: "Check the import paths",
      body: (
        <p className="text-pretty text-muted-foreground">
          The examples import from <code className={path}>@/components/ui</code>. Change it if your folder is somewhere else.
        </p>
      ),
    },
  ];
  return (
    <div className="text-sm/6">
      <p className="text-pretty text-muted-foreground">{doc.requirements}</p>
      <ol className="mt-8 space-y-9">
        {steps.map((step, index) => (
          <li key={step.title}>
            <h3 className="mb-2 flex gap-2.5 text-[15px] font-medium tracking-[-0.01em]">
              <span aria-hidden className="text-muted-foreground tabular-nums">{index + 1}</span>
              {step.title}
            </h3>
            {step.body}
          </li>
        ))}
      </ol>
      <p className="mt-10 text-[13px] text-muted-foreground">Installing with a single command is coming soon.</p>
    </div>
  );
}
