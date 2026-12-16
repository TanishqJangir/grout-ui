import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, Logo } from "../component/icons";
import { ThemeToggle } from "../component/theme-toggle";

export const repoUrl = "https://github.com/TanishqJangir/grout-ui";

// The page is one framed column; sections are rows of tiles and the 1px
// lines between them are the grout, the same idea as the logo.
export const frame = "mx-auto w-full max-w-[1240px] sm:border-x sm:border-border";

export function Section({
  id,
  label,
  children,
  className = "",
}: {
  id?: string;
  label?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      id={id}
      aria-label={label}
      className={`relative scroll-mt-14 border-t border-border ${className}`}
    >
      {/* Where the grout lines cross. */}
      <span aria-hidden className="absolute -top-[5px] -left-[5px] hidden size-[9px] sm:block">
        <Cross />
      </span>
      <span aria-hidden className="absolute -top-[5px] -right-[5px] hidden size-[9px] sm:block">
        <Cross />
      </span>
      {children}
    </section>
  );
}

function Cross() {
  return (
    <svg viewBox="0 0 9 9" className="size-full text-muted-foreground/60">
      <path d="M4.5 0v9M0 4.5h9" stroke="currentColor" />
    </svg>
  );
}

// Mono index above each section heading, e.g. "02 — Library".
export function Eyebrow({ index, children }: { index: string; children: ReactNode }) {
  return (
    <p className="flex items-center gap-2.5 font-mono text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
      <span className="text-brand">{index}</span>
      <span aria-hidden className="h-px w-6 bg-border" />
      {children}
    </p>
  );
}

export function GitHubIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={`shrink-0 ${className}`} fill="currentColor">
      <path d="M12 .5A11.5 11.5 0 0 0 8.36 22.92c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.58.23 2.75.11 3.04.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
    </svg>
  );
}

export const primaryButton =
  "group inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-[background-color,box-shadow] duration-200 hover:bg-primary/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground";
export const secondaryButton =
  "group inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 text-sm font-medium transition-colors duration-200 hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground";

export function Arrow() {
  return (
    <Icon
      name="arrowRight"
      className="size-3.5 transition-transform duration-200 ease-snappy group-hover:translate-x-0.5"
    />
  );
}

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
          <a href="#get-started" className={navLink}>
            Get started
          </a>
        </nav>

        <div className="ml-auto flex items-center gap-1">
          <a
            href={repoUrl}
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
          <a href="#get-started" className="transition-colors hover:text-foreground">
            Get started
          </a>
          <a
            href={repoUrl}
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
