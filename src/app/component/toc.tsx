import Link from "next/link";

export function Toc({ items }: { items: { name: string; href: string }[] }) {
  return (
    <aside className="sticky top-16 mt-7 hidden w-72 shrink-0 flex-col gap-8 px-6 pt-[5px] xl:flex">
      <nav
        aria-label="On this page"
        className="flex flex-col gap-2 px-6 text-[0.8rem]/[18.3px] text-muted-foreground"
      >
        <p className="h-6 text-xs font-medium">On This Page</p>
        {items.map((item) => (
          <a
            key={item.href}
            href={item.href}
            className="hover:text-foreground"
          >
            {item.name}
          </a>
        ))}
      </nav>
      <div className="flex flex-col gap-2 rounded-2xl bg-surface p-6 text-sm text-muted-foreground">
        <p className="text-base leading-tight font-semibold text-balance text-foreground dark:text-muted-foreground">
          Deploy your Grout UI app today
        </p>
        <p>Placeholder text for a short promo line.</p>
        <p>
          Placeholder text that describes the offer in a little more detail
          for the reader.
        </p>
        <Link
          href="#"
          className="mt-2 flex h-7 w-fit items-center rounded-lg border border-border bg-background px-2.5 text-[0.8rem] font-medium text-foreground dark:bg-muted/50 dark:text-muted-foreground"
        >
          Deploy Now
        </Link>
      </div>
    </aside>
  );
}
