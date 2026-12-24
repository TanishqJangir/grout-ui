import type { ComponentProps } from "react";
import { Icon, type IconName } from "./icons";

const sides = {
  // Right-aligned so tooltips near the right edge never clip.
  bottom: "top-full right-0 mt-2 origin-top-right",
  left: "right-full top-1/2 mr-2.5 -translate-y-1/2 origin-right",
};

// Sits inside a `group/tip relative` button and shows on hover or keyboard focus.
export function Tooltip({ label, side = "bottom" }: { label: string; side?: keyof typeof sides }) {
  return (
    <span
      aria-hidden
      className={`pointer-events-none absolute z-50 scale-95 rounded-md bg-primary px-2 py-1 text-[11px] font-medium whitespace-nowrap text-primary-foreground opacity-0 shadow-sm transition-[opacity,scale] duration-150 group-hover/tip:scale-100 group-hover/tip:opacity-100 group-hover/tip:delay-500 group-focus-visible/tip:scale-100 group-focus-visible/tip:opacity-100 ${sides[side]}`}
    >
      {label}
    </span>
  );
}

// The label is the accessible name and the tooltip, so they never drift apart.
export function IconButton({
  icon,
  label,
  side = "bottom",
  active,
  className = "",
  ...props
}: {
  icon: IconName;
  label: string;
  side?: keyof typeof sides;
  active?: boolean;
} & ComponentProps<"button">) {
  return (
    <button
      type="button"
      aria-label={label}
      data-active={active || undefined}
      className={`group/tip relative flex size-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-foreground/40 data-active:bg-accent data-active:text-foreground ${className}`}
      {...props}
    >
      <Icon name={icon} className="size-4" />
      <Tooltip label={label} side={side} />
    </button>
  );
}
