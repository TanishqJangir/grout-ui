import Link from "next/link";
import { Fragment } from "react";
import { Icon } from "@/components/ui/icons";

export type PageLink = { name: string; href: string };

export function Breadcrumb({ trail, current }: { trail: PageLink[]; current: string }) {
  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-muted-foreground">
      {trail.map(({ name, href }) => (
        <Fragment key={href}>
          <Link href={href} className="transition-colors hover:text-foreground">
            {name}
          </Link>
          <Icon name="chevronRight" className="size-3 opacity-50" />
        </Fragment>
      ))}
      <span aria-current="page" className="text-foreground">
        {current}
      </span>
    </nav>
  );
}
