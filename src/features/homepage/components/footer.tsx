import { siteConfig } from "@/lib/site";
import { frame } from "./section";

export function Footer({ version }: { version: string }) {
  return (
    <footer className={`${frame} pt-24 sm:pt-32`}>
      <div className="flex justify-between px-1 pb-8 text-sm text-muted-foreground">
        <p>Grout UI v{version}</p>
        <a
          href={siteConfig.repoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="transition-colors hover:text-foreground"
        >
          GitHub
        </a>
      </div>
    </footer>
  );
}
