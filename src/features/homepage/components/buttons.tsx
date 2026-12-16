import { Icon } from "@/components/ui/icons";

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
