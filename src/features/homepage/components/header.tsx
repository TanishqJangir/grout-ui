import Link from "next/link";
import { Logo } from "@/components/ui/icons";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { siteConfig } from "@/lib/site";
import { Arrow } from "./buttons";

const navLink =
  "flex h-8 items-center gap-2 rounded-md px-2.5 text-[13px] text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground focus-visible:outline-2 focus-visible:outline-foreground/40";

export function Header({ version }: { version: string }) {
  return (
    <header className="header-edge sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-md supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-14 w-full max-w-[1240px] items-center gap-2 px-4 sm:px-6">
        <Link
          href="/"
          aria-label="Grout UI home"
          className="flex items-center gap-2.5 rounded-md text-[15px] font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          <Logo />
          <span className="whitespace-nowrap max-[360px]:sr-only">Grout UI</span>
        </Link>
        <span className="rounded-full border border-border px-1.5 py-px font-mono text-[10px] text-muted-foreground">
          v{version}
        </span>

        <nav aria-label="Main" className="ml-4 hidden items-center gap-0.5 md:flex">
          <Link href="/component" className={navLink}>
            Components
          </Link>
          <Link href="/section" className={navLink}>
            Sections
          </Link>
          <a href="#get-started" className={navLink}>
            Get started
          </a>
        </nav>

        <div className="ml-auto flex items-center gap-1">
          <a
            href={siteConfig.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Grout UI on GitHub"
            className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <GitHubIcon />
          </a>
          <ThemeToggle />
          <Link
            href="/component"
            className="group ml-1.5 inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-primary/85"
          >
            <span className="max-sm:hidden">Browse components</span>
            <span className="sm:hidden">Components</span>
            <Arrow />
          </Link>
        </div>
      </div>
    </header>
  );
}


function GitHubIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={`shrink-0 ${className}`} fill="currentColor">
      <path d="M12 .5A11.5 11.5 0 0 0 8.36 22.92c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.58.23 2.75.11 3.04.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
    </svg>
  );
}
