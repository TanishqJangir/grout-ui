"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { components, sections } from "./data";

export function SidebarGroups() {
  const pathname = usePathname();

  return [
    { label: "Sections", items: sections },
    { label: "Components", items: components },
  ].map((group) => (
    <div key={group.label} className="p-2">
      <p className="flex h-8 items-center px-2 text-xs font-medium text-muted-foreground">
        {group.label}
      </p>
      <ul className="flex flex-col gap-1">
        {group.items.map((item) => (
          <li key={item.name}>
            <Link
              href={item.href}
              aria-current={
                pathname === item.href
                  ? "page"
                  : pathname.startsWith(`${item.href}/`) || undefined
              }
              // The layout survives navigation, so close the mobile menu here.
              onClick={(event) =>
                event.currentTarget.closest("details")?.removeAttribute("open")
              }
              className="flex h-[30px] w-fit items-center rounded-lg border border-transparent px-2 text-[0.8rem] font-medium hover:bg-accent aria-[current]:bg-accent"
            >
              {item.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  ));
}
