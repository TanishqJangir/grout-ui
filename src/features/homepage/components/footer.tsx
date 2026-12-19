import Link from "next/link";
import { Logo } from "@/components/ui/icons";
import { siteConfig } from "@/lib/site";
import { frame } from "./section";

export function Footer({ version }: { version: string }) {
  return (
    <footer className="border-t border-border">
      <div className={`${frame} flex flex-col gap-6 px-5 py-10 sm:flex-row sm:items-center sm:px-10`}>
        <div className="flex items-center gap-2.5">
          <Logo className="size-4" />
          <span className="text-sm font-semibold tracking-tight">Grout UI</span>
          <span className="font-mono text-[11px] text-muted-foreground">v{version}</span>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-muted-foreground sm:ml-auto">
          <Link href="/component" className="transition-colors hover:text-foreground">
            Components
          </Link>
          <Link href="/landing-page" className="transition-colors hover:text-foreground">
            Landing pages
          </Link>
          <Link href="/#get-started" className="transition-colors hover:text-foreground">
            Get started
          </Link>
          <a
            href={siteConfig.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors hover:text-foreground"
          >
            GitHub
          </a>
          <a href="#top" className="transition-colors hover:text-foreground">
            Back to top
          </a>
        </nav>
      </div>
    </footer>
  );
}
