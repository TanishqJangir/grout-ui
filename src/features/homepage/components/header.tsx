import Link from "next/link";
import { Logo } from "@/components/ui/icons";
import { GitHubLink, SiteNav } from "@/components/ui/site-nav";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { Arrow } from "./buttons";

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
        <span className="rounded-full border border-border px-1.5 py-px md:max-lg:hidden font-mono text-[10px] text-muted-foreground">
          v{version}
        </span>

        <SiteNav className="ml-4 hidden md:flex md:max-lg:ml-0" />

        <div className="ml-auto flex items-center gap-1">
          <GitHubLink />
          <ThemeToggle />
          <Link
            href="/component"
            className="group ml-1.5 inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-primary/85"
          >
            <span className="max-lg:hidden">Browse components</span>
            <span className="lg:hidden">Components</span>
            <Arrow />
          </Link>
        </div>
      </div>
    </header>
  );
}
