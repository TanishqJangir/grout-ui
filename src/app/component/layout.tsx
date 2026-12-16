import Link from "next/link";
import { nav } from "./data";
import { Icon } from "./icons";
import { SidebarGroups } from "./sidebar-groups";
import { ThemeToggle } from "./theme-toggle";

export default function ComponentLayout({
  children,
}: LayoutProps<"/component">) {
  return (
    <>
      <header className="sticky top-0 z-50 flex h-16 items-center gap-2 bg-background px-6">
        <details className="group lg:hidden">
          <summary className="flex h-8 cursor-pointer list-none items-center gap-2 text-sm font-medium [&::-webkit-details-marker]:hidden">
            <Icon name="menu" />
            Menu
          </summary>
          <nav
            aria-label="Mobile"
            className="absolute inset-x-0 top-16 h-[calc(100dvh-4rem)] overflow-y-auto bg-background px-2"
          >
            <SidebarGroups />
          </nav>
        </details>
        <nav aria-label="Main" className="hidden lg:flex">
          {nav.map((item) => (
            <Link
              key={item.name}
              href={item.href}
              className="flex h-8 items-center rounded-lg px-2.5 text-sm font-medium hover:bg-muted"
            >
              {item.name}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            className="mr-2 hidden h-8 w-64 items-center rounded-[10px] bg-muted px-3 text-sm font-medium md:flex dark:bg-muted/50"
          >
            Search documentation...
          </button>
          <span className="hidden h-4 w-px bg-border md:block" />
          <Link
            href="#"
            className="flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium hover:bg-muted"
          >
            <svg
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden
              className="size-4"
            >
              <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
            </svg>
            <span className="text-muted-foreground">GitHub</span>
          </Link>
          <span className="h-4 w-px bg-border" />
          <ThemeToggle />
          <span className="h-4 w-px bg-border" />
          <Link
            href="#"
            className="flex h-[31px] items-center gap-1.5 rounded-[10px] bg-primary px-2.5 text-[0.8rem] font-medium text-primary-foreground hover:opacity-90"
          >
            <Icon name="plus" />
            New
          </Link>
        </div>
      </header>

      <div className="flex flex-1 items-start px-2">
        <aside className="sticky top-[73.6px] mt-[9.6px] hidden h-[calc(100svh-10rem)] w-72 shrink-0 lg:block">
          <nav
            aria-label="Docs"
            className="flex h-full w-56 flex-col gap-2 overflow-y-auto pt-10 pl-2.5 [scrollbar-width:none]"
          >
            <SidebarGroups />
          </nav>
          <span className="absolute top-12 right-2 bottom-0 w-px bg-linear-to-b from-transparent via-border to-border" />
        </aside>

        {children}
      </div>
    </>
  );
}
